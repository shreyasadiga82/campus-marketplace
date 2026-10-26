# 🎓 Campus Marketplace (UniTrade Mobile)
### Technical Documentation & Architecture Guide — Google Developer Specification

<div align="center">

[![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?style=for-the-badge&logo=expo&logoColor=white)](https://expo.dev)
[![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactnative.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![Zod](https://img.shields.io/badge/Validation-Zod-3068B7?style=for-the-badge&logo=zod&logoColor=white)](https://zod.dev)
[![Test Suite](https://img.shields.io/badge/Integration_Tests-32%20Passing-brightgreen?style=for-the-badge&logo=vitest&logoColor=white)](https://github.com/shreyasadiga82/campus-marketplace)
[![PowerShell Launcher](https://img.shields.io/badge/PowerShell-start.ps1-2D7DB5?style=for-the-badge&logo=powershell&logoColor=white)](start.ps1)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

**A secure, student-only peer-to-peer campus marketplace designed for university ecosystems.**  
*Buy, sell, verify, and exchange textbooks, bicycles, laptops, lab equipment, and hostel essentials with escrow protection.*

[GitHub Repository](https://github.com/shreyasadiga82/campus-marketplace) • [Database Schema](supabase/migrations/20261026000000_campus_marketplace_schema.sql) • [Developer Launcher](start.ps1) • [API Reference](#-service-layer-api-reference)

</div>

---

## 📑 Table of Contents

1. [Executive Summary & Problem Statement](#-executive-summary--problem-statement)
2. [Visual Showcase & Interface Screenshots](#-visual-showcase--interface-screenshots)
3. [System Architecture & Data Flow](#-system-architecture--data-flow)
4. [User Personas & Role Matrix](#-user-personas--role-matrix)
5. [Database Schema & Data Model](#-database-schema--data-model)
6. [Security, Trust & Safety Model](#-security-trust--safety-model)
7. [Service Layer API Reference](#-service-layer-api-reference)
8. [Application Directory & Component Hierarchy](#-application-directory--component-hierarchy)
9. [Developer Quickstart & PowerShell Launcher](#-developer-quickstart--powershell-launcher)
10. [Automated Quality Assurance & 32-Test Verification](#-automated-quality-assurance--32-test-verification)

---

## 📌 Executive Summary & Problem Statement

University campuses represent high-density, high-velocity micro-economies where students continuously transition between semesters, hostels, and academic years. Traditional commerce solutions present severe friction points:

- **Safety & Anonymity Risks**: Public classifieds (OLX, Facebook Marketplace) expose students to anonymous external parties, leading to scams and off-campus security threats.
- **Pricing Opacity**: Inexperienced student sellers struggle to calculate depreciation for academic assets (calculators, lab drafters, textbooks, bicycles).
- **Physical Handover Vulnerability**: Cash transactions lead to dispute risks, counterfeit notes, and lack of accountability for broken items.

**Campus Marketplace** solves these issues through an end-to-end engineered mobile solution featuring **verified educational email isolation**, **mandatory 3-angle photo proof**, **heuristic AI listing evaluation**, **NPCI UPI escrow protection**, and **monitored campus safe meetup zones**.

---

## 📱 Visual Showcase & Interface Screenshots

<div align="center">

### 1. Student Discovery Feed & Category Search
*Intelligent search with category chips, verified student seller tags, price formatting in INR, and responsive grid layout.*

<img src="assets/screenshots/marketplace_feed.jpg" width="850" alt="Campus Marketplace Feed & Search Screen Mockup" style="border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.15);" />

---

### 2. AI Product Verification & Secure UPI Escrow
*96% confidence AI valuation heuristics, image quality checkmarks, and NPCI-compliant UPI payment sheet with campus escrow locking.*

<img src="assets/screenshots/verification_escrow.jpg" width="850" alt="AI Verification and UPI Escrow Checkout Screen" style="border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.15);" />

---

### 3. Real-Time Campus Meetup Tracking & Admin Moderation
*Milestone delivery timeline with designated campus safe zones and superuser administration dashboard with platform metrics.*

<img src="assets/screenshots/tracking_admin.jpg" width="850" alt="Realtime Order Tracking and Admin Dashboard" style="border-radius: 12px; box-shadow: 0 4px 16px rgba(0,0,0,0.15);" />

</div>

---

## 🏗️ System Architecture & Data Flow

The application follows clean architecture principles, decoupling presentation screens from state orchestration, microservices, and database persistence:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    MOBILE CLIENT RUNTIME (EXPO SDK 58)                  │
│                                                                         │
│   src/app/ (Expo Router v58 Navigation & Screen Modules)                │
│   ├── (auth)/        login.tsx, register.tsx, otp.tsx                   │
│   ├── (tabs)/        index.tsx, search.tsx, sell.tsx, orders.tsx, ...   │
│   ├── product/[id]   Multi-angle gallery, AI badge, Seller profile      │
│   ├── checkout/[id]  NPCI UPI Intent, Meetup scheduler, Escrow locking  │
│   ├── tracking/[id]  Milestone timeline, Safe zone landmark pin         │
│   └── admin/         Reports moderation, Verification queue, Users      │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     STATE MANAGEMENT (ZUSTAND STORES)                   │
│                                                                         │
│   src/store/authStore.ts   → Session, profile sync, active user role   │
│   React Hook Form + Zod    → Strict client-side input sanitization     │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         ▼                           ▼                           ▼
┌──────────────────┐        ┌──────────────────┐        ┌──────────────────┐
│   AIService      │        │  PaymentService  │        │  StorageService  │
│ (src/services/ai)│        │ (src/services/   │        │ (src/services/   │
│  - Price Heuristics       │     payment)     │        │     storage)     │
│  - Image QA Analysis      │  - UPI Intent URI│        │  - Image Picker  │
│  - Policy & Fraud Guard   │  - Escrow Ledger │        │  - Camera Launch │
│  - Academic Integrity     │  - Refund Engine │        │  - Supabase Bucket│
└────────┬─────────┘        └────────┬─────────┘        └────────┬─────────┘
         │                           │                           │
         └───────────────────────────┼───────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     DATABASE DATA LAYER (DatabaseService)               │
│                                                                         │
│   src/services/database.ts                                              │
│   - Supabase PostgREST Query Builder with Pagination (limit, offset)    │
│   - Full-Text Search (title, description, meetup landmark)              │
│   - Offline SafeStorage Fallback (Zero dummy records, clean state)      │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│               PERSISTENCE LAYER (SUPABASE CLOUD POSTGRESQL)             │
│                                                                         │
│   - Row Level Security (RLS) policies isolating user records            │
│   - GIN Trigram Search Indexes for sub-10ms query execution             │
│   - Database Triggers (handle_new_user on auth.users signups)           │
│   - Supabase Storage Bucket ('marketplace-images')                      │
└─────────────────────────────────────────────────────────────────────────┘
```

### End-to-End Escrow & Physical Meetup Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as Student Buyer
    actor Seller as Student Seller
    participant App as Campus Marketplace Mobile
    participant AI as AIService
    participant Pay as PaymentService (UPI Escrow)
    participant DB as Supabase PostgreSQL
    actor Verifier as Human Verifier

    Seller->>App: Submits Listing (>=3 Photos, Condition, Fair Price)
    App->>AI: analyzeListing(input)
    AI-->>App: Returns Valuation, QA Score & Policy Clearance
    App->>DB: INSERT into listings (status = 'pending_verification')
    Verifier->>App: Inspects photos and AI audit remarks
    Verifier->>DB: Approves listing (status = 'approved')

    Buyer->>App: Discovers item & taps "Buy with UPI Escrow"
    App->>Pay: initiatePayment(orderId, amount, provider)
    Pay-->>Buyer: Launches UPI Native Intent (GPay / PhonePe / Paytm)
    Buyer->>Pay: Authorizes payment
    Pay-->>DB: Funds LOCKED in Campus Escrow (status = 'payment_success')
    DB-->>Seller: Dispatches Push Notification: "Item Purchased! Confirm Meetup"

    Seller->>App: Confirms Campus Safe Zone (e.g., Central Library Gates, 4:00 PM)
    App->>DB: Updates order state to 'ready_for_meetup'
    Note over Buyer,Seller: Physical Meetup at Campus Landmark
    Buyer->>App: Inspects item & Confirms Receipt
    App->>DB: Updates order state to 'completed'
    DB->>Pay: Releases Escrow Funds directly to Seller VPA
```

---

## 👥 User Personas & Role Matrix

The platform supports 4 distinct user personas with dynamic role switching:

| Role | Target Persona | Primary Responsibilities & Permissions |
|---|---|---|
| 👤 **Student Buyer** | Enrolled undergraduate or graduate student | Browse active listings, apply filters, bookmark wishlists, engage in product-linked chats, initiate UPI escrow payments, inspect items at safe zones, confirm receipt, request returns within 48h. |
| 🏷️ **Student Seller** | Student graduating or clearing hostel gear | Create listings requiring $\ge 3$ photos, preview AI fair price suggestions, receive purchase alerts, agree on campus meetup safe landmarks, receive escrow payouts upon physical handover. |
| 🛡️ **Human Verifier** | Trusted student council / campus staff | Review pending verification queue, evaluate item condition photos against AI confidence scores, approve items for public listing or reject with corrective feedback. |
| 👑 **Administrator** | Campus university administration | Superuser access to analytics metrics, review flagged reports, mediate transaction disputes, suspend malicious accounts, manage official campus category taxonomy. |

---

## 🗄️ Database Schema & Data Model

The database is built on PostgreSQL with strict referential integrity, automated triggers, and Row Level Security:

```mermaid
erDiagram
    PROFILES ||--o{ LISTINGS : "sells"
    PROFILES ||--o{ ORDERS : "buys"
    PROFILES ||--o{ ORDERS : "sells"
    PROFILES ||--o{ WISHLISTS : "saves"
    PROFILES ||--o{ MESSAGES : "sends"
    PROFILES ||--o{ NOTIFICATIONS : "receives"
    CATEGORIES ||--o{ LISTINGS : "classifies"
    LISTINGS ||--o{ ORDERS : "purchased_in"
    LISTINGS ||--o{ VERIFICATION_REQUESTS : "audited_by"
    LISTINGS ||--o{ FLAG_REPORTS : "reported_in"
    ORDERS ||--|| MEETUP_DETAILS : "schedules"
    ORDERS ||--|| PAYMENT_DETAILS : "secured_by"
    ORDERS ||--o{ TRACKING_EVENTS : "logs"

    PROFILES {
        uuid id PK
        string email UK
        string full_name
        string college_name
        string student_id
        string phone
        string role
        boolean is_suspended
        timestamp created_at
    }

    CATEGORIES {
        string id PK
        string name
        string slug UK
        string icon
        integer display_order
    }

    LISTINGS {
        string id PK
        uuid seller_id FK
        string category_id FK
        string title
        text description
        numeric price
        string condition
        string meetup_location
        string status
        text_array images
        integer view_count
        timestamp created_at
    }

    ORDERS {
        string id PK
        string order_number UK
        uuid buyer_id FK
        uuid seller_id FK
        string listing_id FK
        numeric amount
        numeric platform_fee
        numeric total_amount
        string status
        timestamp created_at
    }

    PAYMENT_DETAILS {
        string id PK
        string order_id FK
        string payment_method
        string upi_id
        string transaction_ref UK
        numeric amount
        string status
    }

    MEETUP_DETAILS {
        string id PK
        string order_id FK
        string location
        date meetup_date
        string meetup_time
        boolean confirmed_by_buyer
        boolean confirmed_by_seller
    }
```

### Row Level Security (RLS) Policy Enforcement

| PostgreSQL Table | Select Permission | Insert Permission | Update Permission | Delete Permission |
|---|---|---|---|---|
| `public.profiles` | Public read for active users | Self registration only | Own profile only | Superuser only |
| `public.listings` | Public read for `approved` status | Authenticated sellers | Own listings only | Own listings only |
| `public.orders` | Buyer or Seller of the order | Authenticated buyers | Order participants & Admin | Prohibited |
| `public.messages` | Conversation participants | Sender of message | Prohibited (Immutable log) | Prohibited |
| `public.reports` | Superusers / Admins | Authenticated users | Superusers / Admins | Prohibited |
| `public.verification_requests` | Verifiers & Admins | System trigger / Seller | Verifiers & Admins | Prohibited |

---

## 🛡️ Security, Trust & Safety Model

### 1. Educational Domain Isolation
Authentication restricts account registration to accredited college email extensions:
```typescript
// Zod regex constraint for academic email verification
const campusEmailRegex = /^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9-]+\.)*(campus\.edu|ac\.in|edu\.in|edu)$/i;
```
Non-educational domains (`@gmail.com`, `@yahoo.com`, `@hotmail.com`) are rejected before hitting authentication providers.

### 2. Automated AI Policy & Fraud Filter
The `AIService` checks content against university compliance standards:
- **Academic Dishonesty Protection**: Detects keywords including `exam leak`, `test paper leak`, `proxy attendance`, `cheat device`.
- **Prohibited Substances**: Screens for `vape`, `alcohol`, `drugs`, `firearm`, `weapon`.
- **Financial Wire Traps**: Screens for `crypto`, `telegram`, `whatsapp only`, `urgent cash wire`, `free gift`.

### 3. Designated Campus Safe Zones
Transactions cannot specify arbitrary off-campus streets. Meetups are chosen from pre-vetted campus landmarks:
1. **Central Library Main Gates** (CCTV monitored, 24/7 security booth)
2. **Student Activity Center (SAC) Plaza** (High pedestrian volume, outdoor cafe)
3. **Main Campus Cafeteria Food Court** (Ground floor reception area)
4. **Engineering Block A Foyer** (Faculty reception desk)
5. **Campus Sports Complex Entrance** (Beside indoor badminton courts)
6. **Hostel Block Circle** (Visitor lobby & security gate)

---

## ⚙️ Service Layer API Reference

### 1. `DatabaseService` (`src/services/database.ts`)

```typescript
// Fetch paginated product listings with search and category filters
getListings(filters?: SearchFilters): Promise<ProductListing[]>

// Fetch complete listing metadata by unique ID (auto-increments view counter)
getListingById(id: string): Promise<ProductListing | null>

// Submit a new item for verification (mandates >=3 images)
createListing(data: Omit<ProductListing, 'id' | 'seller_id' | 'created_at' | 'updated_at'>): Promise<ProductListing>

// Initiate an escrow purchase order
createOrder(params: { listingId: string; quantity?: number; upiId?: string; meetupLocation?: string; meetupDate?: string; meetupTime?: string }): Promise<Order>

// Progress order state through lifecycle
updateOrderStatus(orderId: string, status: OrderStatus, eventDescription?: string): Promise<Order>

// Manage user bookmark wishlist
toggleWishlist(userId: string, listingId: string): Promise<boolean>

// Review queue item by human verifier
reviewVerification(requestId: string, decision: 'approved' | 'rejected', remarks?: string): Promise<VerificationRequest>
```

### 2. `AIService` (`src/services/ai.ts`)

```typescript
// Evaluates image count, condition depreciation, fair campus price, and policy violations
verifyListing(input: ListingAnalysisInput): Promise<AIVerificationResult>

// Calculates estimated valuation based on condition decay curves
suggestPrice(title: string, condition: ProductCondition, originalPrice?: number): Promise<number>
```

### 3. `PaymentService` (`src/services/payment.ts`)

```typescript
// Constructs standard NPCI UPI deep link (tez://, phonepe://, paytmmp://, upi://pay)
generateUpiDeepLink(params: { vpa: string; payeeName: string; amount: number; transactionRef: string; note: string; provider?: string }): string

// Initiates payment and launches native mobile payment provider
initiatePayment(params: InitiatePaymentParams): Promise<PaymentResult>

// Processes return refunds back to buyer UPI address
refundPayment(orderId: string, amount: number, reason: string): Promise<RefundResult>
```

---

## 📂 Application Directory & Component Hierarchy

```
campus-marketplace/
├── assets/
│   ├── images/                     # App icons, splash screens, and vector assets
│   └── screenshots/                # Documentation mockups (feed, escrow, tracking)
├── src/
│   ├── app/                        # Expo Router Navigation Tree
│   │   ├── _layout.tsx             # Root navigator with QueryClient & Zustand provider
│   │   ├── (auth)/                 # Authentication Flow
│   │   │   ├── login.tsx           # Student login screen
│   │   │   ├── register.tsx        # Account registration with campus email validation
│   │   │   └── otp.tsx             # 6-digit confirmation code verification
│   │   ├── (tabs)/                 # Main Bottom Tab Navigator
│   │   │   ├── _layout.tsx         # Modern tab bar configuration with active indicators
│   │   │   ├── index.tsx           # Home discovery feed with hero banner & categories
│   │   │   ├── search.tsx          # Realtime filter & keyword search screen
│   │   │   ├── sell.tsx            # 5-step listing creation flow (enforces >=3 photos)
│   │   │   ├── orders.tsx          # Orders & purchase history tab
│   │   │   └── profile.tsx         # Student profile & settings
│   │   ├── product/[id].tsx        # Multi-angle photo gallery & seller badge
│   │   ├── checkout/[id].tsx       # UPI payment sheet & campus safe zone selector
│   │   ├── tracking/[id].tsx       # Delivery milestone tracker & OTP receipt
│   │   ├── returns/[id].tsx        # 48-hour return request submission
│   │   ├── report/[id].tsx         # Flag item dispute submission
│   │   ├── chat/                   # In-app buyer/seller messaging
│   │   ├── wishlist/index.tsx      # Saved items screen
│   │   ├── my-listings/index.tsx   # Seller active inventory manager
│   │   └── admin/                  # Superuser & Verifier Control Panel
│   │       ├── index.tsx           # Analytics metrics dashboard
│   │       ├── verifications.tsx   # Human verification queue with AI reports
│   │       ├── reports.tsx         # Flagged listing moderation console
│   │       ├── users.tsx           # User trust management & suspensions
│   │       └── categories.tsx      # Campus taxonomy management
│   ├── components/                 # Reusable UI & Domain Components
│   │   ├── ui/                     # Button, Input, Card, Badge, LoadingSpinner, RoleSwitcher
│   │   ├── product/                # ProductCard, CategoryPill
│   │   └── orders/                 # OrderCard, TrackingTimeline
│   ├── constants/                  # Campus landmarks, default taxonomy
│   ├── services/                   # DatabaseService, AIService, PaymentService, Supabase
│   ├── store/                      # Zustand authStore and session persistence
│   └── tests/                      # Automated 32-test workflow test suite
├── supabase/
│   └── migrations/                 # PostgreSQL DDL, RLS, triggers & pg_trgm indexes
├── start.ps1                       # Windows PowerShell orchestrator & launcher
├── package.json                    # Dependencies & build scripts
└── tsconfig.json                   # Strict TypeScript compiler options
```

---

## 💻 Developer Quickstart & PowerShell Launcher

### Automated Windows Launcher (`start.ps1`)

We provide a dedicated Windows PowerShell orchestrator script that verifies Node.js, npm, dependencies, configuration, and pre-flight compilation checks before presenting an interactive developer menu:

```powershell
# Launch interactive developer menu
.\start.ps1
```

```text
==========================================================================
         * CAMPUS MARKETPLACE (UNITRADE MOBILE APPLICATION) *            
   College-Verified Peer-to-Peer Marketplace | Expo SDK 58 | React Native 
==========================================================================

[1/3] Checking Developer Environment...
  [OK] Node.js: v24.19.0
  [OK] npm: v11.15.0
  [OK] Dependencies: node_modules present

[2/3] Checking Backend Configuration...
  [OK] Supabase: Backend configured

[3/3] Running Quick Pre-flight Health Check...
  -> Verifying TypeScript types... [PASSED]

Select an action to proceed:
  [1] Start Expo Dev Server (Scan QR code with Expo Go)
  [2] Start in Web Browser (Instant Testing on Desktop)
  [3] Start on Android Emulator / Physical Device
  [4] Start on iOS Simulator (macOS only)
  [5] Run Full Automated Test Suite (32 Verification Tests)
  [6] Run TypeScript Typecheck (tsc --noEmit)
  [7] Run ESLint (eslint src/**/*.{ts,tsx})
  [8] Run Expo Doctor Health Check
  [9] Clear Metro Cache & Start Dev Server
  [Q] Exit
```

### Direct CLI Flag Execution

```powershell
.\start.ps1 -Mode web         # Launches directly in Chrome/Edge web browser
.\start.ps1 -Mode dev         # Starts Expo interactive Metro server with QR code
.\start.ps1 -Mode test        # Executes complete 32 integration test suite
.\start.ps1 -Mode typecheck   # Runs TypeScript compilation verification
.\start.ps1 -Mode doctor      # Runs Expo configuration diagnostics
.\start.ps1 -ClearCache       # Clears Metro bundler cache
```

---

## 🧪 Automated Quality Assurance & 32-Test Verification

The repository includes a comprehensive automated test suite verifying all 10 core marketplace workflows without relying on fake seed records:

```bash
npm test
```

### 32 / 32 Test Verification Matrix

```text
🧪 Starting Campus Marketplace Automated Test Suite (Production Clean Data)...

--- 1. Authentication & Role Authorization ---
  ✅ PASS: Valid college email passes registration schema
  ✅ PASS: Non-college email is rejected by schema
  ✅ PASS: Student user registered with Buyer role
  ✅ PASS: Role switching between Buyer and Seller works

--- 2. Product Listing Creation & Image Enforcing ---
  ✅ PASS: Listing with < 3 images is rejected by schema
  ✅ PASS: Listing with >= 3 images passes schema
  ✅ PASS: New listing defaults to PENDING_VERIFICATION

--- 3. AI Verification & Security Screening ---
  ✅ PASS: AI suggested price calculated: ₹1010
  ✅ PASS: AI verified >=3 images as Good quality
  ✅ PASS: AI spam check passed for genuine listing
  ✅ PASS: Security Screening detected prohibited exam leak/fraud keyword

--- 4. Human Verification Workflow ---
  ✅ PASS: Verification queue contains submitted student listings
  ✅ PASS: Verifier approved listing with audit remarks
  ✅ PASS: Verifier approved listing with audit remarks

--- 5. Search & Filtering System ---
  ✅ PASS: Keyword search for "calculator" returned results
  ✅ PASS: Category filter returns only bicycles category items
  ✅ PASS: Price sort ascending works correctly

--- 6. Wishlist Management ---
  ✅ PASS: Product added to wishlist
  ✅ PASS: Product confirmed in user wishlist
  ✅ PASS: Product removed on second toggle (prevents duplicates)

--- 7. Order System & UPI Escrow Payment ---
  ✅ PASS: UPI Payment initiated and authorized
  ✅ PASS: Payment status marked as SUCCESS
  ✅ PASS: Order created with PAYMENT_SUCCESS
  ✅ PASS: Campus escrow fee calculated correctly

--- 8. Order Tracking & Campus Meetup ---
  ✅ PASS: Order state updated to READY_FOR_MEETUP
  ✅ PASS: Timeline event appended to tracking log
  ✅ PASS: Order marked as COMPLETED and escrow released

--- 9. Returns & Refund Processing ---
  ✅ PASS: Order status moved to RETURN_REQUESTED
  ✅ PASS: Refund processed and order status set to REFUNDED

--- 10. Flag Reports & Admin Moderation ---
  ✅ PASS: Report submitted with OPEN status
  ✅ PASS: Admin resolved flag report
  ✅ PASS: Admin metrics aggregated accurately

========================================
🏁 Test Summary: 32 Passed, 0 Failed
========================================
```

- **TypeScript Compilation**: `npx tsc --noEmit` $\rightarrow$ **0 Errors**
- **ESLint Validation**: `npx eslint "src/**/*.{ts,tsx}"` $\rightarrow$ **0 Errors, 0 Warnings**
- **Expo Doctor**: `npx expo-doctor` $\rightarrow$ **All Checks Passed**

---

<div align="center">

**Campus Marketplace** • Developed with React Native & Expo SDK 58  
Engineered for university campus communities.

</div>
