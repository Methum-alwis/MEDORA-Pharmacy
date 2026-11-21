package com.pharmacy.management.medicine;

import com.pharmacy.management.dto.MedicineRequest;
import com.pharmacy.management.dto.RestockRequest;
import com.pharmacy.management.entity.Medicine;
import com.pharmacy.management.entity.MedicineBatch;
import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.repository.MedicineBatchRepository;
import com.pharmacy.management.repository.MedicineRepository;
import com.pharmacy.management.repository.RoleRepository;
import com.pharmacy.management.repository.UserRepository;
import com.pharmacy.management.service.InventoryService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class MedicineBatchWorkflowTest {

    @Autowired
    private InventoryService inventoryService;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private MedicineBatchRepository medicineBatchRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private UserRepository userRepository;

    private User pharmacist;
    private Medicine medicine;

    @BeforeEach
    void setUp() {
        Role pharmacistRole = roleRepository.findByName(Role.RoleName.PHARMACIST)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.PHARMACIST)));

        pharmacist = userRepository.findByUsername("test_pharmacist")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("test_pharmacist")
                        .email("pharm@test.local")
                        .password("hashed_pw")
                        .fullName("Test Pharmacist")
                        .role(pharmacistRole)
                        .active(true)
                        .build()));

        medicine = inventoryService.create(new MedicineRequest(
                "Batch Paracetamol 500mg",
                "PAR-BATCH-01",
                0,
                10,
                new BigDecimal("5.50"),
                null,
                "Batch test paracetamol",
                LocalDate.now().plusMonths(12),
                false,
                true,
                null
        ));
    }

    @Test
    void testRestockingCreatesBatchesAndUpdatesStock() {
        // Restock Batch 1 (expires in 6 months)
        RestockRequest request1 = new RestockRequest(
                "BATCH-001",
                50,
                LocalDate.now().plusMonths(6),
                "PharmaCorp",
                "First shipment"
        );
        MedicineBatch batch1 = inventoryService.restock(medicine.getId(), request1, pharmacist);

        assertNotNull(batch1.getId());
        assertEquals("BATCH-001", batch1.getBatchNumber());
        assertEquals(50, batch1.getQuantity());
        assertEquals(50, batch1.getInitialQuantity());

        Medicine updatedMed = inventoryService.getMedicine(medicine.getId());
        assertEquals(50, updatedMed.getStockQuantity());
        assertEquals(LocalDate.now().plusMonths(6), updatedMed.getExpiryDate());

        // Restock Batch 2 (expires in 3 months - earlier expiry!)
        RestockRequest request2 = new RestockRequest(
                "BATCH-002",
                30,
                LocalDate.now().plusMonths(3),
                "PharmaCorp",
                "Second shipment"
        );
        MedicineBatch batch2 = inventoryService.restock(medicine.getId(), request2, pharmacist);

        assertNotNull(batch2.getId());
        updatedMed = inventoryService.getMedicine(medicine.getId());
        assertEquals(80, updatedMed.getStockQuantity());
        // Earliest expiry should now be Batch 2's expiry
        assertEquals(LocalDate.now().plusMonths(3), updatedMed.getExpiryDate());

        List<MedicineBatch> batches = inventoryService.getBatches(medicine.getId());
        assertEquals(2, batches.size());
    }

    @Test
    void testFifoDeductionFromBatches() {
        // Create Batch 1 (expires sooner: 2 months, qty: 20)
        inventoryService.restock(medicine.getId(), new RestockRequest(
                "BATCH-EARLY",
                20,
                LocalDate.now().plusMonths(2),
                "Supplier A",
                null
        ), pharmacist);

        // Create Batch 2 (expires later: 6 months, qty: 30)
        inventoryService.restock(medicine.getId(), new RestockRequest(
                "BATCH-LATER",
                30,
                LocalDate.now().plusMonths(6),
                "Supplier B",
                null
        ), pharmacist);

        assertEquals(50, inventoryService.getMedicine(medicine.getId()).getStockQuantity());

        // Deduct 25 items -> should exhaust BATCH-EARLY (20 items) and deduct 5 from BATCH-LATER (leaving 25)
        inventoryService.deductStock(medicine.getId(), 25, pharmacist, "Test Order #100");

        Medicine updatedMed = inventoryService.getMedicine(medicine.getId());
        assertEquals(25, updatedMed.getStockQuantity());
        // Earliest active batch is now BATCH-LATER (6 months)
        assertEquals(LocalDate.now().plusMonths(6), updatedMed.getExpiryDate());

        List<MedicineBatch> batches = inventoryService.getBatches(medicine.getId());
        MedicineBatch earlyBatch = batches.stream().filter(b -> b.getBatchNumber().equals("BATCH-EARLY")).findFirst().orElseThrow();
        MedicineBatch laterBatch = batches.stream().filter(b -> b.getBatchNumber().equals("BATCH-LATER")).findFirst().orElseThrow();

        assertEquals(0, earlyBatch.getQuantity());
        assertFalse(earlyBatch.isActive());
        assertEquals(25, laterBatch.getQuantity());
        assertTrue(laterBatch.isActive());
    }
}
