# Vardhini Creta – Business Management & CRM Application

A complete, mobile-first, zero-cost-hostable Business Management & CRM web application built for **Vardhini Creta** — a small-scale manufacturer supplying kids' toys, dolls, clay products, and handmade decorative goods to 100–500 retail shops.

## Architecture

```text
React + Vite Frontend (Netlify Free)
        │  Structured JSON over HTTPS
        ▼
Google Apps Script Web App (backend/backend_api.txt)
        ├── Google Sheets Database (5 primary tables + payment_transactions + auth_sessions)
        └── Google Drive Image Storage (Vardhini_Creta / Clients | Products | Users)
```

## Technology Stack

### Frontend
- **React 19** + **Vite**
- **React Router DOM**
- **Tailwind CSS v4** (Light & Dark mode)
- **Lucide React Icons**
- **Recharts** (Analytics charts)
- **React Hook Form** + **Zod** (Form validation)
- **React Hot Toast** (Notifications)
- **Day.js** (Date formatting & presets)

### Backend
- **Google Apps Script (V8)** — complete executable code in [backend/backend_api.txt](backend/backend_api.txt)
- **Google Sheets** as persistent relational database
- **Google Drive** for compressed image uploads
- Full API reference in [backend/backend_read.md](backend/backend_read.md)

## Quick Start (Frontend)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and paste your deployed Apps Script Web App URL:
   ```env
   VITE_API_BASE_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
   VITE_APP_NAME=Vardhini Creta
   ```

3. **Run development server:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

5. **Lint code:**
   ```bash
   npm run lint
   ```

## Backend Setup (Google Sheets + Apps Script + Drive)

Full step-by-step instructions and JSON test examples are documented in [backend/backend_read.md](backend/backend_read.md).

Summary:
1. Create a Google Spreadsheet and copy its ID.
2. Open **Extensions → Apps Script** and paste the complete contents of `backend/backend_api.txt` into `Code.gs`.
3. Update `CONFIG.SPREADSHEET_ID` and `CONFIG.INITIAL_ADMIN.password`.
4. Run `setupInitialEnvironment()` **once** to auto-create all sheets, headers, Drive folders, and the initial Admin user (`admin` / your password).
5. Deploy as **Web app** (`Execute as: Me`, `Who has access: Anyone`) and copy the Web App URL into `.env`.

## Key Features Included

- **Role-Based Authentication:** Salted iterated SHA-256 password hashing, revocable server-side expiring sessions (`Admin`, `Manager`, `Staff`).
- **Google-Inspired Search Landing Page:** Products (default) & Clients toggle, intelligent autocomplete (recent searches + live debounced DB results), expandable detail previews, voice search (Web Speech API), quick action chips.
- **LinkedIn-Style Client Profiles:** Call, WhatsApp with pre-filled balance message, Google Maps link, business summary cards, order history, payment history, activity timeline, monthly charts.
- **LinkedIn-Style Product Profiles:** Profit per unit, margin %, revenue vs estimated gross profit clearly separated, stock alerts, top purchasing shops, monthly trend charts.
- **Visual Order Creation:** Client selector, product grid with live stock checks, cart with item discounts & qty controls, configurable overall discount & GST %, advance payment tracking, idempotency protection, automatic stock deduction & balance recalculation, instant printable/PDF/WhatsApp receipt.
- **Payment Ledger (`payment_transactions`):** Supports multiple partial/advance/full payments without overwriting history; authoritative source of truth for balances; Admin void & recalc.
- **Business Dashboard:** Timeframe filters (`All`, `Today`, `Week`, `Month`, `Year`, `Custom`), priority alerts (deliveries, pending balances, low/out-of-stock), monthly & area-wise charts, product & client rankings, CSV & Print/PDF export.
- **Performance & Mobile-First UX:** Cache-first loading, top global progress bar, branded shimmer skeletons, mobile bottom navigation with Quick Add drawer, browser-side image compression before Drive upload, Light & Dark mode.
- **PWA Support:** Web App Manifest, Service Worker for static asset caching, offline fallback page, install prompt in Settings.

## Netlify Deployment

1. Push this project to GitHub/GitLab/Bitbucket (or drag-and-drop `dist/` after `npm run build`).
2. `netlify.toml` and `public/_redirects` are pre-configured for SPA routing and service worker headers.
3. Add `VITE_API_BASE_URL` in **Netlify → Site configuration → Environment variables**.
4. Build command: `npm run build` | Publish directory: `dist`.

## Troubleshooting

- **"Backend URL Not Configured" warning on Login:** Ensure `.env` exists with `VITE_API_BASE_URL` pointing to your `/exec` URL and restart `npm run dev` (or redeploy Netlify).
- **Invalid JSON response:** Confirm the Apps Script Web App is deployed with **Who has access: Anyone** (not "Only myself").
- **Images not loading:** Ensure the Apps Script user authorized Google Drive access when running `setupInitialEnvironment()`. Returned Drive URLs use `https://drive.google.com/thumbnail?id=FILE_ID&sz=w1000`.
- **Stale data shown:** Click the **Synced** chip on any list page or clear cache from **Settings → Clear Cache**.
- **First login password:** Immediately change `CONFIG.INITIAL_ADMIN.password` or reset your password inside **Users & Roles** after logging in.

## Free-Tier Limits & Notes

- **Google Sheets:** 10M cells per spreadsheet — easily supports 100–500 retail clients and years of orders.
- **Google Apps Script:** ~6 min max execution; individual HTTP calls should stay fast. Write operations use `LockService` to prevent conflicts.
- **Google Drive:** 15 GB shared free storage; images are compressed in the browser before upload (~80–250 KB each).
- **Security Note:** Apps Script Web Apps execute as the owner account with public URL access; enforce strong passwords and keep the underlying Google Sheet private.
