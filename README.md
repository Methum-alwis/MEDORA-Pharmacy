# 💊 MEDORA Pharmacy Management System

> **Your Health. Our Priority.**
>
> A full-stack pharmacy e-commerce storefront and clinical dispensary management system built with **React 18 (Vite + Tailwind CSS + Framer Motion)**, **Java 21**, **Spring Boot 3.2.5**, **Spring Security**, **Thymeleaf**, and **MySQL 8.0**.

---

## 1. Project Overview

The **MEDORA Pharmacy Management System** is a modern, full-stack web application designed to simplify and streamline daily pharmacy operations.

The system combines a responsive customer-facing pharmacy e-commerce storefront with four role-based operational portals:

- **Administrator**
- **Pharmacist**
- **Cashier**
- **Customer**

MEDORA provides a centralized platform for managing medicine inventory, prescription verification, over-the-counter (OTC) and prescription-only (Rx) orders, sales, billing, customer accounts, and real-time business analytics.

The system also incorporates FEFO (First-Expired, First-Out) batch inventory management to support efficient medicine stock control.

---

## 2. Key Features

### Customer-Facing E-Commerce Storefront

- **Modern Pharmacy Interface:** Responsive medical-themed storefront with animated hero carousel, medicine collections, and category filtering.
- **Medicine Catalogue:** Browse medicines, view product details, and explore available categories.
- **Real-Time Stock Availability:** Display In Stock, Limited Stock, and Out of Stock indicators without exposing exact stock quantities to customers.
- **Prescription Verification:** Upload prescriptions in PDF, JPG, or PNG format for pharmacist review and approval.
- **Shopping Cart & Wishlist:** Manage selected medicines, save favourite products, and continue shopping.
- **Interactive Product Experience:** Quick-view product modals, image zoom, and order tracking.

### Administrator Dashboard

- Real-time dashboard with revenue, completed sales, pending orders, prescriptions, and stock alerts.
- Interactive sales overview and revenue analytics.
- Stock summary and payment overview charts.
- Medicine and inventory management.
- Expiry and low-stock notifications.
- User and role management.
- Transaction history and audit logs.
- CSV report generation and export.

### Pharmacist Dashboard

- Real-time medicine inventory management.
- FEFO batch tracking and medicine receiving.
- Low-stock and near-expiry alerts.
- Prescription review and verification.
- Prescription approval or rejection with mandatory reasons.
- Medicine dosage verification.
- Prescription document preview and status tracking.

### Cashier Dashboard & POS

- Point-of-sale and counter billing operations.
- Customer order processing.
- Automated invoice generation.
- Cash and card payment handling.
- PayHere sandbox payment integration.
- Printable thermal and A4 receipts.
- Sales history and transaction management.

### Customer Dashboard

- Customer account management.
- Medicine ordering and order history.
- Prescription upload and status tracking.
- Digital receipts.
- Saved payment cards.
- Order progress tracking.

### Security & Access Control

- Spring Security authentication.
- Role-based access control (RBAC).
- Dedicated interfaces for each user role.
- Protected administrative and clinical operations.
- Secure prescription processing workflows.

---

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 5, Tailwind CSS, Framer Motion |
| UI Components | Lucide React, HTML5, CSS3, JavaScript |
| API Communication | Axios, REST APIs |
| Server-Rendered Views | Thymeleaf |
| Backend | Java 21, Spring Boot 3.2.5 |
| Security | Spring Security |
| Database | MySQL 8.0 |
| ORM | Spring Data JPA |
| Testing Database | H2 In-Memory Database |
| Testing | JUnit 5, MockMvc, Spring Boot Test |
| Build Tools | Maven, Node.js, npm |
| Payment Integration | PayHere Sandbox |

---

## 4. Setup & Installation

### Prerequisites

Ensure the following software is installed:

- Java JDK 21 or later
- Node.js 18 or later
- MySQL Server 8.0 or later
- Git
- Maven Wrapper (included in the project)

### Step 1: Clone the Repository

```bash
git clone https://github.com/Methum-alwis/MEDORA-Pharmacy.git
cd MEDORA-Pharmacy
```

### Step 2: Create the Database

Open MySQL and execute:

