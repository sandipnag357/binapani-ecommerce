# BINAPANI — Contemporary Heritage Apparel eCommerce

Full-stack Next.js 15 App Router eCommerce platform for the **BINAPANI** luxury apparel house, featuring a curated storefront in Indian Rupees (`₹` INR), brand story, 27-item catalog (`Women`, `Men`, `New Arrivals`), cart, Stripe-compatible + scannable UPI QR payment gateway, live order tracking, Google/GitHub OAuth & email authentication, dedicated admin portal, and SEO optimization.

## Key Features
- **Storefront & Merchandising:** Modern editorial homepage, Brand Story (`/story`), collection filtering & sorting (`/shop`, `/collections/[category]`), product detail pages (`/product/[slug]`) with size guide & live customer reviews, and 27 apparel items with studio photography (`public/images/`).
- **Cart, Checkout & Payments:** Persistent shopping bag drawer, promo codes (`BINAPANI10`, `ATELIER20`), Card (Stripe `PaymentIntent` + sandbox), **Dynamic UPI QR Scanner** (`qrcode`), and Pay on Delivery.
- **Authentication:** Customer Sign In (`/login`) with **Google & GitHub OAuth 2.0** (`/api/auth/oauth/[provider]`) and email/password (`scrypt` + HMAC-SHA256 `httpOnly` session cookies), Show/Hide password toggle, and a separate **Admin Portal Sign In** (`/admin/login`).
- **Admin Dashboard & Order Tracking:** Real-time 5-stage shipment tracking (`/track-order`) and role-protected `/admin` suite with revenue KPIs, order status updates, item creation (**Add New Item**), stock controls, and inline **Update Item & Price** editor.
- **Documentation:** Includes [BINAPANI_Project_Report.pdf](BINAPANI_Project_Report.pdf) (10-page technical project report).

## Getting Started

```bash
npm install
npm run build
npm run start
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables
Copy `.env.local.example` to `.env.local` and optionally configure:
- `STRIPE_SECRET_KEY` (for live Stripe `PaymentIntent`)
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (live Google OAuth)
- `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` (live GitHub OAuth)
- `SESSION_SECRET`

### Seeded Accounts & Sample Tracking
- **Customer:** `clara@example.com` / `binapani123` (or sign in via Google / GitHub)
- **Admin (`/admin/login`):** `admin@binapani.com` / `admin123`
- **Sample Order Tracking Numbers:** `BNP-104821`, `BNP-104790`, `BNP-104835`
