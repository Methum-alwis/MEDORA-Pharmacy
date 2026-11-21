package com.pharmacy.management.prescription;

import com.pharmacy.management.dto.PrescriptionVerificationRequest;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.repository.*;
import com.pharmacy.management.service.PrescriptionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
class PrescriptionWorkflowTest {

    @Autowired
    private PrescriptionService prescriptionService;

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private PrescriptionMedicineRepository prescriptionMedicineRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    private User customerJohn;
    private User customerSarah;
    private User adminUser;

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

        customerJohn = userRepository.findByUsername("test_john").orElseGet(() ->
                userRepository.save(User.builder()
                        .username("test_john")
                        .fullName("John Doe")
                        .email("john.doe@test.com")
                        .password("pass123")
                        .role(customerRole)
                        .active(true)
                        .createdAt(LocalDateTime.now())
                        .build()));

        customerSarah = userRepository.findByUsername("test_sarah").orElseGet(() ->
                userRepository.save(User.builder()
                        .username("test_sarah")
                        .fullName("Sarah Smith")
                        .email("sarah.smith@test.com")
                        .password("pass123")
                        .role(customerRole)
                        .active(true)
                        .createdAt(LocalDateTime.now())
                        .build()));

        adminUser = userRepository.findByUsername("test_admin_rx").orElseGet(() ->
                userRepository.save(User.builder()
                        .username("test_admin_rx")
                        .fullName("Admin Reviewer")
                        .email("admin.rx@test.com")
                        .password("pass123")
                        .role(adminRole)
                        .active(true)
                        .createdAt(LocalDateTime.now())
                        .build()));

        paracetamol = medicineRepository.findFirstByNameIgnoreCase("Paracetamol 500mg").orElseGet(() ->
                medicineRepository.save(Medicine.builder()
                        .name("Paracetamol 500mg")
                        .sku("PARA-500-TEST")
                        .stockQuantity(100)
                        .minimumStock(10)
                        .unitPrice(new BigDecimal("5.50"))
                        .active(true)
                        .build()));

        vitaminC = medicineRepository.findFirstByNameIgnoreCase("Vitamin C 1000mg").orElseGet(() ->
                medicineRepository.save(Medicine.builder()
                        .name("Vitamin C 1000mg")
                        .sku("VIT-C-1000-TEST")
                        .stockQuantity(100)
                        .minimumStock(10)
                        .unitPrice(new BigDecimal("10.00"))
                        .active(true)
                        .build()));

        amoxicillin = medicineRepository.findFirstByNameIgnoreCase("Amoxicillin 500mg").orElseGet(() ->
                medicineRepository.save(Medicine.builder()
                        .name("Amoxicillin 500mg")
                        .sku("AMOX-500-TEST")
                        .stockQuantity(100)
                        .minimumStock(10)
                        .unitPrice(new BigDecimal("12.50"))
                        .active(true)
                        .build()));

