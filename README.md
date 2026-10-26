# Campus Marketplace 🎓🛒

A complete, production-quality college-only marketplace mobile application built with **Expo**, **React Native**, **TypeScript**, **Expo Router**, and **Supabase**. Verified students can securely buy and sell pre-owned course books, bicycles, gadgets, hostel essentials, and sports gear within their campus community.

---

## 🚀 Key Highlights & Architecture

- **Student-Only Ecosystem**: Enforces educational email domains (`@campus.edu`, `@*.ac.in`) with 6-digit OTP verification.
- **Strict Anti-Fraud Listing Standard**: Requires a minimum of 3 product images for every listing.
- **AI Listing Verification Service (`AIService`)**: Automated price estimation, image quality inspection, completeness rating, and suspicious promotional keyword detection.
- **Human Verifier Queue**: Specialized role allowing student/faculty verifiers to review flagged items, inspect AI verdicts, and approve/reject listings with remarks before public visibility.
- **Campus Escrow & UPI Payment (`PaymentService`)**: Pluggable payment abstraction supporting GPay, PhonePe, Paytm, BHIM, and custom VPAs, keeping funds in safe escrow until in-person physical exchange.
- **Designated Campus Meetups**: Integrated safe campus exchange points (e.g. Central Library Gates, SAC Plaza, Campus Cafeteria, Sports Complex).
- **Interactive Role Switcher**: 1-click modal to instantly test the app from any persona:
  - 👤 **Student Buyer** (Alex Sharma)
  - 🏷️ **Student Seller** (Rohan Verma)
  - 🛡️ **Human Verifier** (Priya Iyer)
  - 👑 **Campus Administrator** (Admin Moderator)

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Framework** | Expo SDK 58, React Native 0.88, React 19 |
| **Language** | TypeScript (Strict mode) |
| **Navigation** | Expo Router (File-based tabs and stacks) |
| **Database & Auth** | Supabase (PostgreSQL, Row Level Security, Auth, Storage) |
| **Data Layer** | Unified `DatabaseService` with offline/demo `AsyncStorage` persistence |
| **State Management**| Zustand, TanStack Query |
| **Validation** | Zod schemas, React Hook Form |
| **Device Capabilities**| Expo ImagePicker (Gallery & Camera), Expo Location, Expo Notifications |
| **Payments** | UPI Payment abstraction (`PaymentService` & `MockPaymentService`) |
| **AI Assessment** | Intelligent valuation & image quality abstraction (`AIService`) |

---

## 📁 Project Structure

```text
src/
├── app/                             # Expo Router file-based screens & layouts
│   ├── _layout.tsx                  # Root navigation stack
│   ├── index.tsx                    # Root redirect to (tabs)
│   ├── (auth)/                      # Student authentication flow
│   │   ├── login.tsx                # Email/Password sign-in + 1-click demo logins
│   │   ├── register.tsx             # Student registration with college domain validation
│   │   └── otp.tsx                  # 6-digit email confirmation code
│   ├── (tabs)/                      # Bottom tab navigation
│   │   ├── _layout.tsx              # Bottom tabs layout
│   │   ├── index.tsx                # Home: Categories, Featured picks, Recent items
│   │   ├── search.tsx               # Search, Filter by condition/category, Sort
│   │   ├── sell.tsx                 # 5-step listing wizard with AI analysis & >=3 images
│   │   ├── orders.tsx               # Order history (My Purchases & My Sales)
│   │   └── profile.tsx              # Profile, Marketplace Modes & Role switching
│   ├── product/[id].tsx             # Image carousel, AI badge, Seller card, Buy/Chat/Report
│   ├── checkout/[id].tsx            # Campus meetup agreement & UPI payment flow
│   ├── tracking/[id].tsx            # Visual progress timeline, meetup location & escrow release
│   ├── returns/[id].tsx             # Return request submission & refund processing
│   ├── report/[id].tsx              # Report suspicious or fake listings to moderators
│   ├── chat/                        # Buyer-seller messaging
│   │   ├── index.tsx                # Conversation list
│   │   └── [id].tsx                 # Realtime message thread & product banner
│   ├── notifications/index.tsx      # Notification center with read/unread tracking
│   ├── wishlist/index.tsx           # Saved items manager
│   ├── my-listings/index.tsx        # Seller item manager & Mark Sold
│   └── admin/                       # Administration & Moderation module
│       ├── index.tsx                # Platform statistics & volume overview
│       ├── reports.tsx              # Fraud & violation reports desk
│       ├── verifications.tsx        # Human verification queue
│       ├── users.tsx                # Student account directory & suspension
│       └── categories.tsx           # Category creation & management
├── components/                      # Modular UI components
│   ├── ui/                          # Button, Input, Card, Badge, EmptyState, LoadingSpinner, RoleSwitcherModal
│   ├── product/                     # ProductCard, ProductGrid
│   └── orders/                      # Timeline visual tracker
├── constants/                       # Campus meetup spots, colleges, categories
├── data/                            # Seed data (20+ listings, users, orders, wishlists, reports)
├── lib/                             # Zod validation schemas
├── services/                        # Business logic abstractions
│   ├── database.ts                  # Unified data repository with local persistence
│   ├── supabase.ts                  # Supabase client configuration
│   ├── ai.ts                        # AIService & price suggestion engine
│   ├── payment.ts                   # PaymentService & UPI escrow simulation
│   └── storage.ts                   # Image picking and cloud storage
├── store/                           # Zustand stores (Auth & Wishlist)
├── types/                           # Complete TypeScript domain models
└── tests/                           # Automated workflow test suite
```

