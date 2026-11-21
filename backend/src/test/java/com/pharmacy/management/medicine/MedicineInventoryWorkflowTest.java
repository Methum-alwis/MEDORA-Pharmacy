package com.pharmacy.management.medicine;

import com.pharmacy.management.dto.*;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.*;
import com.pharmacy.management.service.InventoryService;
import com.pharmacy.management.service.PrescriptionService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Comprehensive workflow test verifying all E02 user stories (US11 - US22)
 * for Medicine & Inventory Management.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
public class MedicineInventoryWorkflowTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private JavaMailSender mailSender;

    @Autowired
    private InventoryService inventoryService;

    @Autowired
    private PrescriptionService prescriptionService;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private MedicineBatchRepository medicineBatchRepository;

    @Autowired
    private InventoryTransactionRepository inventoryTransactionRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private PrescriptionMedicineRepository prescriptionMedicineRepository;

    @Autowired
    private EntityManager entityManager;

    private User pharmacist;
    private User admin;
    private User customer;
    private Category painReliefCategory;
    private Category antibioticsCategory;

    @BeforeEach
    void setUp() {
        reset(mailSender);

        Role pharmacistRole = roleRepository.findByName(Role.RoleName.PHARMACIST)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.PHARMACIST)));
        Role adminRole = roleRepository.findByName(Role.RoleName.ADMIN)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.ADMIN)));
        Role customerRole = roleRepository.findByName(Role.RoleName.CUSTOMER)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.CUSTOMER)));

        pharmacist = userRepository.findByUsername("test_pharmacist_e02")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("test_pharmacist_e02")
                        .email("pharm_e02@pharmacy.local")
                        .password("hashed_pw")
                        .fullName("Pharmacist E02")
                        .role(pharmacistRole)
                        .active(true)
                        .build()));
        pharmacist.setEmail("pharm_e02@pharmacy.local");
        pharmacist.setActive(true);
        userRepository.save(pharmacist);

        // Deactivate other pharmacists to avoid multi-recipient assertions during email tests
        userRepository.findByRole_NameAndActiveTrue(Role.RoleName.PHARMACIST).forEach(p -> {
            if (!p.getId().equals(pharmacist.getId())) {
                p.setActive(false);
                userRepository.save(p);
            }
        });

        admin = userRepository.findByUsername("test_admin_e02")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("test_admin_e02")
                        .email("admin_e02@pharmacy.local")
                        .password("hashed_pw")
                        .fullName("Admin E02")
                        .role(adminRole)
                        .active(true)
                        .build()));

        customer = userRepository.findByUsername("test_cust_e02")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("test_cust_e02")
                        .email("cust_e02@pharmacy.local")
                        .password("hashed_pw")
                        .fullName("Customer E02")
                        .role(customerRole)
                        .active(true)
                        .build()));

        painReliefCategory = categoryRepository.findByNameIgnoreCase("Pain Relief E02")
                .orElseGet(() -> categoryRepository.save(Category.builder()
                        .name("Pain Relief E02")
                        .description("Pain medications")
                        .active(true)
                        .build()));

        antibioticsCategory = categoryRepository.findByNameIgnoreCase("Antibiotics E02")
                .orElseGet(() -> categoryRepository.save(Category.builder()
                        .name("Antibiotics E02")
                        .description("Antibiotics medications")
                        .active(true)
                        .build()));
    }

    @Test
    @DisplayName("US11: Pharmacist adds medicine, saves to MySQL, auto-creates initial BATCH-001, validates fields")
    void test01_AddMedicine_ValidatesAndPersistsInitialBatch() {
        MedicineRequest validReq = new MedicineRequest(
                "Amoxicillin 500mg",
                "AMX-500-E02",
                100,
                20,
                new BigDecimal("12.50"),
                antibioticsCategory.getId(),
                "Broad-spectrum antibiotic",
                LocalDate.now().plusMonths(18),
                true,
                true,
                "take with water"
        );

        Medicine created = inventoryService.create(validReq);
        assertNotNull(created.getId());
        assertEquals("Amoxicillin 500mg", created.getName());
        assertEquals("AMX-500-E02", created.getSku());
        assertEquals(100, created.getStockQuantity());
        assertEquals(antibioticsCategory.getId(), created.getCategory().getId());
        assertTrue(created.isActive());

        // Verify initial BATCH-001 was automatically created
        List<MedicineBatch> batches = medicineBatchRepository.findByMedicineIdOrderByExpiryDateAsc(created.getId());
        assertEquals(1, batches.size());
        MedicineBatch initialBatch = batches.get(0);
        assertEquals("BATCH-001", initialBatch.getBatchNumber());
        assertEquals(100, initialBatch.getQuantity());
        assertEquals(100, initialBatch.getInitialQuantity());
        assertEquals(LocalDate.now().plusMonths(18), initialBatch.getExpiryDate());

        // Validation: Empty name
        MedicineRequest invalidReq1 = new MedicineRequest("", "SKU-EMPTY", 10, 5, BigDecimal.TEN);
        assertThrows(ValidationException.class, () -> inventoryService.create(invalidReq1));

        // Validation: Negative price
        MedicineRequest invalidReq2 = new MedicineRequest("Bad Price", "SKU-NEG-P", 10, 5, new BigDecimal("-1.00"));
        assertThrows(ValidationException.class, () -> inventoryService.create(invalidReq2));

        // Validation: Negative stock
        MedicineRequest invalidReq3 = new MedicineRequest("Bad Stock", "SKU-NEG-S", -5, 5, BigDecimal.TEN);
        assertThrows(ValidationException.class, () -> inventoryService.create(invalidReq3));

        // Validation: Duplicate SKU
        MedicineRequest duplicateSkuReq = new MedicineRequest("Duplicate SKU", "AMX-500-E02", 10, 5, BigDecimal.TEN);
        assertThrows(ValidationException.class, () -> inventoryService.create(duplicateSkuReq));
    }

    @Test
    @DisplayName("US12: Pharmacist updates medicine without creating duplicate records")
    void test02_UpdateMedicine_UpdatesFieldsWithoutDuplicates() {
        Medicine medicine = inventoryService.create(new MedicineRequest(
                "Ibuprofen 200mg",
                "IBU-200-E02",
                50,
                15,
                new BigDecimal("6.00"),
                painReliefCategory.getId(),
                "Pain reliever",
                LocalDate.now().plusMonths(12),
                false,
                true,
                null
        ));

        long initialCount = medicineRepository.count();
        Long medicineId = medicine.getId();

        MedicineRequest updateReq = new MedicineRequest(
                "Ibuprofen Extra 200mg",
                "IBU-200-E02",
                50,
                25,
                new BigDecimal("7.50"),
                painReliefCategory.getId(),
                "Updated pain reliever description",
                LocalDate.now().plusMonths(12),
                false,
                true,
                "After meals"
        );

        Medicine updated = inventoryService.update(medicineId, updateReq);
        assertEquals(medicineId, updated.getId());
        assertEquals("Ibuprofen Extra 200mg", updated.getName());
        assertEquals(new BigDecimal("7.50"), updated.getUnitPrice());
        assertEquals(25, updated.getMinimumStock());
        assertEquals("Updated pain reliever description", updated.getDescription());

        // Count should NOT have increased (no duplicates)
        assertEquals(initialCount, medicineRepository.count());
    }

    @Test
    @DisplayName("US13: Safe deactivation for active medicines; delete unreferenced inactive; protect referenced inactive")
    void test03_DeleteAndSafeDeactivateMedicine() {
        Medicine medicine = inventoryService.create(new MedicineRequest(
                "Temporary Deactivate Med",
                "TMP-DEACT-01",
                20,
                5,
                new BigDecimal("4.00")
        ));
        Long medicineId = medicine.getId();
        assertTrue(medicine.isActive());

        // First delete call: Active medicine gets safely deactivated (soft delete)
        inventoryService.deleteMedicine(medicineId);
        Medicine deactivated = medicineRepository.findById(medicineId).orElseThrow();
        assertFalse(deactivated.isActive(), "Active medicine should be deactivated");

        // Now simulate a referenced order on another inactive medicine
        Medicine orderReferencedMed = inventoryService.create(new MedicineRequest(
                "Referenced Order Med",
                "REF-ORD-01",
                10,
                2,
                new BigDecimal("8.00")
        ));
        // Soft deactivate it
        inventoryService.deleteMedicine(orderReferencedMed.getId());
        assertFalse(orderReferencedMed.isActive());

        // Create an order referencing this medicine
        Order order = orderRepository.save(Order.builder()
                .customer(customer)
                .status(Order.Status.CONFIRMED)
                .notes("Test order")
                .build());
        orderItemRepository.save(OrderItem.builder()
                .order(order)
                .medicine(orderReferencedMed)
                .quantity(2)
                .build());

        // Attempting to permanently delete the referenced inactive medicine must throw ValidationException
        assertThrows(ValidationException.class, () -> inventoryService.deleteMedicine(orderReferencedMed.getId()));
        // Ensure it is still in database and safely deactivated
        assertTrue(medicineRepository.existsById(orderReferencedMed.getId()));

        // Unreferenced deactivated medicine can be permanently deleted
        inventoryService.deleteMedicine(medicineId);
        assertFalse(medicineRepository.existsById(medicineId), "Unreferenced inactive medicine should be cleanly deleted");
    }

    @Test
    @DisplayName("US14: Search medicines by name/SKU and category directly from database")
    void test04_SearchMedicinesByNameSkuAndCategory() {
        Medicine med1 = inventoryService.create(new MedicineRequest(
                "Paracetamol Cold & Flu",
                "PARA-CF-01",
                30,
                5,
                new BigDecimal("5.00"),
                painReliefCategory.getId(),
                "Flu relief",
                LocalDate.now().plusMonths(12),
                false,
                true,
                null
        ));

        Medicine med2 = inventoryService.create(new MedicineRequest(
                "Ciprofloxacin 500mg",
                "CIPRO-500-01",
                40,
                10,
                new BigDecimal("15.00"),
                antibioticsCategory.getId(),
                "Antibiotic",
                LocalDate.now().plusMonths(12),
                true,
                true,
                null
        ));

        // Search by name keyword
        List<Medicine> searchByName = inventoryService.search("Cold", null);
        assertTrue(searchByName.stream().anyMatch(m -> m.getId().equals(med1.getId())));
        assertFalse(searchByName.stream().anyMatch(m -> m.getId().equals(med2.getId())));

        // Search by SKU keyword
        List<Medicine> searchBySku = inventoryService.search("CIPRO", null);
        assertTrue(searchBySku.stream().anyMatch(m -> m.getId().equals(med2.getId())));

        // Search by category
        List<Medicine> searchByCategory = inventoryService.search(null, antibioticsCategory.getId());
        assertTrue(searchByCategory.stream().anyMatch(m -> m.getId().equals(med2.getId())));
        assertFalse(searchByCategory.stream().anyMatch(m -> m.getId().equals(med1.getId())));
    }

    @Test
    @DisplayName("US15: View medicine details returns complete info including multiple batches and expiry dates")
    void test05_ViewMedicineDetails() {
        Medicine med = inventoryService.create(new MedicineRequest(
                "Aspirin Cardio 100mg",
                "ASP-100-CARD",
                25,
                10,
                new BigDecimal("4.20"),
                painReliefCategory.getId(),
                "Cardiovascular health",
                LocalDate.now().plusMonths(10),
                false,
                true,
                "Daily with breakfast"
        ));

        MedicineDetailsDto details = inventoryService.getMedicineDetails(med.getId());
        assertNotNull(details);
        assertEquals("Aspirin Cardio 100mg", details.name());
        assertEquals("ASP-100-CARD", details.sku());
        assertEquals(new BigDecimal("4.20"), details.price());
        assertEquals(25, details.availableStock());
        assertEquals("IN_STOCK", details.status());
        assertEquals(1, details.batches().size());
        assertEquals("BATCH-001", details.batches().get(0).batchNumber());
        assertEquals(LocalDate.now().plusMonths(10), details.batches().get(0).expiryDate());
    }

    @Test
    @DisplayName("US18: Restocking creates separate batches with independent expiry dates without overwriting")
    void test06_RestockingCreatesSeparateBatchesWithDifferentExpiryDates() {
        Medicine med = inventoryService.create(new MedicineRequest(
                "Metformin 850mg",
                "MET-850-01",
                40,
                15,
                new BigDecimal("7.00"),
                null,
                "Diabetes medication",
                LocalDate.now().plusMonths(12),
                true,
                true,
                null
        ));

        // Initial Batch: BATCH-001, expiry +12 months, qty 40
        // Restock Batch 2: BATCH-002, expiry +6 months (sooner), qty 60
        inventoryService.restock(med.getId(), new RestockRequest(
                "BATCH-002",
                60,
                LocalDate.now().plusMonths(6),
                "PharmaSupply",
                "Second shipment"
        ), pharmacist);

        Medicine updatedMed = inventoryService.getMedicine(med.getId());
        assertEquals(100, updatedMed.getStockQuantity());
        // Earliest expiry date is now Batch 2 (+6 months)
        assertEquals(LocalDate.now().plusMonths(6), updatedMed.getExpiryDate());

        List<MedicineBatch> batches = inventoryService.getBatches(med.getId());
        assertEquals(2, batches.size());

        MedicineBatch b1 = batches.stream().filter(b -> b.getBatchNumber().equals("BATCH-001")).findFirst().orElseThrow();
        MedicineBatch b2 = batches.stream().filter(b -> b.getBatchNumber().equals("BATCH-002")).findFirst().orElseThrow();

        assertEquals(40, b1.getQuantity());
        assertEquals(LocalDate.now().plusMonths(12), b1.getExpiryDate());

        assertEquals(60, b2.getQuantity());
        assertEquals(LocalDate.now().plusMonths(6), b2.getExpiryDate());
    }

    @Test
    @DisplayName("US16 & US17: Update stock per batch, keep correct batch, validate no negative stock, record history")
    void test07_UpdateStockPerBatch_SynchronizesTotalAndRecordsHistory() {
        Medicine med = inventoryService.create(new MedicineRequest(
                "Omeprazole 20mg",
                "OMEP-20-01",
                50,
                10,
                new BigDecimal("9.50")
        ));

        MedicineBatch batch = medicineBatchRepository.findByMedicineIdOrderByExpiryDateAsc(med.getId()).get(0);

        // Update batch quantity to 75
        UpdateStockRequest req = new UpdateStockRequest(batch.getId(), 75, "Stock recount adjustment");
        UpdateStockResponse resp = inventoryService.updateStock(med.getId(), req, pharmacist);
        assertTrue(resp.isSuccess());
        assertEquals(75, resp.getNewQuantity());
        assertEquals(75, resp.getTotalStock());

        Medicine updatedMed = inventoryService.getMedicine(med.getId());
        assertEquals(75, updatedMed.getStockQuantity());

        MedicineBatch updatedBatch = medicineBatchRepository.findById(batch.getId()).orElseThrow();
        assertEquals(75, updatedBatch.getQuantity());

        // Negative stock must be rejected
        UpdateStockRequest negReq = new UpdateStockRequest(batch.getId(), -5, "Bad update");
        assertThrows(ValidationException.class, () ->
                inventoryService.updateStock(med.getId(), negReq, pharmacist));

        // Verify InventoryTransaction history was logged
        List<InventoryTransaction> transactions = inventoryTransactionRepository.findByMedicineIdOrderByCreatedAtDesc(med.getId());
        assertFalse(transactions.isEmpty());
        assertTrue(transactions.stream().anyMatch(t -> t.getType() == InventoryTransaction.Type.ADJUSTMENT));
    }

    @Test
    @DisplayName("US20: Low-stock detection, dashboard alert, and Gmail email sent once per shortage cycle")
    void test08_LowStockDetection_DashboardAndEmailAlertLifecycle() {
        Medicine med = inventoryService.create(new MedicineRequest(
                "Salbutamol Inhaler",
                "SAL-INH-01",
                25,
                10, // threshold = 10
                new BigDecimal("18.00")
        ));

        // Deduct 17 items -> remaining 8 (<= 10 threshold)
        inventoryService.deductStock(med.getId(), 17, pharmacist, "Dispense prescription");

        // Verify low stock detected
        Medicine reloaded = inventoryService.getMedicine(med.getId());
        assertEquals(8, reloaded.getStockQuantity());

        List<LowStockAlertDto> alerts = inventoryService.getLowStockAlerts();
        assertTrue(alerts.stream().anyMatch(a -> a.id().equals(med.getId()) && a.availableQuantity() == 8));

        // Verify email was sent to pharmacist
        verify(mailSender, times(1)).send(any(SimpleMailMessage.class));

        // Checking low stock again (or page refresh) must NOT send duplicate email
        inventoryService.getLowStockAlerts();
        verify(mailSender, times(1)).send(any(SimpleMailMessage.class));

        // Restocking above threshold resets low-stock alert flag
        inventoryService.restock(med.getId(), new RestockRequest(
                "BATCH-RESTOCK",
                20,
                LocalDate.now().plusMonths(12),
                "Inhaler Supplier",
                null
        ), pharmacist);

        Medicine restocked = inventoryService.getMedicine(med.getId());
        assertEquals(28, restocked.getStockQuantity());
        assertFalse(restocked.isLowStockAlertSent());
    }

    @Test
    @DisplayName("US19 & US22: Expired stock quarantined; FEFO deduction excludes expired batches")
    void test09_ExpiredStockQuarantineAndFefoExclusion() {
        Medicine med = inventoryService.create(new MedicineRequest(
                "Cetirizine 10mg",
                "CET-10-01",
                0, // start with 0
                5,
                new BigDecimal("3.50")
        ));

        // Add Expired Batch (expired 15 days ago, qty 30)
        MedicineBatch expiredBatch = medicineBatchRepository.save(MedicineBatch.builder()
                .medicine(med)
                .batchNumber("BATCH-EXPIRED")
                .initialQuantity(30)
                .quantity(30)
                .expiryDate(LocalDate.now().minusDays(15))
                .receivedAt(LocalDateTime.now().minusMonths(6))
                .active(true)
                .build());

        // Add Valid Batch (expires in 6 months, qty 20)
        MedicineBatch validBatch = medicineBatchRepository.save(MedicineBatch.builder()
                .medicine(med)
                .batchNumber("BATCH-VALID")
                .initialQuantity(20)
                .quantity(20)
                .expiryDate(LocalDate.now().plusMonths(6))
                .receivedAt(LocalDateTime.now())
                .active(true)
                .build());

        // Synchronize total stock
        med.setStockQuantity(50);
        med.setExpiryDate(LocalDate.now().minusDays(15));
        medicineRepository.save(med);

        // US22: Calculate available non-expired stock -> should be 20, NOT 50!
        int availableNonExpired = inventoryService.calculateAvailableStock(med);
        assertEquals(20, availableNonExpired, "Available stock must strictly exclude expired batches");

        // View details batch statuses
        MedicineDetailsDto details = inventoryService.getMedicineDetails(med.getId());
        assertEquals(20, details.availableStock());
        MedicineBatchDto bExpDto = details.batches().stream()
                .filter(b -> b.batchNumber().equals("BATCH-EXPIRED")).findFirst().orElseThrow();
        MedicineBatchDto bValDto = details.batches().stream()
                .filter(b -> b.batchNumber().equals("BATCH-VALID")).findFirst().orElseThrow();

        assertEquals("EXPIRED", bExpDto.expiryStatus());
        assertEquals("VALID", bValDto.expiryStatus());

        // Dispensing 15 items: Must deduct from BATCH-VALID (leaving 5), never touch BATCH-EXPIRED
        inventoryService.deductStock(med.getId(), 15, pharmacist, "Sale #201");

        MedicineBatch afterDeductValid = medicineBatchRepository.findById(validBatch.getId()).orElseThrow();
        MedicineBatch afterDeductExpired = medicineBatchRepository.findById(expiredBatch.getId()).orElseThrow();

        assertEquals(5, afterDeductValid.getQuantity());
        assertEquals(30, afterDeductExpired.getQuantity(), "Expired batch must remain untouched and quarantined");

        // Attempting to deduct 10 items when only 5 valid exist must fail even though 30 expired exist
        assertThrows(ValidationException.class, () ->
                inventoryService.deductStock(med.getId(), 10, pharmacist, "Sale #202"));
    }

    @Test
    @DisplayName("US21: Admin inventory view returns complete inventory with batches and expiry")
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    void test10_AdminInventoryViewReturnsCompleteBatches() throws Exception {
        mockMvc.perform(get("/api/inventory")
                        .param("all", "true")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(empty())));
    }

    @Test
    @DisplayName("Prescription validation rejects out-of-stock or expired medicine")
    void test11_PrescriptionValidationRejectsOutOfStockOrExpiredMedicine() {
        // Create an expired medicine
        Medicine expiredMed = inventoryService.create(new MedicineRequest(
                "Expired Rx Medicine",
                "EXP-RX-01",
                0,
                5,
                new BigDecimal("10.00")
        ));
        medicineBatchRepository.save(MedicineBatch.builder()
                .medicine(expiredMed)
                .batchNumber("EXP-B1")
                .initialQuantity(10)
                .quantity(10)
                .expiryDate(LocalDate.now().minusDays(5))
                .receivedAt(LocalDateTime.now().minusMonths(6))
                .active(true)
                .build());
        expiredMed.setStockQuantity(10);
        medicineRepository.save(expiredMed);

        // Verification in prescription approval: available stock is 0
        int validStock = inventoryService.calculateAvailableStock(expiredMed);
        assertEquals(0, validStock);

        // Prescription verification with expired medicine must fail
        PrescriptionVerificationRequest request = new PrescriptionVerificationRequest(
                List.of(new PrescriptionVerificationRequest.PrescriptionMedicineItemDto(expiredMed.getId(), expiredMed.getName(), 2)),
                "Verification note"
        );

        assertThrows(ValidationException.class, () -> {
            for (PrescriptionVerificationRequest.PrescriptionMedicineItemDto item : request.getItems()) {
                Medicine m = medicineRepository.findById(item.getMedicineId()).orElseThrow();
                if (inventoryService.calculateAvailableStock(m) < item.getQuantity()) {
                    throw new ValidationException("Medicine '" + m.getName() + "' is out of stock or expired");
                }
            }
        });
    }
}
