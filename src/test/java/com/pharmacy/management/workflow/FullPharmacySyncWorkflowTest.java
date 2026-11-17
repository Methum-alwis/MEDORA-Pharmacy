package com.pharmacy.management.workflow;

import com.pharmacy.management.dto.*;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.repository.*;
import com.pharmacy.management.service.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class FullPharmacySyncWorkflowTest {

    @Autowired
    private UserService userService;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private InventoryService inventoryService;

    @Autowired
    private PrescriptionService prescriptionService;

    @Autowired
    private CustomerPurchaseService customerPurchaseService;

    @Autowired
    private BillingService billingService;

    @Autowired
    private OrderService orderService;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private SalesTransactionRepository salesTransactionRepository;

    @Autowired
    private ReceiptRepository receiptRepository;

    private User admin;
    private User pharmacist;
    private User cashier;
    private User customer;
    private Category painReliefCategory;
    private Medicine amoxicillin;
    private Medicine panadol;

    @BeforeEach
    void setUp() {
        Role adminRole = roleRepository.findByName(Role.RoleName.ADMIN)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.ADMIN)));
        Role pharmacistRole = roleRepository.findByName(Role.RoleName.PHARMACIST)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.PHARMACIST)));
        Role cashierRole = roleRepository.findByName(Role.RoleName.CASHIER)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.CASHIER)));
        Role customerRole = roleRepository.findByName(Role.RoleName.CUSTOMER)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.CUSTOMER)));

        admin = userRepository.findByUsername("full_admin")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("full_admin").email("admin@test.local").password("hashed").role(adminRole).active(true).build()));

        pharmacist = userRepository.findByUsername("full_pharm")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("full_pharm").email("pharm@test.local").password("hashed").role(pharmacistRole).active(true).build()));

        cashier = userRepository.findByUsername("full_cashier")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("full_cashier").email("cashier@test.local").password("hashed").role(cashierRole).active(true).build()));

        customer = userRepository.findByUsername("full_cust")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("full_cust").email("cust@test.local").password("hashed").role(customerRole).active(true).build()));

        painReliefCategory = categoryRepository.findByNameIgnoreCase("Antibiotics")
                .orElseGet(() -> categoryRepository.save(Category.builder().name("Antibiotics").description("Antibiotic medicines").build()));

        amoxicillin = inventoryService.create(new MedicineRequest(
                "Amoxicillin 500mg Test",
                "AMOX-SYNC-01",
                0,
                10,
                new BigDecimal("15.00"),
                painReliefCategory.getId(),
                "Oral Antibiotic",
                LocalDate.now().plusMonths(12),
                true,
                true,
                null
        ));

        panadol = inventoryService.create(new MedicineRequest(
                "Panadol 500mg Test",
                "PAN-SYNC-01",
                0,
                10,
                new BigDecimal("8.00"),
                painReliefCategory.getId(),
                "Pain reliever",
                LocalDate.now().plusMonths(18),
                false,
                true,
                null
        ));

        // Restock batches
        inventoryService.restock(amoxicillin.getId(), new RestockRequest("BATCH-AMOX-1", 100, LocalDate.now().plusMonths(12), "Pfizer", null), pharmacist);
        inventoryService.restock(panadol.getId(), new RestockRequest("BATCH-PAN-1", 100, LocalDate.now().plusMonths(18), "GSK", null), pharmacist);
    }

    @Test
    void testCompleteCustomerCartToCardPaymentToReceiptFlow() {
        // 1. Add items to cart
        customerPurchaseService.addItem(customer, new CartItemRequest(panadol.getId(), 3));
        CartDto cart = customerPurchaseService.viewCart(customer);
        assertEquals(1, cart.items().size());
        assertEquals(new BigDecimal("24.00"), cart.total());

        // 2. Checkout -> Creates Order and Invoice
        CustomerPurchaseService.CustomerOrderResult checkoutResult = customerPurchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CARD, null));
        assertNotNull(checkoutResult.orderId());
        assertNotNull(checkoutResult.invoiceId());
        assertEquals(new BigDecimal("24.00"), checkoutResult.total());

        // Verify Order in DB
        Order order = orderService.get(checkoutResult.orderId());
        assertEquals(Order.Status.PENDING, order.getStatus());
        assertEquals(1, order.getItems().size());
        assertEquals(3, order.getItems().get(0).getQuantity());
        assertEquals(panadol.getId(), order.getItems().get(0).getMedicine().getId());

        // 3. Process Card Payment
        CardPaymentRequest cardPaymentRequest = new CardPaymentRequest(
                order.getId(),
                null,
                "Test Customer",
                "4242424242424242",
                "12",
                "2028",
                "123",
                false
        );
        PaymentResponseDto paymentResponse = customerPurchaseService.processCardPayment(customer, cardPaymentRequest);

        // 4. Verify Payment -> SalesTransaction -> Invoice -> Receipt
        assertNotNull(paymentResponse.paymentId());
        assertEquals("PAID", paymentResponse.status());
        assertEquals("CARD", paymentResponse.paymentMethod());

        // Check Invoice is PAID
        Invoice invoice = invoiceRepository.findById(checkoutResult.invoiceId()).orElseThrow();
        assertEquals(Invoice.Status.PAID, invoice.getStatus());
        assertEquals(new BigDecimal("24.00"), invoice.getAmountPaid());

        // Check SalesTransaction is recorded
        SalesTransaction salesTx = salesTransactionRepository.findByInvoiceId(invoice.getId()).orElseThrow();
        assertEquals(new BigDecimal("24.00"), salesTx.getAmount());
        assertEquals(customer.getId(), salesTx.getCustomer().getId());
        assertEquals(Payment.Method.CARD, salesTx.getPaymentMethod());

        // Check Receipt is created
        Receipt receipt = receiptRepository.findByOrderId(order.getId()).orElseThrow();
        assertEquals(new BigDecimal("24.00"), receipt.getAmount());
        assertEquals(Payment.Method.CARD, receipt.getPaymentMethod());

        // Check Order in Customer Order History
        List<Order> customerOrders = orderService.findForCustomer(customer);
        assertTrue(customerOrders.stream().anyMatch(o -> o.getId().equals(order.getId())));
        Order customerOrder = orderService.getForCustomer(order.getId(), customer);
        assertEquals(Order.Status.CONFIRMED, customerOrder.getStatus());
        assertEquals(1, customerOrder.getItems().size());
    }

    @Test
    void testCompleteCustomerCashPaymentFlow() {
        customerPurchaseService.addItem(customer, new CartItemRequest(panadol.getId(), 2));
        CustomerPurchaseService.CustomerOrderResult checkoutResult = customerPurchaseService.checkout(customer, new CheckoutRequest(Payment.Method.CASH, null));

        // Process Cash Payment
        PaymentResponseDto response = customerPurchaseService.processCashPayment(customer, checkoutResult.orderId());
        assertEquals("PENDING", response.status());
        assertEquals("CASH", response.paymentMethod());

        Invoice invoice = invoiceRepository.findById(checkoutResult.invoiceId()).orElseThrow();
        assertEquals(Invoice.Status.ISSUED, invoice.getStatus());

        SalesTransaction salesTx = salesTransactionRepository.findByInvoiceId(invoice.getId()).orElseThrow();
        assertEquals(Payment.Method.CASH, salesTx.getPaymentMethod());

        Receipt receipt = receiptRepository.findByOrderId(checkoutResult.orderId()).orElseThrow();
        assertEquals(Payment.Method.CASH, receipt.getPaymentMethod());
    }

    @Test
    void testPrescriptionUploadToPharmacistVerificationFlow() {
        // 1. Customer uploads prescription
        MockMultipartFile file = new MockMultipartFile("file", "rx.pdf", "application/pdf", "dummy prescription bytes".getBytes());
        Prescription prescription = prescriptionService.uploadForPatient(customer, "Dr. Smith", "Take 2 daily", file);

        assertNotNull(prescription.getId());
        assertEquals(Prescription.Status.PENDING, prescription.getStatus());
        assertNotNull(prescription.getRelatedOrderId());

        // Order was automatically created in PENDING status
        Order order = orderService.get(prescription.getRelatedOrderId());
        assertEquals(Order.Status.PENDING, order.getStatus());

        // 2. Pharmacist verifies prescription and selects medicines
        PrescriptionVerificationRequest verificationRequest = new PrescriptionVerificationRequest(
                List.of(
                        new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(amoxicillin.getId(), "Amoxicillin 500mg Test", 2),
                        new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(panadol.getId(), "Panadol 500mg Test", 1)
                ),
                "Verified by Dr. Jane"
        );
        Prescription verifiedPrescription = prescriptionService.verify(prescription.getId(), verificationRequest, pharmacist);

        assertEquals(Prescription.Status.VERIFIED, verifiedPrescription.getStatus());
        assertEquals(2, verifiedPrescription.getMedicines().size());

        // Order is now CONFIRMED and has OrderItems
        Order verifiedOrder = orderService.get(verifiedPrescription.getRelatedOrderId());
        assertEquals(Order.Status.CONFIRMED, verifiedOrder.getStatus());
        assertEquals(2, verifiedOrder.getItems().size());

        // Invoice was created for this order
        Invoice invoice = invoiceRepository.findByOrderId(verifiedOrder.getId()).orElseThrow();
        // 2 * 15.00 + 1 * 8.00 = 38.00
        assertEquals(new BigDecimal("38.00"), invoice.getTotal());

        // 3. Customer pays for the prescription order via CARD
        CardPaymentRequest cardReq = new CardPaymentRequest(
                verifiedOrder.getId(),
                null,
                "Customer Full Name",
                "4000000000000002",
                "10",
                "2027",
                "999",
                false
        );
        PaymentResponseDto paymentDto = customerPurchaseService.processCardPayment(customer, cardReq);
        assertEquals("PAID", paymentDto.status());

        // 4. Pharmacist dispenses order
        Order dispensedOrder = orderService.dispense(verifiedOrder.getId(), pharmacist);
        assertEquals(Order.Status.DISPENSED, dispensedOrder.getStatus());
        assertNotNull(dispensedOrder.getDispensedAt());
    }

    @Test
    void testCashierCounterOrderGenerationAndPayment() {
        // 1. Pharmacist/Cashier creates walk-in order
        Order walkInOrder = orderService.create(new OrderRequest(customer.getId(), null, "Walk-in OTC customer", List.of(
                new OrderItemRequest(panadol.getId(), 5)
        )));
        assertEquals(1, walkInOrder.getItems().size());

        // 2. Dispense order
        orderService.dispense(walkInOrder.getId(), pharmacist);

        // 3. Cashier generates invoice with 5% tax and 0 discount
        Invoice invoice = billingService.generate(walkInOrder.getId(), BigDecimal.ZERO, new BigDecimal("0.05"), cashier);
        assertNotNull(invoice.getId());
        assertEquals(new BigDecimal("40.00"), invoice.getSubtotal());
        assertEquals(new BigDecimal("2.00"), invoice.getTax());
        assertEquals(new BigDecimal("42.00"), invoice.getTotal());

        // 4. Cashier records cash payment
        PaymentRequest paymentReq = new PaymentRequest(new BigDecimal("42.00"), Payment.Method.CASH, "POS-REGISTER-1");
        Invoice paidInvoice = billingService.recordPayment(invoice.getId(), paymentReq, cashier);
        assertEquals(Invoice.Status.PAID, paidInvoice.getStatus());

        // Verify SalesTransaction was saved with cashier
        SalesTransaction sale = salesTransactionRepository.findByInvoiceId(paidInvoice.getId()).orElseThrow();
        assertEquals(cashier.getId(), sale.getCashier().getId());
        assertEquals(new BigDecimal("42.00"), sale.getAmount());

        // Verify Receipt
        Receipt receipt = receiptRepository.findByOrderId(walkInOrder.getId()).orElseThrow();
        assertEquals(new BigDecimal("42.00"), receipt.getAmount());
    }
}
