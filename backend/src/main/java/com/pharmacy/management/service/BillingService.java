package com.pharmacy.management.service;

import com.pharmacy.management.dto.*;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.exception.ResourceNotFoundException;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class BillingService {
    private static final BigDecimal DEFAULT_TAX_RATE = new BigDecimal("0.05");

    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final OrderService orderService;
    private final SalesTransactionRepository salesTransactionRepository;
    private final ReceiptRepository receiptRepository;
    private final InventoryService inventoryService;
    private final MedicineRepository medicineRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final ActivityLogService activityLogService;

    public List<Invoice> list() {
        return invoiceRepository.findAllByOrderByCreatedAtDesc();
    }

    public Invoice get(Long id) {
        return invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found: " + id));
    }

    @Transactional
    public Invoice generate(Long orderId, BigDecimal discount, BigDecimal taxRate) {
        return generate(orderId, discount, "AMOUNT", taxRate, null);
    }

    @Transactional
    public Invoice generate(Long orderId, BigDecimal discount, BigDecimal taxRate, User cashier) {
        return generate(orderId, discount, "AMOUNT", taxRate, cashier);
    }

    @Transactional
    public Invoice generate(Long orderId, BigDecimal discount, String discountType, BigDecimal taxRate, User cashier) {
        invoiceRepository.findByOrderId(orderId).ifPresent(existing -> {
            throw new ValidationException("An invoice already exists for order #" + orderId);
        });
        Order order = orderService.get(orderId);
        if (order.getStatus() != Order.Status.DISPENSED) {
            throw new ValidationException("Only dispensed orders can be invoiced.");
        }
        BigDecimal rate = taxRate == null ? DEFAULT_TAX_RATE : taxRate.max(BigDecimal.ZERO);
        BigDecimal subtotal = order.getItems().stream()
                .map(item -> item.getMedicine().getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        boolean isPercentage = "PERCENTAGE".equalsIgnoreCase(discountType) || "%".equals(discountType);
        BigDecimal discountVal = discount == null ? BigDecimal.ZERO : discount.max(BigDecimal.ZERO);
        BigDecimal safeDiscount;
        if (isPercentage) {
            safeDiscount = subtotal.multiply(discountVal)
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        } else {
            safeDiscount = discountVal.setScale(2, RoundingMode.HALF_UP);
        }

        if (safeDiscount.compareTo(subtotal) > 0) {
            throw new ValidationException("Discount cannot exceed the subtotal.");
        }
        BigDecimal taxable = subtotal.subtract(safeDiscount);
        BigDecimal tax = taxable.multiply(rate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = taxable.add(tax).setScale(2, RoundingMode.HALF_UP);
        String lineSummary = order.getItems().stream()
                .map(item -> item.getMedicine().getName() + " x" + item.getQuantity() + " @ " + item.getMedicine().getUnitPrice())
                .reduce((left, right) -> left + "; " + right).orElse("");
        Invoice invoice = Invoice.builder()
                .order(order)
                .customer(order.getCustomer())
                .createdBy(cashier)
                .subtotal(subtotal)
                .discount(safeDiscount.setScale(2, RoundingMode.HALF_UP))
                .tax(tax)
                .total(total)
                .lineSummary(lineSummary)
                .build();
        Invoice saved = invoiceRepository.save(invoice);
        saved.setInvoiceNumber(String.format("INV-%d-%06d", java.time.LocalDate.now().getYear(), saved.getId()));
        return invoiceRepository.save(saved);
    }

    @Transactional
    public Invoice createBill(CreateBillRequest request, User cashier) {
        if (cashier == null) {
            throw new ValidationException("An authenticated Cashier or Admin is required to create a bill.");
        }
        if (cashier.getRole() == null ||
                (cashier.getRole().getName() != Role.RoleName.CASHIER && cashier.getRole().getName() != Role.RoleName.ADMIN)) {
            throw new ValidationException("Only users with CASHIER or ADMIN roles are authorized to create bills.");
        }
        if (request == null || request.items() == null || request.items().isEmpty()) {
            throw new ValidationException("At least one medication item is required to create a bill.");
        }
        if (request.paymentMethod() == Payment.Method.PAYPAL) {
            throw new ValidationException("PayPal is not a supported payment method.");
        }

        // 1. Resolve Customer
        User customer;
        if (request.customerId() != null && request.customerId() > 0) {
            customer = userRepository.findById(request.customerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + request.customerId()));
        } else {
            customer = userRepository.findByUsername("walkin")
                    .orElseGet(() -> {
                        Role customerRole = roleRepository.findByName(Role.RoleName.CUSTOMER)
                                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.CUSTOMER)));
                        return userRepository.save(User.builder()
                                .username("walkin")
                                .fullName("Walk-in Customer")
                                .email("walkin@pharmacy.local")
                                .phone("0000000000")
                                .password("Walkin@123")
                                .role(customerRole)
                                .active(true)
                                .build());
                    });
        }

        // 2. Build Order and process item stock deductions
        Order order = Order.builder()
                .customer(customer)
                .status(Order.Status.DISPENSED)
                .dispensedAt(LocalDateTime.now())
                .stockReserved(true)
                .notes(request.customerNotes() != null && !request.customerNotes().isBlank()
                        ? request.customerNotes() : "Counter POS Sale")
                .build();

        BigDecimal subtotal = BigDecimal.ZERO;
        StringBuilder lineSummary = new StringBuilder();

        for (CreateBillItemRequest itemReq : request.items()) {
            if (itemReq.quantity() == null || itemReq.quantity() <= 0) {
                throw new ValidationException("Quantity must be greater than zero.");
            }
            Medicine medicine = medicineRepository.findByIdForUpdate(itemReq.medicineId())
                    .orElseThrow(() -> new ResourceNotFoundException("Medicine not found: " + itemReq.medicineId()));

            if (!medicine.isActive()) {
                throw new ValidationException("Medicine is inactive: " + medicine.getName());
            }
            if (medicine.getExpiryDate() != null && medicine.getExpiryDate().isBefore(java.time.LocalDate.now())) {
                throw new ValidationException("Expired medicine cannot be sold: " + medicine.getName());
            }
            if (medicine.getStockQuantity() < itemReq.quantity()) {
                throw new ValidationException("Insufficient stock for " + medicine.getName()
                        + ". Available: " + medicine.getStockQuantity() + ", requested: " + itemReq.quantity());
            }

            // Deduct stock FIFO from batches and record inventory transaction
            inventoryService.deductStock(medicine.getId(), itemReq.quantity(), cashier, "Counter POS Bill");

            OrderItem orderItem = OrderItem.builder()
                    .order(order)
                    .medicine(medicine)
                    .medicineName(medicine.getName())
                    .quantity(itemReq.quantity())
                    .unitPrice(medicine.getUnitPrice())
                    .subtotal(medicine.getUnitPrice().multiply(BigDecimal.valueOf(itemReq.quantity())))
                    .build();
            order.addItem(orderItem);

            BigDecimal line = medicine.getUnitPrice().multiply(BigDecimal.valueOf(itemReq.quantity()));
            subtotal = subtotal.add(line);

            if (lineSummary.length() > 0) lineSummary.append("; ");
            lineSummary.append(medicine.getName()).append(" x").append(itemReq.quantity()).append(" @ ").append(medicine.getUnitPrice());
        }

        subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);
        Order savedOrder = orderRepository.save(order);

        // 3. Compute discount, tax, and total
        boolean isPercentage = "PERCENTAGE".equalsIgnoreCase(request.discountType()) || "%".equals(request.discountType());
        BigDecimal discountVal = request.discount() == null ? BigDecimal.ZERO : request.discount().max(BigDecimal.ZERO);
        BigDecimal safeDiscount;
        if (isPercentage) {
            safeDiscount = subtotal.multiply(discountVal)
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        } else {
            safeDiscount = discountVal.setScale(2, RoundingMode.HALF_UP);
        }
        if (safeDiscount.compareTo(subtotal) > 0) {
            throw new ValidationException("Discount cannot exceed the subtotal.");
        }
        BigDecimal rate = request.taxRate() == null ? DEFAULT_TAX_RATE : request.taxRate().max(BigDecimal.ZERO);
        BigDecimal taxable = subtotal.subtract(safeDiscount);
        BigDecimal tax = taxable.multiply(rate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = taxable.add(tax).setScale(2, RoundingMode.HALF_UP);

        Invoice invoice = Invoice.builder()
                .order(savedOrder)
                .customer(customer)
                .createdBy(cashier)
                .subtotal(subtotal)
                .discount(safeDiscount.setScale(2, RoundingMode.HALF_UP))
                .tax(tax)
                .total(total)
                .lineSummary(lineSummary.toString())
                .status(Invoice.Status.ISSUED)
                .build();

        Invoice savedInvoice = invoiceRepository.save(invoice);
        savedInvoice.setInvoiceNumber(String.format("INV-%d-%06d", java.time.LocalDate.now().getYear(), savedInvoice.getId()));
        savedInvoice = invoiceRepository.save(savedInvoice);

        // 4. Record payment if payment details were provided
        if (request.paymentMethod() != null && request.amountPaid() != null && request.amountPaid().signum() > 0) {
            BigDecimal payAmount = request.amountPaid().min(total).setScale(2, RoundingMode.HALF_UP);
            String ref = request.paymentReference() != null && !request.paymentReference().isBlank()
                    ? request.paymentReference().trim()
                    : "POS-" + request.paymentMethod().name();
            String txRef = (request.paymentReference() != null && !request.paymentReference().isBlank())
                    ? request.paymentReference().trim()
                    : "TXN-" + System.currentTimeMillis();

            Payment payment = Payment.builder()
                    .invoice(savedInvoice)
                    .customer(customer)
                    .amount(payAmount)
                    .method(request.paymentMethod())
                    .status(Payment.Status.PAID)
                    .reference(ref)
                    .transactionReference(txRef)
                    .recordedBy(cashier)
                    .build();
            paymentRepository.save(payment);

            savedInvoice.setAmountPaid(payAmount);
            savedInvoice.setStatus(payAmount.compareTo(total) >= 0 ? Invoice.Status.PAID : Invoice.Status.PARTIALLY_PAID);
            savedInvoice.getPayments().add(payment);
            savedInvoice = invoiceRepository.save(savedInvoice);

            if (salesTransactionRepository != null) {
                User txCashier = resolveCashier(cashier);
                salesTransactionRepository.save(SalesTransaction.builder()
                        .invoice(savedInvoice)
                        .customer(customer)
                        .amount(payAmount)
                        .paymentMethod(request.paymentMethod())
                        .paymentStatus(savedInvoice.getStatus())
                        .cashier(txCashier)
                        .build());
            }

            if (receiptRepository != null) {
                String receiptNumber = String.format("REC-%04d", savedOrder.getId());
                receiptRepository.save(Receipt.builder()
                        .receiptNumber(receiptNumber)
                        .order(savedOrder)
                        .invoice(savedInvoice)
                        .payment(payment)
                        .customer(customer)
                        .transactionReference(payment.getTransactionReference())
                        .amount(payAmount)
                        .paymentMethod(payment.getMethod())
                        .paymentStatus(payment.getStatus())
                        .build());
            }
        }

        // 5. Activity log
        if (activityLogService != null) {
            activityLogService.log(cashier, "BILL_CREATED",
                    "Created bill #" + savedInvoice.getInvoiceNumber() + " for customer " + customer.getFullName() +
                            " (Total: $" + savedInvoice.getTotal() + ", Status: " + savedInvoice.getStatus() + ")");
        }

        return savedInvoice;
    }

    @Transactional
    public Invoice recordPayment(Long invoiceId, PaymentRequest request) {
        throw new ValidationException("An authenticated Cashier or Admin is required to record payment.");
    }

    @Transactional
    public Invoice recordPayment(Long invoiceId, PaymentRequest request, User cashier) {
        if (cashier == null) {
            throw new ValidationException("An authenticated Cashier or Admin is required to record payment.");
        }
        if (cashier.getRole() == null ||
                (cashier.getRole().getName() != Role.RoleName.CASHIER && cashier.getRole().getName() != Role.RoleName.ADMIN)) {
            throw new ValidationException("Only users with CASHIER or ADMIN roles are authorized to process payments.");
        }

        if (request == null || request.method() == Payment.Method.PAYPAL) {
            throw new ValidationException("PayPal is not a supported payment method.");
        }

        Invoice invoice = get(invoiceId);
        if (invoice.getStatus() == Invoice.Status.VOID || invoice.getStatus() == Invoice.Status.PAID) {
            throw new ValidationException("This invoice cannot accept another payment.");
        }
        BigDecimal currentPaid = invoice.getAmountPaid() != null ? invoice.getAmountPaid() : BigDecimal.ZERO;
        BigDecimal remaining = invoice.getTotal().subtract(currentPaid);
        if (request.amount().compareTo(remaining) > 0) {
            throw new ValidationException("Payment exceeds the remaining balance of " + remaining + ".");
        }
        if (request.amount().signum() <= 0) {
            throw new ValidationException("Payment amount must be greater than zero.");
        }
        String txRef = (request.reference() != null && !request.reference().isBlank())
                ? request.reference().trim()
                : "TXN-" + System.currentTimeMillis();

        Payment pendingPayment = invoice.getPayments() != null
                ? invoice.getPayments().stream().filter(p -> p.getStatus() == Payment.Status.PENDING).findFirst().orElse(null)
                : null;
        Payment payment;
        if (pendingPayment != null && request.amount().compareTo(remaining) == 0) {
            pendingPayment.setAmount(request.amount().setScale(2, RoundingMode.HALF_UP));
            pendingPayment.setMethod(request.method());
            pendingPayment.setStatus(Payment.Status.PAID);
            pendingPayment.setReference(request.reference());
            pendingPayment.setTransactionReference(txRef);
            pendingPayment.setRecordedBy(cashier);
            pendingPayment.setPaidAt(LocalDateTime.now());
            Payment savedPayment = paymentRepository.save(pendingPayment);
            payment = savedPayment != null ? savedPayment : pendingPayment;
        } else {
            payment = Payment.builder()
                    .invoice(invoice)
                    .customer(invoice.getCustomer())
                    .amount(request.amount().setScale(2, RoundingMode.HALF_UP))
                    .method(request.method())
                    .status(Payment.Status.PAID)
                    .reference(request.reference())
                    .transactionReference(txRef)
                    .recordedBy(cashier)
                    .build();
            Payment savedPayment = paymentRepository.save(payment);
            if (savedPayment != null) {
                payment = savedPayment;
            }
            invoice.getPayments().add(payment);
        }
        invoice.setAmountPaid(currentPaid.add(payment.getAmount()).setScale(2, RoundingMode.HALF_UP));
        invoice.setStatus(invoice.getAmountPaid().compareTo(invoice.getTotal()) >= 0
                ? Invoice.Status.PAID : Invoice.Status.PARTIALLY_PAID);
        Invoice saved = invoiceRepository.save(invoice);
        if (saved.getStatus() == Invoice.Status.PAID) {
            if (saved.getOrder() != null) {
                Order order = saved.getOrder();
                if (order.getStatus() == Order.Status.PENDING || order.getStatus() == Order.Status.READY || order.getStatus() == Order.Status.PROCESSING) {
                    order.setStatus(Order.Status.CONFIRMED);
                    orderRepository.save(order);
                }
            }
            if (salesTransactionRepository != null) {
                User txCashier = resolveCashier(cashier);
                final Payment settledPayment = payment;
                salesTransactionRepository.findByInvoiceId(saved.getId()).ifPresentOrElse(
                        st -> {
                            st.setAmount(saved.getAmountPaid());
                            st.setPaymentStatus(saved.getStatus());
                            st.setPaymentMethod(settledPayment.getMethod());
                            if (txCashier != null) {
                                st.setCashier(txCashier);
                            }
                            salesTransactionRepository.save(st);
                        },
                        () -> salesTransactionRepository.save(SalesTransaction.builder()
                                .invoice(saved)
                                .customer(saved.getCustomer())
                                .amount(saved.getTotal())
                                .paymentMethod(settledPayment.getMethod())
                                .paymentStatus(saved.getStatus())
                                .cashier(txCashier)
                                .build())
                );
            }
            if (receiptRepository != null && saved.getOrder() != null) {
                String receiptNumber = String.format("REC-%04d", saved.getOrder().getId());
                final Payment settledPayment = payment;
                receiptRepository.findByOrderId(saved.getOrder().getId()).ifPresentOrElse(
                        existingReceipt -> {
                            existingReceipt.setInvoice(saved);
                            existingReceipt.setPayment(settledPayment);
                            existingReceipt.setTransactionReference(settledPayment.getTransactionReference());
                            existingReceipt.setAmount(saved.getAmountPaid());
                            existingReceipt.setPaymentMethod(settledPayment.getMethod());
                            existingReceipt.setPaymentStatus(Payment.Status.PAID);
                            receiptRepository.save(existingReceipt);
                        },
                        () -> receiptRepository.save(Receipt.builder()
                                .receiptNumber(receiptNumber)
                                .order(saved.getOrder())
                                .invoice(saved)
                                .payment(settledPayment)
                                .customer(saved.getCustomer())
                                .transactionReference(settledPayment.getTransactionReference())
                                .amount(settledPayment.getAmount())
                                .paymentMethod(settledPayment.getMethod())
                                .paymentStatus(settledPayment.getStatus())
                                .cardBrand(settledPayment.getCardBrand())
                                .cardLast4(settledPayment.getCardLast4())
                                .build())
                );
            }
        }
        return saved;
    }

    public List<SalesTransaction> sales() {
        return salesTransactionRepository.findAllByOrderByCreatedAtDesc();
    }

    public List<SalesRecordDto> searchSalesRecords(
            Long orderId,
            String customerQuery,
            Payment.Method paymentMethod,
            String transactionReference,
            LocalDateTime fromDate,
            LocalDateTime toDate
    ) {
        String cleanCustomer = (customerQuery != null && !customerQuery.isBlank()) ? customerQuery.trim() : null;
        String cleanTxRef = (transactionReference != null && !transactionReference.isBlank()) ? transactionReference.trim().toLowerCase() : null;

        List<SalesTransaction> transactions = salesTransactionRepository.searchSales(
                orderId,
                cleanCustomer,
                paymentMethod,
                fromDate,
                toDate
        );

        return transactions.stream()
                .map(this::toSalesRecordDto)
                .filter(record -> {
                    if (cleanTxRef == null) return true;
                    boolean matches = (record.transactionReference() != null && record.transactionReference().toLowerCase().contains(cleanTxRef))
                            || (record.receiptNumber() != null && record.receiptNumber().toLowerCase().contains(cleanTxRef))
                            || (record.invoiceNumber() != null && record.invoiceNumber().toLowerCase().contains(cleanTxRef));
                    if (!matches && record.invoiceId() != null) {
                        List<Payment> payments = paymentRepository.findByInvoiceIdOrderByPaidAtDesc(record.invoiceId());
                        if (payments != null) {
                            matches = payments.stream().anyMatch(p ->
                                    (p.getReference() != null && p.getReference().toLowerCase().contains(cleanTxRef)) ||
                                    (p.getTransactionReference() != null && p.getTransactionReference().toLowerCase().contains(cleanTxRef))
                            );
                        }
                    }
                    return matches;
                })
                .toList();
    }

    public List<SalesRecordDto> listAllSalesRecords() {
        return salesTransactionRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toSalesRecordDto)
                .toList();
    }

    public SalesRecordDto toSalesRecordDto(SalesTransaction st) {
        Invoice invoice = st.getInvoice();
        Order order = invoice != null ? invoice.getOrder() : null;
        Long orderId = order != null ? order.getId() : null;
        String orderNum = orderId != null ? String.format("ORD-%04d", orderId) : "-";

        Long invoiceId = invoice != null ? invoice.getId() : null;
        String invoiceNum = invoice != null && invoice.getInvoiceNumber() != null ? invoice.getInvoiceNumber() : (invoiceId != null ? "INV-" + invoiceId : "-");

        Receipt receipt = invoiceId != null ? receiptRepository.findByInvoiceId(invoiceId).orElse(null) : null;
        if (receipt == null && orderId != null) {
            receipt = receiptRepository.findByOrderId(orderId).orElse(null);
        }
        String receiptNum = receipt != null ? receipt.getReceiptNumber() : "-";

        User customer = st.getCustomer();
        Long custId = customer != null ? customer.getId() : null;
        String custName = customer != null ? (customer.getFullName() != null && !customer.getFullName().isBlank() ? customer.getFullName() : customer.getUsername()) : "Walk-in";
        String custEmail = customer != null && customer.getEmail() != null ? customer.getEmail() : "-";

        String txRef = "-";
        if (receipt != null && receipt.getTransactionReference() != null && !receipt.getTransactionReference().isBlank()) {
            txRef = receipt.getTransactionReference();
        } else if (invoice != null && invoice.getPayments() != null && !invoice.getPayments().isEmpty()) {
            Payment lastPay = invoice.getPayments().get(invoice.getPayments().size() - 1);
            if (lastPay.getTransactionReference() != null && !lastPay.getTransactionReference().isBlank()) {
                txRef = lastPay.getTransactionReference();
            } else if (lastPay.getReference() != null && !lastPay.getReference().isBlank()) {
                txRef = lastPay.getReference();
            }
        }

        String maskedCard = "-";
        if (st.getPaymentMethod() == Payment.Method.CARD) {
            String brand = null;
            String last4 = null;
            if (receipt != null && receipt.getCardLast4() != null) {
                brand = receipt.getCardBrand();
                last4 = receipt.getCardLast4();
            } else if (invoice != null && invoice.getPayments() != null) {
                for (Payment p : invoice.getPayments()) {
                    if (p.getCardLast4() != null) {
                        brand = p.getCardBrand();
                        last4 = p.getCardLast4();
                        break;
                    }
                }
            }
            if (last4 != null) {
                maskedCard = (brand != null ? brand.toUpperCase() : "CARD") + " **** " + last4;
            } else {
                maskedCard = "CARD (Masked)";
            }
        }

        String cashierName = "-";
        if (st.getCashier() != null) {
            cashierName = st.getCashier().getFullName() != null && !st.getCashier().getFullName().isBlank() ? st.getCashier().getFullName() : st.getCashier().getUsername();
        } else if (invoice != null && invoice.getCreatedBy() != null) {
            cashierName = invoice.getCreatedBy().getFullName() != null && !invoice.getCreatedBy().getFullName().isBlank() ? invoice.getCreatedBy().getFullName() : invoice.getCreatedBy().getUsername();
        }

        String medicinesSummary = "-";
        if (invoice != null && invoice.getLineSummary() != null && !invoice.getLineSummary().isBlank()) {
            medicinesSummary = invoice.getLineSummary();
        } else if (order != null && order.getItems() != null && !order.getItems().isEmpty()) {
            medicinesSummary = order.getItems().stream()
                    .map(it -> it.getMedicine().getName() + " x" + it.getQuantity())
                    .collect(java.util.stream.Collectors.joining("; "));
        }

        return new SalesRecordDto(
                st.getId(),
                orderId,
                orderNum,
                invoiceId,
                invoiceNum,
                receiptNum,
                custId,
                custName,
                custEmail,
                st.getAmount(),
                st.getPaymentMethod(),
                st.getPaymentStatus() != null ? st.getPaymentStatus().name() : "PAID",
                txRef,
                maskedCard,
                cashierName,
                medicinesSummary,
                st.getCreatedAt()
        );
    }


    public SalesTransaction sale(Long id) {
        return salesTransactionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sale not found: " + id));
    }

    public String receipt(Long invoiceId) {
        Invoice invoice = get(invoiceId);
        String invNum = invoice.getInvoiceNumber() != null ? invoice.getInvoiceNumber() : "INV-" + invoice.getId();
        String rows = invoice.getLineSummary() == null ? "" : invoice.getLineSummary();

        String paymentInfo = "";
        if (!invoice.getPayments().isEmpty()) {
            Payment p = invoice.getPayments().get(invoice.getPayments().size() - 1);
            String cardDetails = p.getCardLast4() != null ? (p.getCardBrand() + " **** " + p.getCardLast4()) : "";
            String txRef = p.getTransactionReference() != null ? p.getTransactionReference() : "";
            paymentInfo = "<p>Payment Method: " + p.getMethod() + (cardDetails.isEmpty() ? "" : "<br>Card: " + cardDetails)
                    + (txRef.isEmpty() ? "" : "<br>Transaction Reference: " + txRef) + "</p>";
        }

        String cashierInfo = invoice.getCreatedBy() != null
                ? "<br>Cashier: " + (invoice.getCreatedBy().getFullName() != null ? invoice.getCreatedBy().getFullName() : invoice.getCreatedBy().getUsername())
                : "";
        String custEmail = invoice.getCustomer().getEmail() != null ? invoice.getCustomer().getEmail() : "N/A";

        return "<!doctype html><html><head><title>Receipt #" + invNum + "</title>"
                + "<style>body{font:16px Arial;max-width:560px;margin:40px auto;color:#242a25}h1{font-weight:400;color:#0d9488}p{border-bottom:1px solid #ddd;padding:10px 0}.total{font-size:24px;font-weight:bold;color:#0f766e}</style></head><body>"
                + "<h1>MEDORA Pharmacy</h1><p style=\"margin-top:0;color:#666c78;\">Your Health. Our Priority.</p><p>Receipt Number: " + invNum + "<br>Invoice Number: " + invNum + "<br>Order #" + invoice.getOrder().getId() + "<br>Customer: " + invoice.getCustomer().getFullName() + " (" + custEmail + ")" + cashierInfo + "</p>"
                + "<p>" + rows + "</p><p>Subtotal: Rs. " + invoice.getSubtotal() + "<br>Tax: Rs. " + invoice.getTax() + "<br>Discount: Rs. " + invoice.getDiscount() + "</p>"
                + "<p class='total'>Total: Rs. " + invoice.getTotal() + "</p><p>Amount Paid: Rs. " + invoice.getAmountPaid() + "<br>Payment Status: " + invoice.getStatus() + "</p>"
                + paymentInfo
                + "<button onclick='window.print()' style='background:#0d9488;color:#fff;border:none;padding:10px 20px;border-radius:6px;cursor:pointer;font-weight:bold;'>Print Receipt</button></body></html>";
    }

    public String customerReceipt(Long invoiceId, Long customerId) {
        Invoice invoice = invoiceRepository.findByIdAndCustomerId(invoiceId, customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Receipt not found."));
        return receipt(invoice.getId());
    }

    @Transactional(readOnly = true)
    public BillCalculationResponse calculateBill(CalculateBillRequest request) {
        if (request == null || request.items() == null || request.items().isEmpty()) {
            throw new ValidationException("At least one medication item is required for calculation.");
        }

        List<BillItemBreakdown> itemBreakdowns = new ArrayList<>();
        List<String> warnings = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        boolean allValid = true;

        for (CreateBillItemRequest itemReq : request.items()) {
            if (itemReq.quantity() == null || itemReq.quantity() <= 0) {
                throw new ValidationException("Quantity must be greater than zero.");
            }
            Medicine medicine = medicineRepository.findById(itemReq.medicineId())
                    .orElseThrow(() -> new ResourceNotFoundException("Medicine not found: " + itemReq.medicineId()));

            boolean active = medicine.isActive();
            boolean expired = medicine.getExpiryDate() != null && medicine.getExpiryDate().isBefore(java.time.LocalDate.now());
            int stock = medicine.getStockQuantity() == null ? 0 : medicine.getStockQuantity();
            boolean stockShortage = stock < itemReq.quantity();

            if (!active) {
                allValid = false;
                warnings.add("Medicine is inactive: " + medicine.getName());
            }
            if (expired) {
                allValid = false;
                warnings.add("Expired medicine: " + medicine.getName() + " (expired " + medicine.getExpiryDate() + ")");
            }
            if (stockShortage) {
                allValid = false;
                warnings.add("Insufficient stock for " + medicine.getName() + " (Available: " + stock + ", Requested: " + itemReq.quantity() + ")");
            }

            BigDecimal unitPrice = medicine.getUnitPrice() == null ? BigDecimal.ZERO : medicine.getUnitPrice();
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(itemReq.quantity())).setScale(2, RoundingMode.HALF_UP);
            subtotal = subtotal.add(lineTotal);

            itemBreakdowns.add(new BillItemBreakdown(
                    medicine.getId(),
                    medicine.getName(),
                    medicine.getSku(),
                    unitPrice,
                    itemReq.quantity(),
                    lineTotal,
                    stock,
                    active,
                    expired
            ));
        }

        subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);
        return computeCalculationBreakdown(itemBreakdowns, subtotal, request.discount(), request.discountType(), request.taxRate(), request.amountPaid(), allValid, warnings);
    }

    @Transactional(readOnly = true)
    public BillCalculationResponse calculateOrderBill(Long orderId, BigDecimal discount, String discountType, BigDecimal taxRate, BigDecimal amountPaid) {
        Order order = orderService.get(orderId);
        List<BillItemBreakdown> itemBreakdowns = new ArrayList<>();
        List<String> warnings = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        boolean allValid = true;

        if (order.getStatus() != Order.Status.DISPENSED) {
            warnings.add("Order #" + orderId + " is currently " + order.getStatus() + " (only DISPENSED orders can be invoiced).");
            allValid = false;
        }

        if (order.getItems() != null) {
            for (OrderItem orderItem : order.getItems()) {
                Medicine medicine = orderItem.getMedicine();
                BigDecimal unitPrice = medicine.getUnitPrice() == null ? BigDecimal.ZERO : medicine.getUnitPrice();
                int qty = orderItem.getQuantity() == null ? 0 : orderItem.getQuantity();
                BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(qty)).setScale(2, RoundingMode.HALF_UP);
                subtotal = subtotal.add(lineTotal);

                boolean expired = medicine.getExpiryDate() != null && medicine.getExpiryDate().isBefore(java.time.LocalDate.now());
                itemBreakdowns.add(new BillItemBreakdown(
                        medicine.getId(),
                        medicine.getName(),
                        medicine.getSku(),
                        unitPrice,
                        qty,
                        lineTotal,
                        medicine.getStockQuantity() == null ? 0 : medicine.getStockQuantity(),
                        medicine.isActive(),
                        expired
                ));
            }
        }

        subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);
        return computeCalculationBreakdown(itemBreakdowns, subtotal, discount, discountType, taxRate, amountPaid, allValid, warnings);
    }

    private BillCalculationResponse computeCalculationBreakdown(
            List<BillItemBreakdown> itemBreakdowns,
            BigDecimal subtotal,
            BigDecimal rawDiscount,
            String discountType,
            BigDecimal rawTaxRate,
            BigDecimal amountPaid,
            boolean allValid,
            List<String> warnings
    ) {
        boolean isPercentage = "PERCENTAGE".equalsIgnoreCase(discountType) || "%".equals(discountType);
        BigDecimal discountVal = rawDiscount == null ? BigDecimal.ZERO : rawDiscount.max(BigDecimal.ZERO);
        BigDecimal computedDiscount;
        BigDecimal discountPercent;

        if (isPercentage) {
            discountPercent = discountVal;
            computedDiscount = subtotal.multiply(discountPercent)
                    .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        } else {
            computedDiscount = discountVal.setScale(2, RoundingMode.HALF_UP);
            discountPercent = subtotal.signum() > 0
                    ? computedDiscount.multiply(BigDecimal.valueOf(100)).divide(subtotal, 2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
        }

        if (computedDiscount.compareTo(subtotal) > 0) {
            throw new ValidationException("Discount cannot exceed the subtotal.");
        }

        BigDecimal rate = rawTaxRate == null ? DEFAULT_TAX_RATE : rawTaxRate.max(BigDecimal.ZERO);
        BigDecimal taxable = subtotal.subtract(computedDiscount).max(BigDecimal.ZERO);
        BigDecimal tax = taxable.multiply(rate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal total = taxable.add(tax).setScale(2, RoundingMode.HALF_UP);

        BigDecimal changeDue = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        BigDecimal balanceDue = total;
        BigDecimal paid = null;

        if (amountPaid != null && amountPaid.signum() >= 0) {
            paid = amountPaid.setScale(2, RoundingMode.HALF_UP);
            if (paid.compareTo(total) >= 0) {
                changeDue = paid.subtract(total).setScale(2, RoundingMode.HALF_UP);
                balanceDue = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
            } else {
                changeDue = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
                balanceDue = total.subtract(paid).setScale(2, RoundingMode.HALF_UP);
            }
        }

        return new BillCalculationResponse(
                itemBreakdowns,
                subtotal,
                computedDiscount,
                isPercentage ? "PERCENTAGE" : "AMOUNT",
                discountPercent,
                taxable,
                rate,
                tax,
                total,
                paid,
                changeDue,
                balanceDue,
                allValid,
                warnings
        );
    }

    private User resolveCashier(User cashier) {
        if (cashier != null) return cashier;
        return userRepository.findByUsername("cashier01")
                .or(() -> userRepository.findByUsername("cashier"))
                .orElseGet(() -> userRepository.findAll().stream()
                        .filter(u -> u.getRole() != null && u.getRole().getName() == Role.RoleName.CASHIER)
                        .findFirst()
                        .orElseGet(() -> userRepository.findAll().stream()
                                .filter(u -> u.getRole() != null && u.getRole().getName() == Role.RoleName.ADMIN)
                                .findFirst().orElse(null)));
    }
}
