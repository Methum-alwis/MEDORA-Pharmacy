# MEDORA Pharmacy Management System (Northstar Pharmacy Repository)

> **Your Health. Our Priority.**  
> A full-stack pharmacy e-commerce storefront and clinical dispensary management system built with **React 18 (Vite + Tailwind CSS + Framer Motion)**, **Java 21**, **Spring Boot 3.2.5**, **Spring Security**, **Thymeleaf**, and **MySQL 8.0**.

---

## 1. Project Overview

The **MEDORA Pharmacy Management System** unifies a modern, responsive customer-facing pharmacy e-commerce storefront with four role-based operational portals (**Administrator**, **Pharmacist**, **Cashier**, and **Customer**). It streamlines end-to-end pharmacy operations including over-the-counter (OTC) and prescription-only (`Rx`) ordering, clinical prescription verification, FEFO (First-Expired, First-Out) batch inventory control, billing, and real-time executive analytics.

---

## 2. Key Features

### Customer-Facing E-Commerce Storefront
- **Modern Clinical UI**: Clean white-and-blue (`#35ADFA`, `#E8F4FF`, `#202C39`) medical storefront with animated hero carousel, department collections, and live category filtering.
- **Privacy-Safe Stock Indicators**: Customer product cards display minimal real-time availability statuses (**In Stock**, **Limited Stock**, **Out of Stock**) with subtle green, amber, and red indicators while keeping exact unit counts restricted to authorized staff.
- **Prescription (`Rx`) Verification Workflow**: Prescription-only medicines replace direct cart checkout with a dedicated **Upload Rx / Verify Prescription** modal where customers submit doctor prescriptions (PDF/JPG/PNG) for pharmacist approval.
- **Interactive Shopping Experience**: Quick-view product modals, high-resolution product zoom, persistent shopping cart, wishlist drawer, and order tracking.

### Role-Based Operational Dashboards
- **Executive Admin Dashboard (`/dashboard`)**:
  - Real-time KPI cards (Revenue, Completed Sales, Pending Orders, Pending Rx Queue, Low Stock Alerts).
  - Interactive **Sales Overview** SVG area chart, **Stock Summary** donut chart, **Payment Overview** donut chart, **Active Medicines** stock table, **Expiry & Stock Alerts**, and **Recent Transactions** ledger.
  - Full user management, system audit logs, and CSV report exports.
- **Pharmacist Clinical Workspace (`/pharmacist/dashboard`, `/inventory`, `/prescriptions`)**:
  - Live inventory with exact stock quantities, FEFO batch receiving, near-expiry tracking, and low-stock threshold alerts.
  - Clinical prescription verification queue with side-by-side document preview, dosage verification, and mandatory clinical rejection reasons.
- **Cashier Billing & POS Counter (`/cashier/dashboard`, `/billing`, `/sales`)**:
  - Rapid counter order processing, automated invoice generation (`INV-XXXX`), Cash/Card & PayHere sandbox payment settlement, and printable thermal/A4 receipts.
- **Customer Account Portal (`/customer/dashboard`)**:
  - Order history timeline, uploaded prescription status tracking, digital receipts, and saved payment cards.

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend Storefront** | React 18, Vite 5, Tailwind CSS, Framer Motion, Lucide React, Axios |
| **Server-Rendered Views** | Thymeleaf, HTML5, CSS3 (`app.css`, `customer-store.css`), Vanilla ES6 JS |
| **Backend Framework** | Java 21, Spring Boot 3.2.5 (Spring Web, Spring Data JPA, Spring Security, Bean Validation, Spring Mail) |
| **Database** | MySQL 8.0 (Production & Local Development), H2 In-Memory Database (Automated Test Suite) |
| **Build & Packaging** | Apache Maven (`mvnw` / `mvnw.cmd`), Node.js & npm (`exec-maven-plugin` integrated build) |
| **Testing** | JUnit 5, Spring Boot Test, MockMvc, Spring Security Test (**157 automated tests**) |

---

## 4. Setup & Installation Instructions

### Prerequisites
- **Java**: JDK 21+
- **Node.js**: v18+ and npm
- **Database**: MySQL Server 8.0+

### Step 1: Clone the Repository
```bash
git clone https://github.com/Methum-alwis/northstar-pharmacy.git
cd northstar-pharmacy
```

### Step 2: Create the MySQL Database
Open your MySQL client and run:
```sql
CREATE DATABASE IF NOT EXISTS pharmacy_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

### Step 3: Configure Environment Variables
Copy the safe example configuration file `.env.example` and adjust variables for your local environment:
```bash
cp .env.example .env
```
Key environment variables (also configurable via system environment variables):
- `DB_URL` — defaults to `jdbc:mysql://localhost:3306/pharmacy_management?useSSL=false&serverTimezone=UTC&createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true`
- `DB_USERNAME` — your MySQL username (default: `root`)
- `DB_PASSWORD` — your MySQL password
- `PORT` — server port (default: `8080`)

