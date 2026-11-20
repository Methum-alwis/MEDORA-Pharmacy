package com.pharmacy.management.service;

import com.pharmacy.management.dto.*;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.exception.ResourceNotFoundException;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.*;
import com.pharmacy.management.service.payment.PaymentProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CustomerPurchaseService {
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final MedicineRepository medicineRepository;
    private final UserService userService;
    private final UserRepository userRepository;
    private final InventoryService inventoryService;
    private final OrderRepository orderRepository;
    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final SalesTransactionRepository salesTransactionRepository;
    private final ReceiptRepository receiptRepository;
    private final PrescriptionService prescriptionService;
    private final SavedCardService savedCardService;
    private final PaymentProvider paymentProvider;

    @Transactional
    public Cart getCart(User customer) {
        return cartRepository.findByCustomer(customer).orElseGet(() -> cartRepository.save(
                Cart.builder().customer(customer).build()));
    }

    @Transactional(readOnly = true)
    public CartDto viewCart(User customer) { return CartDto.from(getCart(customer)); }

    @Transactional
    public CartDto addItem(User customer, CartItemRequest request) {
        Cart cart = getCart(customer);
        Medicine medicine = medicineRepository.findById(request.medicineId())
                .orElseThrow(() -> new ResourceNotFoundException("Medicine not found."));
        if (!medicine.isActive() || medicine.getStockQuantity() <= 0) throw new ValidationException("Medicine is unavailable or out of stock: " + medicine.getName());
        CartItem item = cartItemRepository.findByCartIdAndMedicineId(cart.getId(), medicine.getId())
                .orElseGet(() -> {
                    CartItem newItem = CartItem.builder().cart(cart).medicine(medicine).quantity(0).build();
                    cart.getItems().add(newItem);
                    return newItem;
                });
        int quantity = item.getQuantity() + request.quantity();
        if (quantity > medicine.getStockQuantity()) throw new ValidationException("Insufficient stock for " + medicine.getName() + ".");
        item.setQuantity(quantity);
        cartItemRepository.save(item);
        return CartDto.from(getCart(customer));
    }

    @Transactional
    public CartDto updateItem(User customer, Long itemId, int quantity) {
        Cart cart = getCart(customer);
        CartItem item = cart.getItems().stream().filter(candidate -> candidate.getId().equals(itemId)).findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found."));
        if (quantity <= 0) {
            cart.getItems().removeIf(candidate -> candidate.getId().equals(itemId));
            cartItemRepository.delete(item);
            cartRepository.save(cart);
        } else if (quantity > item.getMedicine().getStockQuantity()) {
            throw new ValidationException("Insufficient stock.");
        } else {
            item.setQuantity(quantity);
            cartItemRepository.save(item);
        }
        return CartDto.from(cart);
    }

    @Transactional
    public CartDto removeItem(User customer, Long itemId) {
        Cart cart = getCart(customer);
        CartItem item = cart.getItems().stream().filter(candidate -> candidate.getId().equals(itemId)).findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found."));
        cart.getItems().removeIf(candidate -> candidate.getId().equals(itemId));
        cartItemRepository.delete(item);
        cartRepository.save(cart);
        return CartDto.from(cart);
    }

    private void clearCartForOrder(User customer, Order order) {
        Cart cart = getCart(customer);
        if (cart != null && cart.getItems() != null && !cart.getItems().isEmpty()) {
            java.util.Set<Long> orderedMedicineIds = order.getItems().stream()
                    .map(item -> item.getMedicine().getId())
                    .collect(java.util.stream.Collectors.toSet());
            List<CartItem> toRemove = cart.getItems().stream()
                    .filter(item -> orderedMedicineIds.contains(item.getMedicine().getId()))
                    .toList();
            if (!toRemove.isEmpty()) {
                cart.getItems().removeAll(toRemove);
                cartItemRepository.deleteAll(toRemove);
                cartRepository.save(cart);
            }
        }
    }

    private void recalculateAndSyncInvoiceTotals(Order order, Invoice invoice) {
        BigDecimal calculatedSubtotal = order.getItems().stream()
                .map(item -> item.getMedicine().getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal discount = invoice.getDiscount() != null ? invoice.getDiscount() : BigDecimal.ZERO;
        BigDecimal tax = invoice.getTax() != null ? invoice.getTax() : BigDecimal.ZERO;
        BigDecimal calculatedTotal = calculatedSubtotal.subtract(discount).max(BigDecimal.ZERO).add(tax).setScale(2, RoundingMode.HALF_UP);
        invoice.setSubtotal(calculatedSubtotal);
        invoice.setTotal(calculatedTotal);
    }

    @Transactional
    public CustomerOrderResult checkout(User customer, CheckoutRequest request) {
        Cart cart = getCart(customer);
        if (cart.getItems().isEmpty()) throw new ValidationException("Your cart is empty.");
        if (request.paymentMethod() != null && request.paymentMethod() != Payment.Method.CASH && request.paymentMethod() != Payment.Method.CARD) {
            throw new ValidationException("Only CASH and CARD payment methods are supported.");
        }
        Prescription prescription = request.prescriptionId() == null ? null : prescriptionService.get(request.prescriptionId());
        if (prescription != null && !prescription.getPatient().getId().equals(customer.getId())) throw new ValidationException("Prescription does not belong to this customer.");
        Order order = Order.builder().customer(customer).prescription(prescription).build();
        BigDecimal subtotal = BigDecimal.ZERO;
        StringBuilder summary = new StringBuilder();
        for (CartItem cartItem : List.copyOf(cart.getItems())) {
            Medicine medicine = medicineRepository.findByIdForUpdate(cartItem.getMedicine().getId()).orElseThrow(() -> new ResourceNotFoundException("Medicine not found."));
            if (!medicine.isActive() || medicine.getStockQuantity() < cartItem.getQuantity()) throw new ValidationException("Medicine is unavailable or out of stock: " + medicine.getName());
            inventoryService.reserveStock(medicine.getId(), cartItem.getQuantity());
            order.addItem(OrderItem.builder()
                    .medicine(medicine)
                    .medicineName(medicine.getName())
                    .quantity(cartItem.getQuantity())
                    .unitPrice(medicine.getUnitPrice())
                    .subtotal(medicine.getUnitPrice().multiply(BigDecimal.valueOf(cartItem.getQuantity())))
                    .build());
            BigDecimal line = medicine.getUnitPrice().multiply(BigDecimal.valueOf(cartItem.getQuantity()));
            subtotal = subtotal.add(line);
            if (summary.length() > 0) summary.append("; ");
            summary.append(medicine.getName()).append(" x").append(cartItem.getQuantity()).append(" @ ").append(medicine.getUnitPrice());
        }
        order.setStockReserved(true);
        Order saved = orderRepository.save(order);
        Invoice invoice = invoiceRepository.save(Invoice.builder().order(saved).customer(customer).subtotal(subtotal.setScale(2, RoundingMode.HALF_UP)).total(subtotal.setScale(2, RoundingMode.HALF_UP)).lineSummary(summary.toString()).build());
        invoice.setInvoiceNumber(String.format("INV-%d-%06d", java.time.LocalDate.now().getYear(), invoice.getId()));
        Invoice savedInvoice = invoiceRepository.save(invoice);
        return new CustomerOrderResult(saved.getId(), savedInvoice.getId(), savedInvoice.getTotal(), savedInvoice.getStatus().name());
    }

    @Transactional
    public PaymentResponseDto processCardPayment(User customer, CardPaymentRequest request) {
        Order order = orderRepository.findByIdWithItems(request.orderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + request.orderId()));
        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new ValidationException("You can only pay for your own order.");
        }

        if (order.getStatus() == Order.Status.CANCELLED) {
            throw new ValidationException("Cancelled orders cannot be paid.");
        }

        Invoice invoice = invoiceRepository.findByOrderId(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found for order: " + order.getId()));

        if (invoice.getStatus() == Invoice.Status.PAID) {
            throw new ValidationException("This order has already been paid.");
        }

        if (paymentRepository.existsByInvoiceIdAndStatus(invoice.getId(), Payment.Status.PAID)) {
            throw new ValidationException("A completed payment already exists for this order.");
        }

        // Calculate total securely from database OrderItems and Medicine unit prices
        recalculateAndSyncInvoiceTotals(order, invoice);

        PaymentProvider.PaymentResult authResult;
        SavedCard.Brand cardBrand;
        String cardLast4;

        if (request.savedCardId() != null) {
            SavedCard savedCard = savedCardService.getSavedCardEntity(request.savedCardId(), customer);
            cardBrand = savedCard.getCardBrand();
            cardLast4 = savedCard.getLast4();
            authResult = paymentProvider.authorizeWithToken(
                    invoice.getTotal(),
                    savedCard.getProviderToken(),
                    savedCard.getCardholderName(),
                    savedCard.getCardBrand(),
                    savedCard.getLast4()
            );
        } else {
            authResult = paymentProvider.authorizePayment(
                    invoice.getTotal(),
                    request.cardholderName(),
                    request.cardNumber(),
                    request.expiryMonth(),
                    request.expiryYear(),
                    request.cvv()
            );
            cardBrand = authResult.cardBrand();
            cardLast4 = authResult.cardLast4();

            if (authResult.success() && request.saveCard()) {
                savedCardService.addCard(customer, new AddCardRequest(
                        request.cardholderName(),
                        request.cardNumber(),
                        request.expiryMonth(),
                        request.expiryYear(),
                        request.cvv(),
                        true,
                        false
                ));
            }
        }

        if (!authResult.success()) {
            throw new ValidationException("Payment authorization failed: " + authResult.message());
        }

        Payment payment = Payment.builder()
                .invoice(invoice)
                .customer(customer)
                .amount(invoice.getTotal())
                .method(Payment.Method.CARD)
                .status(Payment.Status.PAID)
                .cardLast4(cardLast4)
                .cardBrand(cardBrand != null ? cardBrand.name() : "CARD")
                .transactionReference(authResult.transactionReference())
                .reference("[SIMULATED] Paid via Card: " + (cardBrand != null ? cardBrand.name() : "CARD") + " **** " + cardLast4)
                .build();
        Payment savedPayment = paymentRepository.save(payment);

        invoice.setAmountPaid(invoice.getTotal());
        invoice.setStatus(Invoice.Status.PAID);
        invoice.getPayments().add(savedPayment);
        invoiceRepository.save(invoice);

        order.setStatus(Order.Status.CONFIRMED);
        orderRepository.save(order);

        createAndSaveSalesTransaction(invoice, customer, savedPayment);
        createAndSaveReceipt(order, invoice, savedPayment, customer);

        clearCartForOrder(customer, order);

        return new PaymentResponseDto(
                savedPayment.getId(),
                order.getId(),
                invoice.getId(),
                savedPayment.getTransactionReference(),
                savedPayment.getAmount(),
                savedPayment.getStatus().name(),
                savedPayment.getMethod().name(),
                savedPayment.getCardBrand(),
                savedPayment.getCardLast4(),
                "/customer/receipt/" + order.getId()
        );
    }

    @Transactional
    public Payment completeVerifiedPayment(Order order, Invoice invoice, User customer, Payment.Method method,
                                          Payment.Status status, String transactionReference,
                                          String cardBrand, String cardLast4, String reference) {
        boolean isAlreadyPaid = (invoice.getStatus() == Invoice.Status.PAID)
                || paymentRepository.existsByInvoiceIdAndStatus(invoice.getId(), Payment.Status.PAID);

        // 1. Look for existing payment with the same transactionReference (payment_id)
        Payment existingPayment = (transactionReference != null && !transactionReference.isBlank())
                ? paymentRepository.findFirstByInvoiceIdAndTransactionReference(invoice.getId(), transactionReference).orElse(null)
                : null;

        // If invoice is already PAID/CONFIRMED:
        if (isAlreadyPaid) {
            // Never downgrade an already successful payment/order
            if (status != Payment.Status.PAID) {
                return existingPayment != null ? existingPayment : paymentRepository.findByInvoiceId(invoice.getId()).stream()
                        .filter(p -> p.getStatus() == Payment.Status.PAID)
                        .findFirst()
                        .orElse(null);
            }
            // If status is PAID and this payment_id already exists and is PAID, return it idempotently
            if (existingPayment != null && existingPayment.getStatus() == Payment.Status.PAID) {
                return existingPayment;
            }
            // Check if any other payment record on this invoice is already marked PAID
            Payment existingPaid = paymentRepository.findByInvoiceId(invoice.getId()).stream()
                    .filter(p -> p.getStatus() == Payment.Status.PAID)
                    .findFirst()
                    .orElse(null);
            if (existingPaid != null) {
                return existingPaid;
            }
        }

        // 2. If a payment record already exists with this payment_id / transactionReference:
        if (existingPayment != null) {
            if (status == Payment.Status.PAID) {
                // Previously pending/non-paid, now confirmed as PAID
                existingPayment.setStatus(Payment.Status.PAID);
                existingPayment.setPaidAt(java.time.LocalDateTime.now());
                existingPayment.setReference(reference);
                if (cardLast4 != null && !cardLast4.isBlank()) {
                    existingPayment.setCardLast4(cardLast4);
                }
                if (cardBrand != null && !cardBrand.isBlank()) {
                    existingPayment.setCardBrand(cardBrand);
                }
                Payment savedPayment = paymentRepository.save(existingPayment);

                invoice.setAmountPaid(invoice.getTotal());
                invoice.setStatus(Invoice.Status.PAID);
                if (!invoice.getPayments().contains(savedPayment)) {
                    invoice.getPayments().add(savedPayment);
                }
                invoiceRepository.save(invoice);

                order.setStatus(Order.Status.CONFIRMED);
                orderRepository.save(order);

                createAndSaveSalesTransaction(invoice, customer, savedPayment);
                createAndSaveReceipt(order, invoice, savedPayment, customer);

                clearCartForOrder(customer, order);
                return savedPayment;
            } else {
                // Non-success duplicate or status update: update in place without creating new rows
                existingPayment.setStatus(status);
                existingPayment.setReference(reference);
                if (cardLast4 != null && !cardLast4.isBlank()) {
                    existingPayment.setCardLast4(cardLast4);
                }
                if (cardBrand != null && !cardBrand.isBlank()) {
                    existingPayment.setCardBrand(cardBrand);
                }
                return paymentRepository.save(existingPayment);
            }
        }

        // 3. New payment record:
        Payment payment = Payment.builder()
                .invoice(invoice)
                .customer(customer)
                .amount(invoice.getTotal())
                .method(method)
                .status(status)
                .cardLast4(cardLast4)
                .cardBrand(cardBrand != null && !cardBrand.isBlank() ? cardBrand : method.name())
                .transactionReference(transactionReference)
                .reference(reference)
                .paidAt(java.time.LocalDateTime.now())
                .build();
        Payment savedPayment = paymentRepository.save(payment);

        if (status == Payment.Status.PAID) {
            invoice.setAmountPaid(invoice.getTotal());
            invoice.setStatus(Invoice.Status.PAID);
            invoice.getPayments().add(savedPayment);
            invoiceRepository.save(invoice);

            order.setStatus(Order.Status.CONFIRMED);
            orderRepository.save(order);

            createAndSaveSalesTransaction(invoice, customer, savedPayment);
            createAndSaveReceipt(order, invoice, savedPayment, customer);

            clearCartForOrder(customer, order);
        }

        return savedPayment;
    }

    @Transactional
    public PaymentResponseDto processCashPayment(User customer, Long orderId) {
        Order order = orderRepository.findByIdWithItems(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new ValidationException("You can only pay for your own order.");
        }

        if (order.getStatus() == Order.Status.CANCELLED) {
            throw new ValidationException("Cancelled orders cannot be paid.");
        }

        Invoice invoice = invoiceRepository.findByOrderId(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found for order: " + order.getId()));

        if (invoice.getStatus() == Invoice.Status.PAID) {
            throw new ValidationException("This order has already been paid.");
        }

        if (paymentRepository.existsByInvoiceIdAndStatus(invoice.getId(), Payment.Status.PAID)) {
            throw new ValidationException("A completed payment already exists for this order.");
        }

        if (paymentRepository.findByInvoiceId(invoice.getId()).stream().anyMatch(p -> p.getMethod() == Payment.Method.CASH)) {
            throw new ValidationException("Cash on Pick-up has already been confirmed for this order.");
        }

        recalculateAndSyncInvoiceTotals(order, invoice);

        String txRef = String.format("CASH-%d-%06d", java.time.LocalDate.now().getYear(), Math.abs(java.util.UUID.randomUUID().getMostSignificantBits() % 1000000L));

        Payment payment = Payment.builder()
                .invoice(invoice)
                .customer(customer)
                .amount(invoice.getTotal())
                .method(Payment.Method.CASH)
                .status(Payment.Status.PENDING)
                .cardLast4(null)
                .cardBrand("CASH")
                .transactionReference(txRef)
                .reference("Cash on Pick-up: Pay at counter upon collection")
                .build();
        Payment savedPayment = paymentRepository.save(payment);

        invoice.setStatus(Invoice.Status.ISSUED);
        invoice.getPayments().add(savedPayment);
        invoiceRepository.save(invoice);

        order.setStatus(Order.Status.PROCESSING);
        orderRepository.save(order);

        createAndSaveSalesTransaction(invoice, customer, savedPayment);
        createAndSaveReceipt(order, invoice, savedPayment, customer);

        clearCartForOrder(customer, order);

        return new PaymentResponseDto(
                savedPayment.getId(),
                order.getId(),
                invoice.getId(),
                savedPayment.getTransactionReference(),
                savedPayment.getAmount(),
                savedPayment.getStatus().name(),
                savedPayment.getMethod().name(),
                savedPayment.getCardBrand(),
                savedPayment.getCardLast4(),
                "/customer/receipt/" + order.getId()
        );
    }

    @Transactional
    public PaymentResponseDto processTransferPayment(User customer, TransferPaymentRequest request) {
        Order order = orderRepository.findByIdWithItems(request.orderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + request.orderId()));
        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new ValidationException("You can only pay for your own order.");
        }

        if (order.getStatus() == Order.Status.CANCELLED) {
            throw new ValidationException("Cancelled orders cannot be paid.");
        }

        Invoice invoice = invoiceRepository.findByOrderId(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found for order: " + order.getId()));

        if (invoice.getStatus() == Invoice.Status.PAID) {
            throw new ValidationException("This order has already been paid.");
        }

        if (paymentRepository.existsByInvoiceIdAndStatus(invoice.getId(), Payment.Status.PAID)) {
            throw new ValidationException("A completed payment already exists for this order.");
        }

        if (request.transactionReference() == null || request.transactionReference().isBlank()) {
            throw new ValidationException("A valid bank transfer transaction reference is required.");
        }

        recalculateAndSyncInvoiceTotals(order, invoice);

        String txRef = "TRF-" + request.transactionReference().trim().toUpperCase();

        Payment payment = Payment.builder()
                .invoice(invoice)
                .customer(customer)
                .amount(invoice.getTotal())
                .method(Payment.Method.TRANSFER)
                .status(Payment.Status.PAID)
                .cardLast4(null)
                .cardBrand("BANK_TRANSFER")
                .transactionReference(txRef)
                .reference("Bank: " + request.bankName() + " | Acc/Sender: " + request.senderAccount()
                        + (request.notes() != null && !request.notes().isBlank() ? " | Notes: " + request.notes() : ""))
                .build();
        Payment savedPayment = paymentRepository.save(payment);

        invoice.setAmountPaid(invoice.getTotal());
        invoice.setStatus(Invoice.Status.PAID);
        invoice.getPayments().add(savedPayment);
        invoiceRepository.save(invoice);

        order.setStatus(Order.Status.CONFIRMED);
        orderRepository.save(order);

        createAndSaveSalesTransaction(invoice, customer, savedPayment);
        createAndSaveReceipt(order, invoice, savedPayment, customer);

        clearCartForOrder(customer, order);

        return new PaymentResponseDto(
                savedPayment.getId(),
                order.getId(),
                invoice.getId(),
                savedPayment.getTransactionReference(),
                savedPayment.getAmount(),
                savedPayment.getStatus().name(),
                savedPayment.getMethod().name(),
                savedPayment.getCardBrand(),
                savedPayment.getCardLast4(),
                "/customer/receipt/" + order.getId()
        );
    }

    @Transactional
    public PaymentResponseDto processMobilePayment(User customer, MobilePaymentRequest request) {
        Order order = orderRepository.findByIdWithItems(request.orderId())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + request.orderId()));
        if (!order.getCustomer().getId().equals(customer.getId())) {
            throw new ValidationException("You can only pay for your own order.");
        }

        if (order.getStatus() == Order.Status.CANCELLED) {
            throw new ValidationException("Cancelled orders cannot be paid.");
        }

        Invoice invoice = invoiceRepository.findByOrderId(order.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found for order: " + order.getId()));

        if (invoice.getStatus() == Invoice.Status.PAID) {
            throw new ValidationException("This order has already been paid.");
        }

        if (paymentRepository.existsByInvoiceIdAndStatus(invoice.getId(), Payment.Status.PAID)) {
            throw new ValidationException("A completed payment already exists for this order.");
        }

        if (request.mobileNumber() == null || request.mobileNumber().isBlank()) {
            throw new ValidationException("A valid mobile number is required.");
        }
        if (request.transactionReference() == null || request.transactionReference().isBlank()) {
            throw new ValidationException("A valid mobile transaction ID is required.");
        }

        recalculateAndSyncInvoiceTotals(order, invoice);

        String txRef = "MOB-" + request.transactionReference().trim().toUpperCase();

        Payment payment = Payment.builder()
                .invoice(invoice)
                .customer(customer)
                .amount(invoice.getTotal())
                .method(Payment.Method.MOBILE)
                .status(Payment.Status.PAID)
                .cardLast4(null)
                .cardBrand(request.mobileProvider() != null ? request.mobileProvider().toUpperCase() : "MOBILE")
                .transactionReference(txRef)
                .reference("Provider: " + request.mobileProvider() + " | Mobile: " + request.mobileNumber())
                .build();
        Payment savedPayment = paymentRepository.save(payment);

        invoice.setAmountPaid(invoice.getTotal());
        invoice.setStatus(Invoice.Status.PAID);
        invoice.getPayments().add(savedPayment);
        invoiceRepository.save(invoice);

        order.setStatus(Order.Status.CONFIRMED);
        orderRepository.save(order);

        createAndSaveSalesTransaction(invoice, customer, savedPayment);
        createAndSaveReceipt(order, invoice, savedPayment, customer);

        clearCartForOrder(customer, order);

        return new PaymentResponseDto(
                savedPayment.getId(),
                order.getId(),
                invoice.getId(),
                savedPayment.getTransactionReference(),
                savedPayment.getAmount(),
                savedPayment.getStatus().name(),
                savedPayment.getMethod().name(),
                savedPayment.getCardBrand(),
                savedPayment.getCardLast4(),
                "/customer/receipt/" + order.getId()
        );
    }

    private SalesTransaction createAndSaveSalesTransaction(Invoice invoice, User customer, Payment payment) {
        if (salesTransactionRepository == null) return null;
        User cashier = null;
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getPrincipal())) {
            String currentUsername = auth.getName();
            User currentUser = userRepository.findByUsername(currentUsername).orElse(null);
            if (currentUser != null && currentUser.getRole() != null &&
                    (currentUser.getRole().getName() == Role.RoleName.CASHIER || currentUser.getRole().getName() == Role.RoleName.ADMIN)) {
                cashier = currentUser;
            }
        }
        if (cashier == null) {
            cashier = userRepository.findByUsername("cashier01")
                    .or(() -> userRepository.findByUsername("cashier"))
                    .orElseGet(() -> userRepository.findAll().stream()
                            .filter(u -> u.getRole() != null && u.getRole().getName() == Role.RoleName.CASHIER)
                            .findFirst()
                            .orElseGet(() -> userRepository.findAll().stream()
                                    .filter(u -> u.getRole() != null && u.getRole().getName() == Role.RoleName.ADMIN)
                                    .findFirst().orElse(null)));
        }
        if (cashier != null && payment.getRecordedBy() == null && payment.getMethod() == Payment.Method.CASH) {
            payment.setRecordedBy(cashier);
            paymentRepository.save(payment);
        }
        final User assignedCashier = cashier;
        return salesTransactionRepository.findByInvoiceId(invoice.getId()).map(st -> {
            st.setAmount(payment.getAmount());
            st.setPaymentStatus(invoice.getStatus());
            st.setPaymentMethod(payment.getMethod());
            if (assignedCashier != null) {
                st.setCashier(assignedCashier);
            }
            return salesTransactionRepository.save(st);
        }).orElseGet(() ->
                salesTransactionRepository.save(SalesTransaction.builder()
                        .invoice(invoice)
                        .customer(customer)
                        .amount(payment.getAmount())
                        .paymentMethod(payment.getMethod())
                        .paymentStatus(invoice.getStatus())
                        .cashier(assignedCashier)
                        .build()));
    }

    private Receipt createAndSaveReceipt(Order order, Invoice invoice, Payment payment, User customer) {
        String receiptNumber = String.format("REC-%04d", order.getId());
        return receiptRepository.findByOrderId(order.getId()).map(existing -> {
            existing.setInvoice(invoice);
            existing.setPayment(payment);
            existing.setTransactionReference(payment.getTransactionReference());
            existing.setAmount(payment.getAmount());
            existing.setPaymentMethod(payment.getMethod());
            existing.setPaymentStatus(payment.getStatus());
            existing.setCardBrand(payment.getCardBrand());
            existing.setCardLast4(payment.getCardLast4());
            return receiptRepository.save(existing);
        }).orElseGet(() ->
                receiptRepository.save(Receipt.builder()
                        .receiptNumber(receiptNumber)
                        .order(order)
                        .invoice(invoice)
                        .payment(payment)
                        .customer(customer)
                        .transactionReference(payment.getTransactionReference())
                        .amount(payment.getAmount())
                        .paymentMethod(payment.getMethod())
                        .paymentStatus(payment.getStatus())
                        .cardBrand(payment.getCardBrand())
                        .cardLast4(payment.getCardLast4())
                        .build())
        );
    }

    public record CustomerOrderResult(Long orderId, Long invoiceId, BigDecimal total, String paymentStatus) { }
}