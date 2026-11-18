package com.pharmacy.management.config;

import com.pharmacy.management.entity.Medicine;
import com.pharmacy.management.entity.Role;
import com.pharmacy.management.entity.User;
import com.pharmacy.management.repository.MedicineRepository;
import com.pharmacy.management.repository.RoleRepository;
import com.pharmacy.management.entity.Category;
import com.pharmacy.management.repository.CategoryRepository;
import com.pharmacy.management.repository.UserRepository;
import com.pharmacy.management.util.MedicineImages;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;

/**
 * Seeds the system roles and a default admin user on startup.
 * Safe to run multiple times — checks existence before inserting.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final CategoryRepository categoryRepository;
    private final MedicineRepository medicineRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;
    private final Environment environment;

    @Override
    @Transactional
    public void run(String... args) {
        prepareRoleSchema();
        seedRoles();
        if (isProduction()) {
            log.info("Production profile active (prod): Skipping test accounts seeding.");
            seedProductionAdminUser();
        } else {
            seedAdminUser();
            seedTestAccounts();
        }
        seedMedicines();
        assignCatalogImages();
        backfillActivityLogs();
    }

    boolean isProduction() {
        if (environment == null) {
            return false;
        }
        return Arrays.stream(environment.getActiveProfiles())
                .anyMatch(profile -> profile.equalsIgnoreCase("prod") || profile.equalsIgnoreCase("production"));
    }

    boolean isTest() {
        if (environment == null) {
            return false;
        }
        return Arrays.stream(environment.getActiveProfiles())
                .anyMatch(profile -> profile.equalsIgnoreCase("test"));
    }

    void seedProductionAdminUser() {
        boolean hasAdmin = userRepository.existsByUsername("admin")
                || userRepository.countByRole_NameAndActiveTrue(Role.RoleName.ADMIN) > 0;
        if (hasAdmin) {
            log.info("Production administrator already exists. Skipping bootstrap.");
            return;
        }

        if (userRepository.existsByUsername("admin") || userRepository.existsByEmail("admin@pharmacy.local")) {
            log.info("User 'admin' or email 'admin@pharmacy.local' already exists. Skipping bootstrap.");
            return;
        }

        String rawPassword = environment != null ? environment.getProperty("INITIAL_ADMIN_PASSWORD") : null;
        if (rawPassword == null || rawPassword.isBlank()) {
            log.warn("Production administrator bootstrap skipped: INITIAL_ADMIN_PASSWORD environment variable is not configured.");
            return;
        }

        Role adminRole = roleRepository.findByName(Role.RoleName.ADMIN)
                .orElseThrow(() -> new IllegalStateException("ADMIN role not seeded"));

        User admin = User.builder()
                .username("admin")
                .fullName("System Administrator")
                .email("admin@pharmacy.local")
                .phone("0000000000")
                .password(passwordEncoder.encode(rawPassword))
                .role(adminRole)
                .active(true)
                .build();

        userRepository.save(admin);
        log.info("Initialized production administrator account — username: admin");
    }

    private void backfillActivityLogs() {
        try (var connection = jdbcTemplate.getDataSource().getConnection()) {
            if (connection.getMetaData().getDatabaseProductName().toLowerCase().contains("mysql")) {
                jdbcTemplate.execute(
                    "UPDATE activity_logs a " +
                    "JOIN users u ON a.user_id = u.id " +
                    "LEFT JOIN roles r ON u.role_id = r.id " +
                    "SET a.recorded_user_id = u.id, " +
                    "    a.username = u.username, " +
                    "    a.full_name = u.full_name, " +
                    "    a.email = u.email, " +
                    "    a.role = r.name " +
                    "WHERE a.username IS NULL"
                );
                log.info("Completed activity logs historical data backfill.");
            }
        } catch (Exception e) {
            log.warn("Activity logs backfill skipped or completed: {}", e.getMessage());
        }
    }

    private void seedTestAccounts() {
        seedUserIfNotExists("admin01", "Admin One", "admin01@pharmacy.local", "0770000001", "Password@123", Role.RoleName.ADMIN);
        seedUserIfNotExists("pharmacist01", "Pharmacist One", "pharmacist01@pharmacy.local", "0770000002", "Password@123", Role.RoleName.PHARMACIST);
        seedUserIfNotExists("cashier01", "Cashier One", "cashier01@pharmacy.local", "0770000003", "Password@123", Role.RoleName.CASHIER);
        seedUserIfNotExists("customer01", "Customer One", "customer01@pharmacy.local", "0770000004", "Password@123", Role.RoleName.CUSTOMER);
        seedUserIfNotExists("walkin", "Walk-in Customer", "walkin@pharmacy.local", "0770000000", "Walkin@123", Role.RoleName.CUSTOMER);
    }

    private void seedUserIfNotExists(String username, String fullName, String email, String phone, String rawPassword, Role.RoleName roleName) {
        if (userRepository.existsByUsername(username)) {
            return;
        }
        Role role = roleRepository.findByName(roleName)
                .orElseThrow(() -> new IllegalStateException(roleName + " role not seeded"));
        User user = User.builder()
                .username(username)
                .fullName(fullName)
                .email(email)
                .phone(phone)
                .password(passwordEncoder.encode(rawPassword))
                .role(role)
                .active(true)
                .build();
        userRepository.save(user);
        log.info("Seeded test user — username: {}, role: {}", username, roleName);
    }

    private void prepareRoleSchema() {
        try (var connection = jdbcTemplate.getDataSource().getConnection()) {
            if (connection.getMetaData().getDatabaseProductName().toLowerCase().contains("mysql")) {
                jdbcTemplate.execute("ALTER TABLE roles MODIFY COLUMN name VARCHAR(20) NOT NULL");
            }
        } catch (Exception e) {
            throw new IllegalStateException("Unable to prepare the roles table for customer accounts.", e);
        }
    }

    private void seedRoles() {
        for (Role.RoleName name : Role.RoleName.values()) {
            if (roleRepository.findByName(name).isEmpty()) {
                roleRepository.save(Role.builder().name(name).build());
                log.info("Seeded role: {}", name);
            }
        }
    }

    private void seedAdminUser() {
        if (userRepository.existsByUsername("admin")) {
            return;
        }
        Role adminRole = roleRepository.findByName(Role.RoleName.ADMIN)
                .orElseThrow(() -> new IllegalStateException("ADMIN role not seeded"));

        String rawPassword = environment != null ? environment.getProperty("INITIAL_ADMIN_PASSWORD") : null;
        if (rawPassword == null || rawPassword.isBlank()) {
            rawPassword = "Admin@123";
        }

        User admin = User.builder()
                .username("admin")
                .fullName("System Administrator")
                .email("admin@pharmacy.local")
                .phone("0000000000")
                .password(passwordEncoder.encode(rawPassword))
                .role(adminRole)
                .active(true)
                .build();

        userRepository.save(admin);
        log.info("Seeded default admin user — username: admin");
    }

    private void seedMedicines() {
        // Pain Relief
        seedMedicine("Paracetamol 500mg", "Paracetamol", "PARA-500", "Pain Relief", 180, 30, "150.00", false,
                "Analgesic and antipyretic tablets for mild to moderate pain relief and fever reduction.");
        seedMedicine("Ibuprofen 400mg", "Ibuprofen", "IBU-400", "Pain Relief", 140, 25, "280.00", false,
                "Non-steroidal anti-inflammatory drug (NSAID) for relief of headache, joint pain, and inflammation.");
        seedMedicine("Aspirin 100mg", "Acetylsalicylic Acid", "ASP-100", "Pain Relief", 120, 20, "120.00", false,
                "Low-dose aspirin tablets used for pain relief and cardiovascular care as prescribed.");

        // Cold & Flu
        seedMedicine("Cough Expectorant Syrup 100ml", "Guaifenesin", "SYR-100", "Cold & Flu", 65, 15, "420.00", false,
                "Expectorant syrup to relieve chest congestion and loosen phlegm.");
        seedMedicine("Cold & Flu Relief Tablets", "Paracetamol / Phenylephrine", "COLD-10", "Cold & Flu", 80, 20, "350.00", false,
                "Combination decongestant and pain relief tablets for cold symptoms.");

        // Vitamins & Supplements
        seedMedicine("Vitamin D3 1000IU Softgels", "Cholecalciferol", "VIT-D-1000", "Vitamins", 90, 20, "520.00", false,
                "Essential vitamin D3 softgels for bone strength and immune support.");
        seedMedicine("Vitamin C 500mg Tablets", "Ascorbic Acid", "VIT-C-500", "Vitamins", 110, 20, "350.00", false,
                "Antioxidant vitamin C chewable tablets to support normal immune function.");
        seedMedicine("Daily Multivitamin & Minerals", "Multivitamin Complex", "MULTI-1", "Supplements", 75, 15, "750.00", false,
                "Comprehensive daily dietary multivitamin with essential vitamins and trace minerals.");
        seedMedicine("Omega-3 Fish Oil 1000mg", "Omega-3 Fatty Acids", "OMEGA-1000", "Supplements", 60, 10, "980.00", false,
                "Purified fish oil softgels containing EPA and DHA fatty acids.");

        // Allergy
        seedMedicine("Cetirizine 10mg Tablets", "Cetirizine Hydrochloride", "CET-10", "Allergy", 110, 20, "180.00", false,
                "Antihistamine tablets for symptomatic relief of allergic rhinitis, sneezing, and hives.");
        seedMedicine("Loratadine 10mg Tablets", "Loratadine", "LOR-10", "Allergy", 95, 20, "220.00", false,
                "Non-drowsy 24-hour antihistamine for seasonal allergy relief.");
        int fexoStock = isTest() ? 50 : 0;
        seedMedicine("Fexofenadine 120mg Tablets", "Fexofenadine Hydrochloride", "FEXO-120", "Allergy", fexoStock, 15, "450.00", false,
                "Non-sedating antihistamine for allergic rhinitis symptoms. (Currently out of stock).");

        // Skin Care
        seedMedicine("Antiseptic Healing Cream 30g", "Cetrimide / Chlorhexidine", "CRM-30", "Skin Care", 70, 15, "320.00", false,
                "Soothing antibacterial cream for minor burns, cuts, and scrapes.");
        seedMedicine("Daily Moisturizing Lotion 250ml", "Ceramides & Hyaluronic Acid", "MOIST-250", "Skin Care", 45, 10, "1250.00", false,
                "Hydrating face and body moisturizing lotion for dry skin.");

        // First Aid
        seedMedicine("Sterile Gauze Bandage Roll 5m", "Cotton Gauze", "BAND-5M", "First Aid", 200, 40, "95.00", false,
                "Sterile breathable cotton gauze bandage for wound dressing.");
        seedMedicine("Povidone Iodine Antiseptic Solution 100ml", "Povidone Iodine 10%", "IODINE-100", "First Aid", 85, 15, "380.00", false,
                "Topical antiseptic solution for skin disinfection and minor wound care.");

        // Digestive Health
        seedMedicine("Omeprazole 20mg Capsules", "Omeprazole", "OMEP-20", "Digestive Health", 130, 25, "240.00", false,
                "Proton pump inhibitor (PPI) capsules to reduce stomach acid production.");
        seedMedicine("Oral Rehydration Salts (ORS) Sachet", "Sodium Chloride / Potassium / Glucose", "ORS-01", "Digestive Health", 250, 50, "65.00", false,
                "Electrolyte rehydration powder sachet to restore hydration balance.");
        seedMedicine("Antacid Mint Chewable Tablets", "Calcium Carbonate / Magnesium Hydroxide", "ANTAC-24", "Digestive Health", 120, 20, "190.00", false,
                "Fast-acting chewable mint antacid tablets for heartburn and indigestion.");

        // Oral & Eye Care
        seedMedicine("Chlorhexidine Antibacterial Mouthwash 200ml", "Chlorhexidine Gluconate 0.2%", "MOUTH-200", "Oral Care", 60, 15, "480.00", false,
                "Antibacterial oral rinse for plaque control and gum care.");
        seedMedicine("Lubricating Artificial Tears Eye Drops 10ml", "Carboxymethylcellulose 0.5%", "EYE-10ML", "Eye Care", 70, 15, "550.00", false,
                "Sterile lubricating eye drops for relief of dry, irritated eyes.");

        // Medical Devices
        seedMedicine("Digital Clinical Thermometer", "Digital Medical Thermometer", "THERMO-01", "Medical Devices", 40, 10, "850.00", false,
                "Precision oral and axillary digital fever thermometer with LCD readout.");
        seedMedicine("Blood Pressure Upper Arm Monitor", "Digital Sphygmomanometer", "BP-MON-01", "Medical Devices", 18, 5, "4500.00", false,
                "Automated digital upper-arm blood pressure and pulse monitor.");

        // Prescription Required
        seedMedicine("Amoxicillin 500mg Capsules", "Amoxicillin Trihydrate", "AMOX-500", "Antibiotics", 100, 20, "450.00", true,
                "Broad-spectrum penicillin antibiotic capsules for susceptible bacterial infections. Prescription required.");
        seedMedicine("Metformin 500mg Tablets", "Metformin Hydrochloride", "MET-500", "Diabetes Care", 140, 30, "320.00", true,
                "Oral biguanide anti-diabetic medication for blood glucose management. Prescription required.");
        seedMedicine("Atorvastatin 20mg Tablets", "Atorvastatin Calcium", "ATOR-20", "Cardiovascular", 90, 20, "680.00", true,
                "HMG-CoA reductase inhibitor (statin) for lipid management. Prescription required.");
        seedMedicine("Salbutamol Inhaler 100mcg (200 Doses)", "Salbutamol (Albuterol)", "SALB-100", "Respiratory", 50, 10, "920.00", true,
                "Short-acting beta-2 agonist inhaler for bronchodilation. Prescription required.");
    }

    private void seedMedicine(String name, String genericName, String sku, String categoryName, int stock, int minimum, String price, boolean prescriptionRequired, String description) {
        boolean exists = medicineRepository.findByNameContainingIgnoreCaseOrSkuContainingIgnoreCase(sku, sku)
                .stream()
                .anyMatch(medicine -> sku.equalsIgnoreCase(medicine.getSku()));
        if (exists) {
            medicineRepository.findBySkuIgnoreCase(sku).ifPresent(m -> {
                boolean changed = false;
                if (m.getGenericName() == null && genericName != null) {
                    m.setGenericName(genericName);
                    changed = true;
                }
                if (m.isPrescriptionRequired() != prescriptionRequired) {
                    m.setPrescriptionRequired(prescriptionRequired);
                    changed = true;
                }
                if (changed) medicineRepository.save(m);
            });
            return;
        }
        
        Category category = categoryRepository.findByNameIgnoreCase(categoryName)
                .orElseGet(() -> categoryRepository.save(Category.builder().name(categoryName).build()));

        medicineRepository.save(Medicine.builder()
                .name(name)
                .genericName(genericName)
                .sku(sku)
                .category(category)
                .description(description)
                .stockQuantity(stock)
                .minimumStock(minimum)
                .unitPrice(new java.math.BigDecimal(price))
                .prescriptionRequired(prescriptionRequired)
                .imageUrl(MedicineImages.resolve(name, categoryName, null))
                .active(true)
                .build());
        log.info("Seeded catalog medicine: {}", name);
    }

    private void assignCatalogImages() {
        medicineRepository.findAll().stream()
                .filter(medicine -> medicine.getImageUrl() == null
                        || medicine.getImageUrl().isBlank()
                        || !medicine.getImageUrl().startsWith("/uploads/"))
                .forEach(medicine -> {
                    String catName = medicine.getCategory() != null ? medicine.getCategory().getName() : "";
                    String resolved = MedicineImages.resolve(medicine.getName(), catName, null);
                    if (!resolved.equals(medicine.getImageUrl())) {
                        medicine.setImageUrl(resolved);
                        medicineRepository.save(medicine);
                    }
                });
    }
}