        cetirizine = medicineRepository.findFirstByNameIgnoreCase("Cetirizine 10mg").orElseGet(() ->
                medicineRepository.save(Medicine.builder()
                        .name("Cetirizine 10mg")
                        .sku("CET-10-TEST")
                        .stockQuantity(100)
                        .minimumStock(10)
                        .unitPrice(new BigDecimal("7.20"))
                        .active(true)
                        .build()));
    }

    @Test
    @DisplayName("Upload prescription creates Prescription and related PENDING Order")
    @Transactional
    void testUploadPrescriptionCreatesPendingOrder() {
        Prescription prescription = prescriptionService.uploadForPatient(
                customerJohn, "Dr. Emily Watson", "Please take with water", null);

        assertThat(prescription).isNotNull();
        assertThat(prescription.getId()).isNotNull();
        assertThat(prescription.getStatus()).isEqualTo(Prescription.Status.PENDING);
        assertThat(prescription.getPatient().getId()).isEqualTo(customerJohn.getId());

        // Check that related order was created
        Order relatedOrder = orderRepository.findFirstByPrescription(prescription).orElse(null);
        assertThat(relatedOrder).isNotNull();
        assertThat(relatedOrder.getCustomer().getId()).isEqualTo(customerJohn.getId());
        assertThat(relatedOrder.getStatus()).isEqualTo(Order.Status.PENDING);
        assertThat(relatedOrder.isStockReserved()).isFalse();
    }

    @Test
    @DisplayName("Verify Prescription 001 and Prescription 002: save medicines, confirm orders, and keep strict isolation")
    @Transactional
    void testPrescriptionVerificationAndMedicineIsolation() {
        // --- 1. Customer John uploads Prescription 001 ---
        Prescription rx001 = prescriptionService.uploadForPatient(customerJohn, "Dr. John Prescriber", "For fever", null);
        Long rx001Id = rx001.getId();

        // Admin verifies Prescription 001 with Paracetamol x 2 and Vitamin C x 1
        PrescriptionVerificationRequest request001 = PrescriptionVerificationRequest.builder()
                .items(List.of(
                        new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(paracetamol.getId(), paracetamol.getName(), 2),
                        new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(vitaminC.getId(), vitaminC.getName(), 1)
                ))
                .remarks("Verified fever & immunity regimen")
                .build();

        Prescription verifiedRx001 = prescriptionService.verify(rx001Id, request001, adminUser);

        // Assert Prescription 001 status & review metadata
        assertThat(verifiedRx001.getStatus()).isEqualTo(Prescription.Status.VERIFIED);
        assertThat(verifiedRx001.getReviewedBy().getId()).isEqualTo(adminUser.getId());
        assertThat(verifiedRx001.getReviewedAt()).isNotNull();
        assertThat(verifiedRx001.getReviewRemarks()).isEqualTo("Verified fever & immunity regimen");

        // Assert Prescription 001 medicines saved to prescription_medicines table
        List<PrescriptionMedicine> rx001Meds = prescriptionMedicineRepository.findByPrescriptionIdOrderByIdAsc(rx001Id);
        assertThat(rx001Meds).hasSize(2);
        assertThat(rx001Meds.get(0).getMedicineName()).isEqualTo("Paracetamol 500mg");
        assertThat(rx001Meds.get(0).getQuantity()).isEqualTo(2);
        assertThat(rx001Meds.get(1).getMedicineName()).isEqualTo("Vitamin C 1000mg");
        assertThat(rx001Meds.get(1).getQuantity()).isEqualTo(1);

        // Assert Order 001 was confirmed and has matching OrderItems
        Order order001 = orderRepository.findFirstByPrescription(verifiedRx001).orElseThrow();
        assertThat(order001.getStatus()).isEqualTo(Order.Status.CONFIRMED);
        assertThat(order001.isStockReserved()).isTrue();
        assertThat(order001.getItems()).hasSize(2);
        assertThat(order001.getItems().get(0).getMedicine().getName()).isEqualTo("Paracetamol 500mg");
        assertThat(order001.getItems().get(0).getQuantity()).isEqualTo(2);
        assertThat(order001.getItems().get(1).getMedicine().getName()).isEqualTo("Vitamin C 1000mg");
        assertThat(order001.getItems().get(1).getQuantity()).isEqualTo(1);

        // --- 2. Customer Sarah uploads Prescription 002 ---
        Prescription rx002 = prescriptionService.uploadForPatient(customerSarah, "Dr. Sarah Prescriber", "For infection & allergy", null);
        Long rx002Id = rx002.getId();

        // Admin verifies Prescription 002 with Amoxicillin x 1 and Cetirizine x 2
        PrescriptionVerificationRequest request002 = PrescriptionVerificationRequest.builder()
                .items(List.of(
                        new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(amoxicillin.getId(), amoxicillin.getName(), 1),
                        new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(cetirizine.getId(), cetirizine.getName(), 2)
                ))
                .remarks("Verified antibiotic course")
                .build();

        Prescription verifiedRx002 = prescriptionService.verify(rx002Id, request002, adminUser);

        // Assert Prescription 002 status
        assertThat(verifiedRx002.getStatus()).isEqualTo(Prescription.Status.VERIFIED);
        assertThat(verifiedRx002.getPatient().getId()).isEqualTo(customerSarah.getId());

        // Assert Prescription 002 medicines
        List<PrescriptionMedicine> rx002Meds = prescriptionMedicineRepository.findByPrescriptionIdOrderByIdAsc(rx002Id);
        assertThat(rx002Meds).hasSize(2);
        assertThat(rx002Meds.get(0).getMedicineName()).isEqualTo("Amoxicillin 500mg");
        assertThat(rx002Meds.get(0).getQuantity()).isEqualTo(1);
        assertThat(rx002Meds.get(1).getMedicineName()).isEqualTo("Cetirizine 10mg");
        assertThat(rx002Meds.get(1).getQuantity()).isEqualTo(2);

        // Assert Order 002 was confirmed with matching OrderItems
        Order order002 = orderRepository.findFirstByPrescription(verifiedRx002).orElseThrow();
        assertThat(order002.getStatus()).isEqualTo(Order.Status.CONFIRMED);
        assertThat(order002.getItems()).hasSize(2);
        assertThat(order002.getItems().get(0).getMedicine().getName()).isEqualTo("Amoxicillin 500mg");
        assertThat(order002.getItems().get(0).getQuantity()).isEqualTo(1);
        assertThat(order002.getItems().get(1).getMedicine().getName()).isEqualTo("Cetirizine 10mg");
        assertThat(order002.getItems().get(1).getQuantity()).isEqualTo(2);

        // --- 3. STRICT ISOLATION VERIFICATION ---
        // Prescription 001 contains ONLY its medicines
        assertThat(rx001Meds).extracting(PrescriptionMedicine::getMedicineName)
                .containsExactly("Paracetamol 500mg", "Vitamin C 1000mg")
                .doesNotContain("Amoxicillin 500mg", "Cetirizine 10mg");

        // Prescription 002 contains ONLY its medicines
        assertThat(rx002Meds).extracting(PrescriptionMedicine::getMedicineName)
                .containsExactly("Amoxicillin 500mg", "Cetirizine 10mg")
                .doesNotContain("Paracetamol 500mg", "Vitamin C 1000mg");

        // Order 001 contains ONLY Prescription 001 medicines
        assertThat(order001.getItems()).extracting(item -> item.getMedicine().getName())
                .containsExactly("Paracetamol 500mg", "Vitamin C 1000mg");

        // Order 002 contains ONLY Prescription 002 medicines
        assertThat(order002.getItems()).extracting(item -> item.getMedicine().getName())
                .containsExactly("Amoxicillin 500mg", "Cetirizine 10mg");
    }

    @Test
    @DisplayName("Removing an OrderItem must NOT remove the medicine from Prescription history")
    @Transactional
    void testRemovingOrderItemDoesNotAffectPrescriptionHistory() {
        // Create & verify prescription
        Prescription rx = prescriptionService.uploadForPatient(customerJohn, "Dr. Test", "Daily", null);
        PrescriptionVerificationRequest request = PrescriptionVerificationRequest.builder()
                .items(List.of(
                        new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(paracetamol.getId(), paracetamol.getName(), 2),
                        new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(vitaminC.getId(), vitaminC.getName(), 1)
                ))
                .build();
        Prescription verifiedRx = prescriptionService.verify(rx.getId(), request, adminUser);
        Long rxId = verifiedRx.getId();

        // Get related order
        Order order = orderRepository.findFirstByPrescription(verifiedRx).orElseThrow();
        assertThat(order.getItems()).hasSize(2);

        // Remove one OrderItem from the order
        order.getItems().remove(0); // Remove Paracetamol from order
        orderRepository.save(order);

        // Verify order now has only 1 item
        Order reloadedOrder = orderRepository.findById(order.getId()).orElseThrow();
        assertThat(reloadedOrder.getItems()).hasSize(1);

        // Verify Prescription STILL has ALL 2 medicines in prescription_medicines
        List<PrescriptionMedicine> rxMeds = prescriptionMedicineRepository.findByPrescriptionIdOrderByIdAsc(rxId);
        assertThat(rxMeds).hasSize(2);
        assertThat(rxMeds.get(0).getMedicineName()).isEqualTo("Paracetamol 500mg");
        assertThat(rxMeds.get(1).getMedicineName()).isEqualTo("Vitamin C 1000mg");
    }
}