### Step 4: Build Frontend, Run Tests & Package JAR
The Maven build automatically compiles the React production bundle from `../frontend` into `backend/src/main/resources/static/`, runs all JUnit tests, and packages the executable Spring Boot JAR:
```powershell
cd backend
.\mvnw.cmd clean package
```
*(To build quickly without running the test suite: `.\mvnw.cmd package "-DskipTests"`)*

### Step 5: Run the Application
From inside the `backend/` directory:
```powershell
java -jar target\pharmacy-management-system-0.0.1-SNAPSHOT.jar
```
*(Or using the Maven wrapper: `.\mvnw.cmd spring-boot:run`)*

Once started, open:
- **Public Storefront**: [http://localhost:8080/](http://localhost:8080/)
- **Shop Catalogue**: [http://localhost:8080/shop](http://localhost:8080/shop)
- **Staff & Customer Login**: [http://localhost:8080/login](http://localhost:8080/login)

### Default Seeded Demo Accounts (Local Development)
| Role | Username | Password | Portal Route |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin` (or `admin01`) | `Admin@123` (or `Password@123`) | `/dashboard` |
| **Pharmacist** | `pharmacist01` | `Password@123` | `/pharmacist/dashboard` |
| **Cashier** | `cashier01` | `Password@123` | `/cashier/dashboard` |
| **Customer** | `customer01` | `Password@123` | `/customer/dashboard` |

---

## 5. Screenshots & UI Overview

### 1. Public Pharmacy Storefront & Minimal Stock Product Cards
- **Brand Assets**: [`backend/src/main/resources/static/images/medora-logo.svg`](backend/src/main/resources/static/images/medora-logo.svg)
- **Hero Showcases**:
  - ![Hero Banner 1](backend/src/main/resources/static/images/hero-slide-1.jpg)
  - ![Hero Banner 2](backend/src/main/resources/static/images/hero-slide-2.jpg)
- **Customer Product Cards**:
  - Minimal **In Stock** (green), **Limited Stock** (amber), and **Out of Stock** (red) status badges.
  - Direct **Add to Cart** for OTC products and **Upload Rx / Verify Rx** modal verification for prescription-only (`Rx`) items.

### 2. Executive Admin Dashboard & Clinical Portals
- **Admin Analytics (`/dashboard`)**: 5 pastel KPI cards, Sales Overview SVG area chart, Active Medicines table (with exact staff-only unit counts), Stock Summary donut chart, Expiry Alerts, Recent Transactions, and Payment Overview donut chart.
- **Inventory & Batch Control (`/inventory`)**: Real-time stock ledger, FEFO batch tracking, and low-stock replenishment alerts.
- **Prescription Verification Queue (`/prescriptions`)**: Clinical document viewer with one-click verification or rejection with mandatory clinical remarks.

---

## 6. Project Structure

```text
MEDORA-Pharmacy/
├── backend/                       # Spring Boot 3.2.5 Java backend
│   ├── .mvn/                      # Maven Wrapper configuration
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/pharmacy/management/
│   │   │   │   ├── config/        # SecurityConfig, DataInitializer, CorsConfig
│   │   │   │   ├── controller/    # REST & MVC controllers (Inventory, Orders, Rx, Billing, Reports)
│   │   │   │   ├── dto/           # Data Transfer Objects
│   │   │   │   ├── entity/        # JPA Entities (Medicine, Order, Prescription, Invoice, Batch)
│   │   │   │   ├── repository/    # Spring Data JPA Repositories
│   │   │   │   └── service/       # Transactional business services
│   │   │   └── resources/
│   │   │       ├── static/        # CSS, JS (shop.js, customer.js), images & compiled React bundle
│   │   │       ├── templates/     # Thymeleaf role dashboards (admin, pharmacist, cashier, customer)
│   │   │       ├── application.properties
│   │   │       └── application-prod.properties
│   │   └── test/                  # 158 JUnit 5 & MockMvc integration/workflow tests
│   ├── Dockerfile                 # Multi-stage container build
│   ├── .dockerignore              # Docker build context exclusions
│   ├── mvnw                       # Maven wrapper (Unix)
│   ├── mvnw.cmd                   # Maven wrapper (Windows)
│   ├── pom.xml                    # Maven configuration with integrated React build
│   └── schema-prod.sql            # MySQL 8.0 production schema reference
├── frontend/                      # React 18 + Vite + Tailwind CSS storefront
│   ├── public/images/             # Storefront logos, hero banners & product photos
│   ├── src/
│   │   ├── api/                   # Axios client configuration
│   │   ├── components/            # MedicineCard, Navbar, HeroSection, Modals & Drawers
│   │   ├── context/               # CartContext (live catalog, cart, wishlist, Rx verification)
│   │   ├── pages/                 # PharmacyHome, ShopPage, MedicineDetailPage, Blog, Contact
│   │   └── utils/                 # Catalog helpers & stock availability evaluators
│   ├── package.json               # Frontend dependencies & Vite scripts
│   └── vite.config.js             # Vite build & dev proxy configuration
├── README.md                      # Repository documentation
├── .gitignore                     # Configured for React, Spring Boot, Maven, IDEs & secrets
└── .env.example                   # Safe example environment configuration
```