---

## ⚙️ Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

`.env.example`:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

> **Note**: If Supabase credentials are not provided or you are testing offline, the application automatically uses the unified `DatabaseService` with realistic seed data and `AsyncStorage` persistence.

---

## 🗄️ Supabase PostgreSQL Setup & RLS

1. Open your [Supabase Dashboard](https://supabase.com).
2. Go to **SQL Editor** -> **New Query**.
3. Execute the migration file located at:
   `supabase/migrations/20261026000000_campus_marketplace_schema.sql`
4. Create a public Storage bucket named `marketplace-images` with public read access.

### Database Tables:
- `profiles`: User information, college, student ID, and role (`buyer`, `seller`, `verifier`, `admin`).
- `categories`: Marketplace categories, icons, and display ordering.
- `product_listings`: Products with price, condition, meetup preference, status, and view counts.
- `product_images`: Uploaded photos (>= 3 per product).
- `ai_verification_results`: Price suggestion, condition assessment, image score, spam flags.
- `verification_requests`: Queue for human verifiers.
- `wishlist_items`: User saved items.
- `conversations`, `conversation_participants`, `messages`: Realtime buyer-seller chat.
- `orders`: Transactions with escrow statuses.
- `payments`: UPI transaction details and reference numbers.
- `meetups`: Scheduled campus exchange location, date, and confirmation flags.
- `tracking_events`: Visual order timeline milestones.
- `return_requests`: Return reasons, review decisions, and refund records.
- `flag_reports`: Student reports on counterfeit/scam items.
- `notifications`: Push and in-app alerts.

---

## 🏃 Running the Application

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Expo Development Server
```bash
npx expo start
```

### 3. Running on Platforms
- **Web Browser**: Press `w` in the terminal, or run `npm run web`
- **Android Phone / Emulator**: Press `a` in the terminal, or run `npm run android`
- **iPhone / iOS Simulator**: Press `i` in the terminal, or run `npm run ios`

---

## 🧪 Testing & Validation

Run the automated test suite testing all 10 core functional workflows:

```bash
npm test
```

### Run Type Checking:
```bash
npm run typecheck
```

### Run Linter:
```bash
npm run lint
```

### Check Expo Project Health:
```bash
npx expo-doctor
```

---

## 🔄 Core Workflows Tested

1. **Buyer Flow**:
   Register (`.edu` validation) -> Verify OTP (123456) -> Browse Home -> Filter by Category / Price -> Product Details -> Wishlist / Chat -> Checkout -> UPI Payment -> Order Tracking -> Confirm Item Received.
2. **Seller Flow**:
   Sell tab -> Fill details -> Enforce >= 3 photos -> Set Price -> Select Campus Meetup -> AI Verification Assessment -> Submit -> Item queued for verification -> Mark as Sold.
3. **Verifier Flow**:
   Switch Role to Verifier -> Open Human Verifications Queue -> Inspect photos & AI price comparison -> Approve / Reject with remarks -> Item appears publicly.
4. **Admin Flow**:
   Admin Overview -> Review statistics & transaction volume -> Investigate Flagged Reports -> Remove inappropriate listing -> Suspend fraudulent user -> Manage categories.

---

## 📄 License
MIT License. Built for university campus communities.
