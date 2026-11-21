package com.pharmacy.management.admin;

import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.exception.ValidationException;
import com.pharmacy.management.repository.RoleRepository;
import com.pharmacy.management.repository.UserRepository;
import com.pharmacy.management.service.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class StaffDirectoryTest {

    @Autowired
    private UserService userService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User admin;
    private User pharmacist;
    private User customer;

    @BeforeEach
    void setUp() {
        Role adminRole = roleRepository.findByName(Role.RoleName.ADMIN).orElseThrow();
        Role pharmRole = roleRepository.findByName(Role.RoleName.PHARMACIST).orElseThrow();
        Role custRole = roleRepository.findByName(Role.RoleName.CUSTOMER).orElseThrow();

        admin = userRepository.save(User.builder()
                .username("test_admin_unique")
                .email("admin_test@pharmacy.local")
                .password(passwordEncoder.encode("Secret123"))
                .role(adminRole)
                .active(true)
                .build());

        pharmacist = userRepository.save(User.builder()
                .username("test_pharm_unique")
                .email("pharm_test@pharmacy.local")
                .password(passwordEncoder.encode("Secret123"))
                .role(pharmRole)
                .active(true)
                .build());

        customer = userRepository.save(User.builder()
                .username("test_cust_unique")
                .email("cust_test@pharmacy.local")
                .password(passwordEncoder.encode("Secret123"))
                .role(custRole)
                .active(true)
                .build());
    }

    @Test
    @DisplayName("Staff Directory listing must exclude CUSTOMER accounts")
    void testStaffDirectoryExcludesCustomers() {
        var staffUsers = userService.getAllStaffUsers();
        boolean containsCustomer = staffUsers.stream()
                .anyMatch(u -> "CUSTOMER".equalsIgnoreCase(u.getRoleName()));
        assertFalse(containsCustomer, "Staff directory must not contain CUSTOMER role accounts.");
    }

    @Test
    @DisplayName("Assigning CUSTOMER role via Staff Directory management must be rejected")
    void testDisallowCustomerRoleAssignment() {
        assertThrows(ValidationException.class, () ->
                userService.assignRole(pharmacist.getId(), "CUSTOMER", admin));
    }

    @Test
    @DisplayName("Admin cannot delete currently logged in account")
    void testPreventSelfDeletion() {
        assertThrows(ValidationException.class, () ->
                userService.deleteUser(admin.getId(), admin));
    }
}
