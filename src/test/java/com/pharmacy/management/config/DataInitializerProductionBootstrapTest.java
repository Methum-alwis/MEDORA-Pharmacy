package com.pharmacy.management.config;

import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.repository.CategoryRepository;
import com.pharmacy.management.repository.MedicineRepository;
import com.pharmacy.management.repository.RoleRepository;
import com.pharmacy.management.repository.UserRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Tests verifying production administrator bootstrap behavior in DataInitializer:
 * - Bootstraps the administrator account in 'prod' when no users exist using INITIAL_ADMIN_PASSWORD
 * - Reuses the existing ADMIN role
 * - Enforces idempotency (subsequent runs do not create duplicate accounts)
 * - Keeps dummy test accounts disabled in production
 * - Does not create an admin with a hardcoded password if INITIAL_ADMIN_PASSWORD is missing
 */
@SpringBootTest
@ActiveProfiles({"test", "prod"})
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:prodbootstraptest;DB_CLOSE_DELAY=-1",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "INITIAL_ADMIN_PASSWORD=ProdBootstrapSecret!2026"
})
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
public class DataInitializerProductionBootstrapTest {

    @Autowired
    private DataInitializer dataInitializer;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private Environment environment;

    @Test
    @DisplayName("In prod profile: creates admin using INITIAL_ADMIN_PASSWORD when no users exist, and skips test accounts")
    @Transactional
    void testProductionBootstrap_createsAdminWhenNoUsersExist() {
        // Given: 'prod' profile is active
        assertTrue(dataInitializer.isProduction(), "Expected isProduction() to be true in prod profile");

        // The ApplicationContext startup runs DataInitializer.run() once.
        // Verify admin was created
        Optional<User> adminOpt = userRepository.findByUsername("admin");
        assertTrue(adminOpt.isPresent(), "Expected 'admin' user to be created");

        User admin = adminOpt.get();
        assertEquals("admin@pharmacy.local", admin.getEmail());
        assertEquals("System Administrator", admin.getFullName());
        assertTrue(admin.isActive());
        assertNotNull(admin.getRole());
        assertEquals(Role.RoleName.ADMIN, admin.getRole().getName(), "Expected admin to have ADMIN role");

        // Verify password was hashed with BCrypt and matches INITIAL_ADMIN_PASSWORD
        assertTrue(passwordEncoder.matches("ProdBootstrapSecret!2026", admin.getPassword()),
                "Expected BCrypt password to match INITIAL_ADMIN_PASSWORD");

        // Verify test accounts were skipped in prod profile
        assertFalse(userRepository.existsByUsername("admin01"), "admin01 should not be seeded in prod");
        assertFalse(userRepository.existsByUsername("pharmacist01"), "pharmacist01 should not be seeded in prod");
        assertFalse(userRepository.existsByUsername("cashier01"), "cashier01 should not be seeded in prod");
        assertFalse(userRepository.existsByUsername("customer01"), "customer01 should not be seeded in prod");
        assertFalse(userRepository.existsByUsername("walkin"), "walkin should not be seeded in prod");

        // Only the single admin user exists
        assertEquals(1, userRepository.count(), "Only 1 user (the bootstrapped admin) should exist");
    }

    @Test
    @DisplayName("In prod profile: subsequent DataInitializer execution is idempotent and does not create duplicate admin")
    @Transactional
    void testProductionBootstrap_isIdempotentOnSubsequentRuns() {
        assertEquals(1, userRepository.count(), "Initial admin should exist");

        // When: DataInitializer runs a second time (e.g. application restart)
        assertDoesNotThrow(() -> dataInitializer.run());

        // Then: Still exactly 1 user exists and no duplicates or errors occurred
        assertEquals(1, userRepository.count(), "User count should still be 1 after subsequent run");
        assertTrue(userRepository.existsByUsername("admin"));
    }

    @Test
    @DisplayName("In prod profile: when INITIAL_ADMIN_PASSWORD is not configured, admin creation is skipped and no hardcoded password is used")
    void testProductionBootstrap_skipsWhenInitialAdminPasswordMissing() {
        RoleRepository mockRoleRepo = mock(RoleRepository.class);
        CategoryRepository mockCatRepo = mock(CategoryRepository.class);
        MedicineRepository mockMedRepo = mock(MedicineRepository.class);
        UserRepository mockUserRepo = mock(UserRepository.class);
        PasswordEncoder mockEncoder = mock(PasswordEncoder.class);
        JdbcTemplate mockJdbc = mock(JdbcTemplate.class);
        Environment mockEnv = mock(Environment.class);

        // Simulate prod environment without INITIAL_ADMIN_PASSWORD
        when(mockEnv.getActiveProfiles()).thenReturn(new String[]{"prod"});
        when(mockEnv.getProperty("INITIAL_ADMIN_PASSWORD")).thenReturn(null);

        // No users exist
        when(mockUserRepo.count()).thenReturn(0L);
        when(mockUserRepo.existsByUsername("admin")).thenReturn(false);
        when(mockUserRepo.countByRole_NameAndActiveTrue(Role.RoleName.ADMIN)).thenReturn(0L);

        DataInitializer customInitializer = new DataInitializer(
                mockRoleRepo, mockCatRepo, mockMedRepo, mockUserRepo, mockEncoder, mockJdbc, mockEnv
        );

        // When
        customInitializer.seedProductionAdminUser();

        // Then: Save must NEVER be called, password encoder must NEVER be called
        verify(mockUserRepo, never()).save(any(User.class));
        verify(mockEncoder, never()).encode(any());
    }
}
