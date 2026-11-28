# purl & petal — Artisanal E-Commerce Boutique

> A complete, zero-cost, locally hosted e-commerce testbed and boutique store for **purl & petal**, a premium handmade crochet and mindful gifting brand.

Built with **Next.js 15 App Router**, **TypeScript**, **Tailwind CSS**, **Prisma ORM with SQLite**, **GSAP ScrollTrigger**, **Zustand**, and modular simulated services for payments, courier logistics, and transactional emails.

---

## 🌸 Key Architecture Highlights

- **Zero-Cost Local Infrastructure**: Runs 100% locally with persistent data. No external cloud databases, domain purchases, or paid APIs required.
- **Signature Wool Ball Animation**: Scroll-controlled GSAP ScrollTrigger scrubbed hero animation featuring a realistic 3D-shaded wool ball and unravelling SVG yarn thread that retracts as the catalogue emerges. Supports reduced motion and future transparent image sequences.
- **Editorial Boutique Aesthetics**:
  - Warm cream canvas: `#FCFBF9`
  - Charcoal typography: `#252421`
  - Signature crimson accent: `#B51F2A`
  - Soft neutral image backgrounds: `#F0EFED`
  - Elegant serif headings (`Playfair Display`) paired with crisp interface typography (`Plus Jakarta Sans`).
- **Complete Guest E-Commerce Journey**:
  - Live catalogue with category filters, price ranges, color swatches, availability, keyword search, and desktop 2/3/4-column switcher.
  - Interactive product details with gallery zoom, variant selection, gift card message input, and related pairings.
  - Right-side sliding cart drawer persisted with Zustand + localStorage, subtotal, coupon engine (`WELCOME10`, `PETAL50`, `FREESHIP`), and free-shipping progress meter.
  - Server-validated guest checkout with full Indian PIN code detection (e.g. 560038 &rarr; Bengaluru, Karnataka).
  - Indian payment gateway simulator (Instant UPI with VPA/apps, Credit/Debit cards, Cash on Delivery) with developer outcome toggles (Success, Failed, Cancelled, Pending).
  - Order confirmation receipt with celebratory confetti and guest package tracking (`/track`).
- **Protected Admin Console (`/admin`)**:
  - Overview with real database aggregates: Revenue, Orders, Average Order Value (AOV), and Low-Stock alerts.
  - Products manager: Add new creations, inline price adjustments, archive toggle.
  - Orders manager: Live status updates, shipping status transitions, simulated refund processing, and one-click CSV export.
  - Inventory manager: Real-time variant quantities, quick +5/+10/+25 restocks, and immutable movement audit logs.
  - Local Email Preview Sandbox (`/admin/emails`): Rendered HTML email templates for order confirmation, payments, dispatches, and refunds.
- **Interchangeable Provider Interfaces**: Clean abstraction layers for payments (`PaymentProvider`), shipping (`ShippingProvider`), and email (`EmailProvider`) allowing future drop-in upgrades to Razorpay, Shiprocket, and Resend without frontend refactoring.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 15 (App Router, Server Actions & Route Handlers) |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS |
| **Animations** | GSAP 3 & ScrollTrigger (Scrubbed animations) |
| **Database** | SQLite via Prisma ORM 6 (`prisma/dev.db`) |
| **State** | Zustand (Persistent Cart & Wishlist with localStorage) |
| **Validation** | Zod (Server-side schema validation) |
| **Icons** | Lucide React |
| **Testing** | Vitest (Unit & integration tests) |

---

## 🚀 Quickstart & Setup

### 1. Prerequisites
- Node.js 18+ (tested on Node v20 & v26)
- npm or pnpm

### 2. Installation
```bash
git clone <repository-url>
cd purl-and-petal
npm install --legacy-peer-deps
```

### 3. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Default `.env` contents:
```ini
DATABASE_URL="file:./dev.db"
ADMIN_PASSWORD="admin_purl_petal_2026"
ADMIN_SESSION_SECRET="purl_and_petal_editorial_secret_key_987654321"
PAYMENT_PROVIDER="mock"
SHIPPING_PROVIDER="mock"
EMAIL_PROVIDER="local"
STORAGE_PROVIDER="local"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 4. Database Setup & Seeding
Push the schema to SQLite and seed the 10 initial handmade crochet creations:
```bash
npx prisma db push
npm run seed
```

### 5. Running the Application
Start the development server:
```bash
npm run dev
```
Or build and start the optimized production bundle:
```bash
npm run build
npm start
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 🧪 Testing

Run the automated Vitest test suite:
```bash
npm test
```
Runs unit and integration tests covering:
- Cart persistence and integer paise math
- Shipping rules (Complimentary > ₹999; ₹79 standard)
- Coupon discounts (`WELCOME10` 10%, `PETAL50` ₹50, `FREESHIP`)
- Indian PIN code verification rules
- Currency formatting helpers

---

## 🔑 Admin Console Access

1. Navigate to: **[http://localhost:3000/admin](http://localhost:3000/admin)**
2. Development Password: `admin_purl_petal_2026`
3. Access:
   - **/admin**: Revenue, Orders count, AOV, Low-stock alerts
   - **/admin/products**: Add & edit creations, adjust prices in ₹ INR
   - **/admin/orders**: Update shipping statuses, simulate refunds, export CSV
   - **/admin/inventory**: Adjust stock, audit movement ledger
   - **/admin/coupons**: Create discount codes
   - **/admin/shipping**: PIN code rate engine
   - **/admin/emails**: Local transactional email preview viewer

---

## 💳 Simulated Payment & Testing Flow

1. Add any creation to your bag (e.g. *Forever Rose Bouquet* — ₹999).
2. Open bag drawer and apply coupon `WELCOME10` for 10% boutique discount.
3. Proceed to checkout at `/checkout`.
4. Enter guest details with any 6-digit Indian PIN code (e.g. `560038`).
5. Choose payment method:
   - **UPI**: Enter any dummy VPA (e.g. `aarav@okhdfcbank`)
   - **Credit Card**: Pre-filled dummy numbers
   - **Cash on Delivery**: Pay upon arrival
6. Use the **Developer Test Controls** to test different scenarios:
   - `Successful`: Deducts inventory, marks order confirmed, creates email, opens receipt.
   - `Failed`: Rejects payment without inventory deduction.
   - `Cancelled`: Records cancelled payment attempt.
7. Confirm order receipt at `/order-confirmation/[orderId]`.
8. Track parcel progress live at `/track`.

---

## 🚢 Future Production Migration Checklist

When ready to launch commercially with real external credentials:

- [ ] **Payments (Razorpay)**: Set `PAYMENT_PROVIDER="razorpay"` and provide `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`.
- [ ] **Logistics (Shiprocket)**: Set `SHIPPING_PROVIDER="shiprocket"` and add Shiprocket API token.
- [ ] **Transactional Email (Resend)**: Set `EMAIL_PROVIDER="resend"` and add `RESEND_API_KEY`.
- [ ] **Database (Supabase / PostgreSQL)**: In `prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"` and update `DATABASE_URL` with your Postgres connection pooler string.
- [ ] **Custom Domain & SSL**: Deploy to Vercel, Railway, or AWS.
- [ ] **Policies**: Review and publish draft legal policies in `/shipping-policy`, `/returns-policy`, `/privacy-policy`, and `/terms`.

---

*Handcrafted with mindfulness in India &bull; purl & petal &copy; 2026*
