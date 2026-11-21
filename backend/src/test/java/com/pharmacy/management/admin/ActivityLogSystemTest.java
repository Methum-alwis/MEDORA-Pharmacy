package com.pharmacy.management.admin;

import com.pharmacy.management.entity.ActivityLog;
import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.repository.ActivityLogRepository;
import com.pharmacy.management.repository.RoleRepository;
import com.pharmacy.management.repository.UserRepository;
import com.pharmacy.management.service.ActivityLogService;
import com.pharmacy.management.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class ActivityLogSystemTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private ActivityLogService activityLogService;

    @Autowired
    private ActivityLogRepository activityLogRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User admin;
    private User cashier;
    private User pharmacist;
    private User customer;

    @BeforeEach
    void setUp() {
        Role adminRole = roleRepository.findByName(Role.RoleName.ADMIN).orElseThrow();
        Role cashierRole = roleRepository.findByName(Role.RoleName.CASHIER).orElseThrow();
        Role pharmRole = roleRepository.findByName(Role.RoleName.PHARMACIST).orElseThrow();
        Role custRole = roleRepository.findByName(Role.RoleName.CUSTOMER).orElseThrow();

        admin = userRepository.save(User.builder()
                .username("test_act_admin")
                .fullName("System Admin User")
                .email("act_admin@pharmacy.local")
                .password(passwordEncoder.encode("Secret123"))
                .role(adminRole)
                .active(true)
                .build());

        cashier = userRepository.save(User.builder()
                .username("test_act_cashier")
                .fullName("Cashier One")
                .email("act_cashier@pharmacy.local")
                .password(passwordEncoder.encode("Secret123"))
                .role(cashierRole)
                .active(true)
                .build());

        pharmacist = userRepository.save(User.builder()
                .username("test_act_pharm")
                .fullName("Pharmacist One")
                .email("act_pharm@pharmacy.local")
                .password(passwordEncoder.encode("Secret123"))
                .role(pharmRole)
                .active(true)
                .build());

        customer = userRepository.save(User.builder()
                .username("test_act_cust")
                .fullName("Customer One")
                .email("act_cust@pharmacy.local")
                .password(passwordEncoder.encode("Secret123"))
                .role(custRole)
                .active(true)
                .build());
    }

    @Test
    @DisplayName("Should record correct user identity, role, action, and description on login")
    void testRecordLoginCapturesRoleAndIdentity() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("192.168.1.100");

        authService.recordLogin(admin.getUsername(), request);
        authService.recordLogin(cashier.getUsername(), request);
        authService.recordLogin(pharmacist.getUsername(), request);
        authService.recordLogin(customer.getUsername(), request);

        List<ActivityLog> adminLogs = activityLogService.getLogsForUser(admin);
        assertThat(adminLogs).isNotEmpty();
        ActivityLog adminLog = adminLogs.get(0);
        assertThat(adminLog.getUserId()).isEqualTo(admin.getId());
        assertThat(adminLog.getDisplayUsername()).isEqualTo(admin.getUsername());
        assertThat(adminLog.getDisplayFullName()).isEqualTo("System Admin User");
        assertThat(adminLog.getDisplayEmail()).isEqualTo("act_admin@pharmacy.local");
        assertThat(adminLog.getDisplayRole()).isEqualTo("ADMIN");
        assertThat(adminLog.getAction()).isEqualTo("LOGIN");
        assertThat(adminLog.getDescription()).isEqualTo("Admin logged in successfully");
        assertThat(adminLog.getIpAddress()).isEqualTo("192.168.1.100");

        List<ActivityLog> cashierLogs = activityLogService.getLogsForUser(cashier);
        assertThat(cashierLogs).isNotEmpty();
        ActivityLog cashierLog = cashierLogs.get(0);
        assertThat(cashierLog.getDisplayRole()).isEqualTo("CASHIER");
        assertThat(cashierLog.getDescription()).isEqualTo("Cashier logged in successfully");

        List<ActivityLog> pharmLogs = activityLogService.getLogsForUser(pharmacist);
        assertThat(pharmLogs).isNotEmpty();
        ActivityLog pharmLog = pharmLogs.get(0);
        assertThat(pharmLog.getDisplayRole()).isEqualTo("PHARMACIST");
        assertThat(pharmLog.getDescription()).isEqualTo("Pharmacist logged in successfully");

        List<ActivityLog> custLogs = activityLogService.getLogsForUser(customer);
        assertThat(custLogs).isNotEmpty();
        ActivityLog custLog = custLogs.get(0);
        assertThat(custLog.getDisplayRole()).isEqualTo("CUSTOMER");
        assertThat(custLog.getDescription()).isEqualTo("Customer logged in successfully");
    }

    @Test
    @DisplayName("Should record correct user identity, role, and description on logout")
    void testRecordLogout() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("10.0.0.5");

        authService.recordLogout(cashier.getUsername(), request);

        List<ActivityLog> cashierLogs = activityLogService.getLogsForUser(cashier);
        assertThat(cashierLogs).isNotEmpty();
        ActivityLog logoutLog = cashierLogs.get(0);
        assertThat(logoutLog.getAction()).isEqualTo("LOGOUT");
        assertThat(logoutLog.getDescription()).isEqualTo("Cashier logged out successfully");
        assertThat(logoutLog.getDisplayRole()).isEqualTo("CASHIER");
        assertThat(logoutLog.getIpAddress()).isEqualTo("10.0.0.5");
    }

    @Test
    @DisplayName("Should filter activity logs by Username, Role, Action, and Date")
    void testSearchAndFilterLogs() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("127.0.0.1");

        authService.recordLogin(admin.getUsername(), request);
        authService.recordLogin(customer.getUsername(), request);
        authService.recordLogout(customer.getUsername(), request);

        // Filter by username
        List<ActivityLog> byUsername = activityLogService.searchLogs("test_act_cust", null, null, null);
        assertThat(byUsername).allMatch(l -> l.getDisplayUsername().contains("test_act_cust"));
        assertThat(byUsername).hasSize(2);

        // Filter by role
        List<ActivityLog> byRole = activityLogService.searchLogs(null, "ADMIN", null, null);
        assertThat(byRole).allMatch(l -> "ADMIN".equalsIgnoreCase(l.getDisplayRole()));

        // Filter by action
        List<ActivityLog> byAction = activityLogService.searchLogs(null, null, "LOGOUT", null);
        assertThat(byAction).allMatch(l -> "LOGOUT".equalsIgnoreCase(l.getAction()));

        // Filter by date
        List<ActivityLog> byDate = activityLogService.searchLogs(null, null, null, LocalDate.now());
        assertThat(byDate).isNotEmpty();
    }
}
