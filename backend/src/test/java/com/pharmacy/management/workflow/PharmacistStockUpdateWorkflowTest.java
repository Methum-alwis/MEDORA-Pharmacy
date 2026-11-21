package com.pharmacy.management.workflow;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pharmacy.management.dto.MedicineRequest;
import com.pharmacy.management.dto.RestockRequest;
import com.pharmacy.management.dto.UpdateStockRequest;
import com.pharmacy.management.dto.UpdateStockResponse;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.*;
import com.pharmacy.management.service.InventoryService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Integration and workflow test for US17:
 * "As a pharmacist, I want to update stock quantities, so that stock changes are reflected in the system."
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
public class PharmacistStockUpdateWorkflowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private InventoryService inventoryService;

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
    private EntityManager entityManager;

    private User pharmacist;
    private User cashier;
    private User customer;
    private Category analgesicsCategory;
    private Medicine paracetamol;
    private Medicine ibuprofen;
    private MedicineBatch paraBatch1;
    private MedicineBatch paraBatch2;
    private MedicineBatch ibupBatch1;

    @BeforeEach
    void setUp() {
        Role pharmacistRole = roleRepository.findByName(Role.RoleName.PHARMACIST)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.PHARMACIST)));
        Role cashierRole = roleRepository.findByName(Role.RoleName.CASHIER)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.CASHIER)));
        Role customerRole = roleRepository.findByName(Role.RoleName.CUSTOMER)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.CUSTOMER)));

        pharmacist = userRepository.findByUsername("pharmacist_us17")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("pharmacist_us17")
                        .email("pharm_us17@pharmacy.local")
                        .password("hashed_pw")
                        .fullName("Dr. Stock Pharmacist")
                        .role(pharmacistRole)
                        .active(true)
                        .build()));

        cashier = userRepository.findByUsername("cashier_us17")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("cashier_us17")
                        .email("cashier_us17@pharmacy.local")
                        .password("hashed_pw")
                        .fullName("Cashier Jane")
                        .role(cashierRole)
                        .active(true)
                        .build()));

        customer = userRepository.findByUsername("customer_us17")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("customer_us17")
                        .email("customer_us17@pharmacy.local")
                        .password("hashed_pw")
                        .fullName("Customer Bob")
                        .role(customerRole)
                        .active(true)
                        .build()));

        analgesicsCategory = categoryRepository.findByNameIgnoreCase("Analgesics")
                .orElseGet(() -> categoryRepository.save(Category.builder()
                        .name("Analgesics")
                        .description("Pain relief medications")
                        .active(true)
                        .build()));

        // Create Paracetamol
        paracetamol = inventoryService.create(new MedicineRequest(
                "Paracetamol 500mg Tablets",
                "PARA-US17-01",
                0,
                20,
                new BigDecimal("5.50"),
                analgesicsCategory.getId(),
                "Effective analgesic and antipyretic formulation.",
                null,
                true,
                false,
                null
        ));

        // Create Ibuprofen
        ibuprofen = inventoryService.create(new MedicineRequest(
                "Ibuprofen 400mg Tablets",
                "IBUP-US17-01",
                0,
                15,
                new BigDecimal("8.00"),
                analgesicsCategory.getId(),
                "Non-steroidal anti-inflammatory drug.",
                null,
                true,
                false,
                null
        ));

        // Restock Paracetamol with 2 batches
        paraBatch1 = inventoryService.restock(paracetamol.getId(), new RestockRequest(
                "BATCH-PARA-A01",
                30,
                LocalDate.now().plusMonths(6),
                "PharmaSupply Inc",
                "Initial batch A"
        ), pharmacist);

        paraBatch2 = inventoryService.restock(paracetamol.getId(), new RestockRequest(
                "BATCH-PARA-B02",
                50,
                LocalDate.now().plusMonths(12),
                "PharmaSupply Inc",
                "Initial batch B"
        ), pharmacist);

        // Restock Ibuprofen with 1 batch
        ibupBatch1 = inventoryService.restock(ibuprofen.getId(), new RestockRequest(
                "BATCH-IBUP-001",
                40,
                LocalDate.now().plusMonths(9),
                "GlobalMeds Ltd",
                "Initial ibuprofen batch"
        ), pharmacist);

        entityManager.flush();
        entityManager.clear();
    }

    @Test
    @DisplayName("US17: Pharmacist can update stock quantity on a specific batch and persist to database")
    void testUpdateBatchStockSavesToDatabase() {
        // Initial Paracetamol stock should be 30 + 50 = 80
        Medicine initialMed = medicineRepository.findById(paracetamol.getId()).orElseThrow();
        assertEquals(80, initialMed.getStockQuantity());

        // Update Batch 1 from 30 to 45 units
        UpdateStockRequest request = new UpdateStockRequest(paraBatch1.getId(), 45, "Physical inventory count adjustment");
        UpdateStockResponse response = inventoryService.updateStock(paracetamol.getId(), request, pharmacist);

        assertNotNull(response);
        assertTrue(response.isSuccess());
        assertEquals(paracetamol.getId(), response.getMedicineId());
        assertEquals(paraBatch1.getId(), response.getBatchId());
        assertEquals(30, response.getPreviousQuantity());
        assertEquals(45, response.getNewQuantity());
        assertEquals(95, response.getTotalStock()); // 45 + 50

        entityManager.flush();
        entityManager.clear();

        // Verify batch directly from MySQL
        MedicineBatch updatedBatch1 = medicineBatchRepository.findById(paraBatch1.getId()).orElseThrow();
        assertEquals(45, updatedBatch1.getQuantity());

        // Verify total medicine stock in MySQL
        Medicine updatedMed = medicineRepository.findById(paracetamol.getId()).orElseThrow();
        assertEquals(95, updatedMed.getStockQuantity());
    }

    @Test
    @DisplayName("US17: Batch isolation - updating stock on one batch does not affect other batches")
    void testBatchIsolationOnStockUpdate() {
        // Update Batch 1 from 30 to 10 units
        UpdateStockRequest request = new UpdateStockRequest(paraBatch1.getId(), 10, "Damaged stock write-off");
        inventoryService.updateStock(paracetamol.getId(), request, pharmacist);

        entityManager.flush();
        entityManager.clear();

        // Batch 1 should be 10
        MedicineBatch b1 = medicineBatchRepository.findById(paraBatch1.getId()).orElseThrow();
        assertEquals(10, b1.getQuantity());

        // Batch 2 MUST remain strictly 50 units (no mixing or cross-contamination)
        MedicineBatch b2 = medicineBatchRepository.findById(paraBatch2.getId()).orElseThrow();
        assertEquals(50, b2.getQuantity());

        // Total medicine stock is 60 (10 + 50)
        Medicine med = medicineRepository.findById(paracetamol.getId()).orElseThrow();
        assertEquals(60, med.getStockQuantity());
    }

    @Test
    @DisplayName("US17: Prevents cross-medicine batch update - batch must belong to target medicine")
    void testCannotUpdateMedicineWithBatchBelongingToAnotherMedicine() {
        // Attempt to update Paracetamol using Ibuprofen's batch ID
        UpdateStockRequest request = new UpdateStockRequest(ibupBatch1.getId(), 25, "Illegal cross-update");

        ValidationException ex = assertThrows(ValidationException.class, () ->
                inventoryService.updateStock(paracetamol.getId(), request, pharmacist)
        );
        assertTrue(ex.getMessage().contains("does not belong to"));

        entityManager.flush();
        entityManager.clear();

        // Verify Ibuprofen batch quantity remained untouched
        MedicineBatch ibupBatch = medicineBatchRepository.findById(ibupBatch1.getId()).orElseThrow();
        assertEquals(40, ibupBatch.getQuantity());
    }

    @Test
    @DisplayName("US17: Validates quantity - rejects negative stock")
    void testRejectNegativeStockQuantity() {
        UpdateStockRequest negativeRequest = new UpdateStockRequest(paraBatch1.getId(), -5, "Invalid negative count");

        ValidationException ex = assertThrows(ValidationException.class, () ->
                inventoryService.updateStock(paracetamol.getId(), negativeRequest, pharmacist)
        );
        assertTrue(ex.getMessage().toLowerCase().contains("negative"));

        entityManager.flush();
        entityManager.clear();

        // Verify database was not modified
        MedicineBatch batch = medicineBatchRepository.findById(paraBatch1.getId()).orElseThrow();
        assertEquals(30, batch.getQuantity());
    }

    @Test
    @DisplayName("US17: Stock changes are recorded in inventory transaction history (ADJUSTMENT)")
    void testStockChangeRecordsInventoryHistory() {
        int initialTxCount = inventoryTransactionRepository.findByMedicineIdOrderByCreatedAtDesc(paracetamol.getId()).size();

        // Update Batch 2 from 50 to 65 (+15 diff)
        UpdateStockRequest request = new UpdateStockRequest(paraBatch2.getId(), 65, "Cycle count addition");
        inventoryService.updateStock(paracetamol.getId(), request, pharmacist);

        entityManager.flush();
        entityManager.clear();

        List<InventoryTransaction> transactions = inventoryTransactionRepository.findByMedicineIdOrderByCreatedAtDesc(paracetamol.getId());
        assertEquals(initialTxCount + 1, transactions.size());

        InventoryTransaction latestTx = transactions.get(0);
        assertEquals(InventoryTransaction.Type.ADJUSTMENT, latestTx.getType());
        assertEquals(15, latestTx.getQuantity()); // diff is +15
        assertEquals(80, latestTx.getPreviousStock());
        assertEquals(95, latestTx.getNewStock());
        assertEquals(pharmacist.getId(), latestTx.getPerformedBy().getId());
        assertNotNull(latestTx.getReference());
        assertTrue(latestTx.getReference().contains("BATCH-PARA-B02"));
        assertTrue(latestTx.getReference().contains("Cycle count addition"));
    }

    @Test
    @DisplayName("US17: MockMvc - Pharmacist can update stock via REST API and receive updated quantities")
    @WithMockUser(username = "pharmacist_us17", roles = {"PHARMACIST"})
    void testMockMvcPharmacistCanUpdateStock() throws Exception {
        UpdateStockRequest request = new UpdateStockRequest(paraBatch1.getId(), 75, "REST API routine audit");

        mockMvc.perform(put("/api/pharmacist/medicines/{id}/stock", paracetamol.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.medicineId").value(paracetamol.getId()))
                .andExpect(jsonPath("$.batchId").value(paraBatch1.getId()))
                .andExpect(jsonPath("$.previousQuantity").value(30))
                .andExpect(jsonPath("$.newQuantity").value(75))
                .andExpect(jsonPath("$.totalStock").value(125)); // 75 + 50

        entityManager.flush();
        entityManager.clear();

        // Verify MySQL database state
        MedicineBatch b = medicineBatchRepository.findById(paraBatch1.getId()).orElseThrow();
        assertEquals(75, b.getQuantity());
        Medicine m = medicineRepository.findById(paracetamol.getId()).orElseThrow();
        assertEquals(125, m.getStockQuantity());
    }

    @Test
    @DisplayName("US17: MockMvc - Rejects negative stock via Bean Validation")
    @WithMockUser(username = "pharmacist_us17", roles = {"PHARMACIST"})
    void testMockMvcRejectsNegativeQuantityValidation() throws Exception {
        String invalidJson = """
                {
                    "batchId": %d,
                    "quantity": -10,
                    "reason": "Negative quantity should fail"
                }
                """.formatted(paraBatch1.getId());

        mockMvc.perform(put("/api/pharmacist/medicines/{id}/stock", paracetamol.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidJson))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("US17: Role Security - Cashier cannot update stock (403 Forbidden)")
    @WithMockUser(username = "cashier_us17", roles = {"CASHIER"})
    void testCashierCannotUpdateStockForbidden() throws Exception {
        UpdateStockRequest request = new UpdateStockRequest(paraBatch1.getId(), 50, "Unauthorized cashier update");

        mockMvc.perform(put("/api/pharmacist/medicines/{id}/stock", paracetamol.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("US17: Role Security - Customer cannot update stock (403 Forbidden)")
    @WithMockUser(username = "customer_us17", roles = {"CUSTOMER"})
    void testCustomerCannotUpdateStockForbidden() throws Exception {
        UpdateStockRequest request = new UpdateStockRequest(paraBatch1.getId(), 50, "Unauthorized customer update");

        mockMvc.perform(put("/api/pharmacist/medicines/{id}/stock", paracetamol.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("US17: Role Security - Unauthenticated user cannot update stock (401 Unauthorized)")
    void testUnauthenticatedCannotUpdateStockUnauthorized() throws Exception {
        UpdateStockRequest request = new UpdateStockRequest(paraBatch1.getId(), 50, "Anonymous update");

        mockMvc.perform(put("/api/pharmacist/medicines/{id}/stock", paracetamol.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("US17: Setting batch quantity to 0 deactivates batch and updates medicine stock to remaining batches")
    void testZeroQuantityDeactivatesBatch() {
        // Set Batch 1 quantity to 0
        UpdateStockRequest request = new UpdateStockRequest(paraBatch1.getId(), 0, "Depleted batch");
        UpdateStockResponse response = inventoryService.updateStock(paracetamol.getId(), request, pharmacist);

        assertEquals(0, response.getNewQuantity());
        assertEquals(50, response.getTotalStock()); // Only Batch 2 remains active

        entityManager.flush();
        entityManager.clear();

        MedicineBatch b1 = medicineBatchRepository.findById(paraBatch1.getId()).orElseThrow();
        assertEquals(0, b1.getQuantity());
        assertFalse(b1.isActive());

        Medicine m = medicineRepository.findById(paracetamol.getId()).orElseThrow();
        assertEquals(50, m.getStockQuantity());
    }

    @Test
    @DisplayName("US17: Multi-batch medicine requires batch specification - rejects ambiguous batchless update")
    void testMultiBatchRequiresBatchSpecification() {
        // Paracetamol has 2 batches; updating with batchId = null is ambiguous and must be rejected
        UpdateStockRequest ambiguousRequest = new UpdateStockRequest(null, 100, "Ambiguous update");

        ValidationException ex = assertThrows(ValidationException.class, () ->
                inventoryService.updateStock(paracetamol.getId(), ambiguousRequest, pharmacist)
        );
        assertTrue(ex.getMessage().contains("Multiple stock batches exist"));
    }

    @Test
    @DisplayName("US17: Single batch medicine can be updated when batchId is omitted")
    void testSingleBatchStockUpdateWithoutBatchId() {
        // Ibuprofen only has 1 batch (ibupBatch1, 40 units)
        UpdateStockRequest request = new UpdateStockRequest(null, 60, "Single batch implicit update");
        UpdateStockResponse response = inventoryService.updateStock(ibuprofen.getId(), request, pharmacist);

        assertNotNull(response);
        assertEquals(60, response.getNewQuantity());
        assertEquals(60, response.getTotalStock());

        entityManager.flush();
        entityManager.clear();

        MedicineBatch b = medicineBatchRepository.findById(ibupBatch1.getId()).orElseThrow();
        assertEquals(60, b.getQuantity());

        Medicine m = medicineRepository.findById(ibuprofen.getId()).orElseThrow();
        assertEquals(60, m.getStockQuantity());
    }
}
