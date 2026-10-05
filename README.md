# Web-Based Pharmacy Management System

A comprehensive, university-grade web-based pharmacy management system developed using Java 21, Spring Boot, MySQL, and modern Vanilla HTML5/CSS3/JavaScript with layered enterprise architecture.

---

## 1. Project Overview & Business Problem

Modern pharmacies require rigorous controls over inventory, strict adherence to prescription verification workflows, accurate billing calculations, role-based access control, and comprehensive reporting. 

The **Web-Based Pharmacy Management System** addresses these requirements by eliminating manual paper trails, preventing negative stock and dispensing of expired medications, ensuring secure role-based permissions (Admin, Pharmacist, Cashier), and providing real-time sales and inventory intelligence.

---

## 2. Main Modules (Epics)

1. **Epic 1: User Authentication & Role Management**
   - Secure registration, login/logout, password hashing (BCrypt), password reset, profile management, user account management, activation/deactivation, session management, and comprehensive activity logging.
   - Roles: `ADMIN`, `PHARMACIST`, `CASHIER`.

2. **Epic 2: Medicine & Inventory Management**
   - Medicine cataloging, category and supplier management, real-time stock tracking, expiry date monitoring, low-stock alerts, and traceable inventory history.

3. **Epic 3: Prescription & Order Management**
   - Prescription upload and verification workflow (`PENDING` -> `VERIFIED` / `REJECTED` -> `READY_FOR_DISPENSING` -> `DISPENSED`), customer order processing, order status management, and transactional medicine dispensing.

4. **Epic 4: Sales Billing & Reporting Management**
   - Backend-validated invoice generation, automatic bill calculation, payment transaction recording, printable receipts, daily/weekly/monthly sales reporting, revenue analysis, and dynamic role-based dashboard statistics.

---

## 3. Technology Stack

- **Backend**: Java 21, Spring Boot 3.2.5, Spring Web (MVC/REST), Spring Data JPA, Spring Security, Hibernate, Bean Validation, Lombok
- **Database**: MySQL 8.x (Workbench), H2 (for isolated test profiles)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript (Fetch API)
- **Build Tool**: Apache Maven (via `mvnw.cmd` / `./mvnw`)
- **IDE**: IntelliJ IDEA

---

## 4. Project Structure

```text
pharmacy-management-system/
├── 1.User Authentication and Role Management/   # Documentation, requirements, test cases
├── 2.Medicine and Inventory Management/          # Documentation, requirements, test cases
├── 3.Prescription and Order Management/          # Documentation, requirements, test cases
├── 4.Sales Billing and Reporting Management/     # Documentation, requirements, test cases
├── src/
│   ├── main/
│   │   ├── java/com/pharmacy/management/
│   │   │   ├── config/                          # Security, CORS, and Data initialization
│   │   │   ├── controller/                      # REST and MVC controllers
│   │   │   ├── dto/                             # Request and response data transfer objects
│   │   │   ├── entity/                          # JPA/Hibernate database entities
│   │   │   ├── exception/                       # Centralized exception handlers & custom exceptions
│   │   │   ├── repository/                     # Spring Data JPA repositories
│   │   │   ├── security/                        # UserDetailsService, filters, password encoders
│   │   │   ├── service/                         # Business logic interfaces
│   │   │   │   └── impl/                        # Service implementations
│   │   │   └── util/                            # Shared utility helpers
│   │   └── resources/
│   │       ├── application.properties           # Main configuration & MySQL datasource
│   │       ├── static/                          # CSS, JS, and image assets
│   │       └── templates/                       # HTML UI templates
│   └── test/
│       ├── java/                                # Automated unit and integration tests
│       └── resources/                           # Test application properties (H2 profile)
├── database.sql                                 # Database schema definition
├── pom.xml                                      # Maven dependencies and build plugins
└── README.md
```

---

## 5. Database Setup

1. Launch MySQL Server and connect via MySQL Workbench or CLI.
2. Create the database:
   ```sql
   CREATE DATABASE pharmacy_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Default connection: `localhost:3306/pharmacy_management` with username `root` and password `root`.
4. Override credentials if necessary using environment variables:
   - `DB_URL`
   - `DB_USERNAME`
   - `DB_PASSWORD`

---

## 6. How to Build & Run

### Build and Run Tests
```powershell
./mvnw.cmd clean test
```

### Package JAR
```powershell
./mvnw.cmd clean package
```

### Run Backend Application
```powershell
./mvnw.cmd spring-boot:run
```

Once started, access the application in your browser at `http://localhost:8080/login`.

Default Seeded Admin Account:
- **Username**: `admin`
- **Password**: `Admin@123`