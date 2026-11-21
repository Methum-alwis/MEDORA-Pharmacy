package com.pharmacy.management.prescription;

import com.pharmacy.management.dto.OrderSummaryDto;
import com.pharmacy.management.dto.PrescriptionVerificationRequest;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.*;
import com.pharmacy.management.service.OrderService;
import com.pharmacy.management.service.PrescriptionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
public class PrescriptionOrderManagementE03Test {

    @Autowired
    private PrescriptionService prescriptionService;

    @Autowired
    private OrderService orderService;

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private PrescriptionMedicineRepository prescriptionMedicineRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    private User customer1;
    private User customer2;
    private User admin;
    private User pharmacist;
    private User cashier;

    private Medicine paracetamol;
    private Medicine vitaminC;
    private Medicine amoxicillin;
    private Medicine cetirizine;

    @BeforeEach
    void setUp() {
        Role customerRole = roleRepository.findByName(Role.RoleName.CUSTOMER)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.CUSTOMER)));
        Role adminRole = roleRepository.findByName(Role.RoleName.ADMIN)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.ADMIN)));
        Role pharmacistRole = roleRepository.findByName(Role.RoleName.PHARMACIST)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.PHARMACIST)));
        Role cashierRole = roleRepository.findByName(Role.RoleName.CASHIER)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.CASHIER)));

        customer1 = userRepository.findByUsername("e03_cust1").orElseGet(() ->
                userRepository.save(User.builder()
                        .username("e03_cust1")
                        .fullName("Alice Customer")
                        .email("alice.e03@test.com")
                        .password("pass123")
                        .role(customerRole)
                        .active(true)
                        .createdAt(LocalDateTime.now())
                        .build()));

        customer2 = userRepository.findByUsername("e03_cust2").orElseGet(() ->
                userRepository.save(User.builder()
                        .username("e03_cust2")
                        .fullName("Bob Customer")
                        .email("bob.e03@test.com")
                        .password("pass123")
                        .role(customerRole)
                        .active(true)
                        .createdAt(LocalDateTime.now())
                        .build()));

        admin = userRepository.findByUsername("e03_admin").orElseGet(() ->
                userRepository.save(User.builder()
                        .username("e03_admin")
                        .fullName("Admin Officer")
                        .email("admin.e03@test.com")
                        .password("pass123")
                        .role(adminRole)
                        .active(true)
                        .createdAt(LocalDateTime.now())
                        .build()));

        pharmacist = userRepository.findByUsername("e03_pharma").orElseGet(() ->
                userRepository.save(User.builder()
                        .username("e03_pharma")
                        .fullName("Dr. Pharma")
                        .email("pharma.e03@test.com")
                        .password("pass123")
                        .role(pharmacistRole)
                        .active(true)
                        .createdAt(LocalDateTime.now())
                        .build()));

        cashier = userRepository.findByUsername("e03_cashier").orElseGet(() ->
                userRepository.save(User.builder()
                        .username("e03_cashier")
                        .fullName("Charlie Cashier")
                        .email("cashier.e03@test.com")
                        .password("pass123")
                        .role(cashierRole)
                        .active(true)
                        .createdAt(LocalDateTime.now())
                        .build()));

        paracetamol = medicineRepository.findFirstByNameIgnoreCase("Paracetamol 500mg").orElseGet(() ->
                Medicine.builder()
                        .name("Paracetamol 500mg")
                        .sku("PARA-E03-01")
                        .stockQuantity(150)
                        .minimumStock(10)
                        .active(true)
                        .build());
        paracetamol.setUnitPrice(new BigDecimal("5.50"));
        paracetamol = medicineRepository.save(paracetamol);

        vitaminC = medicineRepository.findFirstByNameIgnoreCase("Vitamin C 1000mg").orElseGet(() ->
                medicineRepository.save(Medicine.builder()
                        .name("Vitamin C 1000mg")
                        .sku("VITC-E03-01")
                        .stockQuantity(120)
                        .minimumStock(10)
                        .unitPrice(new BigDecimal("10.00"))
                        .active(true)
                        .build()));

        amoxicillin = medicineRepository.findFirstByNameIgnoreCase("Amoxicillin 500mg").orElseGet(() ->
                medicineRepository.save(Medicine.builder()
                        .name("Amoxicillin 500mg")
                        .sku("AMOX-E03-01")
                        .stockQuantity(80)
                        .minimumStock(10)
                        .unitPrice(new BigDecimal("12.50"))
                        .active(true)
                        .build()));

        cetirizine = medicineRepository.findFirstByNameIgnoreCase("Cetirizine 10mg").orElseGet(() ->
                medicineRepository.save(Medicine.builder()
                        .name("Cetirizine 10mg")
                        .sku("CET-E03-01")
                        .stockQuantity(90)
                        .minimumStock(10)
                        .unitPrice(new BigDecimal("7.20"))
                        .active(true)
                        .build()));
    }

    /**
     * Complete 15-step prompt flow test verifying US23 through US32.
     */
    @Test
    @DisplayName("Verify ALL 15 E03 user story prompt test steps")
    @Transactional
    void testCompleteE03PromptVerificationFlow() {
        // Step 1: Customer uploads Prescription 001
        MockMultipartFile rxFile1 = new MockMultipartFile(
                "file", "rx001.png", "image/png", "fake prescription image 1 content".getBytes());
        Prescription rx001 = prescriptionService.uploadForPatient(
                customer1, "Dr. Robert House", "Take after meals", rxFile1);

        assertThat(rx001).isNotNull();
        assertThat(rx001.getId()).isNotNull();
        assertThat(rx001.getStatus()).isEqualTo(Prescription.Status.PENDING);
        assertThat(rx001.getFileName()).isEqualTo("rx001.png");

        // Step 2: Verify NEW Order 001 is automatically created and linked
        Order order001 = orderRepository.findFirstByPrescription(rx001).orElse(null);
        assertThat(order001).isNotNull();
        assertThat(order001.getCustomer().getId()).isEqualTo(customer1.getId());
        assertThat(order001.getStatus()).isEqualTo(Order.Status.PENDING);
        assertThat(order001.getPrescription().getId()).isEqualTo(rx001.getId());
        assertThat(rx001.getRelatedOrderId()).isEqualTo(order001.getId());

        // Step 3: Admin opens Prescription 001
        Prescription openedRx001 = prescriptionService.get(rx001.getId());
        assertThat(openedRx001).isNotNull();

        // Step 4: Admin reads prescription details
        assertThat(openedRx001.getPatientName()).isEqualTo("Alice Customer");
        assertThat(openedRx001.getDoctorName()).isEqualTo("Dr. Robert House");
        assertThat(openedRx001.getNotes()).isEqualTo("Take after meals");
        assertThat(openedRx001.getStatus()).isEqualTo(Prescription.Status.PENDING);
        assertThat(openedRx001.getCreatedAt()).isNotNull();

        // Step 5: Admin selects Paracetamol x 2 and Vitamin C x 1
        PrescriptionVerificationRequest verifyRequest001 = PrescriptionVerificationRequest.builder()
                .items(List.of(
                        new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(paracetamol.getId(), paracetamol.getName(), 2),
                        new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(vitaminC.getId(), vitaminC.getName(), 1)
                ))
                .remarks("Verified clinical validity")
                .build();

        Prescription verifiedRx001 = prescriptionService.verify(rx001.getId(), verifyRequest001, admin);

        // Step 6: Verify both medicines are saved to Prescription 001
        assertThat(verifiedRx001.getStatus()).isEqualTo(Prescription.Status.VERIFIED);
        assertThat(verifiedRx001.getReviewedBy().getId()).isEqualTo(admin.getId());
        assertThat(verifiedRx001.getReviewedAt()).isNotNull();

        List<PrescriptionMedicine> rx001Meds = prescriptionMedicineRepository.findByPrescriptionIdOrderByIdAsc(rx001.getId());
        assertThat(rx001Meds).hasSize(2);
        assertThat(rx001Meds.get(0).getMedicineName()).isEqualTo("Paracetamol 500mg");
        assertThat(rx001Meds.get(0).getQuantity()).isEqualTo(2);
        assertThat(rx001Meds.get(1).getMedicineName()).isEqualTo("Vitamin C 1000mg");
        assertThat(rx001Meds.get(1).getQuantity()).isEqualTo(1);

        // Step 7: Verify both medicines are saved to Order 001 with subtotal, unit_price, medicine_name
        Order confirmedOrder001 = orderRepository.findById(order001.getId()).orElseThrow();
        assertThat(confirmedOrder001.getItems()).hasSize(2);

        OrderItem oi1 = confirmedOrder001.getItems().get(0);
        assertThat(oi1.getMedicineName()).isEqualTo("Paracetamol 500mg");
        assertThat(oi1.getQuantity()).isEqualTo(2);
        assertThat(oi1.getUnitPrice()).isEqualByComparingTo("5.50");
        assertThat(oi1.getSubtotal()).isEqualByComparingTo("11.00");

        OrderItem oi2 = confirmedOrder001.getItems().get(1);
        assertThat(oi2.getMedicineName()).isEqualTo("Vitamin C 1000mg");
        assertThat(oi2.getQuantity()).isEqualTo(1);
        assertThat(oi2.getUnitPrice()).isEqualByComparingTo("10.00");
        assertThat(oi2.getSubtotal()).isEqualByComparingTo("10.00");

        // Step 8: Confirm Order 001
        assertThat(confirmedOrder001.getStatus()).isEqualTo(Order.Status.CONFIRMED);
        assertThat(confirmedOrder001.isStockReserved()).isTrue();

        // Step 9: Create Prescription 002 with different medicines (Amoxicillin x 1, Cetirizine x 2)
        MockMultipartFile rxFile2 = new MockMultipartFile(
                "file", "rx002.pdf", "application/pdf", "fake prescription pdf content".getBytes());
        Prescription rx002 = prescriptionService.uploadForPatient(
                customer2, "Dr. James Wilson", "For seasonal allergies", rxFile2);
        Order order002 = orderRepository.findFirstByPrescription(rx002).orElseThrow();

        PrescriptionVerificationRequest verifyRequest002 = PrescriptionVerificationRequest.builder()
                .items(List.of(
                        new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(amoxicillin.getId(), amoxicillin.getName(), 1),
                        new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(cetirizine.getId(), cetirizine.getName(), 2)
                ))
                .remarks("Verified allergy regimen")
                .build();

        Prescription verifiedRx002 = prescriptionService.verify(rx002.getId(), verifyRequest002, admin);
        Order confirmedOrder002 = orderRepository.findById(order002.getId()).orElseThrow();

        // Step 10: Verify Order 002 contains ONLY Prescription 002 medicines (Strict Isolation)
        List<PrescriptionMedicine> rx002Meds = prescriptionMedicineRepository.findByPrescriptionIdOrderByIdAsc(rx002.getId());
        assertThat(rx002Meds).hasSize(2);
        assertThat(rx002Meds).extracting(PrescriptionMedicine::getMedicineName)
                .containsExactly("Amoxicillin 500mg", "Cetirizine 10mg")
                .doesNotContain("Paracetamol 500mg", "Vitamin C 1000mg");

        assertThat(confirmedOrder002.getItems()).extracting(OrderItem::getMedicineName)
                .containsExactly("Amoxicillin 500mg", "Cetirizine 10mg")
                .doesNotContain("Paracetamol 500mg", "Vitamin C 1000mg");

        assertThat(confirmedOrder001.getItems()).extracting(OrderItem::getMedicineName)
                .containsExactly("Paracetamol 500mg", "Vitamin C 1000mg")
                .doesNotContain("Amoxicillin 500mg", "Cetirizine 10mg");

        // Step 11: Verify Admin and Cashier can see both orders
        List<Order> adminOrders = orderService.searchStaff(null, null, null, null, null);
        assertThat(adminOrders).extracting(Order::getId)
                .contains(confirmedOrder001.getId(), confirmedOrder002.getId());

        // Step 12: Verify Order Details loads correctly
        Order fetchedOrder1 = orderService.get(confirmedOrder001.getId());
        assertThat(fetchedOrder1.getCustomer().getFullName()).isEqualTo("Alice Customer");
        assertThat(fetchedOrder1.getPrescription().getId()).isEqualTo(rx001.getId());
        assertThat(fetchedOrder1.getItems()).hasSize(2);

        OrderSummaryDto summary1 = OrderSummaryDto.from(fetchedOrder1, null);
        assertThat(summary1.orderType()).isEqualTo("PRESCRIPTION");
        assertThat(summary1.prescriptionId()).isEqualTo(rx001.getId());
        assertThat(summary1.customerName()).isEqualTo("Alice Customer");
        assertThat(summary1.total()).isEqualByComparingTo("21.00");

        // Step 13: Verify search works for both orders and prescriptions
        // Search orders by orderId
        List<Order> searchById = orderService.searchStaff(null, null, String.valueOf(confirmedOrder001.getId()), null, null);
        assertThat(searchById).hasSize(1);
        assertThat(searchById.get(0).getId()).isEqualTo(confirmedOrder001.getId());

        // Search orders by customer
        List<Order> searchByCust = orderService.searchStaff(null, null, "Alice", null, null);
        assertThat(searchByCust).extracting(Order::getId).contains(confirmedOrder001.getId());

        // Search orders by orderType
        List<Order> rxOrdersOnly = orderService.searchStaff(null, "PRESCRIPTION", null, null, null);
        assertThat(rxOrdersOnly).extracting(Order::getId)
                .contains(confirmedOrder001.getId(), confirmedOrder002.getId());

        // Search prescriptions by ID
        List<Prescription> searchRxById = prescriptionService.searchStaff(null, "RX-" + rx001.getId(), null, null);
        assertThat(searchRxById).hasSize(1);
        assertThat(searchRxById.get(0).getId()).isEqualTo(rx001.getId());

        // Search prescriptions by customer name
        List<Prescription> searchRxByCust = prescriptionService.searchStaff(null, "Bob Customer", null, null);
        assertThat(searchRxByCust).extracting(Prescription::getId).contains(rx002.getId());

        // Search prescriptions by status
        List<Prescription> searchRxByStatus = prescriptionService.searchStaff(Prescription.Status.VERIFIED, null, null, null);
        assertThat(searchRxByStatus).extracting(Prescription::getId)
                .contains(rx001.getId(), rx002.getId());

        // Step 14: Verify order status workflow transitions: CONFIRMED -> PROCESSING -> READY -> DISPENSED
        Order procOrder = orderService.updateStatus(confirmedOrder001.getId(), Order.Status.PROCESSING);
        assertThat(procOrder.getStatus()).isEqualTo(Order.Status.PROCESSING);

        Order readyOrder = orderService.updateStatus(confirmedOrder001.getId(), Order.Status.READY);
        assertThat(readyOrder.getStatus()).isEqualTo(Order.Status.READY);

        Order dispensedOrder = orderService.dispense(confirmedOrder001.getId(), pharmacist);
        assertThat(dispensedOrder.getStatus()).isEqualTo(Order.Status.DISPENSED);
        assertThat(dispensedOrder.getDispensedAt()).isNotNull();

        // Step 15: Verify completed order and prescription remain permanently in MySQL
        Order reloadedOrder = orderRepository.findById(confirmedOrder001.getId()).orElseThrow();
        assertThat(reloadedOrder.getStatus()).isEqualTo(Order.Status.DISPENSED);
        assertThat(reloadedOrder.getItems()).hasSize(2);

        Prescription reloadedRx = prescriptionRepository.findById(rx001.getId()).orElseThrow();
        assertThat(reloadedRx.getStatus()).isEqualTo(Prescription.Status.VERIFIED);
        assertThat(reloadedRx.getMedicines()).hasSize(2);
    }

    @Test
    @DisplayName("Verify Rejection requires a mandatory reason and persists reviewer details")
    @Transactional
    void testPrescriptionRejectionRequiresReason() {
        Prescription rx = prescriptionService.uploadForPatient(
                customer1, "Dr. Smith", "Check validity", null);

        // Blank rejection reason must throw ValidationException
        assertThatThrownBy(() -> prescriptionService.reject(rx.getId(), "   ", pharmacist))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("Rejection must include a reason");

        // Null rejection reason must throw ValidationException
        assertThatThrownBy(() -> prescriptionService.reject(rx.getId(), null, pharmacist))
                .isInstanceOf(ValidationException.class)
                .hasMessageContaining("Rejection must include a reason");

        // Valid rejection
        Prescription rejected = prescriptionService.reject(rx.getId(), "Prescription image is illegible", pharmacist);
        assertThat(rejected.getStatus()).isEqualTo(Prescription.Status.REJECTED);
        assertThat(rejected.getRejectionReason()).isEqualTo("Prescription image is illegible");
        assertThat(rejected.getReviewedBy().getId()).isEqualTo(pharmacist.getId());
        assertThat(rejected.getReviewedAt()).isNotNull();

        // Related order should be cancelled
        Order relatedOrder = orderRepository.findFirstByPrescription(rejected).orElseThrow();
        assertThat(relatedOrder.getStatus()).isEqualTo(Order.Status.CANCELLED);
    }

    @Test
    @DisplayName("Verify Customer ownership restrictions on Orders and Prescriptions")
    @Transactional
    void testCustomerDataIsolation() {
        Prescription rx1 = prescriptionService.uploadForPatient(customer1, "Dr. One", "Notes", null);
        Order order1 = orderRepository.findFirstByPrescription(rx1).orElseThrow();

        // Customer 1 can get their order
        Order c1Order = orderService.getForCustomer(order1.getId(), customer1);
        assertThat(c1Order).isNotNull();

        // Customer 2 CANNOT get Customer 1's order
        assertThatThrownBy(() -> orderService.getForCustomer(order1.getId(), customer2))
                .isInstanceOf(com.pharmacy.management.exception.ResourceNotFoundException.class);

        // Customer 2 CANNOT cancel Customer 1's order
        assertThatThrownBy(() -> orderService.cancelForCustomer(order1.getId(), customer2))
                .isInstanceOf(com.pharmacy.management.exception.ResourceNotFoundException.class);

        // Customer 1 prescriptions list contains only Customer 1's prescriptions
        List<Prescription> c1List = prescriptionService.findForPatient(customer1);
        assertThat(c1List).extracting(Prescription::getId).contains(rx1.getId());

        List<Prescription> c2List = prescriptionService.findForPatient(customer2);
        assertThat(c2List).extracting(Prescription::getId).doesNotContain(rx1.getId());
    }
}
