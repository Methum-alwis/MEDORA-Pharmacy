package com.pharmacy.management.service.payment;

import com.pharmacy.management.config.PayHereConfig;
import com.pharmacy.management.dto.PayHerePaymentParamsDto;
import com.pharmacy.management.dto.PaymentStatusResponseDto;
import com.pharmacy.management.entity.Invoice;
import com.pharmacy.management.entity.Order;
import com.pharmacy.management.entity.Payment;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.exception.ResourceNotFoundException;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.InvoiceRepository;
import com.pharmacy.management.repository.OrderRepository;
import com.pharmacy.management.repository.PaymentRepository;
import com.pharmacy.management.service.CustomerPurchaseService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class PayHereService {

    private final PayHereConfig payHereConfig;
    private final OrderRepository orderRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final CustomerPurchaseService customerPurchaseService;

    /**
     * Compute MD5 checksum as lowercase hex string.
     */
    public static String md5(String input) {
        if (input == null) return "";
        try {
            MessageDigest md = MessageDigest.getInstance("MD5");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            for (byte b : digest) {
                sb.append(String.format("%02x", b));
            }
            return sb.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("MD5 hash algorithm unavailable", e);
        }
    }

    /**
     * Official PayHere hash calculation for Checkout Request:
     * hash = strtoupper(md5(merchant_id + order_id + number_format(amount, 2, '.', '') + currency + strtoupper(md5(merchant_secret))))
     */
    public String generatePaymentHash(String orderIdStr, BigDecimal amount, String currency) {
        String merchantId = payHereConfig.getMerchantId();
        String merchantSecret = payHereConfig.getMerchantSecret();
        String formattedAmount = String.format(Locale.US, "%.2f", amount.setScale(2, RoundingMode.HALF_UP));
        String secretHash = md5(merchantSecret).toUpperCase(Locale.ROOT);
        String raw = merchantId + orderIdStr + formattedAmount + currency + secretHash;
        return md5(raw).toUpperCase(Locale.ROOT);
    }

    /**
     * Official PayHere checksum verification for Server Notification:
     * local_md5sig = strtoupper(md5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + strtoupper(md5(merchant_secret))))
     */
    public boolean verifyNotificationChecksum(String merchantId, String orderId, String payhereAmount,
                                             String payhereCurrency, String statusCode, String md5sig) {
        if (md5sig == null || md5sig.isBlank()) return false;
        String merchantSecret = payHereConfig.getMerchantSecret();
        String secretHash = md5(merchantSecret).toUpperCase(Locale.ROOT);
        String raw = merchantId + orderId + payhereAmount + payhereCurrency + statusCode + secretHash;
        String localMd5sig = md5(raw).toUpperCase(Locale.ROOT);
        return localMd5sig.equalsIgnoreCase(md5sig.trim());
    }

    /**
     * Parse order id from strings like "ORD-0001" or "1".
     */
    public static Long parseOrderId(String orderIdStr) {
        if (orderIdStr == null || orderIdStr.isBlank()) {
            throw new IllegalArgumentException("Order ID is required");
        }
        String clean = orderIdStr.trim();
        if (clean.toUpperCase(Locale.ROOT).startsWith("ORD-")) {
            clean = clean.substring(4);
        }
        return Long.parseLong(clean);
    }

    /**
     * Extract masked last 4 digits safely from card string (e.g. ************1234).
     */
    public static String extractMaskedLast4(String cardNo) {
        if (cardNo == null || cardNo.isBlank()) return null;
        String digits = cardNo.replaceAll("\\D", "");
        if (digits.length() >= 4) {
            return digits.substring(digits.length() - 4);
        }
        return null;
    }

    /**
     * Prepare PayHere parameters securely on the server for checkout.
     */
    @Transactional(readOnly = true)
    public PayHerePaymentParamsDto preparePaymentParams(Order order, Invoice invoice, User customer, String requestBaseUrl) {
        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new ValidationException("Access denied: You do not own this order.");
        }
        if (order.getStatus() == Order.Status.CANCELLED) {
            throw new ValidationException("Cancelled orders cannot be paid.");
        }
        if (invoice.getStatus() == Invoice.Status.PAID) {
            throw new ValidationException("This order has already been paid.");
        }

        // Trust only the server-calculated order total
        BigDecimal calculatedSubtotal = order.getItems().stream()
                .map(item -> item.getMedicine().getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal discount = invoice.getDiscount() != null ? invoice.getDiscount() : BigDecimal.ZERO;
        BigDecimal tax = invoice.getTax() != null ? invoice.getTax() : BigDecimal.ZERO;
        BigDecimal trustedTotal = calculatedSubtotal.subtract(discount).max(BigDecimal.ZERO).add(tax).setScale(2, RoundingMode.HALF_UP);

        String orderRef = String.format("ORD-%04d", order.getId());
        String currency = "LKR";
        String formattedAmount = String.format(Locale.US, "%.2f", trustedTotal);

        String hash = generatePaymentHash(orderRef, trustedTotal, currency);

        log.info("[PayHere Checkout] Preparing checkout request: environment={}, orderId={}, amount={}, currency={}, merchantId={}",
                payHereConfig.isSandbox() ? "sandbox" : "live",
                orderRef,
                formattedAmount,
                currency,
                maskMerchantId(payHereConfig.getMerchantId()));
        log.info("[PayHere Diagnostic] A. Values used in hash: merchantId={}, orderId={}, amount={}, currency={}, hash={}",
                maskMerchantId(payHereConfig.getMerchantId()), orderRef, formattedAmount, currency, maskHash(hash));
        log.info("[PayHere Diagnostic] B. Values submitted to PayHere: merchantId={}, orderId={}, amount={}, currency={}, hash={}",
                maskMerchantId(payHereConfig.getMerchantId()), orderRef, formattedAmount, currency, maskHash(hash));
        boolean isPlaceholderSecret = "4TxY7Z8SamplePayHereSecret".equals(payHereConfig.getMerchantSecret())
                || payHereConfig.getMerchantSecret() == null
                || payHereConfig.getMerchantSecret().isBlank();
        if (isPlaceholderSecret) {
            log.warn("[PayHere Diagnostic WARNING] Current PAYHERE_MERCHANT_SECRET is detected as placeholder or unconfigured! " +
                    "PayHere Sandbox gateway will reject checkout with 'Unauthorized payment request' / 'This is a merchant's error' " +
                    "until the merchant's real sandbox secret from sandbox.payhere.lk is provided.");
        }

        // URLs configuration
        String returnUrl = (payHereConfig.getReturnUrl() != null && !payHereConfig.getReturnUrl().isBlank())
                ? payHereConfig.getReturnUrl()
                : (requestBaseUrl + "/customer/payment/result?orderId=" + order.getId());

        String cancelUrl = (payHereConfig.getCancelUrl() != null && !payHereConfig.getCancelUrl().isBlank())
                ? payHereConfig.getCancelUrl()
                : (requestBaseUrl + "/customer/payment/result?orderId=" + order.getId() + "&status=CANCELLED");

        String notifyUrl = (payHereConfig.getNotifyUrl() != null && !payHereConfig.getNotifyUrl().isBlank())
                ? payHereConfig.getNotifyUrl()
                : (requestBaseUrl + "/api/payment/payhere/notify");

        String fullName = customer.getFullName() != null && !customer.getFullName().isBlank()
                ? customer.getFullName().trim() : customer.getUsername();
        String[] nameParts = fullName.split("\\s+", 2);
        String firstName = nameParts.length > 0 ? nameParts[0] : "Customer";
        String lastName = nameParts.length > 1 ? nameParts[1] : "Customer";

        String phone = customer.getPhone() != null && !customer.getPhone().isBlank()
                ? customer.getPhone().trim() : "0771234567";

        String itemsDescription = "MEDORA Pharmacy Order " + orderRef;

        return new PayHerePaymentParamsDto(
                payHereConfig.isSandbox(),
                payHereConfig.getCheckoutUrl(),
                payHereConfig.getMerchantId(),
                orderRef,
                itemsDescription,
                currency,
                trustedTotal,
                formattedAmount,
                hash,
                returnUrl,
                cancelUrl,
                notifyUrl,
                firstName,
                lastName,
                customer.getEmail() != null ? customer.getEmail() : "customer@medorapharmacy.local",
                phone,
                "No. 12, Pharmacy Way",
                "Colombo",
                "Sri Lanka"
        );
    }

    /**
     * Retrieve authoritative payment status from the backend database for customer view.
     */
    @Transactional(readOnly = true)
    public PaymentStatusResponseDto getPaymentStatus(Long orderId, User customer) {
        Order order = orderRepository.findByIdWithItems(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new ValidationException("Access denied: You do not own this order.");
        }

        Invoice invoice = invoiceRepository.findByOrderId(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found for order: " + order.getId()));

        Payment latestPayment = paymentRepository.findByInvoiceId(invoice.getId()).stream()
                .reduce((first, second) -> second)
                .orElse(null);

        boolean isPaid = (invoice.getStatus() == Invoice.Status.PAID) ||
                (latestPayment != null && latestPayment.getStatus() == Payment.Status.PAID);

        String paymentStatusStr;
        String transactionRef = latestPayment != null ? latestPayment.getTransactionReference() : null;
        String paymentMethodStr = latestPayment != null ? latestPayment.getMethod().name() : "CARD";
        String message;

        if (isPaid) {
            paymentStatusStr = "PAID";
            message = "Your payment has been successfully verified. Your medicines are being prepared.";
        } else if (latestPayment != null && latestPayment.getStatus() == Payment.Status.CANCELLED) {
            paymentStatusStr = "CANCELLED";
            message = "Payment session was cancelled. You can retry paying for your order.";
        } else if (latestPayment != null && latestPayment.getStatus() == Payment.Status.FAILED) {
            paymentStatusStr = "FAILED";
            message = "Payment could not be completed. Please check your card or try another payment method.";
        } else if (latestPayment != null && latestPayment.getStatus() == Payment.Status.PENDING) {
            paymentStatusStr = "PENDING";
            message = "Payment is currently pending confirmation from PayHere.";
        } else {
            paymentStatusStr = "PENDING";
            message = "Awaiting payment.";
        }

        return new PaymentStatusResponseDto(
                order.getId(),
                String.format("ORD-%04d", order.getId()),
                order.getStatus().name(),
                paymentStatusStr,
                paymentMethodStr,
                transactionRef,
                invoice.getTotal(),
                isPaid,
                message
        );
    }

    /**
     * Process PayHere server-to-server notification callback.
     * IDEMPOTENT: Duplicate callbacks will not duplicate stock deductions or orders.
     */
    @Transactional
    public boolean processNotification(Map<String, String> params) {
        String merchantId = params.get("merchant_id");
        String orderIdStr = params.get("order_id");
        String paymentId = params.get("payment_id");
        String payhereAmount = params.get("payhere_amount");
        String payhereCurrency = params.get("payhere_currency");
        String statusCode = params.get("status_code");
        String md5sig = params.get("md5sig");
        String statusMessage = params.getOrDefault("status_message", "PayHere Notification");
        String method = params.getOrDefault("method", "CARD");
        String cardNo = params.get("card_no");

        log.info("[PayHere Notification] Processing callback: environment={}, order_id={}, payment_id={}, status_code={}, method={}, merchant_id={}",
                payHereConfig.isSandbox() ? "sandbox" : "live",
                orderIdStr, paymentId, statusCode, method, maskMerchantId(merchantId));

        // 1. Verify Merchant ID (FIX 1)
        String configuredMerchantId = payHereConfig.getMerchantId();
        if (merchantId == null || merchantId.isBlank() || configuredMerchantId == null || !merchantId.trim().equals(configuredMerchantId.trim())) {
            log.error("PayHere notification rejected: merchant_id mismatch or missing for order_id={}", orderIdStr);
            throw new ValidationException("Invalid merchant ID");
        }

        // 2. Verify Checksum
        boolean isValidSignature = verifyNotificationChecksum(
                merchantId, orderIdStr, payhereAmount, payhereCurrency, statusCode, md5sig);

        if (!isValidSignature) {
            log.error("PayHere notification signature verification FAILED for order_id={}", orderIdStr);
            throw new ValidationException("Invalid PayHere signature checksum");
        }

        // 3. Identify Order
        Long orderId = parseOrderId(orderIdStr);
        Order order = orderRepository.findByIdWithItems(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found for PayHere reference: " + orderIdStr));

        Invoice invoice = invoiceRepository.findByOrderId(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found for order: " + order.getId()));

        User customer = order.getCustomer();

        // 4. Verify Currency & Amount
        if (!"LKR".equalsIgnoreCase(payhereCurrency)) {
            log.error("PayHere notification currency mismatch: expected LKR, received {}", payhereCurrency);
            throw new ValidationException("Currency mismatch");
        }

        BigDecimal receivedAmount = new BigDecimal(payhereAmount).setScale(2, RoundingMode.HALF_UP);
        if (receivedAmount.compareTo(invoice.getTotal().setScale(2, RoundingMode.HALF_UP)) != 0) {
            log.error("PayHere notification amount mismatch: expected {}, received {}", invoice.getTotal(), receivedAmount);
            throw new ValidationException("Amount mismatch");
        }

        // FIX 2 & FIX 3: Check if same payment_id has already been successfully processed
        boolean isInvoiceAlreadyPaid = (invoice.getStatus() == Invoice.Status.PAID)
                || paymentRepository.existsByInvoiceIdAndStatus(invoice.getId(), Payment.Status.PAID);

        if (paymentId != null && !paymentId.isBlank()) {
            boolean paymentAlreadyExists = paymentRepository.existsByInvoiceIdAndTransactionReference(invoice.getId(), paymentId);
            if (paymentAlreadyExists && isInvoiceAlreadyPaid) {
                log.info("PayHere notification for already processed payment_id={} on order_id={}, returning safely",
                        paymentId, order.getId());
                return true;
            }
        }

        // Never downgrade an already completed/paid order due to later non-success notifications
        if (isInvoiceAlreadyPaid && !"2".equals(statusCode)) {
            log.warn("Ignoring non-success PayHere notification (status_code={}) for already paid/confirmed order_id={}",
                    statusCode, order.getId());
            return true;
        }

        // 5. Handle Status
        if ("2".equals(statusCode)) {
            // SUCCESS
            log.info("PayHere payment SUCCESS confirmed for order_id={}, payment_id={}", order.getId(), paymentId);
            String cardLast4 = extractMaskedLast4(cardNo);
            String reference = "PayHere Verified [Payment ID: " + paymentId + "]";

            customerPurchaseService.completeVerifiedPayment(
                    order,
                    invoice,
                    customer,
                    Payment.Method.CARD,
                    Payment.Status.PAID,
                    paymentId,
                    method,
                    cardLast4,
                    reference
            );
            return true;
        } else if ("0".equals(statusCode)) {
            // PENDING
            log.info("PayHere payment PENDING for order_id={}, payment_id={}", order.getId(), paymentId);
            customerPurchaseService.completeVerifiedPayment(
                    order,
                    invoice,
                    customer,
                    Payment.Method.CARD,
                    Payment.Status.PENDING,
                    paymentId,
                    method,
                    extractMaskedLast4(cardNo),
                    "PayHere Pending: " + statusMessage
            );
            return true;
        } else if ("-1".equals(statusCode)) {
            // CANCELLED
            log.info("PayHere payment CANCELLED for order_id={}, payment_id={}", order.getId(), paymentId);
            customerPurchaseService.completeVerifiedPayment(
                    order,
                    invoice,
                    customer,
                    Payment.Method.CARD,
                    Payment.Status.CANCELLED,
                    paymentId,
                    method,
                    extractMaskedLast4(cardNo),
                    "PayHere Cancelled: " + statusMessage
            );
            return true;
        } else if ("-2".equals(statusCode)) {
            // FAILED
            log.warn("PayHere payment FAILED (code=-2) for order_id={}, payment_id={}", order.getId(), paymentId);
            customerPurchaseService.completeVerifiedPayment(
                    order,
                    invoice,
                    customer,
                    Payment.Method.CARD,
                    Payment.Status.FAILED,
                    paymentId,
                    method,
                    extractMaskedLast4(cardNo),
                    "PayHere Failed: " + statusMessage
            );
            return true;
        } else if ("-3".equals(statusCode)) {
            // CHARGEDBACK
            log.warn("PayHere payment CHARGEDBACK (code=-3) for order_id={}, payment_id={}", order.getId(), paymentId);
            customerPurchaseService.completeVerifiedPayment(
                    order,
                    invoice,
                    customer,
                    Payment.Method.CARD,
                    Payment.Status.FAILED,
                    paymentId,
                    method,
                    extractMaskedLast4(cardNo),
                    "PayHere Chargeback: " + statusMessage
            );
            return true;
        } else {
            // OTHER / UNKNOWN REJECTED
            log.warn("PayHere payment REJECTED (code={}) for order_id={}, payment_id={}", statusCode, order.getId(), paymentId);
            customerPurchaseService.completeVerifiedPayment(
                    order,
                    invoice,
                    customer,
                    Payment.Method.CARD,
                    Payment.Status.FAILED,
                    paymentId,
                    method,
                    extractMaskedLast4(cardNo),
                    "PayHere Status " + statusCode + ": " + statusMessage
            );
            return true;
        }
    }

    public static String maskMerchantId(String merchantId) {
        if (merchantId == null || merchantId.isBlank()) return "null";
        if (merchantId.length() <= 3) return "***";
        return merchantId.substring(0, 3) + "****";
    }

    public static String maskHash(String hash) {
        if (hash == null || hash.isBlank()) return "null";
        if (hash.length() <= 8) return "****";
        return hash.substring(0, 6) + "..." + hash.substring(hash.length() - 4);
    }
}
