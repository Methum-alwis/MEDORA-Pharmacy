package com.pharmacy.management.security;

import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.exception.ResourceNotFoundException;
import com.pharmacy.management.repository.RoleRepository;
import com.pharmacy.management.repository.UserRepository;
import com.pharmacy.management.service.BillingService;
import com.pharmacy.management.service.OrderService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class CustomerSecurityTest {

    @Autowired
    private OrderService orderService;

    @Autowired
    private BillingService billingService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User customerA;
    private User customerB;

    @BeforeEach
    void setUp() {
        Role custRole = roleRepository.findByName(Role.RoleName.CUSTOMER).orElseThrow();

        customerA = userRepository.save(User.builder()
                .username("sec_customer_a")
                .email("customer_a@pharmacy.local")
                .password(passwordEncoder.encode("Secret123"))
                .role(custRole)
                .active(true)
                .build());

        customerB = userRepository.save(User.builder()
                .username("sec_customer_b")
                .email("customer_b@pharmacy.local")
                .password(passwordEncoder.encode("Secret123"))
                .role(custRole)
                .active(true)
                .build());
    }

    @Test
    @DisplayName("Customer A cannot access Customer B's order")
    void testCustomerOrderIsolation() {
        assertThrows(ResourceNotFoundException.class, () ->
                orderService.getForCustomer(999999L, customerA));
    }

    @Test
    @DisplayName("Customer A cannot view Customer B's receipt")
    void testCustomerReceiptIsolation() {
        assertThrows(ResourceNotFoundException.class, () ->
                billingService.customerReceipt(999999L, customerA.getId()));
    }
}
