package com.pharmacy.management.workflow;

import com.pharmacy.management.dto.*;
import com.pharmacy.management.entity.*;
import com.pharmacy.management.repository.*;
import com.pharmacy.management.service.InventoryService;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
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
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * End-to-end workflow test for US20:
 * "As a pharmacist, I want to receive low-stock alerts, so that medicine shortages can be managed."
 * Includes Gmail email notifications, anti-duplication lifecycle, and non-expired stock isolation.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
public class PharmacistLowStockAlertWorkflowTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private JavaMailSender mailSender;

    @Autowired
    private InventoryService inventoryService;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private MedicineBatchRepository medicineBatchRepository;

    @Autowired
    private StockAlertLogRepository stockAlertLogRepository;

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

    @BeforeEach
    void setUp() {
        reset(mailSender);

        Role pharmacistRole = roleRepository.findByName(Role.RoleName.PHARMACIST)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.PHARMACIST)));
        Role cashierRole = roleRepository.findByName(Role.RoleName.CASHIER)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.CASHIER)));
        Role customerRole = roleRepository.findByName(Role.RoleName.CUSTOMER)
                .orElseGet(() -> roleRepository.save(new Role(null, Role.RoleName.CUSTOMER)));

        pharmacist = userRepository.findByUsername("pharmacist01")
                .orElseGet(() -> userRepository.findByUsername("pharmacist_us20")
                        .orElseGet(() -> userRepository.save(User.builder()
                                .username("pharmacist01")
                                .email("pharmacist.us20@northstarpharmacy.local")
                                .password("hashed_pw")
                                .fullName("Dr. LowStock Pharmacist")
                                .role(pharmacistRole)
                                .active(true)
                                .build())));
        pharmacist.setEmail("pharmacist.us20@northstarpharmacy.local");
        pharmacist.setActive(true);
        userRepository.save(pharmacist);

        // Deactivate other pharmacists to ensure exactly 1 email recipient in this test suite
        userRepository.findByRole_NameAndActiveTrue(Role.RoleName.PHARMACIST).forEach(p -> {
            if (!p.getId().equals(pharmacist.getId())) {
                p.setActive(false);
                userRepository.save(p);
            }
        });

        cashier = userRepository.findByUsername("cashier_us20")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("cashier_us20")
                        .email("cashier_us20@pharmacy.local")
                        .password("hashed_pw")
                        .fullName("Cashier Dave")
                        .role(cashierRole)
                        .active(true)
                        .build()));

        customer = userRepository.findByUsername("customer_us20")
                .orElseGet(() -> userRepository.save(User.builder()
                        .username("customer_us20")
                        .email("customer_us20@pharmacy.local")
                        .password("hashed_pw")
                        .fullName("Customer Alice")
                        .role(customerRole)
                        .active(true)
                        .build()));

        analgesicsCategory = categoryRepository.findByNameIgnoreCase("Pain & Fever")
                .orElseGet(() -> categoryRepository.save(Category.builder()
                        .name("Pain & Fever")
                        .description("Antipyretic and analgesic medications")
                        .active(true)
                        .build()));

        // Create initial medicine with 20 units stock and 10 units threshold (healthy, no alert)
        paracetamol = inventoryService.create(new MedicineRequest(
                "Paracetamol 500mg",
                "PARA-US20-01",
                20,
                10,
                new BigDecimal("4.50"),
                analgesicsCategory.getId(),
                "Effective analgesic and antipyretic medicine.",
                LocalDate.now().plusMonths(12),
                false,
                true,
                null
        ));

        entityManager.flush();
        entityManager.clear();
    }

    @Test
    @DisplayName("US20 Core Flow: Setting stock=8, threshold=10 triggers low-stock alert, sends Gmail, prevents duplicate emails on dashboard refresh, and resets on restock")
    void testLowStockAlertCompleteLifecycle() {
        // Initially, stock = 20, threshold = 10 -> Healthy stock, no alerts
        List<LowStockAlertDto> initialAlerts = inventoryService.getLowStockAlerts();
        assertTrue(initialAlerts.stream().noneMatch(a -> a.id().equals(paracetamol.getId())));
        verify(mailSender, never()).send(any(SimpleMailMessage.class));

        // Step 1 & 2: Set Paracetamol stock = 8 (below threshold of 10)
        UpdateStockRequest req = new UpdateStockRequest(null, 8, "Inventory cycle adjustment");
        inventoryService.updateStock(paracetamol.getId(), req, pharmacist);

        entityManager.flush();
        entityManager.clear();

        // Step 3: Verify dashboard / alerts query shows LOW STOCK with available quantity 8 and threshold 10
        List<LowStockAlertDto> alertsAfterDrop = inventoryService.getLowStockAlerts();
        assertEquals(1, alertsAfterDrop.size());
        LowStockAlertDto alert = alertsAfterDrop.get(0);
        assertEquals("Paracetamol 500mg", alert.name());
        assertEquals(8, alert.availableQuantity());
        assertEquals(10, alert.minimumStock());
        assertEquals("LOW_STOCK", alert.status());

        // Step 4: Verify pharmacist received Gmail alert
        ArgumentCaptor<SimpleMailMessage> msgCaptor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, times(1)).send(msgCaptor.capture());

        SimpleMailMessage sentMsg = msgCaptor.getValue();
        assertEquals("LOW STOCK ALERT - Paracetamol 500mg", sentMsg.getSubject());
        assertNotNull(sentMsg.getTo());
        assertEquals("pharmacist.us20@northstarpharmacy.local", sentMsg.getTo()[0]);

        String body = sentMsg.getText();
        assertNotNull(body);
        assertTrue(body.contains("Dear Pharmacist,"));
        assertTrue(body.contains("Medicine: Paracetamol 500mg"));
        assertTrue(body.contains("Available Stock: 8"));
        assertTrue(body.contains("Low Stock Threshold: 10"));
        assertTrue(body.contains("Status: LOW STOCK"));
        assertTrue(body.contains("Please restock this medicine."));
        assertTrue(body.contains("Pharmacy Management System"));

        // Step 5 & 6: Refresh dashboard several times -> Verify duplicate emails are NOT sent
        for (int i = 0; i < 5; i++) {
            List<LowStockAlertDto> refreshedAlerts = inventoryService.getLowStockAlerts();
            assertEquals(1, refreshedAlerts.size());
        }
        // Still exactly 1 email invocation, zero duplicates!
        verify(mailSender, times(1)).send(any(SimpleMailMessage.class));

        // Step 7: Restock medicine above threshold (e.g. to 25 units)
        UpdateStockRequest restockReq = new UpdateStockRequest(null, 25, "Restocked new shipment");
        inventoryService.updateStock(paracetamol.getId(), restockReq, pharmacist);

        entityManager.flush();
        entityManager.clear();

        // Verify alert disappears
        List<LowStockAlertDto> alertsAfterRestock = inventoryService.getLowStockAlerts();
        assertTrue(alertsAfterRestock.stream().noneMatch(a -> a.id().equals(paracetamol.getId())));

        // Step 8: Reduce stock below threshold again (e.g. to 5 units)
        UpdateStockRequest reduceReq = new UpdateStockRequest(null, 5, "Dispensed batch orders");
        inventoryService.updateStock(paracetamol.getId(), reduceReq, pharmacist);

        entityManager.flush();
        entityManager.clear();

        // Step 9: Verify a new alert is sent for the new shortage cycle!
        verify(mailSender, times(2)).send(any(SimpleMailMessage.class));

        List<LowStockAlertDto> finalAlerts = inventoryService.getLowStockAlerts();
        assertEquals(1, finalAlerts.size());
        assertEquals(5, finalAlerts.get(0).availableQuantity());
    }

    @Test
    @DisplayName("US20: Do not count expired stock as available stock")
    void testDoNotCountExpiredStockAsAvailableStock() {
        // Create an antibiotic with minimumStock = 15
        Medicine amoxicillin = inventoryService.create(new MedicineRequest(
                "Amoxicillin 250mg",
                "AMOX-US20-EXP",
                0,
                15,
                new BigDecimal("12.00"),
                analgesicsCategory.getId(),
                "Antibiotic formulation",
                null,
                true,
                true,
                null
        ));

        // Batch 1: 50 units, EXPIRED 5 days ago
        inventoryService.restock(amoxicillin.getId(), new RestockRequest(
                "BATCH-AMOX-EXPIRED",
                50,
                LocalDate.now().minusDays(5),
                "PharmaSupply",
                "Old expired shipment"
        ), pharmacist);

        // Batch 2: 6 units, valid for next 6 months
        inventoryService.restock(amoxicillin.getId(), new RestockRequest(
                "BATCH-AMOX-VALID",
                6,
                LocalDate.now().plusMonths(6),
                "PharmaSupply",
                "Fresh shipment"
        ), pharmacist);

        entityManager.flush();
        entityManager.clear();

        // Available non-expired stock must be 6, NOT 56!
        int availableStock = inventoryService.calculateAvailableStock(amoxicillin);
        assertEquals(6, availableStock);

        // Since availableStock (6) <= minimumStock (15), it must trigger a low-stock alert!
        List<LowStockAlertDto> alerts = inventoryService.getLowStockAlerts();
        LowStockAlertDto amoxAlert = alerts.stream()
                .filter(a -> a.id().equals(amoxicillin.getId()))
                .findFirst()
                .orElse(null);

        assertNotNull(amoxAlert);
        assertEquals(6, amoxAlert.availableQuantity());
        assertEquals(56, amoxAlert.totalQuantity());
        assertEquals(50, amoxAlert.expiredQuantity());
        assertEquals(15, amoxAlert.minimumStock());
        assertEquals("LOW_STOCK", amoxAlert.status());
    }

    @Test
    @DisplayName("US20: Zero available stock displays OUT_OF_STOCK status in alert")
    void testZeroAvailableStockDisplaysOutOfStock() {
        UpdateStockRequest zeroReq = new UpdateStockRequest(null, 0, "Stock exhausted");
        inventoryService.updateStock(paracetamol.getId(), zeroReq, pharmacist);

        entityManager.flush();
        entityManager.clear();

        List<LowStockAlertDto> alerts = inventoryService.getLowStockAlerts();
        LowStockAlertDto alert = alerts.stream()
                .filter(a -> a.id().equals(paracetamol.getId()))
                .findFirst()
                .orElseThrow();

        assertEquals(0, alert.availableQuantity());
        assertEquals("OUT_OF_STOCK", alert.status());
    }

    @Test
    @DisplayName("US20: MockMvc - Pharmacist can view low-stock alerts from REST API")
    @WithMockUser(username = "pharmacist_us20", roles = {"PHARMACIST"})
    void testMockMvcPharmacistCanAccessAlerts() throws Exception {
        // Set stock to 7 (<= 10)
        UpdateStockRequest req = new UpdateStockRequest(null, 7, "Stock drop");
        inventoryService.updateStock(paracetamol.getId(), req, pharmacist);

        mockMvc.perform(get("/api/pharmacist/alerts/low-stock")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$[0].name").value("Paracetamol 500mg"))
                .andExpect(jsonPath("$[0].availableQuantity").value(7))
                .andExpect(jsonPath("$[0].minimumStock").value(10))
                .andExpect(jsonPath("$[0].status").value("LOW_STOCK"));
    }

    @Test
    @DisplayName("US20: MockMvc - Pharmacist dashboard metrics reflect low-stock count")
    @WithMockUser(username = "pharmacist_us20", roles = {"PHARMACIST"})
    void testMockMvcDashboardMetricsIncludeLowStockCount() throws Exception {
        UpdateStockRequest req = new UpdateStockRequest(null, 4, "Stock drop");
        inventoryService.updateStock(paracetamol.getId(), req, pharmacist);

        mockMvc.perform(get("/api/pharmacist/dashboard")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lowStockMedicines").value(greaterThanOrEqualTo(1)));
    }

    @Test
    @DisplayName("US20: Role Security - Cashier cannot access pharmacist low-stock alerts (403 Forbidden)")
    @WithMockUser(username = "cashier_us20", roles = {"CASHIER"})
    void testCashierCannotAccessAlerts() throws Exception {
        mockMvc.perform(get("/api/pharmacist/alerts/low-stock")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("US20: Role Security - Customer cannot access pharmacist low-stock alerts (403 Forbidden)")
    @WithMockUser(username = "customer_us20", roles = {"CUSTOMER"})
    void testCustomerCannotAccessAlerts() throws Exception {
        mockMvc.perform(get("/api/pharmacist/alerts/low-stock")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("US20: Role Security - Unauthenticated user cannot access alerts (401 Unauthorized)")
    void testUnauthenticatedCannotAccessAlerts() throws Exception {
        mockMvc.perform(get("/api/pharmacist/alerts/low-stock")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized());
    }
}
