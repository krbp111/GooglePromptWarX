# VEYORAK AI — One Ecosystem. Every Business. Global Growth.

**Designed and Developed by Krishna**

VEYORAK AI is a modular, multilingual, zero-budget prototype connecting business owners, customers, shopping malls, staff, and platform administrators in one unified SQLite-backed ecosystem — including **RouteX – Future Integration** indoor mall navigation and **DEMO MODE** PhonePe checkout architecture.

---

## 1. Architecture & File Structure

```text
veyorak-ai/
├── public/assets/
│   ├── krishna-founder.jpg      # Founder portrait (Krishna)
│   └── veyorak-logo.jpg         # Official VEYORAK AI app logo
├── server/
│   ├── index.js                 # Express REST API (Auth, Businesses, Malls, RouteX, AI, Checkout, BI, Admin)
│   ├── db.js                    # SQLite (node:sqlite) schema & demo seeder
│   ├── auth.js                  # Scrypt password hashing & HMAC-SHA256 JWT + RBAC middleware
│   ├── aiEngine.js              # Optional Gemini Free Tier + 9-language deterministic AI fallback
│   └── routex.js                # RouteX multi-floor Dijkstra indoor pathfinding engine
├── src/
│   ├── api/client.ts            # Authenticated fetch wrapper
│   ├── i18n/translations.ts     # Centralized 9-language dictionary + Intl currency formatting
│   ├── themes/industryThemes.ts # 6 dynamic business category themes
│   ├── components/
│   │   ├── LandingPage.tsx      # Hero, Krishna Founder Spotlight, 8-Portal Grid, SaaS TAM/SAM/SOM
│   │   ├── BusinessOwnerPortal.tsx # APP 1: Dynamic industry dashboards, SKUs, promos, appointments
│   │   ├── CustomerPortal.tsx   # APP 2: OSM Leaflet discovery, bookings, reviews, orders & refunds
│   │   ├── LocalMap.tsx         # OpenStreetMap + Leaflet interactive map
│   │   ├── CartCheckoutDrawer.tsx # Cart, promo validation, PhonePe DEMO MODE checkout
│   │   ├── MallManagementPortal.tsx # APP 3: Floor directories, shop management, mall promos
│   │   ├── RouteXPortal.tsx     # APP 4: Powered by RouteX – Future Integration SVG simulator
│   │   ├── AIMarketingStudio.tsx# APP 5: Multilingual AI campaign + HTML5 Canvas PNG poster studio
│   │   ├── StaffPortal.tsx      # APP 6: Shifts, tasks, customer enquiries, order fulfillment
│   │   ├── AdminPortal.tsx      # APP 7: Verification, review moderation, payment & audit logs
│   │   ├── AnalyticsPortal.tsx  # APP 8: Chart.js BI visualizations, AI growth advice, CSV export
│   │   └── DocsAndPitchPortal.tsx # In-app architecture, PhonePe spec & hackathon pitch
│   ├── App.tsx
│   └── main.tsx
└── tests/
    └── api.test.js              # End-to-end backend & database integration tests
```

---

## 2. Quick Start & Installation

**Prerequisites:** Node.js `v22+` or `v24+` (uses built-in `node:sqlite`).

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Optional environment config:** Copy `.env.example` to `.env` if you want to supply a free-tier `GEMINI_API_KEY` or sandbox PhonePe credentials. Works out-of-the-box with zero configuration!
3. **Run in development mode (Backend + Vite Frontend):**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:4000`
4. **Build & run production bundle:**
   ```bash
   npm run build
   npm start
   ```
5. **Run automated API & database tests:**
   ```bash
   npm test
   ```

---

## 3. Demo Accounts (Password: `Demo@123`)

| Role | Email | Portal Highlights |
| :--- | :--- | :--- |
| Business Owner | `owner@veyorak.demo` | Switch across 6 dynamic themes, manage SKUs, offers, subscriptions |
| Customer | `customer@veyorak.demo` | Search nearby shops on OpenStreetMap, book slots, PhonePe DEMO checkout |
| Mall Admin | `mall@veyorak.demo` | Manage ABC Shopping Mall 4-floor directory, add/remove shops, promos |
| Staff Member | `staff@veyorak.demo` | Daily tasks, shift permissions, resolve customer enquiries, update orders |
| Platform Admin | `admin@veyorak.demo` | Verify businesses, moderate reviews, inspect payment & security logs |

---

## 4. Security & Prototype Transparency

- **PhonePe Payment Gateway:** Prototype runs in **DEMO MODE** (no real charges). Server recomputes totals, discounts, and 5% GST, generates an `X-VERIFY` SHA256 checksum preview server-side, and never stores UPI PINs or exposes merchant secrets to the client.
- **RouteX Indoor Navigation:** Clearly labelled **Powered by RouteX – Future Integration**. Demonstrates multi-floor SVG layout, QR entrance nodes, Dijkstra shortest path, and accessible lift routing as a simulated prototype.
- **Zero-Budget AI:** Supports optional `GEMINI_API_KEY` with a built-in 9-language marketing engine fallback (`en`, `hi`, `kn`, `mr`, `ta`, `te`, `bn`, `gu`, `ml`).
