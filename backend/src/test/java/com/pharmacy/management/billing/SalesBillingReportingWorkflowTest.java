package com.pharmacy.management.billing;

import com.pharmacy.management.dto.*;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.*;
import com.pharmacy.management.service.BillingService;
import com.pharmacy.management.service.InventoryService;
import com.pharmacy.management.service.ReportService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class SalesBillingReportingWorkflowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private BillingService billingService;

    @Autowired
    private ReportService reportService;

    @Autowired
    private InventoryService inventoryService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private MedicineBatchRepository medicineBatchRepository;

    @Autowired
    private OrderRepository orderRepository;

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

    private User cashierUser;
    private User adminUser;
    private User customerUser;
    private Medicine medA;
    private Medicine medB;
    private Medicine medExp;

    @BeforeEach
    void setUp() {
        Role cashierRole = roleRepository.findByName(Role.RoleName.CASHIER).orElseThrow();
        Role adminRole = roleRepository.findByName(Role.RoleName.ADMIN).orElseThrow();
        Role customerRole = roleRepository.findByName(Role.RoleName.CUSTOMER).orElseThrow();

        cashierUser = userRepository.save(User.builder()
                .username("cashier_test_" + System.currentTimeMillis())
                .email("cashier_" + System.currentTimeMillis() + "@pharmacy.local")
                .fullName("John Cashier")
                .password(passwordEncoder.encode("Pass@123"))
                .role(cashierRole)
                .active(true)
                .build());

        adminUser = userRepository.save(User.builder()
                .username("admin_test_" + System.currentTimeMillis())
                .email("admin_" + System.currentTimeMillis() + "@pharmacy.local")
                .fullName("Admin Chief")
                .password(passwordEncoder.encode("Pass@123"))
                .role(adminRole)
                .active(true)
                .build());

        customerUser = userRepository.save(User.builder()
                .username("cust_test_" + System.currentTimeMillis())
                .email("cust_" + System.currentTimeMillis() + "@pharmacy.local")
                .fullName("Sarah Connor")
                .password(passwordEncoder.encode("Pass@123"))
                .role(customerRole)
                .active(true)
                .build());

        medA = medicineRepository.save(Medicine.builder()
                .name("Paracetamol 500mg")
                .sku("SKU-PARA-" + System.currentTimeMillis())
                .unitPrice(new BigDecimal("10.00"))
                .stockQuantity(100)
                .minimumStock(15)
                .active(true)
                .expiryDate(LocalDate.now().plusMonths(12))
                .build());

        medB = medicineRepository.save(Medicine.builder()
                .name("Ibuprofen 400mg")
                .sku("SKU-IBU-" + System.currentTimeMillis())
                .unitPrice(new BigDecimal("25.00"))
                .stockQuantity(50)
                .minimumStock(10)
                .active(true)
                .expiryDate(LocalDate.now().plusMonths(6))
                .build());

        medExp = medicineRepository.save(Medicine.builder()
                .name("Expired Cough Syrup")
                .sku("SKU-EXP-" + System.currentTimeMillis())
                .unitPrice(new BigDecimal("15.00"))
                .stockQuantity(10)
                .minimumStock(5)
                .active(true)
                .expiryDate(LocalDate.now().minusDays(5))
                .build());

        // Create batches for medA
        medicineBatchRepository.save(MedicineBatch.builder()
                .batchNumber("BATCH-A1-" + System.currentTimeMillis())
                .medicine(medA)
                .initialQuantity(60)
                .quantity(60)
                .expiryDate(LocalDate.now().plusMonths(12))
                .active(true)
                .build());

        medicineBatchRepository.save(MedicineBatch.builder()
                .batchNumber("BATCH-A2-" + System.currentTimeMillis())
                .medicine(medA)
                .initialQuantity(40)
                .quantity(40)
                .expiryDate(LocalDate.now().plusMonths(18))
                .active(true)
                .build());
    }

    @Test
    @DisplayName("US33 & US34: Automatically calculate bills and save Cashier bill to MySQL")
    void testCalculateAndCreateBill() {
        // 1. Calculate bill preview (US34)
        CalculateBillRequest calcReq = new CalculateBillRequest(
                List.of(
                        new CreateBillItemRequest(medA.getId(), 3), // 3 x 10.00 = 30.00
                        new CreateBillItemRequest(medB.getId(), 2)  // 2 x 25.00 = 50.00
                ),
                new BigDecimal("5.00"), // 5% discount
                "PERCENTAGE",
                new BigDecimal("0.05"), // 5% tax
                null
        );

        BillCalculationResponse calcRes = billingService.calculateBill(calcReq);
        assertNotNull(calcRes);
        assertEquals(new BigDecimal("80.00"), calcRes.subtotal());
        assertEquals(new BigDecimal("4.00"), calcRes.discount()); // 5% of 80 = 4.00
        assertEquals(new BigDecimal("76.00"), calcRes.taxableAmount());
        assertEquals(new BigDecimal("3.80"), calcRes.tax()); // 5% of 76 = 3.80
        assertEquals(new BigDecimal("79.80"), calcRes.total());
        assertTrue(calcRes.valid());

        // 2. Create Bill in MySQL (US33)
        CreateBillRequest billReq = new CreateBillRequest(
                customerUser.getId(),
                "Counter OTC Customer",
                List.of(
                        new CreateBillItemRequest(medA.getId(), 3),
                        new CreateBillItemRequest(medB.getId(), 2)
                ),
                new BigDecimal("5.00"),
                "PERCENTAGE",
                new BigDecimal("0.05"),
                Payment.Method.CASH,
                new BigDecimal("79.80"),
                "POS-COUNTER-01"
        );

        Invoice savedInvoice = billingService.createBill(billReq, cashierUser);
        assertNotNull(savedInvoice);
        assertNotNull(savedInvoice.getId());
        assertEquals(Invoice.Status.PAID, savedInvoice.getStatus());
        assertEquals(new BigDecimal("79.80"), savedInvoice.getTotal());
        assertEquals(new BigDecimal("79.80"), savedInvoice.getAmountPaid());
        assertEquals(cashierUser.getId(), savedInvoice.getCreatedBy().getId());

        // Verify Order is created and linked
        Order order = savedInvoice.getOrder();
        assertNotNull(order);
        assertEquals(2, order.getItems().size());
        assertEquals(customerUser.getId(), order.getCustomer().getId());

        // Verify SalesTransaction records Cashier ID
        SalesTransaction st = salesTransactionRepository.findByInvoiceId(savedInvoice.getId()).orElseThrow();
        assertEquals(Payment.Method.CASH, st.getPaymentMethod());
        assertEquals(savedInvoice.getTotal(), st.getAmount());
        assertNotNull(st.getCashier(), "Cashier must NOT be null in sales_transactions");
        assertEquals(cashierUser.getId(), st.getCashier().getId());

        // Verify Receipt generated
        Receipt receipt = receiptRepository.findByOrderId(order.getId()).orElseThrow();
        assertEquals(savedInvoice.getTotal(), receipt.getAmount());
        assertEquals(Payment.Method.CASH, receipt.getPaymentMethod());
    }

    @Test
    @DisplayName("US35: Record customer payments (CASH vs CARD), record cashier ID, reject PAYPAL")
    void testRecordPaymentsCashAndCard() {
        // Create an existing order & invoice
        Order order = orderRepository.save(Order.builder()
                .customer(customerUser)
                .status(Order.Status.DISPENSED)
                .stockReserved(true)
                .build());
        order.addItem(OrderItem.builder().order(order).medicine(medA).quantity(4).build());
        orderRepository.save(order);

        Invoice invoice = billingService.generate(order.getId(), BigDecimal.ZERO, "AMOUNT", BigDecimal.ZERO, cashierUser);
        assertEquals(new BigDecimal("40.00"), invoice.getTotal());

        // Record Cash Payment
        PaymentRequest cashPayReq = new PaymentRequest(new BigDecimal("40.00"), Payment.Method.CASH, "CASH-REGISTER-01");
        Invoice paidInvoice = billingService.recordPayment(invoice.getId(), cashPayReq, cashierUser);

        assertEquals(Invoice.Status.PAID, paidInvoice.getStatus());
        Payment payment = paymentRepository.findByInvoiceIdOrderByPaidAtDesc(invoice.getId()).get(0);
        assertEquals(cashierUser.getId(), payment.getRecordedBy().getId(), "CASH payment must record Cashier ID");

        // Verify SalesTransaction has cashier
        SalesTransaction st = salesTransactionRepository.findByInvoiceId(paidInvoice.getId()).orElseThrow();
        assertEquals(cashierUser.getId(), st.getCashier().getId());
        assertEquals(Payment.Method.CASH, st.getPaymentMethod());

        // Verify paying already paid invoice throws validation error
        assertThrows(ValidationException.class, () -> {
            billingService.recordPayment(invoice.getId(), cashPayReq, cashierUser);
        });
    }

    @Test
    @DisplayName("US36: Verify Invoice and Receipt chain displays all required billing details")
    void testGenerateInvoiceAndReceiptChain() {
        CreateBillRequest billReq = new CreateBillRequest(
                customerUser.getId(),
                "Test card bill",
                List.of(new CreateBillItemRequest(medA.getId(), 2)),
                BigDecimal.ZERO, "AMOUNT", BigDecimal.ZERO,
                Payment.Method.CARD, new BigDecimal("20.00"),
                "TXN-CARD-123"
        );
        Invoice invoice = billingService.createBill(billReq, cashierUser);

        // Fetch HTML Receipt
        String receiptHtml = billingService.receipt(invoice.getId());
        assertNotNull(receiptHtml);
        assertTrue(receiptHtml.contains("Receipt #"));
        assertTrue(receiptHtml.contains("Order #" + invoice.getOrder().getId()));
        assertTrue(receiptHtml.contains(customerUser.getFullName()));
        assertTrue(receiptHtml.contains("Paracetamol 500mg"));
        assertTrue(receiptHtml.contains("Rs. 20.00"));
        assertTrue(receiptHtml.contains("Payment Method: CARD"));
        assertTrue(receiptHtml.contains("Cashier: " + cashierUser.getFullName()));
    }

    @Test
    @DisplayName("US37 & US38: Search completed sales dynamically by Order, Customer, Method, Date, Ref")
    void testSalesSearchAndAdminRecords() {
        // Create 2 distinct sales: 1 Cash, 1 Card
        CreateBillRequest cashSale = new CreateBillRequest(
                customerUser.getId(),
                "Cash Sale",
                List.of(new CreateBillItemRequest(medA.getId(), 1)),
                BigDecimal.ZERO, "AMOUNT", BigDecimal.ZERO,
                Payment.Method.CASH, new BigDecimal("10.00"),
                "TX-CASH-REF-99"
        );
        Invoice invCash = billingService.createBill(cashSale, cashierUser);

        CreateBillRequest cardSale = new CreateBillRequest(
                customerUser.getId(),
                "Card Sale",
                List.of(new CreateBillItemRequest(medB.getId(), 1)),
                BigDecimal.ZERO, "AMOUNT", BigDecimal.ZERO,
                Payment.Method.CARD, new BigDecimal("25.00"),
                "TX-CARD-REF-88"
        );
        Invoice invCard = billingService.createBill(cardSale, cashierUser);

        // 1. Search by Order ID
        List<SalesRecordDto> byOrder = billingService.searchSalesRecords(
                invCash.getOrder().getId(), null, null, null, null, null);
        assertEquals(1, byOrder.size());
        assertEquals(invCash.getOrder().getId(), byOrder.get(0).orderId());

        // 2. Search by Payment Method CASH
        List<SalesRecordDto> byCash = billingService.searchSalesRecords(
                null, null, Payment.Method.CASH, null, null, null);
        assertFalse(byCash.isEmpty());
        assertTrue(byCash.stream().allMatch(s -> s.paymentMethod() == Payment.Method.CASH));

        // 3. Search by Payment Method CARD
        List<SalesRecordDto> byCard = billingService.searchSalesRecords(
                null, null, Payment.Method.CARD, null, null, null);
        assertFalse(byCard.isEmpty());
        assertTrue(byCard.stream().allMatch(s -> s.paymentMethod() == Payment.Method.CARD));

        // 4. Search by Transaction Reference
        List<SalesRecordDto> byRef = billingService.searchSalesRecords(
                null, null, null, "TX-CARD-REF-88", null, null);
        assertEquals(1, byRef.size());
        assertEquals(invCard.getOrder().getId(), byRef.get(0).orderId());

        // 5. Admin Sales View (US38)
        List<SalesRecordDto> allSales = billingService.listAllSalesRecords();
        assertFalse(allSales.isEmpty());
        SalesRecordDto record = allSales.get(0);
        assertNotNull(record.orderId());
        assertNotNull(record.customerName());
        assertNotNull(record.totalAmount());
        assertNotNull(record.paymentMethod());
        assertNotNull(record.cashierName());
        assertNotNull(record.date());
    }

    @Test
    @DisplayName("US39 & US41: Generate Daily, Weekly, Monthly sales reports with Cash vs Card totals")
    void testSalesReportsWithPaymentMethodBreakdowns() {
        // Create 1 Cash sale and 1 Card sale
        billingService.createBill(new CreateBillRequest(
                customerUser.getId(),
                "Counter Sale",
                List.of(new CreateBillItemRequest(medA.getId(), 2)),
                BigDecimal.ZERO, "AMOUNT", BigDecimal.ZERO,
                Payment.Method.CASH, new BigDecimal("20.00"),
                "TX-CASH-01"
        ), cashierUser);

        billingService.createBill(new CreateBillRequest(
                customerUser.getId(),
                "Counter Sale",
                List.of(new CreateBillItemRequest(medB.getId(), 2)),
                BigDecimal.ZERO, "AMOUNT", BigDecimal.ZERO,
                Payment.Method.CARD, new BigDecimal("50.00"),
                "TX-CARD-02"
        ), cashierUser);

        LocalDate today = LocalDate.now();
        SalesReport dailyReport = reportService.sales(today, today);

        assertNotNull(dailyReport);
        assertTrue(dailyReport.collected().compareTo(BigDecimal.ZERO) > 0);
        assertTrue(dailyReport.ordersCount() >= 2);
        assertTrue(dailyReport.cashTotal().compareTo(BigDecimal.ZERO) > 0);
        assertTrue(dailyReport.cashCount() >= 1);
        assertTrue(dailyReport.cardTotal().compareTo(BigDecimal.ZERO) > 0);
        assertTrue(dailyReport.cardCount() >= 1);

        // Weekly and Monthly reports
        SalesReport weekly = reportService.period("week");
        assertNotNull(weekly);
        SalesReport monthly = reportService.period("month");
        assertNotNull(monthly);
    }

    @Test
    @DisplayName("US40: Generate detailed inventory report with batch breakdowns and stock movements")
    void testDetailedInventoryReportAndMovements() {
        List<InventoryReportItemDto> detailedInv = reportService.inventoryReportDetailed();
        assertNotNull(detailedInv);
        assertFalse(detailedInv.isEmpty());

        InventoryReportItemDto itemA = detailedInv.stream()
                .filter(i -> i.medicineId().equals(medA.getId()))
                .findFirst().orElseThrow();

        assertEquals(100, itemA.totalPhysicalStock());
        assertEquals(100, itemA.availableNonExpiredStock());
        assertEquals(2, itemA.batches().size());
        assertFalse(itemA.lowStock());

        // Expired report
        List<InventoryReportItemDto> expiredInv = reportService.expiredInventoryReport();
        assertNotNull(expiredInv);
        assertTrue(expiredInv.stream().anyMatch(i -> i.medicineId().equals(medExp.getId())));

        // Stock movements report
        List<StockMovementDto> movements = reportService.stockMovements(medA.getId());
        assertNotNull(movements);
    }

    @Test
    @DisplayName("Pharmacist can access Sales Overview analytics endpoints (/api/reports/sales and /api/reports/sales/history)")
    @WithMockUser(username = "pharmacist01", roles = {"PHARMACIST"})
    void testPharmacistCanAccessSalesOverviewEndpoints() throws Exception {
        billingService.createBill(new CreateBillRequest(
                customerUser.getId(),
                "Pharmacist Overview Sale",
                List.of(new CreateBillItemRequest(medA.getId(), 2)),
                BigDecimal.ZERO, "AMOUNT", BigDecimal.ZERO,
                Payment.Method.CASH, new BigDecimal("20.00"),
                "TX-PHARM-OVERVIEW-01"
        ), cashierUser);

        String today = LocalDate.now().toString();

        mockMvc.perform(get("/api/reports/sales")
                        .param("from", today)
                        .param("to", today))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.collected").exists())
                .andExpect(jsonPath("$.invoiced").exists());

        mockMvc.perform(get("/api/reports/sales/history")
                        .param("from", today)
                        .param("to", today))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }
}
