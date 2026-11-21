package com.pharmacy.management.payment;

import com.pharmacy.management.config.PayHereConfig;
import com.pharmacy.management.controller.PayHereNotificationController;
import com.pharmacy.management.dto.CartItemRequest;
import com.pharmacy.management.dto.CheckoutRequest;
import com.pharmacy.management.dto.PayHerePaymentParamsDto;
import com.pharmacy.management.dto.PaymentStatusResponseDto;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.*;
import com.pharmacy.management.service.CustomerPurchaseService;
import com.pharmacy.management.service.payment.PayHereService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class PayHerePaymentIntegrationTest {

    @Autowired
    private PayHereService payHereService;

    @Autowired
    private PayHereConfig payHereConfig;

    @Autowired
    private PayHereNotificationController notificationController;

    @Autowired
    private CustomerPurchaseService purchaseService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private com.pharmacy.management.service.OrderService orderService;

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private ReceiptRepository receiptRepository;

    @Autowired
    private SalesTransactionRepository salesTransactionRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User customer;
    private Medicine medicine;

    @BeforeEach
    void setUp() {
        Role custRole = roleRepository.findByName(Role.RoleName.CUSTOMER).orElseThrow();

        customer = userRepository.save(User.builder()
                .username("payhere_tester_" + System.currentTimeMillis())
                .email("payhere_tester_" + System.currentTimeMillis() + "@northstarpharmacy.lk")
                .fullName("Sunil Perera")
                .phone("0771234567")
                .password(passwordEncoder.encode("Password@123"))
                .role(custRole)
                .active(true)
                .build());

        medicine = medicineRepository.save(Medicine.builder()
                .name("Paracetamol 500mg Panadol")
                .sku("SKU-PAN-" + System.currentTimeMillis())
                .unitPrice(new BigDecimal("150.00"))
                .stockQuantity(50)
                .minimumStock(5)
                .active(true)
                .build());
    }

    @Test
    @DisplayName("PayHere request hash calculation strictly complies with official PayHere formula")
    void testPayHereRequestHashCalculation() {
        String merchantId = payHereConfig.getMerchantId();
        String merchantSecret = payHereConfig.getMerchantSecret();
        String orderId = "ORD-0001";
        BigDecimal amount = new BigDecimal("1250.00");
        String currency = "LKR";

        String expectedSecretHash = PayHereService.md5(merchantSecret).toUpperCase(Locale.ROOT);
        String expectedRaw = merchantId + orderId + "1250.00" + currency + expectedSecretHash;
        String expectedHash = PayHereService.md5(expectedRaw).toUpperCase(Locale.ROOT);

        String generatedHash = payHereService.generatePaymentHash(orderId, amount, currency);

        assertEquals(expectedHash, generatedHash, "Generated hash must exactly match official PayHere MD5 specification");
    }

    @Test
    @DisplayName("PayHere preparePaymentParams produces trusted server-calculated total and valid checksum")
    void testPreparePaymentParams() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 2));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        PayHerePaymentParamsDto params = payHereService.preparePaymentParams(order, invoice, customer, "http://localhost:8080");

        assertNotNull(params);
        assertTrue(params.sandbox());
        assertEquals("ORD-" + String.format("%04d", order.getId()), params.orderId());
        assertEquals("LKR", params.currency());
        assertEquals("300.00", params.formattedAmount());
        assertEquals("Sunil", params.firstName());
        assertEquals("Perera", params.lastName());
        assertNotNull(params.hash());
        assertFalse(params.hash().isBlank());
        assertTrue(params.notifyUrl().contains("/api/payment/payhere/notify"));
    }

    @Test
    @DisplayName("Authentic PayHere SUCCESS notification marks order CONFIRMED, invoice PAID, generates receipt, and does NOT double-deduct stock")
    void testPayHereSuccessfulNotificationWorkflow() {
        int initialStock = medicine.getStockQuantity(); // 50

        // 1. Add 3 units to cart and checkout (stock is reserved/deducted once here: 50 -> 47)
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 3));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Medicine medAfterCheckout = medicineRepository.findById(medicine.getId()).orElseThrow();
        assertEquals(initialStock - 3, medAfterCheckout.getStockQuantity(), "Stock must be reserved/deducted exactly once on checkout");

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();
        assertEquals(Order.Status.PENDING, order.getStatus());
        assertEquals(Invoice.Status.ISSUED, invoice.getStatus());

        String orderIdStr = String.format("ORD-%04d", order.getId());
        String paymentId = "PAYHERE-TX-" + System.currentTimeMillis();
        String formattedAmount = String.format(Locale.US, "%.2f", invoice.getTotal().setScale(2, RoundingMode.HALF_UP));
        String statusCode = "2"; // Success
        String currency = "LKR";

        // Calculate valid PayHere signature
        String secretHash = PayHereService.md5(payHereConfig.getMerchantSecret()).toUpperCase(Locale.ROOT);
        String rawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + currency + statusCode + secretHash;
        String validMd5sig = PayHereService.md5(rawSig).toUpperCase(Locale.ROOT);

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", orderIdStr);
        payload.put("payment_id", paymentId);
        payload.put("payhere_amount", formattedAmount);
        payload.put("payhere_currency", currency);
        payload.put("status_code", statusCode);
        payload.put("md5sig", validMd5sig);
        payload.put("status_message", "Successfully paid via VISA");
        payload.put("method", "VISA");
        payload.put("card_holder_name", "Sunil Perera");
        payload.put("card_no", "************4521");
        payload.put("card_expiry", "12/28");

        // 2. Dispatch notification to controller
        ResponseEntity<String> response = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("OK", response.getBody());

        // 3. Verify Order updated to CONFIRMED
        Order confirmedOrder = orderRepository.findById(order.getId()).orElseThrow();
        assertEquals(Order.Status.CONFIRMED, confirmedOrder.getStatus());

        // 4. Verify Invoice updated to PAID
        Invoice paidInvoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();
        assertEquals(Invoice.Status.PAID, paidInvoice.getStatus());
        assertEquals(invoice.getTotal(), paidInvoice.getAmountPaid());

        // 5. Verify Payment record created with masked last 4 (no sensitive card data stored)
        Payment recordedPayment = paymentRepository.findByInvoiceId(paidInvoice.getId()).stream()
                .filter(p -> p.getStatus() == Payment.Status.PAID)
                .findFirst()
                .orElseThrow();
        assertEquals(Payment.Method.CARD, recordedPayment.getMethod());
        assertEquals(Payment.Status.PAID, recordedPayment.getStatus());
        assertEquals("4521", recordedPayment.getCardLast4());
        assertEquals("VISA", recordedPayment.getCardBrand());
        assertEquals(paymentId, recordedPayment.getTransactionReference());

        // 6. Verify Receipt generated
        assertTrue(receiptRepository.existsByOrderId(order.getId()));
        Receipt receipt = receiptRepository.findByOrderId(order.getId()).orElseThrow();
        assertEquals(order.getId(), receipt.getOrder().getId());
        assertEquals(paymentId, receipt.getTransactionReference());

        // 7. Verify Stock was NOT deducted a second time (stock remains exactly initialStock - 3 = 47)
        Medicine medAfterPayment = medicineRepository.findById(medicine.getId()).orElseThrow();
        assertEquals(initialStock - 3, medAfterPayment.getStockQuantity(), "Stock must NOT be deducted a second time on payment notification");

        // 8. Verify Authoritative Status check
        PaymentStatusResponseDto statusDto = payHereService.getPaymentStatus(order.getId(), customer);
        assertTrue(statusDto.isPaid());
        assertEquals("PAID", statusDto.paymentStatus());
        assertEquals("CONFIRMED", statusDto.orderStatus());
    }

    @Test
    @DisplayName("Tampered notification checksum is rejected with HTTP 400")
    void testTamperedChecksumRejected() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", "ORD-" + String.format("%04d", orderResult.orderId()));
        payload.put("payment_id", "FAKE-TX");
        payload.put("payhere_amount", "150.00");
        payload.put("payhere_currency", "LKR");
        payload.put("status_code", "2");
        payload.put("md5sig", "INVALID_FORGED_CHECKSUM");

        ResponseEntity<String> response = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertTrue(response.getBody().contains("Invalid PayHere signature"));
    }

    @Test
    @DisplayName("Duplicate PayHere notifications are idempotent and do not duplicate payments or receipts")
    void testIdempotentNotification() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        String orderIdStr = String.format("ORD-%04d", order.getId());
        String paymentId = "PAYHERE-DUP-" + System.currentTimeMillis();
        String formattedAmount = String.format(Locale.US, "%.2f", invoice.getTotal().setScale(2, RoundingMode.HALF_UP));
        String statusCode = "2";
        String currency = "LKR";

        String secretHash = PayHereService.md5(payHereConfig.getMerchantSecret()).toUpperCase(Locale.ROOT);
        String rawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + currency + statusCode + secretHash;
        String validMd5sig = PayHereService.md5(rawSig).toUpperCase(Locale.ROOT);

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", orderIdStr);
        payload.put("payment_id", paymentId);
        payload.put("payhere_amount", formattedAmount);
        payload.put("payhere_currency", currency);
        payload.put("status_code", statusCode);
        payload.put("md5sig", validMd5sig);
        payload.put("status_message", "Approved");
        payload.put("method", "MASTER");
        payload.put("card_no", "************1292");

        // Send 1st callback
        ResponseEntity<String> firstResponse = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.OK, firstResponse.getStatusCode());

        int initialReceiptCount = receiptRepository.findAll().size();
        int initialPaymentCount = paymentRepository.findAll().size();

        // Send 2nd callback (duplicate)
        ResponseEntity<String> secondResponse = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.OK, secondResponse.getStatusCode(), "Duplicate notification must succeed idempotently");

        assertEquals(initialReceiptCount, receiptRepository.findAll().size(), "Receipt must not be duplicated");
        assertEquals(initialPaymentCount, paymentRepository.findAll().size(), "Payment record must not be duplicated");
    }

    @Test
    @DisplayName("PayHere CANCELLED notification records CANCELLED status, leaves order PENDING for retry")
    void testCancelledNotificationWorkflow() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        String orderIdStr = String.format("ORD-%04d", order.getId());
        String paymentId = "PAYHERE-CANCEL-" + System.currentTimeMillis();
        String formattedAmount = String.format(Locale.US, "%.2f", invoice.getTotal().setScale(2, RoundingMode.HALF_UP));
        String statusCode = "-1"; // Cancelled
        String currency = "LKR";

        String secretHash = PayHereService.md5(payHereConfig.getMerchantSecret()).toUpperCase(Locale.ROOT);
        String rawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + currency + statusCode + secretHash;
        String validMd5sig = PayHereService.md5(rawSig).toUpperCase(Locale.ROOT);

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", orderIdStr);
        payload.put("payment_id", paymentId);
        payload.put("payhere_amount", formattedAmount);
        payload.put("payhere_currency", currency);
        payload.put("status_code", statusCode);
        payload.put("md5sig", validMd5sig);
        payload.put("status_message", "User cancelled transaction");
        payload.put("method", "VISA");

        ResponseEntity<String> response = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        PaymentStatusResponseDto statusDto = payHereService.getPaymentStatus(order.getId(), customer);
        assertFalse(statusDto.isPaid());
        assertEquals("CANCELLED", statusDto.paymentStatus());
        assertEquals(Order.Status.PENDING.name(), statusDto.orderStatus());
    }

    @Test
    @DisplayName("TEST 2: Customer -> Card payment -> failed payment")
    void test02_FailedPaymentWorkflow() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        String orderIdStr = String.format("ORD-%04d", order.getId());
        String paymentId = "PAYHERE-FAIL-" + System.currentTimeMillis();
        String formattedAmount = String.format(Locale.US, "%.2f", invoice.getTotal().setScale(2, RoundingMode.HALF_UP));
        String statusCode = "-2"; // Failed
        String currency = "LKR";

        String secretHash = PayHereService.md5(payHereConfig.getMerchantSecret()).toUpperCase(Locale.ROOT);
        String rawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + currency + statusCode + secretHash;
        String validMd5sig = PayHereService.md5(rawSig).toUpperCase(Locale.ROOT);

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", orderIdStr);
        payload.put("payment_id", paymentId);
        payload.put("payhere_amount", formattedAmount);
        payload.put("payhere_currency", currency);
        payload.put("status_code", statusCode);
        payload.put("md5sig", validMd5sig);
        payload.put("status_message", "Card declined by issuing bank");
        payload.put("method", "VISA");

        ResponseEntity<String> response = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.OK, response.getStatusCode());

        PaymentStatusResponseDto statusDto = payHereService.getPaymentStatus(order.getId(), customer);
        assertFalse(statusDto.isPaid());
        assertEquals("FAILED", statusDto.paymentStatus());
        assertEquals(Order.Status.PENDING.name(), statusDto.orderStatus());
    }

    @Test
    @DisplayName("TEST 5: Customer tries to pay another customer's order")
    void test05_CustomerCannotPayAnotherCustomerOrder() {
        Role custRole = roleRepository.findByName(Role.RoleName.CUSTOMER).orElseThrow();
        User attacker = userRepository.save(User.builder()
                .username("attacker_" + System.currentTimeMillis())
                .email("attacker_" + System.currentTimeMillis() + "@fake.lk")
                .fullName("Malicious User")
                .password(passwordEncoder.encode("Password@123"))
                .role(custRole)
                .active(true)
                .build());

        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        ValidationException ex = assertThrows(ValidationException.class, () ->
                payHereService.preparePaymentParams(order, invoice, attacker, "http://localhost:8080"));
        assertTrue(ex.getMessage().contains("Access denied"), "Customer cannot pay another customer's order");

        ValidationException exStatus = assertThrows(ValidationException.class, () ->
                payHereService.getPaymentStatus(order.getId(), attacker));
        assertTrue(exStatus.getMessage().contains("Access denied"));
    }

    @Test
    @DisplayName("TEST 6: Customer attempts to manipulate the payment amount")
    void test06_CustomerCannotManipulatePaymentAmount() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 2));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        // 1. Backend prepares amount strictly from DB (150 * 2 = 300.00)
        PayHerePaymentParamsDto params = payHereService.preparePaymentParams(order, invoice, customer, "http://localhost:8080");
        assertEquals("300.00", params.formattedAmount());

        // 2. If an attacker tampers with the payment amount in notification (e.g. paying 10.00 instead of 300.00)
        String orderIdStr = String.format("ORD-%04d", order.getId());
        String fakeAmount = "10.00";
        String statusCode = "2";
        String currency = "LKR";

        String secretHash = PayHereService.md5(payHereConfig.getMerchantSecret()).toUpperCase(Locale.ROOT);
        String rawSig = payHereConfig.getMerchantId() + orderIdStr + fakeAmount + currency + statusCode + secretHash;
        String fakeMd5sig = PayHereService.md5(rawSig).toUpperCase(Locale.ROOT);

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", orderIdStr);
        payload.put("payment_id", "TAMPERED-TX-001");
        payload.put("payhere_amount", fakeAmount);
        payload.put("payhere_currency", currency);
        payload.put("status_code", statusCode);
        payload.put("md5sig", fakeMd5sig);

        ResponseEntity<String> response = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertTrue(response.getBody().contains("Amount mismatch"), "Manipulated amount must be rejected");

        // Order remains unpaid
        Order unpaidOrder = orderRepository.findById(order.getId()).orElseThrow();
        assertNotEquals(Order.Status.CONFIRMED, unpaidOrder.getStatus());
    }

    @Test
    @DisplayName("TEST 7: Cash on Pick-up workflow")
    void test07_CashOnPickupWorkflow() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CASH, null));

        var cashPaymentResponse = purchaseService.processCashPayment(customer, orderResult.orderId());

        assertNotNull(cashPaymentResponse);
        assertEquals("CASH", cashPaymentResponse.paymentMethod());
        assertEquals("PENDING", cashPaymentResponse.status(), "Cash on pickup payment must be PENDING until counter collection");

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        assertEquals(Order.Status.PROCESSING, order.getStatus(), "Order must be in PROCESSING while packed for counter pickup");

        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();
        assertEquals(Invoice.Status.ISSUED, invoice.getStatus(), "Invoice must be ISSUED awaiting counter cash collection");
    }

    @Test
    @DisplayName("TEST 8: Successful payment followed by customer order history check")
    void test08_SuccessfulPaymentFollowedByOrderHistoryCheck() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        String orderIdStr = String.format("ORD-%04d", order.getId());
        String formattedAmount = String.format(Locale.US, "%.2f", invoice.getTotal().setScale(2, RoundingMode.HALF_UP));
        String secretHash = PayHereService.md5(payHereConfig.getMerchantSecret()).toUpperCase(Locale.ROOT);
        String rawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + "LKR" + "2" + secretHash;
        String validMd5sig = PayHereService.md5(rawSig).toUpperCase(Locale.ROOT);

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", orderIdStr);
        payload.put("payment_id", "HIST-TX-101");
        payload.put("payhere_amount", formattedAmount);
        payload.put("payhere_currency", "LKR");
        payload.put("status_code", "2");
        payload.put("md5sig", validMd5sig);

        notificationController.handlePayHereFormNotification(payload);

        // Check customer order history
        var customerOrders = orderRepository.findByCustomerOrderByCreatedAtDesc(customer);
        assertTrue(customerOrders.stream().anyMatch(o -> o.getId().equals(order.getId()) && o.getStatus() == Order.Status.CONFIRMED));
    }

    @Test
    @DisplayName("TEST 9: Successful payment followed by admin Order Ledger check")
    void test09_SuccessfulPaymentFollowedByAdminOrderLedgerCheck() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        String orderIdStr = String.format("ORD-%04d", order.getId());
        String formattedAmount = String.format(Locale.US, "%.2f", invoice.getTotal().setScale(2, RoundingMode.HALF_UP));
        String secretHash = PayHereService.md5(payHereConfig.getMerchantSecret()).toUpperCase(Locale.ROOT);
        String rawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + "LKR" + "2" + secretHash;
        String validMd5sig = PayHereService.md5(rawSig).toUpperCase(Locale.ROOT);

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", orderIdStr);
        payload.put("payment_id", "LEDGER-TX-202");
        payload.put("payhere_amount", formattedAmount);
        payload.put("payhere_currency", "LKR");
        payload.put("status_code", "2");
        payload.put("md5sig", validMd5sig);

        notificationController.handlePayHereFormNotification(payload);

        // Staff / Admin order ledger query
        var ledgerOrders = orderService.searchStaff(null, null, null, null, null);
        Order ledgerOrder = ledgerOrders.stream().filter(o -> o.getId().equals(order.getId())).findFirst().orElseThrow();
        assertEquals(Order.Status.CONFIRMED, ledgerOrder.getStatus());
    }

    @Test
    @DisplayName("TEST 10: Successful payment followed by inventory check")
    void test10_SuccessfulPaymentFollowedByInventoryCheck() {
        int initialStock = medicine.getStockQuantity();

        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 2));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Medicine medAfterReserve = medicineRepository.findById(medicine.getId()).orElseThrow();
        assertEquals(initialStock - 2, medAfterReserve.getStockQuantity(), "Stock is reserved on checkout");

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        String orderIdStr = String.format("ORD-%04d", order.getId());
        String formattedAmount = String.format(Locale.US, "%.2f", invoice.getTotal().setScale(2, RoundingMode.HALF_UP));
        String secretHash = PayHereService.md5(payHereConfig.getMerchantSecret()).toUpperCase(Locale.ROOT);
        String rawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + "LKR" + "2" + secretHash;
        String validMd5sig = PayHereService.md5(rawSig).toUpperCase(Locale.ROOT);

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", orderIdStr);
        payload.put("payment_id", "INV-TX-303");
        payload.put("payhere_amount", formattedAmount);
        payload.put("payhere_currency", "LKR");
        payload.put("status_code", "2");
        payload.put("md5sig", validMd5sig);

        notificationController.handlePayHereFormNotification(payload);

        Medicine medAfterPay = medicineRepository.findById(medicine.getId()).orElseThrow();
        assertEquals(initialStock - 2, medAfterPay.getStockQuantity(), "Stock must not be double-deducted after payment confirmation");
    }

    @Test
    @DisplayName("FIX 1: Invalid or missing merchant_id is rejected with HTTP 400 BAD REQUEST")
    void testInvalidMerchantIdRejected() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));
        Invoice invoice = invoiceRepository.findByOrderId(orderResult.orderId()).orElseThrow();

        String orderIdStr = String.format("ORD-%04d", orderResult.orderId());
        String formattedAmount = String.format(Locale.US, "%.2f", invoice.getTotal().setScale(2, RoundingMode.HALF_UP));

        // 1. Wrong merchant ID
        Map<String, String> payloadWrong = new HashMap<>();
        payloadWrong.put("merchant_id", "999999_UNAUTHORIZED_MERCHANT");
        payloadWrong.put("order_id", orderIdStr);
        payloadWrong.put("payment_id", "WRONG-MERCHANT-TX");
        payloadWrong.put("payhere_amount", formattedAmount);
        payloadWrong.put("payhere_currency", "LKR");
        payloadWrong.put("status_code", "2");
        payloadWrong.put("md5sig", "DUMMY_CHECKSUM");

        ResponseEntity<String> responseWrong = notificationController.handlePayHereFormNotification(payloadWrong);
        assertEquals(HttpStatus.BAD_REQUEST, responseWrong.getStatusCode());
        assertTrue(responseWrong.getBody().contains("Invalid merchant ID"));

        // 2. Missing/Empty merchant ID
        Map<String, String> payloadMissing = new HashMap<>();
        payloadMissing.put("merchant_id", "");
        payloadMissing.put("order_id", orderIdStr);
        payloadMissing.put("payment_id", "MISSING-MERCHANT-TX");
        payloadMissing.put("payhere_amount", formattedAmount);
        payloadMissing.put("payhere_currency", "LKR");
        payloadMissing.put("status_code", "2");
        payloadMissing.put("md5sig", "DUMMY_CHECKSUM");

        ResponseEntity<String> responseMissing = notificationController.handlePayHereFormNotification(payloadMissing);
        assertEquals(HttpStatus.BAD_REQUEST, responseMissing.getStatusCode());
        assertTrue(responseMissing.getBody().contains("Invalid merchant ID"));
    }

    @Test
    @DisplayName("FIX 2: Duplicate successful payment_id does not create duplicate payment or receipt records")
    void testDuplicateSuccessfulPaymentIdIdempotency() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        String orderIdStr = String.format("ORD-%04d", order.getId());
        String paymentId = "PAYHERE-DUP-SUCCESS-" + System.currentTimeMillis();
        String formattedAmount = String.format(Locale.US, "%.2f", invoice.getTotal().setScale(2, RoundingMode.HALF_UP));
        String statusCode = "2";
        String currency = "LKR";

        String secretHash = PayHereService.md5(payHereConfig.getMerchantSecret()).toUpperCase(Locale.ROOT);
        String rawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + currency + statusCode + secretHash;
        String validMd5sig = PayHereService.md5(rawSig).toUpperCase(Locale.ROOT);

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", orderIdStr);
        payload.put("payment_id", paymentId);
        payload.put("payhere_amount", formattedAmount);
        payload.put("payhere_currency", currency);
        payload.put("status_code", statusCode);
        payload.put("md5sig", validMd5sig);
        payload.put("status_message", "Payment Approved");
        payload.put("method", "VISA");
        payload.put("card_no", "************4242");

        // 1st callback
        ResponseEntity<String> firstResponse = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.OK, firstResponse.getStatusCode());
        assertEquals("OK", firstResponse.getBody());

        List<Payment> paymentsAfterFirst = paymentRepository.findByInvoiceId(invoice.getId());
        assertEquals(1, paymentsAfterFirst.size());
        assertEquals(Payment.Status.PAID, paymentsAfterFirst.get(0).getStatus());
        assertEquals(paymentId, paymentsAfterFirst.get(0).getTransactionReference());

        int receiptsAfterFirst = receiptRepository.findAll().size();
        int salesAfterFirst = salesTransactionRepository.findAll().size();

        // 2nd callback (duplicate)
        ResponseEntity<String> secondResponse = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.OK, secondResponse.getStatusCode());
        assertEquals("OK", secondResponse.getBody());

        // Assert no duplicate Payment, Receipt, or SalesTransaction
        List<Payment> paymentsAfterSecond = paymentRepository.findByInvoiceId(invoice.getId());
        assertEquals(1, paymentsAfterSecond.size(), "Must not create a duplicate Payment row");
        assertEquals(receiptsAfterFirst, receiptRepository.findAll().size(), "Must not create duplicate Receipts");
        assertEquals(salesAfterFirst, salesTransactionRepository.findAll().size(), "Must not create duplicate SalesTransactions");
    }

    @Test
    @DisplayName("FIX 3a: Duplicate pending notification does not create duplicate payment rows")
    void testDuplicatePendingNotificationIdempotency() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        String orderIdStr = String.format("ORD-%04d", order.getId());
        String paymentId = "PAYHERE-DUP-PENDING-" + System.currentTimeMillis();
        String formattedAmount = String.format(Locale.US, "%.2f", invoice.getTotal().setScale(2, RoundingMode.HALF_UP));
        String statusCode = "0"; // Pending
        String currency = "LKR";

        String secretHash = PayHereService.md5(payHereConfig.getMerchantSecret()).toUpperCase(Locale.ROOT);
        String rawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + currency + statusCode + secretHash;
        String validMd5sig = PayHereService.md5(rawSig).toUpperCase(Locale.ROOT);

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", orderIdStr);
        payload.put("payment_id", paymentId);
        payload.put("payhere_amount", formattedAmount);
        payload.put("payhere_currency", currency);
        payload.put("status_code", statusCode);
        payload.put("md5sig", validMd5sig);
        payload.put("status_message", "Transaction pending gateway processing");
        payload.put("method", "VISA");
        payload.put("card_no", "************1111");

        // 1st Pending callback
        ResponseEntity<String> firstResp = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.OK, firstResp.getStatusCode());

        List<Payment> paymentsAfterFirst = paymentRepository.findByInvoiceId(invoice.getId());
        assertEquals(1, paymentsAfterFirst.size());
        assertEquals(Payment.Status.PENDING, paymentsAfterFirst.get(0).getStatus());

        // 2nd Pending callback (duplicate)
        ResponseEntity<String> secondResp = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.OK, secondResp.getStatusCode());

        List<Payment> paymentsAfterSecond = paymentRepository.findByInvoiceId(invoice.getId());
        assertEquals(1, paymentsAfterSecond.size(), "Duplicate pending callback must not insert a second Payment record");
        assertEquals(Payment.Status.PENDING, paymentsAfterSecond.get(0).getStatus());
    }

    @Test
    @DisplayName("FIX 3b: Duplicate cancelled / failed notification does not duplicate rows and does not downgrade paid orders")
    void testDuplicateCancelledAndFailedNotificationIdempotency() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        String orderIdStr = String.format("ORD-%04d", order.getId());
        String paymentId = "PAYHERE-DUP-CANCEL-" + System.currentTimeMillis();
        String formattedAmount = String.format(Locale.US, "%.2f", invoice.getTotal().setScale(2, RoundingMode.HALF_UP));
        String statusCode = "-1"; // Cancelled
        String currency = "LKR";

        String secretHash = PayHereService.md5(payHereConfig.getMerchantSecret()).toUpperCase(Locale.ROOT);
        String rawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + currency + statusCode + secretHash;
        String validMd5sig = PayHereService.md5(rawSig).toUpperCase(Locale.ROOT);

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", orderIdStr);
        payload.put("payment_id", paymentId);
        payload.put("payhere_amount", formattedAmount);
        payload.put("payhere_currency", currency);
        payload.put("status_code", statusCode);
        payload.put("md5sig", validMd5sig);
        payload.put("status_message", "Transaction cancelled by user");
        payload.put("method", "MASTER");

        // 1st callback
        ResponseEntity<String> firstResp = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.OK, firstResp.getStatusCode());
        List<Payment> paymentsAfterFirst = paymentRepository.findByInvoiceId(invoice.getId());
        assertEquals(1, paymentsAfterFirst.size());
        assertEquals(Payment.Status.CANCELLED, paymentsAfterFirst.get(0).getStatus());

        // 2nd callback (duplicate)
        ResponseEntity<String> secondResp = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.OK, secondResp.getStatusCode());
        List<Payment> paymentsAfterSecond = paymentRepository.findByInvoiceId(invoice.getId());
        assertEquals(1, paymentsAfterSecond.size(), "Duplicate cancelled callback must not insert a second Payment record");

        // Now simulate user retry paying and successfully paying this order
        String successPaymentId = "PAYHERE-RETRY-SUCCESS-" + System.currentTimeMillis();
        String successRawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + currency + "2" + secretHash;
        String successMd5sig = PayHereService.md5(successRawSig).toUpperCase(Locale.ROOT);

        Map<String, String> successPayload = new HashMap<>();
        successPayload.put("merchant_id", payHereConfig.getMerchantId());
        successPayload.put("order_id", orderIdStr);
        successPayload.put("payment_id", successPaymentId);
        successPayload.put("payhere_amount", formattedAmount);
        successPayload.put("payhere_currency", currency);
        successPayload.put("status_code", "2");
        successPayload.put("md5sig", successMd5sig);
        successPayload.put("method", "MASTER");
        successPayload.put("card_no", "************9988");

        ResponseEntity<String> successResp = notificationController.handlePayHereFormNotification(successPayload);
        assertEquals(HttpStatus.OK, successResp.getStatusCode());

        Order confirmedOrder = orderRepository.findById(order.getId()).orElseThrow();
        assertEquals(Order.Status.CONFIRMED, confirmedOrder.getStatus());
        Invoice paidInvoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();
        assertEquals(Invoice.Status.PAID, paidInvoice.getStatus());

        // Now test that a subsequent out-of-order/duplicate failed callback (-2) CANNOT downgrade this paid order
        String failRawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + currency + "-2" + secretHash;
        String failMd5sig = PayHereService.md5(failRawSig).toUpperCase(Locale.ROOT);

        Map<String, String> lateFailPayload = new HashMap<>();
        lateFailPayload.put("merchant_id", payHereConfig.getMerchantId());
        lateFailPayload.put("order_id", orderIdStr);
        lateFailPayload.put("payment_id", "LATE-FAIL-TX");
        lateFailPayload.put("payhere_amount", formattedAmount);
        lateFailPayload.put("payhere_currency", currency);
        lateFailPayload.put("status_code", "-2");
        lateFailPayload.put("md5sig", failMd5sig);

        ResponseEntity<String> lateFailResp = notificationController.handlePayHereFormNotification(lateFailPayload);
        assertEquals(HttpStatus.OK, lateFailResp.getStatusCode());

        // Verify order and invoice are still CONFIRMED and PAID
        Order afterLateFailOrder = orderRepository.findById(order.getId()).orElseThrow();
        assertEquals(Order.Status.CONFIRMED, afterLateFailOrder.getStatus(), "Paid order must never be downgraded by a later failed callback");
        Invoice afterLateFailInvoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();
        assertEquals(Invoice.Status.PAID, afterLateFailInvoice.getStatus(), "Paid invoice must never be downgraded by a later failed callback");
    }

    @Test
    @DisplayName("FIX: Successful payment still works normally across the entire end-to-end workflow")
    void testSuccessfulPaymentStillWorksNormally() {
        int initialStock = medicine.getStockQuantity();

        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 2));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));

        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        assertEquals(Order.Status.PENDING, order.getStatus());
        assertEquals(Invoice.Status.ISSUED, invoice.getStatus());

        String orderIdStr = String.format("ORD-%04d", order.getId());
        String paymentId = "PAYHERE-E2E-NORM-" + System.currentTimeMillis();
        String formattedAmount = String.format(Locale.US, "%.2f", invoice.getTotal().setScale(2, RoundingMode.HALF_UP));
        String statusCode = "2";
        String currency = "LKR";

        String secretHash = PayHereService.md5(payHereConfig.getMerchantSecret()).toUpperCase(Locale.ROOT);
        String rawSig = payHereConfig.getMerchantId() + orderIdStr + formattedAmount + currency + statusCode + secretHash;
        String validMd5sig = PayHereService.md5(rawSig).toUpperCase(Locale.ROOT);

        Map<String, String> payload = new HashMap<>();
        payload.put("merchant_id", payHereConfig.getMerchantId());
        payload.put("order_id", orderIdStr);
        payload.put("payment_id", paymentId);
        payload.put("payhere_amount", formattedAmount);
        payload.put("payhere_currency", currency);
        payload.put("status_code", statusCode);
        payload.put("md5sig", validMd5sig);
        payload.put("status_message", "Successfully paid");
        payload.put("method", "VISA");
        payload.put("card_no", "************5544");

        ResponseEntity<String> response = notificationController.handlePayHereFormNotification(payload);
        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals("OK", response.getBody());

        // 1. Order status CONFIRMED
        Order confirmedOrder = orderRepository.findById(order.getId()).orElseThrow();
        assertEquals(Order.Status.CONFIRMED, confirmedOrder.getStatus());

        // 2. Invoice status PAID
        Invoice paidInvoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();
        assertEquals(Invoice.Status.PAID, paidInvoice.getStatus());
        assertEquals(invoice.getTotal(), paidInvoice.getAmountPaid());

        // 3. Payment record PAID with card details
        Payment payment = paymentRepository.findByInvoiceId(invoice.getId()).stream()
                .filter(p -> p.getTransactionReference().equals(paymentId))
                .findFirst()
                .orElseThrow();
        assertEquals(Payment.Status.PAID, payment.getStatus());
        assertEquals("5544", payment.getCardLast4());
        assertEquals("VISA", payment.getCardBrand());

        // 4. Receipt generated
        Receipt receipt = receiptRepository.findByOrderId(order.getId()).orElseThrow();
        assertEquals(invoice.getTotal(), receipt.getAmount());
        assertEquals("5544", receipt.getCardLast4());

        // 5. Stock not double deducted
        Medicine currentMed = medicineRepository.findById(medicine.getId()).orElseThrow();
        assertEquals(initialStock - 2, currentMed.getStockQuantity());
    }

    @Test
    @DisplayName("PayHere notify_url defaults to localhost fallback and adopts configured public URL")
    void testNotifyUrlConfigurationAndPublicOverride() {
        purchaseService.addItem(customer, new CartItemRequest(medicine.getId(), 1));
        var orderResult = purchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));
        Order order = orderRepository.findById(orderResult.orderId()).orElseThrow();
        Invoice invoice = invoiceRepository.findByOrderId(order.getId()).orElseThrow();

        String originalNotifyUrl = payHereConfig.getNotifyUrl();
        try {
            // 1. Default fallback is http://localhost:8080/api/payment/payhere/notify
            PayHerePaymentParamsDto defaultParams = payHereService.preparePaymentParams(order, invoice, customer, "http://localhost:8080");
            assertEquals("http://localhost:8080/api/payment/payhere/notify", defaultParams.notifyUrl());

            // 2. Production/public domain override
            payHereConfig.setNotifyUrl("https://PUBLIC-DOMAIN/api/payment/payhere/notify");
            PayHerePaymentParamsDto publicParams = payHereService.preparePaymentParams(order, invoice, customer, "http://localhost:8080");
            assertEquals("https://PUBLIC-DOMAIN/api/payment/payhere/notify", publicParams.notifyUrl());
        } finally {
            payHereConfig.setNotifyUrl(originalNotifyUrl);
        }
    }
}


