[MEDORA-Full-README.md](https://github.com/user-attachments/files/35674387/MEDORA-Full-README.md)
<div align="center">

<img src="frontend/public/images/favicon.png" alt="MEDORA logo" width="76">

# MEDORA Pharmacy Management System

**Your Health. Our Priority.**

Full-Stack Pharmacy E-Commerce Storefront, Clinical Dispensary Management & Counter Billing Platform

![Java](https://img.shields.io/badge/Java-17%2B-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.2.5-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-18-149ECA?style=flat-square&logo=react&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Security](https://img.shields.io/badge/Spring_Security-6-6DB33F?style=flat-square&logo=springsecurity&logoColor=white)

[Overview](#project-overview) • [Tech Stack](#technology-stack) • [Features](#key-features) • [Payments](#payment-system) • [Architecture](#project-architecture) • [Gallery](#project-gallery) • [Demo Outline](#60-second-demonstration-outline) • [Setup](#installation-and-setup) • [Testing](#testing)

</div>

---

## Project Overview

MEDORA Pharmacy Management System is a full-stack web application designed to bring online pharmacy shopping, prescription verification, medicine inventory, counter billing and operational analytics into one centralized platform.

The system combines a responsive customer storefront and four role-based portals backed by a shared MySQL database.

| Role | Responsibilities |
| --- | --- |
| Customer | Browse medicines, upload prescriptions, manage carts, place orders and track order progress. |
| Administrator | Monitor operations, manage users, medicines, stock, transactions and reports. |
| Pharmacist | Review prescriptions, approve or reject requests, manage batches and monitor stock and expiry alerts. |
| Cashier | Process counter sales and customer orders, manage invoices, record payments and issue receipts. |

MEDORA supports over-the-counter (OTC) and prescription-only (Rx) medicines with First-Expired, First-Out (FEFO) batch inventory management.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Customer frontend | React 18, Vite 5, Tailwind CSS 3, Framer Motion, Lucide React, Axios |
| Server-rendered views | Thymeleaf, HTML, CSS, JavaScript |
| Backend | Java (17 Maven target), Spring Boot 3.2.5, Spring Web, REST APIs |
| Security | Spring Security, role-based access control (RBAC) |
| Database | MySQL 8.0, Spring Data JPA, Hibernate |
| Notifications | Spring Boot Mail |
| Payments | PayHere sandbox integration, counter payment workflows |
| Testing | JUnit 5, Spring Boot Test, MockMvc, Spring Security Test, H2 |
| Build tools | Maven Wrapper, Node.js, npm |

## Key Features

### Customer Storefront

- Responsive healthcare-themed homepage with animated hero carousel and curated care collections.
- Searchable medicine catalogue with category, price, stock and OTC/Rx filters.
- Medicine details, availability indicators, wishlist and shopping cart.
- Prescription document upload and order review before checkout.
- Counter pick-up, order tracking and printable invoices.

### Administrator Dashboard

- Operational dashboard with revenue, sales, pending orders, prescription queue and low-stock KPIs.
- Sales trends, active medicines, stock distribution and payment overview.
- Medicine and inventory management, expiry alerts and user administration.
- Activity logs, transaction records, CSV export and printable reports.

### Pharmacist Portal

- Prescription review with pending, verified and rejected statuses.
- Approval and rejection workflows with rejection reasons.
- Prescription document preview and medicine verification.
- Batch tracking, stock updates, FEFO dispensing and expiry monitoring.
- Low-stock alerts and inventory receiving workflows.

### Cashier & Billing

- Direct counter billing (POS) and billing for dispensed orders.
- Medicine selection, quantities, discounts and tax calculations.
- Payment recording, outstanding balances and partial/full payment status.
- Invoice generation, transaction history and printable receipts.

### Customer Portal

- Account management, order history and order tracking.
- Prescription upload and verification status.
- Shopping cart, digital receipts and saved payment method interface.

### Reporting & Analytics

- Daily, weekly, monthly and custom date ranges.
- Separate sales transaction count and collected revenue charts.
- Cash and card payment breakdowns, inventory batches and stock movement audit views.
- CSV export and printable reports.

## Payment System

| Workflow | Description |
| --- | --- |
| Cash at counter | Orders can be collected and paid at the dispensary counter. |
| POS billing | Counter invoices, payment recording and receipt generation. |
| Partial payments | Invoice ledger tracks paid amounts and outstanding balances. |
| Online card payment | PayHere sandbox integration; requires merchant configuration. |
| Saved payment methods | Customer interface and backend security tests are present. |

> This is a portfolio and development project. Live payment processing, PCI DSS compliance and production clinical or regulatory approval are not claimed. Do not enter real card details or patient information into a demo environment.

## Project Architecture

```mermaid
flowchart TD
    A["React customer storefront"] --> C["Spring Boot application"]
    B["Thymeleaf role-based portals"] --> C
    C --> D["Spring Security / RBAC"]
    D --> E["Controllers and service layer"]
    E --> F["Spring Data JPA"]
    F --> G[("MySQL 8.0")]
    E --> H["Prescription and inventory workflows"]
    E --> I["Billing and payment integration"]
    E --> J["Reports and notifications"]
```

### Repository Layout

```text
MEDORA-Pharmacy/
├── backend/
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   ├── schema-prod.sql
│   └── src/
│       ├── main/
│       │   ├── java/com/pharmacy/management/
│       │   │   ├── config/
│       │   │   ├── controller/
│       │   │   ├── dto/
│       │   │   ├── entity/
│       │   │   ├── repository/
│       │   │   └── service/
│       │   └── resources/
│       │       ├── static/
│       │       ├── templates/
│       │       ├── application.properties
│       │       └── application-prod.properties
│       └── test/
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── MEDORA-GitHub-README/
│   └── docs/showcase/            # Uploaded gallery screenshots
├── .env.example
└── README.md
```

## Project Gallery

The following application screenshots showcase MEDORA's customer-facing storefront and staff workflows. Dashboard figures are illustrative and are not verified business performance metrics.

### Pharmacy Homepage

![MEDORA Pharmacy Homepage](MEDORA-GitHub-README/docs/showcase/01-homepage.webp)

*Responsive healthcare storefront with a hero carousel, care collections, medicine search and prescription upload access.*

### Medicine Catalogue & Checkout

| Medicine Catalogue | Order & Medication Review |
| :---: | :---: |
| ![Medicine Catalogue](MEDORA-GitHub-README/docs/showcase/02-medicine-catalogue.webp) | ![Order & Medication Review](MEDORA-GitHub-README/docs/showcase/03-checkout.webp) |
| Browse OTC and prescription-only medicines using category, availability and price filters. | Review medicines, quantities and the payable total before counter pick-up. |

### Admin Dashboard & Prescription Management

| Administrator Dashboard | Prescription Verification |
| :---: | :---: |
| ![Administrator Dashboard](MEDORA-GitHub-README/docs/showcase/04-admin-dashboard.webp) | ![Prescription Verification](MEDORA-GitHub-README/docs/showcase/05-prescription-management.webp) |
| Monitor revenue, orders, prescription queues, inventory and payment summaries. | Review pending, approved and rejected prescriptions. |

### Sales Billing & Reports

| Sales Invoicing & POS | Reports & Analytics |
| :---: | :---: |
| ![Sales Invoicing & POS](MEDORA-GitHub-README/docs/showcase/06-billing-pos.webp) | ![Reports & Analytics](MEDORA-GitHub-README/docs/showcase/07-reports-analytics.webp) |
| Create counter bills, manage payments and issue receipts. | Analyze transaction counts, collected revenue and payment breakdowns. |

## 60-Second Demonstration Outline

Suggested portfolio walkthrough sequence (video not embedded):

| Time | Showcase Segment | Highlighted Features |
| --- | --- | --- |
| 0–8s | Introduction & Homepage | MEDORA branding, hero carousel, care collections |
| 8–18s | Medicine Catalogue | Product search, OTC/Rx filters, stock indicators |
| 18–28s | Checkout | Medication review, counter pick-up workflow |
| 28–40s | Admin & Prescription Management | Dashboard KPIs and prescription verification queue |
| 40–52s | Billing & Reporting | Counter POS, invoice ledger, payment and revenue analytics |
| 52–60s | Technology Stack & Ending | Java, Spring Boot, React, MySQL and GitHub repository |

## Installation and Setup

### Prerequisites

- Java JDK 17 or later (Java 21 can also be used).
- Node.js 18+ and npm.
- MySQL 8.0.
- Git and the included Maven Wrapper.

### 1. Clone the repository

```bash
git clone https://github.com/Methum-alwis/MEDORA-Pharmacy.git
cd MEDORA-Pharmacy
```

### 2. Create the MySQL database

```sql
CREATE DATABASE IF NOT EXISTS pharmacy_management
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 3. Configure local environment variables

See [`.env.example`](.env.example) for configuration keys. Set the variables in your terminal before running the application.

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/pharmacy_management"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your-local-password"
$env:PORT="8080"
```

Do not commit passwords, payment merchant secrets, prescription uploads or customer data.

### 4. Install frontend dependencies and build

From the repository root:

```powershell
cd frontend
npm install
cd ../backend
.\mvnw.cmd clean package
```

### 5. Run the application

From the backend directory:

```powershell
.\mvnw.cmd spring-boot:run
```

| Local interface | URL |
| --- | --- |
| Storefront | http://localhost:8080/ |
| Medicine catalogue | http://localhost:8080/shop |
| Login | http://localhost:8080/login |
| Administrator | http://localhost:8080/dashboard |
| Pharmacist | http://localhost:8080/pharmacist/dashboard |
| Cashier | http://localhost:8080/cashier/dashboard |
| Customer | http://localhost:8080/customer/dashboard |

Role-specific portals require authentication. Use locally configured development accounts.

## Testing

The repository contains automated test classes covering:

| Area | Examples |
| --- | --- |
| Authentication and authorization | UserAuthenticationAndRoleManagementTest, CustomerSecurityTest |
| Prescription and order workflows | PrescriptionWorkflowTest, PrescriptionOrderManagementE03Test |
| Inventory and batch workflows | InventoryServiceTest, MedicineBatchWorkflowTest |
| Billing and reporting | BillingServiceTest, SalesBillingReportingWorkflowTest |
| Payment integration and saved cards | PayHerePaymentIntegrationTest, SavedCardSecurityTest |
| Application synchronization | FullPharmacySyncWorkflowTest |

Run from the backend directory:

```powershell
.\mvnw.cmd clean verify
```

Test source: [backend/src/test](backend/src/test). No new test execution or passing-test count is asserted by this README update.

## Future Improvements

- Automated CI/CD with GitHub Actions and browser-based regression tests.
- Production payment gateway validation and secure deployment review.
- Improved mobile accessibility and usability testing.
- Enhanced stock forecasting, monitoring and reporting.

## Developer

**Methum Alwis** — Full-Stack Development | Software Engineering

[GitHub](https://github.com/Methum-alwis) • [Portfolio](https://methumalwis.vercel.app)

---

<div align="center">

**MEDORA Pharmacy — Your Health. Our Priority.**

Developed as a software engineering portfolio project for demonstration and internship review.

</div>