```sql
CREATE DATABASE IF NOT EXISTS pharmacy_management
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

### Step 3: Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Configure the following variables:

```env
DB_URL=jdbc:mysql://localhost:3306/pharmacy_management
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
PORT=8080
```

**Important:** Never commit real passwords or private environment configuration files to GitHub.

### Step 4: Build the Application

Navigate to the backend directory:

```powershell
cd backend
```

Build the application and execute automated tests:

```powershell
.\mvnw.cmd clean package
```

To build without executing tests:

```powershell
.\mvnw.cmd package "-DskipTests"
```

The configured Maven build also compiles the React frontend and packages the Spring Boot application.

### Step 5: Run the Application

From the backend directory, execute:

```powershell
java -jar target\pharmacy-management-system-0.0.1-SNAPSHOT.jar
```

Alternatively:

```powershell
.\mvnw.cmd spring-boot:run
```

### Application URLs

| Application | URL |
|---|---|
| Pharmacy Storefront | http://localhost:8080/ |
| Medicine Catalogue | http://localhost:8080/shop |
| Login Portal | http://localhost:8080/login |
| Administrator Dashboard | http://localhost:8080/dashboard |
| Pharmacist Dashboard | http://localhost:8080/pharmacist/dashboard |
| Cashier Dashboard | http://localhost:8080/cashier/dashboard |
| Customer Dashboard | http://localhost:8080/customer/dashboard |

### Demo Accounts (Local Development Only)

| Role | Username | Portal |
|---|---|---|
| Administrator | admin / admin01 | /dashboard |
| Pharmacist | pharmacist01 | /pharmacist/dashboard |
| Cashier | cashier01 | /cashier/dashboard |
| Customer | customer01 | /customer/dashboard |

Demo account passwords should be configured securely in the local development environment. Never use seeded demo credentials in production.

---

## 5. Screenshots & UI Overview

### Pharmacy Storefront

The customer-facing MEDORA storefront includes:

- Animated homepage hero carousel.
- Medicine categories and product collections.
- Product cards with stock availability indicators.
- Shopping cart and wishlist functionality.
- Prescription upload and verification interface.

### Administrator Dashboard

The administrator dashboard provides:

- Revenue and sales KPI cards.
- Sales overview chart.
- Stock summary chart.
- Active medicines table.
- Payment overview.
- Expiry and stock alerts.
- Recent transaction history.

### Pharmacist Dashboard

The clinical workspace includes:

- Medicine inventory management.
- Batch and expiry tracking.
- Prescription verification queue.
- Prescription document viewer.
- Approval and rejection workflows.
- Low-stock alerts.

### Cashier Dashboard

The cashier interface provides:

- POS billing.
- Invoice generation.
- Payment management.
- Customer transactions.
- Printable receipts.

### Customer Dashboard

The customer portal includes:

- Order history.
- Prescription status tracking.
- Digital receipts.
- Account management.

---

## 6. Project Structure

```text
MEDORA-Pharmacy/
│
├── backend/
│   ├── .mvn/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/pharmacy/management/
│   │   │   │   ├── config/
│   │   │   │   ├── controller/
│   │   │   │   ├── dto/
│   │   │   │   ├── entity/
│   │   │   │   ├── repository/
│   │   │   │   └── service/
│   │   │   │
│   │   │   └── resources/
│   │   │       ├── static/
│   │   │       ├── templates/
│   │   │       ├── application.properties
│   │   │       └── application-prod.properties
│   │   │
│   │   └── test/
│   │
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── mvnw
│   ├── mvnw.cmd
│   ├── pom.xml
│   └── schema-prod.sql
│
├── frontend/
│   ├── public/
│   │   └── images/
│   │
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── utils/
│   │
│   ├── package.json
│   └── vite.config.js
│
├── README.md
├── .gitignore
└── .env.example
```

---

## 7. Testing

MEDORA includes automated testing for backend functionality and application workflows.

**Testing Technologies:**

- JUnit 5
- Spring Boot Test
- MockMvc
- Spring Security Test
- H2 In-Memory Database

Testing covers application functionality, authentication, and pharmacy management workflows.

Run automated tests using:

```powershell
cd backend
.\mvnw.cmd test
```

---

## 8. Project Highlights

- Full-stack web application architecture.
- Modern pharmacy e-commerce storefront.
- Four role-based user dashboards.
- Secure authentication and authorization.
- Prescription verification and clinical workflows.
- Medicine inventory and FEFO batch management.
- Sales, billing, and payment integration.
- Interactive analytics and reporting dashboards.
- Responsive user interface.
- RESTful API integration.
- Automated backend testing.

---

## 9. Project Purpose

MEDORA Pharmacy was developed to explore how modern web technologies can improve pharmacy operations by providing a centralized platform for inventory management, prescription processing, customer ordering, billing, and business analytics.

The project demonstrates practical experience in full-stack software development, database design, REST API integration, role-based security, frontend development, and automated testing.

---

## 10. Developer

**Methum Alwis**

Full-Stack Development | Software Engineering

**GitHub:** https://github.com/Methum-alwis

**Project Repository:** https://github.com/Methum-alwis/MEDORA-Pharmacy

---

**MEDORA Pharmacy — Your Health. Our Priority.**
