# MEDORA Pharmacy — Your Health. Our Priority.

A full-stack pharmacy e-commerce and clinical management platform built with **Java 21, Spring Boot 3.2.5, MySQL 8, Thymeleaf, and React 18 (Vite + Tailwind CSS + Framer Motion)**.

---

## 1. Overview

**MEDORA Pharmacy** unifies a modern blue-and-white public pharmacy storefront with role-based operational dashboards for **Administrators, Pharmacists, Cashiers, and Customers**.

- **Public Storefront**: Responsive medical e-commerce homepage, searchable medicine catalog, product detail zoom views, persistent cart & wishlist, prescription upload modal, and health journal.
- **Role-Based Dashboards**:
  - **Admin Dashboard**: Executive analytics with real-time revenue KPIs, interactive Sales Overview area chart, Stock Summary & Payment Overview donut charts, expiry alerts, recent transactions, user management, and activity logs.
  - **Pharmacist Workspace**: Live inventory & FEFO batch management, low-stock shortage alerts, clinical prescription verification/rejection with mandatory reasons, and dispensing.
  - **Cashier Workspace**: Order processing, invoice generation, Cash/Card payment settlement, printable receipts, and completed sales ledger.
  - **Customer Portal**: Order tracking, prescription uploads & review status, saved payment cards, and profile management.

---

## 2. Core Modules

1. **User Authentication & Role Management** — BCrypt password hashing, Spring Security RBAC (`ADMIN`, `PHARMACIST`, `CASHIER`, `CUSTOMER`), remember-me sessions, password reset, and audit activity logs.
2. **Medicine & Inventory Management** — Categorized catalog, batch-level FEFO tracking, expiry monitoring, low-stock threshold alerts, and traceable stock movement logs.
3. **Prescription & Order Management** — Upload, pharmacist verification, mandatory clinical rejection reasons (blocking rejected scripts from checkout/payment), and transactional stock deduction on dispensing.
4. **Sales, Billing & Analytics** — Backend-validated invoices, PayHere / counter Cash & Card payments, printable receipts, CSV exports, and daily/weekly/monthly revenue & inventory reports.

---

## 3. Technology Stack

- **Backend**: Java 21, Spring Boot 3.2.5, Spring Web, Spring Data JPA, Spring Security, Hibernate, Bean Validation, Lombok
- **Frontend**: React 18, Vite, Tailwind CSS, Framer Motion, Lucide React + Server-rendered Thymeleaf templates
- **Database**: MySQL 8.x (with H2 for automated test profiles)
- **Build Tool**: Apache Maven (`mvnw.cmd` / `./mvnw`) + npm

---

## 4. Database Setup

1. Start MySQL 8 and create the database:
   ```sql
   CREATE DATABASE pharmacy_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Configure connection via environment variables (or `src/main/resources/application.properties` for local development):
   - `DB_URL`
   - `DB_USERNAME`
   - `DB_PASSWORD`
   - `APP_MAIL_FROM` (defaults to `noreply@medorapharmacy.local`)

---

## 5. Build, Test & Run

### Build Frontend, Run All Automated Tests & Package JAR
```powershell
.\mvnw.cmd package
```

### Run Application
```powershell
java -jar target\pharmacy-management-system-0.0.1-SNAPSHOT.jar
```

Access the storefront at `http://localhost:8080/` and staff/customer sign-in at `http://localhost:8080/login`.

Default seeded local accounts (non-production profiles):
- **Admin**: `admin` / `Admin@123`
- **Pharmacist**: `pharmacist01` / `Password@123`
- **Cashier**: `cashier01` / `Password@123`
- **Customer**: `customer01` / `Password@123`
