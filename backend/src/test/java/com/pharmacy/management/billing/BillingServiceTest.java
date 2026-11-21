package com.pharmacy.management.billing;

import com.pharmacy.management.dto.BillCalculationResponse;
import com.pharmacy.management.dto.CalculateBillRequest;
import com.pharmacy.management.dto.CreateBillItemRequest;
import com.pharmacy.management.dto.CreateBillRequest;
import com.pharmacy.management.dto.PaymentRequest;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.*;
import com.pharmacy.management.service.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BillingServiceTest {

    @Mock
    private InvoiceRepository invoiceRepository;

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private OrderService orderService;

    @Mock
    private SalesTransactionRepository salesTransactionRepository;

    @Mock
    private ReceiptRepository receiptRepository;

    @Mock
    private InventoryService inventoryService;

    @Mock
    private MedicineRepository medicineRepository;

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RoleRepository roleRepository;

    @Mock
    private ActivityLogService activityLogService;

    @InjectMocks
    private BillingService billingService;

    private Order dispensedOrder;
    private User customer;
    private User cashier;
    private Medicine medicine;

    @BeforeEach
    void setUp() {
        Role customerRole = Role.builder().id(4L).name(Role.RoleName.CUSTOMER).build();
        Role cashierRole = Role.builder().id(3L).name(Role.RoleName.CASHIER).build();

        customer = User.builder().id(10L).fullName("Alice Smith").username("alice").role(customerRole).build();
        cashier = User.builder().id(20L).fullName("John Cashier").username("cashier01").role(cashierRole).build();
        medicine = Medicine.builder().id(1L).name("Amoxicillin 500mg").unitPrice(new BigDecimal("10.00")).build();

        OrderItem item = OrderItem.builder().id(1L).medicine(medicine).quantity(2).build();

        dispensedOrder = Order.builder()
                .id(100L)
                .customer(customer)
                .status(Order.Status.DISPENSED)
                .items(List.of(item))
                .build();
    }

    @Test
    @DisplayName("Should generate invoice accurately with subtotal, discount, and tax")
    void generate_validOrder_calculatesTotal() {
        when(invoiceRepository.findByOrderId(100L)).thenReturn(Optional.empty());
        when(orderService.get(100L)).thenReturn(dispensedOrder);
        when(invoiceRepository.save(any(Invoice.class))).thenAnswer(inv -> {
            Invoice i = inv.getArgument(0);
            i.setId(1L);
            return i;
        });

        // 2 items @ $10.00 = $20.00 subtotal, discount = $2.00 -> taxable = $18.00, tax 5% = $0.90 -> total = $18.90
        Invoice invoice = billingService.generate(100L, new BigDecimal("2.00"), new BigDecimal("0.05"), cashier);

        assertThat(invoice.getSubtotal()).isEqualByComparingTo(new BigDecimal("20.00"));
        assertThat(invoice.getDiscount()).isEqualByComparingTo(new BigDecimal("2.00"));
        assertThat(invoice.getTax()).isEqualByComparingTo(new BigDecimal("0.90"));
        assertThat(invoice.getTotal()).isEqualByComparingTo(new BigDecimal("18.90"));
        assertThat(invoice.getAmountPaid()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(invoice.getStatus()).isEqualTo(Invoice.Status.ISSUED);
    }

    @Test
    @DisplayName("Should reject invoice generation for non-dispensed orders")
    void generate_pendingOrder_throwsValidationException() {
        dispensedOrder.setStatus(Order.Status.PENDING);
        when(invoiceRepository.findByOrderId(100L)).thenReturn(Optional.empty());
        when(orderService.get(100L)).thenReturn(dispensedOrder);

        assertThatThrownBy(() -> billingService.generate(100L, BigDecimal.ZERO, BigDecimal.ZERO, cashier))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("Only dispensed orders can be invoiced");
    }

    @Test
    @DisplayName("Should reject duplicate invoice for the same order")
    void generate_alreadyInvoicedOrder_throwsValidationException() {
        when(invoiceRepository.findByOrderId(100L)).thenReturn(Optional.of(new Invoice()));

        assertThatThrownBy(() -> billingService.generate(100L, BigDecimal.ZERO, BigDecimal.ZERO, cashier))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("An invoice already exists for order #100");
    }

    @Test
    @DisplayName("Should record partial payment and update balance and status")
    void recordPayment_partialAmount_updatesStatusToPartiallyPaid() {
        Invoice invoice = Invoice.builder()
                .id(1L)
                .total(new BigDecimal("100.00"))
                .amountPaid(BigDecimal.ZERO)
                .status(Invoice.Status.ISSUED)
                .payments(new ArrayList<>())
                .build();

        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(invoice));
        when(invoiceRepository.save(any(Invoice.class))).thenAnswer(inv -> inv.getArgument(0));

        PaymentRequest paymentRequest = new PaymentRequest(new BigDecimal("40.00"), Payment.Method.CARD, "VISA-1234");
        Invoice result = billingService.recordPayment(1L, paymentRequest, cashier);

        assertThat(result.getAmountPaid()).isEqualByComparingTo(new BigDecimal("40.00"));
        assertThat(result.getStatus()).isEqualTo(Invoice.Status.PARTIALLY_PAID);
        verify(paymentRepository).save(any(Payment.class));
    }

    @Test
    @DisplayName("Should update status to PAID and save SalesTransaction with authenticated cashier")
    void recordPayment_fullAmount_updatesStatusToPaidAndSavesSalesTransaction() {
        Invoice invoice = Invoice.builder()
                .id(1L)
                .total(new BigDecimal("50.00"))
                .amountPaid(BigDecimal.ZERO)
                .status(Invoice.Status.ISSUED)
                .customer(customer)
                .order(dispensedOrder)
                .payments(new ArrayList<>())
                .build();

        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(invoice));
        when(invoiceRepository.save(any(Invoice.class))).thenAnswer(inv -> inv.getArgument(0));
        when(salesTransactionRepository.findByInvoiceId(1L)).thenReturn(Optional.empty());

        PaymentRequest paymentRequest = new PaymentRequest(new BigDecimal("50.00"), Payment.Method.CASH, "CASH-1");
        Invoice result = billingService.recordPayment(1L, paymentRequest, cashier);

        assertThat(result.getAmountPaid()).isEqualByComparingTo(new BigDecimal("50.00"));
        assertThat(result.getStatus()).isEqualTo(Invoice.Status.PAID);

        ArgumentCaptor<SalesTransaction> captor = ArgumentCaptor.forClass(SalesTransaction.class);
        verify(salesTransactionRepository).save(captor.capture());
        SalesTransaction savedTx = captor.getValue();
        assertThat(savedTx.getCashier()).isNotNull();
        assertThat(savedTx.getCashier().getId()).isEqualTo(20L);
        assertThat(savedTx.getPaymentMethod()).isEqualTo(Payment.Method.CASH);
        assertThat(savedTx.getAmount()).isEqualByComparingTo(new BigDecimal("50.00"));
    }

    @Test
    @DisplayName("Should reject payment recording if cashier is null")
    void recordPayment_nullCashier_throwsValidationException() {
        PaymentRequest paymentRequest = new PaymentRequest(new BigDecimal("50.00"), Payment.Method.CASH, "CASH-1");
        assertThatThrownBy(() -> billingService.recordPayment(1L, paymentRequest, null))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("An authenticated Cashier or Admin is required");
    }

    @Test
    @DisplayName("Should reject payment recording if user is not Cashier or Admin")
    void recordPayment_customerRole_throwsValidationException() {
        PaymentRequest paymentRequest = new PaymentRequest(new BigDecimal("50.00"), Payment.Method.CASH, "CASH-1");
        assertThatThrownBy(() -> billingService.recordPayment(1L, paymentRequest, customer))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("Only users with CASHIER or ADMIN roles");
    }

    @Test
    @DisplayName("Should create counter bill for walk-in customer with immediate cash payment")
    void createBill_walkinWithCashPayment_success() {
        medicine.setStockQuantity(20);
        medicine.setActive(true);

        when(userRepository.findByUsername("walkin")).thenReturn(Optional.of(customer));
        when(medicineRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(medicine));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(201L);
            return o;
        });
        when(invoiceRepository.save(any(Invoice.class))).thenAnswer(inv -> {
            Invoice i = inv.getArgument(0);
            if (i.getId() == null) i.setId(301L);
            return i;
        });

        CreateBillRequest request = new CreateBillRequest(
                null,
                "Counter OTC Sale",
                List.of(new CreateBillItemRequest(1L, 2)),
                new BigDecimal("2.00"),
                new BigDecimal("0.05"),
                Payment.Method.CASH,
                new BigDecimal("18.90"),
                "POS-REG-1"
        );

        Invoice created = billingService.createBill(request, cashier);

        assertThat(created).isNotNull();
        assertThat(created.getSubtotal()).isEqualByComparingTo(new BigDecimal("20.00"));
        assertThat(created.getDiscount()).isEqualByComparingTo(new BigDecimal("2.00"));
        assertThat(created.getTax()).isEqualByComparingTo(new BigDecimal("0.90"));
        assertThat(created.getTotal()).isEqualByComparingTo(new BigDecimal("18.90"));
        assertThat(created.getAmountPaid()).isEqualByComparingTo(new BigDecimal("18.90"));
        assertThat(created.getStatus()).isEqualTo(Invoice.Status.PAID);

        verify(inventoryService).deductStock(eq(1L), eq(2), eq(cashier), anyString());
        ArgumentCaptor<Order> orderCaptor = ArgumentCaptor.forClass(Order.class);
        verify(orderRepository).save(orderCaptor.capture());
        assertThat(orderCaptor.getValue().getStatus()).isEqualTo(Order.Status.DISPENSED);
        assertThat(orderCaptor.getValue().getItems()).hasSize(1);

        verify(paymentRepository).save(any(Payment.class));
        verify(salesTransactionRepository).save(any(SalesTransaction.class));
        verify(receiptRepository).save(any(Receipt.class));
        verify(activityLogService).log(eq(cashier), eq("BILL_CREATED"), anyString());
    }

    @Test
    @DisplayName("Should reject counter bill creation if requested quantity exceeds stock")
    void createBill_insufficientStock_throwsValidationException() {
        medicine.setStockQuantity(1);
        medicine.setActive(true);

        when(userRepository.findByUsername("walkin")).thenReturn(Optional.of(customer));
        when(medicineRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(medicine));

        CreateBillRequest request = new CreateBillRequest(
                null,
                "Counter OTC Sale",
                List.of(new CreateBillItemRequest(1L, 5)),
                BigDecimal.ZERO,
                new BigDecimal("0.05"),
                null,
                null,
                null
        );

        assertThatThrownBy(() -> billingService.createBill(request, cashier))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("Insufficient stock");
    }

    @Test
    @DisplayName("Should reject counter bill creation with empty item list")
    void createBill_emptyItems_throwsValidationException() {
        CreateBillRequest request = new CreateBillRequest(
                null,
                "Counter OTC Sale",
                List.of(),
                BigDecimal.ZERO,
                new BigDecimal("0.05"),
                null,
                null,
                null
        );

        assertThatThrownBy(() -> billingService.createBill(request, cashier))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("At least one medication item is required");
    }

    @Test
    @DisplayName("Should reject counter bill creation if user is not Cashier or Admin")
    void createBill_unauthorizedRole_throwsValidationException() {
        CreateBillRequest request = new CreateBillRequest(
                null,
                "Counter OTC Sale",
                List.of(new CreateBillItemRequest(1L, 1)),
                BigDecimal.ZERO,
                new BigDecimal("0.05"),
                null,
                null,
                null
        );

        assertThatThrownBy(() -> billingService.createBill(request, customer))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("Only users with CASHIER or ADMIN roles");
    }

    @Test
    @DisplayName("Should create unpaid bill with status ISSUED when no payment is provided")
    void createBill_unpaidBill_statusIssued() {
        medicine.setStockQuantity(10);
        medicine.setActive(true);

        when(userRepository.findById(10L)).thenReturn(Optional.of(customer));
        when(medicineRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(medicine));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(202L);
            return o;
        });
        when(invoiceRepository.save(any(Invoice.class))).thenAnswer(inv -> {
            Invoice i = inv.getArgument(0);
            if (i.getId() == null) i.setId(302L);
            return i;
        });

        CreateBillRequest request = new CreateBillRequest(
                10L,
                "Pay Later Bill",
                List.of(new CreateBillItemRequest(1L, 1)),
                BigDecimal.ZERO,
                new BigDecimal("0.05"),
                null,
                null,
                null
        );

        Invoice created = billingService.createBill(request, cashier);

        assertThat(created.getStatus()).isEqualTo(Invoice.Status.ISSUED);
        assertThat(created.getAmountPaid()).isEqualByComparingTo(BigDecimal.ZERO);
        verify(paymentRepository, never()).save(any(Payment.class));
    }

    @Test
    @DisplayName("Should automatically calculate bill with fixed discount, tax, and change due")
    void calculateBill_fixedDiscount_calculatesTotalsAndChange() {
        medicine.setStockQuantity(20);
        medicine.setActive(true);
        when(medicineRepository.findById(1L)).thenReturn(Optional.of(medicine));

        // 2 items @ $10 = $20 subtotal, $2 discount -> $18 taxable, 5% tax = $0.90 -> total = $18.90
        // Paid $20.00 -> Change due = $1.10, Balance due = $0.00
        CalculateBillRequest request = new CalculateBillRequest(
                List.of(new CreateBillItemRequest(1L, 2)),
                new BigDecimal("2.00"),
                "AMOUNT",
                new BigDecimal("0.05"),
                new BigDecimal("20.00")
        );

        BillCalculationResponse response = billingService.calculateBill(request);

        assertThat(response).isNotNull();
        assertThat(response.subtotal()).isEqualByComparingTo(new BigDecimal("20.00"));
        assertThat(response.discount()).isEqualByComparingTo(new BigDecimal("2.00"));
        assertThat(response.taxableAmount()).isEqualByComparingTo(new BigDecimal("18.00"));
        assertThat(response.tax()).isEqualByComparingTo(new BigDecimal("0.90"));
        assertThat(response.total()).isEqualByComparingTo(new BigDecimal("18.90"));
        assertThat(response.amountPaid()).isEqualByComparingTo(new BigDecimal("20.00"));
        assertThat(response.changeDue()).isEqualByComparingTo(new BigDecimal("1.10"));
        assertThat(response.balanceDue()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(response.valid()).isTrue();
        assertThat(response.warnings()).isEmpty();
        assertThat(response.items()).hasSize(1);
        assertThat(response.items().get(0).lineTotal()).isEqualByComparingTo(new BigDecimal("20.00"));
    }

    @Test
    @DisplayName("Should automatically calculate bill with percentage discount and remaining balance")
    void calculateBill_percentageDiscount_calculatesTotalsAndBalance() {
        medicine.setStockQuantity(10);
        medicine.setActive(true);
        when(medicineRepository.findById(1L)).thenReturn(Optional.of(medicine));

        // 2 items @ $10 = $20 subtotal, 10% discount -> $2.00 discount -> $18 taxable, 5% tax = $0.90 -> total = $18.90
        // Paid $10.00 -> Change due = $0.00, Balance due = $8.90
        CalculateBillRequest request = new CalculateBillRequest(
                List.of(new CreateBillItemRequest(1L, 2)),
                new BigDecimal("10"),
                "PERCENTAGE",
                new BigDecimal("0.05"),
                new BigDecimal("10.00")
        );

        BillCalculationResponse response = billingService.calculateBill(request);

        assertThat(response).isNotNull();
        assertThat(response.subtotal()).isEqualByComparingTo(new BigDecimal("20.00"));
        assertThat(response.discount()).isEqualByComparingTo(new BigDecimal("2.00"));
        assertThat(response.discountType()).isEqualTo("PERCENTAGE");
        assertThat(response.taxableAmount()).isEqualByComparingTo(new BigDecimal("18.00"));
        assertThat(response.tax()).isEqualByComparingTo(new BigDecimal("0.90"));
        assertThat(response.total()).isEqualByComparingTo(new BigDecimal("18.90"));
        assertThat(response.changeDue()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(response.balanceDue()).isEqualByComparingTo(new BigDecimal("8.90"));
        assertThat(response.valid()).isTrue();
    }

    @Test
    @DisplayName("Should throw validation exception when discount exceeds subtotal during calculation")
    void calculateBill_discountExceedsSubtotal_throwsValidationException() {
        medicine.setStockQuantity(10);
        when(medicineRepository.findById(1L)).thenReturn(Optional.of(medicine));

        CalculateBillRequest request = new CalculateBillRequest(
                List.of(new CreateBillItemRequest(1L, 1)),
                new BigDecimal("25.00"),
                "AMOUNT",
                new BigDecimal("0.05"),
                null
        );

        assertThatThrownBy(() -> billingService.calculateBill(request))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("Discount cannot exceed the subtotal.");
    }

    @Test
    @DisplayName("Should detect warnings for insufficient stock or inactive medicines during calculation")
    void calculateBill_stockShortage_returnsWarningsAndInvalid() {
        medicine.setStockQuantity(2);
        medicine.setActive(false);
        when(medicineRepository.findById(1L)).thenReturn(Optional.of(medicine));

        CalculateBillRequest request = new CalculateBillRequest(
                List.of(new CreateBillItemRequest(1L, 5)),
                BigDecimal.ZERO,
                "AMOUNT",
                new BigDecimal("0.05"),
                null
        );

        BillCalculationResponse response = billingService.calculateBill(request);

        assertThat(response.valid()).isFalse();
        assertThat(response.warnings()).isNotEmpty();
        assertThat(response.warnings().stream().anyMatch(w -> w.contains("Insufficient stock"))).isTrue();
        assertThat(response.warnings().stream().anyMatch(w -> w.contains("inactive"))).isTrue();
    }

    @Test
    @DisplayName("Should automatically calculate bill preview for dispensed orders")
    void calculateOrderBill_dispensedOrder_calculatesAccurately() {
        when(orderService.get(100L)).thenReturn(dispensedOrder);

        // 2 items @ $10.00 = $20.00 subtotal, 15% discount -> $3.00 -> $17.00 taxable, 5% tax = $0.85 -> total = $17.85
        BillCalculationResponse response = billingService.calculateOrderBill(
                100L,
                new BigDecimal("15"),
                "PERCENTAGE",
                new BigDecimal("0.05"),
                new BigDecimal("20.00")
        );

        assertThat(response).isNotNull();
        assertThat(response.subtotal()).isEqualByComparingTo(new BigDecimal("20.00"));
        assertThat(response.discount()).isEqualByComparingTo(new BigDecimal("3.00"));
        assertThat(response.tax()).isEqualByComparingTo(new BigDecimal("0.85"));
        assertThat(response.total()).isEqualByComparingTo(new BigDecimal("17.85"));
        assertThat(response.changeDue()).isEqualByComparingTo(new BigDecimal("2.15"));
        assertThat(response.valid()).isTrue();
    }

    @Test
    @DisplayName("Should create bill with percentage discount successfully")
    void createBill_percentageDiscount_succeeds() {
        medicine.setStockQuantity(10);
        medicine.setActive(true);

        when(userRepository.findByUsername("walkin")).thenReturn(Optional.of(customer));
        when(medicineRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(medicine));
        when(orderRepository.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(501L);
            return o;
        });
        when(invoiceRepository.save(any(Invoice.class))).thenAnswer(inv -> {
            Invoice i = inv.getArgument(0);
            if (i.getId() == null) i.setId(601L);
            return i;
        });

        // Subtotal = $20, 20% discount = $4.00, Taxable = $16.00, 5% Tax = $0.80, Total = $16.80
        CreateBillRequest request = new CreateBillRequest(
                null,
                "Senior Citizen Bill",
                List.of(new CreateBillItemRequest(1L, 2)),
                new BigDecimal("20"),
                "PERCENTAGE",
                new BigDecimal("0.05"),
                Payment.Method.CASH,
                new BigDecimal("16.80"),
                "POS-SENIOR-1"
        );

        Invoice created = billingService.createBill(request, cashier);

        assertThat(created).isNotNull();
        assertThat(created.getSubtotal()).isEqualByComparingTo(new BigDecimal("20.00"));
        assertThat(created.getDiscount()).isEqualByComparingTo(new BigDecimal("4.00"));
        assertThat(created.getTax()).isEqualByComparingTo(new BigDecimal("0.80"));
        assertThat(created.getTotal()).isEqualByComparingTo(new BigDecimal("16.80"));
        assertThat(created.getStatus()).isEqualTo(Invoice.Status.PAID);
    }
}
