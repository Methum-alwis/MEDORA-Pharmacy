package com.pharmacy.management.workflow;

import com.pharmacy.management.dto.MedicineDetailsDto;
import com.pharmacy.management.dto.MedicineRequest;
import com.pharmacy.management.dto.RestockRequest;
import com.pharmacy.management.entity.Category;
import com.pharmacy.management.entity.Medicine;
import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.repository.CategoryRepository;
import com.pharmacy.management.repository.MedicineBatchRepository;
import com.pharmacy.management.repository.MedicineRepository;
import com.pharmacy.management.repository.RoleRepository;
import com.pharmacy.management.repository.UserRepository;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
public class PharmacistMedicineDetailsWorkflowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private InventoryService inventoryService;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private MedicineBatchRepository medicineBatchRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EntityManager entityManager;

    private User pharmacist;
    private Category antibioticsCategory;
    private Medicine amoxicillin;

    @BeforeEach
    void setUp() {
        Role pharmacistRole = roleRepository.findByName(Role.RoleName.PHARMACIST)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.PHARMACIST)));

        pharmacist = userRepository.findByUsername("test_pharmacist_us15")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("test_pharmacist_us15")
                        .email("pharm_us15@pharmacy.local")
                        .password("hashed_pw")
                        .fullName("Verified Pharmacist")
                        .role(pharmacistRole)
                        .active(true)
                        .build()));

        antibioticsCategory = categoryRepository.findByNameIgnoreCase("Antibiotics")
                .orElseGet(() -> categoryRepository.save(Category.builder()
                        .name("Antibiotics")
                        .description("Antibacterial medicines")
                        .active(true)
                        .build()));

        amoxicillin = inventoryService.create(new MedicineRequest(
                "Amoxicillin 500mg Capsules",
                "AMOX-US15-01",
                0,
                15,
                new BigDecimal("14.50"),
                antibioticsCategory.getId(),
                "Broad-spectrum bactericidal penicillin antibiotic for bacterial infections.",
                null,
                true,
                true,
                null
        ));
    }

    @Test
    @DisplayName("US15: Pharmacist can view complete medicine information with multiple separate stock batches")
    void testViewMedicineDetailsCompleteWithMultipleBatches() {
        LocalDate expiry1 = LocalDate.now().plusMonths(8);
        LocalDate expiry2 = LocalDate.now().plusMonths(4); // earlier expiry

        // Batch 1 (expires in 8 months, 40 units)
        inventoryService.restock(amoxicillin.getId(), new RestockRequest(
                "BATCH-AMOX-001",
                40,
                expiry1,
                "PharmaCorp Ltd",
                "Received via central depot"
        ), pharmacist);

        // Batch 2 (expires in 4 months, 25 units)
        inventoryService.restock(amoxicillin.getId(), new RestockRequest(
                "BATCH-AMOX-002",
                25,
                expiry2,
                "MedDistributors Inc",
                "Express temperature-controlled air shipment"
        ), pharmacist);

        // Fetch medicine details using service
        MedicineDetailsDto details = inventoryService.getMedicineDetails(amoxicillin.getId());

        assertNotNull(details);
        assertEquals(amoxicillin.getId(), details.id());
        assertEquals("Amoxicillin 500mg Capsules", details.name());
        assertEquals("AMOX-US15-01", details.sku());
        assertEquals("Antibiotics", details.categoryName());
        assertEquals("Broad-spectrum bactericidal penicillin antibiotic for bacterial infections.", details.description());
        assertEquals(new BigDecimal("14.50"), details.price());
        assertEquals(65, details.availableStock());
        assertEquals(65, details.stockQuantity());
        assertEquals(15, details.minimumStock());
        assertEquals(expiry2, details.expiryDate()); // Earliest batch expiry
        assertEquals("IN_STOCK", details.status());
        assertTrue(details.active());
        assertTrue(details.prescriptionRequired());

        // Verify multiple batches are displayed separately and sorted by expiry (FIFO)
        List<?> batches = details.batches();
        assertNotNull(batches);
        assertEquals(2, batches.size());

        var b1 = details.batches().get(0);
        assertEquals("BATCH-AMOX-002", b1.batchNumber());
        assertEquals(25, b1.quantity());
        assertEquals(25, b1.initialQuantity());
        assertEquals(expiry2, b1.expiryDate());
        assertEquals("MedDistributors Inc", b1.supplier());
        assertTrue(b1.active());

        var b2 = details.batches().get(1);
        assertEquals("BATCH-AMOX-001", b2.batchNumber());
        assertEquals(40, b2.quantity());
        assertEquals(40, b2.initialQuantity());
        assertEquals(expiry1, b2.expiryDate());
        assertEquals("PharmaCorp Ltd", b2.supplier());
        assertTrue(b2.active());
    }

    @Test
    @DisplayName("US15: Does not show incorrect or mixed batch information between different medicines")
    void testBatchIsolationBetweenMedicines() {
        // Restock amoxicillin
        inventoryService.restock(amoxicillin.getId(), new RestockRequest(
                "AMOX-BATCH-EXCLUSIVE",
                50,
                LocalDate.now().plusMonths(6),
                "Supplier A",
                null
        ), pharmacist);

        // Create a second medicine with its own batch
        Medicine paracetamol = inventoryService.create(new MedicineRequest(
                "Paracetamol 500mg Tablets",
                "PARA-US15-99",
                0,
                20,
                new BigDecimal("6.00"),
                null,
                "Analgesic and antipyretic",
                null,
                false,
                true,
                null
        ));

        inventoryService.restock(paracetamol.getId(), new RestockRequest(
                "PARA-BATCH-EXCLUSIVE",
                100,
                LocalDate.now().plusMonths(12),
                "Supplier B",
                null
        ), pharmacist);

        // Inspect amoxicillin details
        MedicineDetailsDto amoxDetails = inventoryService.getMedicineDetails(amoxicillin.getId());
        assertEquals(1, amoxDetails.batches().size());
        assertEquals("AMOX-BATCH-EXCLUSIVE", amoxDetails.batches().get(0).batchNumber());

        // Inspect paracetamol details
        MedicineDetailsDto paraDetails = inventoryService.getMedicineDetails(paracetamol.getId());
        assertEquals(1, paraDetails.batches().size());
        assertEquals("PARA-BATCH-EXCLUSIVE", paraDetails.batches().get(0).batchNumber());

        // Ensure no cross-contamination or mixed batches
        assertFalse(amoxDetails.batches().stream().anyMatch(b -> b.batchNumber().contains("PARA")));
        assertFalse(paraDetails.batches().stream().anyMatch(b -> b.batchNumber().contains("AMOX")));
    }

    @Test
    @DisplayName("US15: Viewing medicine details is strictly read-only and does not modify the medicine")
    void testViewingMedicineDoesNotModifyEntity() {
        inventoryService.restock(amoxicillin.getId(), new RestockRequest(
                "BATCH-READONLY",
                30,
                LocalDate.now().plusMonths(6),
                "Supplier RO",
                null
        ), pharmacist);

        // Ensure pending restock updates are flushed to database
        entityManager.flush();
        entityManager.clear();

        Medicine beforeView = medicineRepository.findById(amoxicillin.getId()).orElseThrow();
        Long versionBefore = beforeView.getVersion();
        Integer stockBefore = beforeView.getStockQuantity();
        BigDecimal priceBefore = beforeView.getUnitPrice();
        LocalDate expiryBefore = beforeView.getExpiryDate();

        // Perform view details
        MedicineDetailsDto details = inventoryService.getMedicineDetails(amoxicillin.getId());
        assertNotNull(details);

        entityManager.flush();
        Medicine afterView = medicineRepository.findById(amoxicillin.getId()).orElseThrow();
        assertEquals(versionBefore, afterView.getVersion(), "Entity version must not increment on view.");
        assertEquals(stockBefore, afterView.getStockQuantity(), "Stock quantity must not change on view.");
        assertEquals(priceBefore, afterView.getUnitPrice(), "Price must not change on view.");
        assertEquals(expiryBefore, afterView.getExpiryDate(), "Expiry date must not change on view.");
    }

    @Test
    @DisplayName("US15: Only authorized pharmacist can access pharmacist medicine details API (MockMvc)")
    @WithMockUser(username = "test_pharmacist", roles = {"PHARMACIST"})
    void testAuthorizedPharmacistCanAccessApi() throws Exception {
        inventoryService.restock(amoxicillin.getId(), new RestockRequest(
                "BATCH-API-001",
                45,
                LocalDate.now().plusMonths(9),
                "Api Supplier",
                "Fresh shipment"
        ), pharmacist);

        mockMvc.perform(get("/api/pharmacist/medicines/{id}", amoxicillin.getId())
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.id").value(amoxicillin.getId()))
                .andExpect(jsonPath("$.name").value("Amoxicillin 500mg Capsules"))
                .andExpect(jsonPath("$.sku").value("AMOX-US15-01"))
                .andExpect(jsonPath("$.categoryName").value("Antibiotics"))
                .andExpect(jsonPath("$.price").value(14.50))
                .andExpect(jsonPath("$.availableStock").value(45))
                .andExpect(jsonPath("$.status").value("IN_STOCK"))
                .andExpect(jsonPath("$.batches", hasSize(1)))
                .andExpect(jsonPath("$.batches[0].batchNumber").value("BATCH-API-001"))
                .andExpect(jsonPath("$.batches[0].quantity").value(45))
                .andExpect(jsonPath("$.batches[0].supplier").value("Api Supplier"));

        // Also test the alias endpoint /api/pharmacist/inventory/{id}
        mockMvc.perform(get("/api/pharmacist/inventory/{id}", amoxicillin.getId())
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(amoxicillin.getId()))
                .andExpect(jsonPath("$.name").value("Amoxicillin 500mg Capsules"));
    }

    @Test
    @DisplayName("US15: Cashier role is forbidden from accessing pharmacist medicine details API")
    @WithMockUser(username = "test_cashier", roles = {"CASHIER"})
    void testCashierCannotAccessPharmacistMedicineDetails() throws Exception {
        mockMvc.perform(get("/api/pharmacist/medicines/{id}", amoxicillin.getId())
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("US15: Customer role is forbidden from accessing pharmacist medicine details API")
    @WithMockUser(username = "test_customer", roles = {"CUSTOMER"})
    void testCustomerCannotAccessPharmacistMedicineDetails() throws Exception {
        mockMvc.perform(get("/api/pharmacist/medicines/{id}", amoxicillin.getId())
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("US15: Unauthenticated access is unauthorized (401)")
    void testUnauthenticatedCannotAccessPharmacistMedicineDetails() throws Exception {
        mockMvc.perform(get("/api/pharmacist/medicines/{id}", amoxicillin.getId())
                        .accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized());
    }
}
