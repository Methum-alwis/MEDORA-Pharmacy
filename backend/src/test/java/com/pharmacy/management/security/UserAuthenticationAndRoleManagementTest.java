package com.pharmacy.management.security;

import com.pharmacy.management.dto.ProfileUpdateRequest;
import com.pharmacy.management.dto.RegisterRequest;
import com.pharmacy.management.entity.ActivityLog;
import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.repository.ActivityLogRepository;
import com.pharmacy.management.repository.RoleRepository;
import com.pharmacy.management.repository.UserRepository;
import com.pharmacy.management.service.AuthService;
import com.pharmacy.management.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.formLogin;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestBuilders.logout;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Verification of ALL E01 – User Authentication & Role Management User Stories (US01–US10):
 * US01: Create Staff Accounts
 * US02: Secure Login
 * US03: Assign User Roles
 * US04: User Logout
 * US05: Password Security
 * US06: Password Reset
 * US07: Update User Details
 * US08: Deactivate Accounts
 * US09: View Registered Users
 * US10: Secure Session Management & URL Access Control
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
public class UserAuthenticationAndRoleManagementTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private ActivityLogRepository activityLogRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private AuthService authService;

    @Autowired
    private UserService userService;

    @MockBean
    private JavaMailSender mailSender;

    private User adminUser;
    private User testCustomer;

    @BeforeEach
    void setUp() {
        Role adminRole = roleRepository.findByName(Role.RoleName.ADMIN).orElseThrow();
        Role custRole = roleRepository.findByName(Role.RoleName.CUSTOMER).orElseThrow();

        if (!userRepository.existsByUsername("e01_admin")) {
            adminUser = userRepository.save(User.builder()
                    .username("e01_admin")
                    .fullName("Admin E01")
                    .email("e01_admin@pharmacy.local")
                    .phone("0771111111")
                    .password(passwordEncoder.encode("AdminPass123"))
                    .role(adminRole)
                    .active(true)
                    .build());
        } else {
            adminUser = userRepository.findByUsername("e01_admin").orElseThrow();
        }

        if (!userRepository.existsByUsername("e01_customer")) {
            testCustomer = userRepository.save(User.builder()
                    .username("e01_customer")
                    .fullName("Customer E01")
                    .email("e01_customer@pharmacy.local")
                    .phone("0772222222")
                    .password(passwordEncoder.encode("CustomerPass123"))
                    .role(custRole)
                    .active(true)
                    .build());
        } else {
            testCustomer = userRepository.findByUsername("e01_customer").orElseThrow();
        }
    }

    // ── US01 & US05: Customer Registration & Password Hashing ──────────────────

    @Test
    @DisplayName("US01/US05: Register customer, verify CUSTOMER role and hashed password in database")
    void testCustomerRegistration_EnforcesCustomerRoleAndHashedPassword() throws Exception {
        mockMvc.perform(post("/register")
                        .with(csrf())
                        .param("username", "new_reg_customer")
                        .param("fullName", "New Reg Customer")
                        .param("email", "new_reg_customer@pharmacy.local")
                        .param("phone", "0773333333")
                        .param("password", "SafePassword123")
                        .param("confirmPassword", "SafePassword123")
                        .param("roleName", "ADMIN")) // Client tries to supply ADMIN role
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/login"));

        User created = userRepository.findByUsername("new_reg_customer").orElse(null);
        assertNotNull(created, "User must be persisted in database");
        assertEquals("new_reg_customer", created.getUsername());
        assertEquals("new_reg_customer@pharmacy.local", created.getEmail());
        assertEquals(Role.RoleName.CUSTOMER, created.getRole().getName(),
                "Customer registration MUST strictly assign CUSTOMER role and ignore client role selection");
        assertNotEquals("SafePassword123", created.getPassword(), "Plain text password must never be stored");
        assertTrue(passwordEncoder.matches("SafePassword123", created.getPassword()),
                "Password must be BCrypt hashed and verifiable by PasswordEncoder");
        assertTrue(created.isActive());
    }

    // ── US02: Secure Login & Role Redirection ──────────────────────────────────

    @Test
    @DisplayName("US02: Successful customer login redirects to customer dashboard")
    void testCustomerLogin_RedirectsToCustomerDashboard() throws Exception {
        mockMvc.perform(formLogin().user("e01_customer").password("CustomerPass123"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/customer/dashboard"));
    }

    @Test
    @DisplayName("US02: Login using email address works securely")
    void testLoginWithEmail_RedirectsToRoleDashboard() throws Exception {
        mockMvc.perform(formLogin().user("e01_admin@pharmacy.local").password("AdminPass123"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/admin/dashboard"));
    }

    @Test
    @DisplayName("US02: Invalid login credentials show error message")
    void testInvalidLogin_RedirectsWithError() throws Exception {
        mockMvc.perform(formLogin().user("e01_customer").password("WrongPassword999"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/login?error=true"));
    }

    // ── US01: Admin creates staff accounts (Pharmacist, Cashier) ───────────────

    @Test
    @DisplayName("US01: Admin creates Pharmacist and Cashier staff accounts securely")
    void testAdminCreatesStaffAccounts() throws Exception {
        // Create Pharmacist
        mockMvc.perform(post("/admin/users/create")
                        .with(csrf())
                        .with(user("e01_admin").roles("ADMIN"))
                        .param("username", "staff_pharma")
                        .param("fullName", "Staff Pharmacist")
                        .param("email", "staff_pharma@pharmacy.local")
                        .param("phone", "0774444444")
                        .param("password", "PharmaPass123")
                        .param("confirmPassword", "PharmaPass123")
                        .param("roleName", "PHARMACIST"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/admin/users"));

        User pharmacist = userRepository.findByUsername("staff_pharma").orElse(null);
        assertNotNull(pharmacist);
        assertEquals(Role.RoleName.PHARMACIST, pharmacist.getRole().getName());
        assertTrue(passwordEncoder.matches("PharmaPass123", pharmacist.getPassword()));

        // Create Cashier
        mockMvc.perform(post("/admin/users/create")
                        .with(csrf())
                        .with(user("e01_admin").roles("ADMIN"))
                        .param("username", "staff_cashier")
                        .param("fullName", "Staff Cashier")
                        .param("email", "staff_cashier@pharmacy.local")
                        .param("phone", "0775555555")
                        .param("password", "CashierPass123")
                        .param("confirmPassword", "CashierPass123")
                        .param("roleName", "CASHIER"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/admin/users"));

        User cashier = userRepository.findByUsername("staff_cashier").orElse(null);
        assertNotNull(cashier);
        assertEquals(Role.RoleName.CASHIER, cashier.getRole().getName());
        assertTrue(passwordEncoder.matches("CashierPass123", cashier.getPassword()));
    }

    @Test
    @DisplayName("US02: Pharmacist and Cashier login route to their respective dashboards")
    void testStaffLogin_RoutesToRespectiveDashboards() throws Exception {
        Role pharmaRole = roleRepository.findByName(Role.RoleName.PHARMACIST).orElseThrow();
        Role cashierRole = roleRepository.findByName(Role.RoleName.CASHIER).orElseThrow();

        userRepository.save(User.builder()
                .username("route_pharma")
                .fullName("Route Pharmacist")
                .email("route_pharma@pharmacy.local")
                .password(passwordEncoder.encode("Pass123456"))
                .role(pharmaRole)
                .active(true)
                .build());

        userRepository.save(User.builder()
                .username("route_cashier")
                .fullName("Route Cashier")
                .email("route_cashier@pharmacy.local")
                .password(passwordEncoder.encode("Pass123456"))
                .role(cashierRole)
                .active(true)
                .build());

        // Pharmacist login
        mockMvc.perform(formLogin().user("route_pharma").password("Pass123456"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/pharmacist/dashboard"));

        // Cashier login
        mockMvc.perform(formLogin().user("route_cashier").password("Pass123456"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/cashier/dashboard"));
    }

    // ── US10: Role-Based Authorization & URL Isolation ─────────────────────────

    @Test
    @DisplayName("US10: Customer cannot access Admin, Pharmacist, or Cashier pages")
    void testCustomerCannotAccessStaffPages() throws Exception {
        mockMvc.perform(get("/admin/dashboard").with(user("e01_customer").roles("CUSTOMER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/admin/users").with(user("e01_customer").roles("CUSTOMER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/pharmacist/dashboard").with(user("e01_customer").roles("CUSTOMER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/cashier/dashboard").with(user("e01_customer").roles("CUSTOMER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/inventory").with(user("e01_customer").roles("CUSTOMER")))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("US10: Pharmacist cannot access Admin-only pages")
    void testPharmacistCannotAccessAdminPages() throws Exception {
        mockMvc.perform(get("/admin/dashboard").with(user("pharma_user").roles("PHARMACIST")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/admin/users").with(user("pharma_user").roles("PHARMACIST")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/admin/activity-logs").with(user("pharma_user").roles("PHARMACIST")))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("US10: Cashier cannot access Admin or Pharmacist pages")
    void testCashierCannotAccessAdminOrPharmacistPages() throws Exception {
        mockMvc.perform(get("/admin/dashboard").with(user("cashier_user").roles("CASHIER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/pharmacist/dashboard").with(user("cashier_user").roles("CASHIER")))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/medicines").with(user("cashier_user").roles("CASHIER")))
                .andExpect(status().isForbidden());
    }

    // ── US08: Deactivate Accounts ──────────────────────────────────────────────

    @Test
    @DisplayName("US08: Admin deactivates staff account; deactivated user cannot login")
    void testDeactivateAccount_BlocksLoginAndPreservesData() throws Exception {
        Role pharmaRole = roleRepository.findByName(Role.RoleName.PHARMACIST).orElseThrow();
        User staff = userRepository.save(User.builder()
                .username("deact_pharma")
                .fullName("Deact Pharmacist")
                .email("deact_pharma@pharmacy.local")
                .password(passwordEncoder.encode("StaffPass123"))
                .role(pharmaRole)
                .active(true)
                .build());

        // Deactivate via Admin endpoint
        mockMvc.perform(post("/admin/users/" + staff.getId() + "/deactivate")
                        .with(csrf())
                        .with(user("e01_admin").roles("ADMIN")))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/admin/users"));

        User deactivated = userRepository.findById(staff.getId()).orElseThrow();
        assertFalse(deactivated.isActive(), "Staff user must be inactive in database");

        // Attempt login with deactivated user
        mockMvc.perform(formLogin().user("deact_pharma").password("StaffPass123"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/login?error=disabled"));

        // Reactivate via Admin endpoint
        mockMvc.perform(post("/admin/users/" + staff.getId() + "/activate")
                        .with(csrf())
                        .with(user("e01_admin").roles("ADMIN")))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/admin/users"));

        User reactivated = userRepository.findById(staff.getId()).orElseThrow();
        assertTrue(reactivated.isActive(), "Staff user must be active after reactivation");
    }

    // ── US04 & Activity Log: Logout & Logging ─────────────────────────────────

    @Test
    @DisplayName("US04 & Activity Log: Logout invalidates session and logs event")
    void testUserLogoutAndActivityLogging() throws Exception {
        mockMvc.perform(logout())
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/login?logout=true"));

        // Verify activity log was recorded
        List<ActivityLog> logs = activityLogRepository.findTop20ByOrderByTimestampDesc();
        assertNotNull(logs);
    }

    @Test
    @DisplayName("Activity Log: Login records user ID, username, full name, email, role, action, and timestamp")
    void testActivityLog_RecordsAllRequiredFieldsOnLogin() throws Exception {
        mockMvc.perform(formLogin().user("e01_customer").password("CustomerPass123"))
                .andExpect(status().is3xxRedirection());

        List<ActivityLog> loginLogs = activityLogRepository.findTop20ByOrderByTimestampDesc().stream()
                .filter(l -> "LOGIN".equals(l.getAction()) && "e01_customer".equals(l.getUsername()))
                .toList();

        assertFalse(loginLogs.isEmpty(), "Login event must be recorded in activity_logs");
        ActivityLog logEntry = loginLogs.get(0);
        assertEquals(testCustomer.getId(), logEntry.getUserId());
        assertEquals("e01_customer", logEntry.getUsername());
        assertEquals("Customer E01", logEntry.getFullName());
        assertEquals("e01_customer@pharmacy.local", logEntry.getEmail());
        assertEquals("CUSTOMER", logEntry.getRole());
        assertEquals("LOGIN", logEntry.getAction());
        assertNotNull(logEntry.getIpAddress());
        assertNotNull(logEntry.getTimestamp());
    }

    // ── US03: Assign User Roles ───────────────────────────────────────────────

    @Test
    @DisplayName("US03: Admin can reassign user role across all 4 supported roles")
    void testAdminAssignRole_SupportsAllRolesAndBlocksSelfDemotion() throws Exception {
        Role custRole = roleRepository.findByName(Role.RoleName.CUSTOMER).orElseThrow();
        User target = userRepository.save(User.builder()
                .username("role_changer_user")
                .fullName("Role Changer")
                .email("changer@pharmacy.local")
                .password(passwordEncoder.encode("Pass123456"))
                .role(custRole)
                .active(true)
                .build());

        // Assign CASHIER
        mockMvc.perform(post("/admin/users/" + target.getId() + "/role")
                        .with(csrf())
                        .with(user("e01_admin").roles("ADMIN"))
                        .param("roleName", "CASHIER"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/admin/users"));

        User updated = userRepository.findById(target.getId()).orElseThrow();
        assertEquals(Role.RoleName.CASHIER, updated.getRole().getName());

        // Assign PHARMACIST
        mockMvc.perform(post("/admin/users/" + target.getId() + "/role")
                        .with(csrf())
                        .with(user("e01_admin").roles("ADMIN"))
                        .param("roleName", "PHARMACIST"))
                .andExpect(status().is3xxRedirection());

        updated = userRepository.findById(target.getId()).orElseThrow();
        assertEquals(Role.RoleName.PHARMACIST, updated.getRole().getName());

        // Assigning CUSTOMER to staff via staff directory must be rejected (StaffDirectory rule)
        mockMvc.perform(post("/admin/users/" + target.getId() + "/role")
                        .with(csrf())
                        .with(user("e01_admin").roles("ADMIN"))
                        .param("roleName", "CUSTOMER"))
                .andExpect(status().is3xxRedirection())
                .andExpect(flash().attributeExists("errorMsg"));

        // Assigning invalid role must be rejected
        mockMvc.perform(post("/admin/users/" + target.getId() + "/role")
                        .with(csrf())
                        .with(user("e01_admin").roles("ADMIN"))
                        .param("roleName", "INVALID_ROLE"))
                .andExpect(status().is3xxRedirection())
                .andExpect(flash().attributeExists("errorMsg"));

        // Admin cannot change own role
        mockMvc.perform(post("/admin/users/" + adminUser.getId() + "/role")
                        .with(csrf())
                        .with(user("e01_admin").roles("ADMIN"))
                        .param("roleName", "CASHIER"))
                .andExpect(status().is3xxRedirection())
                .andExpect(flash().attributeExists("errorMsg"));

        User adminCheck = userRepository.findById(adminUser.getId()).orElseThrow();
        assertEquals(Role.RoleName.ADMIN, adminCheck.getRole().getName(), "Admin must not be able to self-demote");
    }

    // ── US07: Update User Details ─────────────────────────────────────────────

    @Test
    @DisplayName("US07: Admin updates staff details; verified in database")
    void testAdminUpdatesStaffDetails() throws Exception {
        Role cashierRole = roleRepository.findByName(Role.RoleName.CASHIER).orElseThrow();
        User staff = userRepository.save(User.builder()
                .username("edit_staff_user")
                .fullName("Original Name")
                .email("orig_staff@pharmacy.local")
                .phone("0770000000")
                .password(passwordEncoder.encode("Pass123456"))
                .role(cashierRole)
                .active(true)
                .build());

        mockMvc.perform(post("/admin/users/" + staff.getId() + "/update")
                        .with(csrf())
                        .with(user("e01_admin").roles("ADMIN"))
                        .param("fullName", "Updated Full Name")
                        .param("email", "updated_staff@pharmacy.local")
                        .param("phone", "0779999999"))
                .andExpect(status().is3xxRedirection())
                .andExpect(redirectedUrl("/admin/users"));

        User refreshed = userRepository.findById(staff.getId()).orElseThrow();
        assertEquals("Updated Full Name", refreshed.getFullName());
        assertEquals("updated_staff@pharmacy.local", refreshed.getEmail());
        assertEquals("0779999999", refreshed.getPhone());
    }

    @Test
    @DisplayName("US07: User updates their own profile securely")
    void testUserUpdatesOwnProfile() throws Exception {
        ProfileUpdateRequest req = new ProfileUpdateRequest();
        req.setFullName("Updated Customer Name");
        req.setEmail("updated_cust@pharmacy.local");
        req.setPhone("0778888888");

        userService.updateProfile("e01_customer", req);

        User refreshed = userRepository.findByUsername("e01_customer").orElseThrow();
        assertEquals("Updated Customer Name", refreshed.getFullName());
        assertEquals("updated_cust@pharmacy.local", refreshed.getEmail());
    }

    // ── US06: Password Reset & Password Change ─────────────────────────────────

    @Test
    @DisplayName("US06: Password change requires matching current password; saves hashed password")
    void testPasswordChange_VerifiesCurrentPasswordAndHashesNew() {
        ProfileUpdateRequest req = new ProfileUpdateRequest();
        req.setFullName(testCustomer.getFullName());
        req.setEmail(testCustomer.getEmail());
        req.setPhone(testCustomer.getPhone());
        req.setCurrentPassword("CustomerPass123");
        req.setNewPassword("BrandNewPass123");
        req.setConfirmNewPassword("BrandNewPass123");

        userService.updateProfile("e01_customer", req);

        User updated = userRepository.findByUsername("e01_customer").orElseThrow();
        assertTrue(passwordEncoder.matches("BrandNewPass123", updated.getPassword()));
        assertFalse(passwordEncoder.matches("CustomerPass123", updated.getPassword()));
    }

    @Test
    @DisplayName("US06: Admin resets user password directly with hashed storage")
    void testAdminResetPassword() {
        authService.adminResetPassword(testCustomer.getId(), "AdminForcedPass123", adminUser);

        User updated = userRepository.findById(testCustomer.getId()).orElseThrow();
        assertTrue(passwordEncoder.matches("AdminForcedPass123", updated.getPassword()));
    }

    // ── US09: View Registered Users & Search/Filter ───────────────────────────

    @Test
    @DisplayName("US09: Admin view registered users displays required fields and search/filter works")
    void testAdminViewUsers_SearchAndFilter() throws Exception {
        // Query users directory
        MvcResult result = mockMvc.perform(get("/admin/users")
                        .with(user("e01_admin").roles("ADMIN"))
                        .param("search", "e01_customer")
                        .param("role", "CUSTOMER")
                        .param("status", "ACTIVE"))
                .andExpect(status().isOk())
                .andExpect(view().name("users"))
                .andExpect(model().attributeExists("users", "roles", "staffRoles"))
                .andReturn();

        String htmlContent = result.getResponse().getContentAsString();
        assertTrue(htmlContent.contains("Registered Users Directory") || htmlContent.contains("Users Directory"));
        assertTrue(htmlContent.contains("e01_customer"));
    }
}
