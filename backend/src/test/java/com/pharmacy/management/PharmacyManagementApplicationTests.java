package com.pharmacy.management;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * Smoke test — verifies the Spring application context loads successfully.
 */
@SpringBootTest
@ActiveProfiles("test")
class PharmacyManagementApplicationTests {

    @Test
    void contextLoads() {
        // If this test passes the application context started without errors.
    }
}
