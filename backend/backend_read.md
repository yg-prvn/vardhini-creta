# Vardhini Creta – Google Apps Script Backend Documentation

## 1. Architecture Overview

```text
React Frontend (Netlify Free)
        │  HTTPS POST (Content-Type: text/plain;charset=utf-8, JSON body)
        │  or HTTPS GET (?action=...&token=...&data=...)
        ▼
Google Apps Script Web App (backend_api.txt)
        ├── Central Router & Role-Based Access Control (RBAC)
        ├── Session Authentication (hashed tokens stored in auth_sessions)
        ├── LockService Concurrency Control (for all write operations)
        ├── CacheService (idempotency keys & short-lived session cache)
        ├── Google Sheets Database (5 primary tables + payment_transactions + auth_sessions)
        └── Google Drive Image Storage (Vardhini_Creta / Clients | Products | Users)
```

> **Why `Content-Type: text/plain;charset=utf-8`?**  
> Google Apps Script Web Apps do not support CORS preflight (`OPTIONS`) requests. Sending a JSON string with `text/plain;charset=utf-8` keeps browser requests "simple", avoiding preflight failures while still transferring structured JSON.

---

## 2. Google Sheets Setup

1. Create a new Google Spreadsheet (e.g. **Vardhini Creta DB**).
2. Copy its Spreadsheet ID from the URL:
   `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`
3. Paste the ID into `CONFIG.SPREADSHEET_ID` in `backend/backend_api.txt`.
4. Run `setupInitialEnvironment()` **once** inside the Apps Script editor. It automatically creates every sheet with exact headers, initializes Drive folders, and seeds the initial Admin account.

### Exact Sheet Names & Column Structures

#### 1. `client_details` (22 columns)
`client_id`, `shop_name`, `owner_name`, `mobile_number`, `alternate_number`, `email`, `address`, `area`, `city`, `pincode`, `google_map_link`, `shop_image`, `owner_image`, `total_amount`, `advance_paid`, `pending_amount`, `payment_status`, `registration_date`, `notes`, `status`, `created_at`, `updated_at`

#### 2. `product_details` (17 columns)
`product_id`, `product_name`, `product_code`, `category`, `brand_name`, `description`, `unit`, `purchase_price`, `selling_price`, `mrp`, `stock_quantity`, `minimum_stock`, `product_image`, `barcode`, `status`, `created_at`, `updated_at`

#### 3. `order_details` (17 columns)
`order_id`, `order_number`, `client_id`, `order_date`, `subtotal`, `discount_amount`, `tax_amount`, `grand_total`, `advance_paid`, `pending_amount`, `payment_status`, `order_status`, `delivery_address`, `delivery_date`, `notes`, `created_at`, `updated_at`

#### 4. `order_items` (7 columns)
`order_item_id`, `order_id`, `product_id`, `quantity`, `unit_price`, `discount`, `total_price`

#### 5. `users` (12 columns)
`user_id`, `name`, `email`, `mobile_number`, `username`, `password`, `profile_image`, `role`, `status`, `last_login`, `created_at`, `updated_at`

#### 6. `payment_transactions` (10 columns — Source of Truth for Payments)
`payment_id`, `order_id`, `client_id`, `payment_date`, `amount`, `payment_method`, `transaction_reference`, `notes`, `created_by`, `created_at`

#### 7. `auth_sessions` (8 columns — Internal Session Store)
`session_id`, `token_hash`, `user_id`, `role`, `created_at`, `expires_at`, `last_seen_at`, `is_active`

---

## 3. Google Drive Folder Setup & Image Permissions

When `setupInitialEnvironment()` runs, it creates:

```text
Vardhini_Creta/
├── Clients/
├── Products/
└── Users/
```

Folder IDs are persisted automatically in **Script Properties**. You may optionally supply existing IDs in `CONFIG.DRIVE_*_FOLDER_ID`.

### Sharing Permissions & Delivery Method
- On upload, the backend validates MIME type (`image/jpeg`, `image/png`, `image/webp`) and decoded file size (`<= 2 MB`).
- Each uploaded image is configured with `DriveApp.Access.ANYONE_WITH_LINK` + `DriveApp.Permission.VIEW` so the React app can display it reliably without requiring users to log into Google.
- Returned image URL format: `https://drive.google.com/thumbnail?id=FILE_ID&sz=w1000` (recommended for `<img>` tags).
- **Important:** Do not store sensitive private documents in these public-link folders. Anyone with the exact random Drive file URL can view the image.

---

## 4. Apps Script Deployment Process

1. Open your Google Spreadsheet → **Extensions** → **Apps Script**.
2. Replace `Code.gs` with the complete contents of `backend/backend_api.txt`.
3. Update `CONFIG.SPREADSHEET_ID` and `CONFIG.INITIAL_ADMIN.password`.
4. Save (`Ctrl+S`).
5. Select `setupInitialEnvironment` in the toolbar and click **Run** (authorize Google Sheets and Drive permissions when prompted).
6. Click **Deploy** → **New deployment**.
7. Select type **Web app**:
   - Description: `Vardhini Creta API v1`
   - Execute as: **Me**
   - Who has access: **Anyone**
8. Copy the generated Web App URL (`https://script.google.com/macros/s/.../exec`).
9. Set `VITE_API_BASE_URL` in your frontend `.env` (and Netlify Environment Variables).

### How to Update & Redeploy
1. Paste updated code into Apps Script editor and Save.
2. Click **Deploy** → **Manage deployments**.
3. Click the edit icon (pencil) on your active deployment.
4. Change **Version** to **New version** and click **Deploy**.
   - Updating an existing deployment keeps the same Web App URL.

---

## 5. Standard Request & Response Format

### Request (POST body as JSON string)
```json
{
  "action": "client.create",
  "token": "YOUR_SESSION_TOKEN",
  "data": {
    "shop_name": "ABC Fancy Store",
    "owner_name": "Kumar",
    "mobile_number": "9876543210"
  }
}
```

### Success Response
```json
{
  "success": true,
  "message": "Client created successfully",
  "data": {
    "client_id": 1001
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Unable to create client",
  "error_code": "VALIDATION_ERROR"
}
```

### Common Error Codes
`MISSING_ACTION`, `UNKNOWN_ACTION`, `INVALID_JSON`, `INVALID_REQUEST`, `UNAUTHORIZED`, `INVALID_CREDENTIALS`, `ACCOUNT_DISABLED`, `FORBIDDEN`, `VALIDATION_ERROR`, `DUPLICATE_RECORD`, `NOT_FOUND`, `INSUFFICIENT_STOCK`, `FILE_TOO_LARGE`, `LOCK_TIMEOUT`, `DRIVE_ERROR`, `CONFIG_ERROR`, `SERVER_ERROR`

---

## 6. Complete API Reference & Examples

### 6.1 System
**`system.healthCheck`** (Public — GET or POST)
```json
{ "action": "system.healthCheck" }
```

### 6.2 Authentication
**`auth.login`** (Public — accepts username, email, or mobile_number)
```json
{
  "action": "auth.login",
  "data": { "identifier": "admin", "password": "ChangeMe@123" }
}
```
Response:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "a1b2c3...",
    "expires_at": "2026-12-30T09:00:00.000Z",
    "user": { "user_id": 1001, "name": "Vardhini Admin", "role": "Admin" }
  }
}
```

**`auth.validateSession`**
```json
{ "action": "auth.validateSession", "token": "SESSION_TOKEN", "data": {} }
```

**`auth.logout`**
```json
{ "action": "auth.logout", "token": "SESSION_TOKEN", "data": {} }
```

### 6.3 Clients (`client.*`)
- **`client.create`** (Admin, Manager, Staff)
```json
{
  "action": "client.create",
  "token": "SESSION_TOKEN",
  "data": {
    "shop_name": "Lakshmi Fancy Store",
    "owner_name": "Suresh",
    "mobile_number": "9876543210",
    "area": "RS Puram",
    "city": "Coimbatore",
    "pincode": "641002",
    "address": "14 Main Road",
    "google_map_link": "https://maps.google.com/?q=11.008,76.950"
  }
}
```
- **`client.getAll`** (supports `status`, `payment_status`, `area`, `pending_only`, `query`, `page`, `limit`)
```json
{
  "action": "client.getAll",
  "token": "SESSION_TOKEN",
  "data": { "status": true, "pending_only": false, "query": "" }
}
```
- **`client.getById`** (supports `include_summary: true`)
```json
{
  "action": "client.getById",
  "token": "SESSION_TOKEN",
  "data": { "client_id": 1001, "include_summary": true }
}
```
- **`client.search`**
```json
{
  "action": "client.search",
  "token": "SESSION_TOKEN",
  "data": { "query": "lakshmi", "limit": 10 }
}
```
- **`client.update`**
```json
{
  "action": "client.update",
  "token": "SESSION_TOKEN",
  "data": { "client_id": 1001, "area": "Gandhipuram", "notes": "Prefers Tuesday delivery" }
}
```
- **`client.delete`** (Soft delete — sets `status = false`, Admin & Manager only)
```json
{
  "action": "client.delete",
  "token": "SESSION_TOKEN",
  "data": { "client_id": 1001 }
}
```

### 6.4 Products (`product.*`)
- **`product.create`** (Admin, Manager)
```json
{
  "action": "product.create",
  "token": "SESSION_TOKEN",
  "data": {
    "product_name": "Terracotta Mini Elephant",
    "product_code": "VC-CLAY-001",
    "category": "Clay Products",
    "brand_name": "Vardhini Creta",
    "unit": "Box",
    "purchase_price": 45,
    "selling_price": 80,
    "mrp": 120,
    "stock_quantity": 100,
    "minimum_stock": 20
  }
}
```
- **`product.getAll`** (supports `status`, `category`, `low_stock`, `out_of_stock`, `query`, `page`, `limit`)
- **`product.getById`** (`{ "product_id": 2001 }`)
- **`product.search`** (`{ "query": "clay", "limit": 15 }`)
- **`product.update`** (`{ "product_id": 2001, "selling_price": 85, "stock_quantity": 120 }`)
- **`product.delete`** (Soft delete, Admin & Manager)

### 6.5 Orders (`order.*`)
- **`order.create`** (validates stock, writes order + items + optional initial payment, deducts stock, recalculates client totals, supports `idempotency_key`)
```json
{
  "action": "order.create",
  "token": "SESSION_TOKEN",
  "data": {
    "idempotency_key": "ord-1735460000-abc",
    "client_id": 1001,
    "discount_amount": 20,
    "tax_amount": 0,
    "advance_paid": 200,
    "payment_method": "UPI",
    "transaction_reference": "UPI123456",
    "delivery_date": "2026-12-31",
    "delivery_address": "14 Main Road, RS Puram",
    "order_status": "Confirmed",
    "notes": "Pack fragile items separately",
    "items": [
      { "product_id": 2001, "quantity": 5, "unit_price": 80, "discount": 0 }
    ]
  }
}
```
- **`order.getAll`** (supports `client_id`, `order_status`, `payment_status`, `start_date`, `end_date`, `query`, `page`, `limit`)
- **`order.getById`** (`{ "order_id": 3001 }` — returns `{ order, client, items, payments }`)
- **`order.getByClient`** (`{ "client_id": 1001 }`)
- **`order.getByProduct`** (`{ "product_id": 2001 }`)
- **`order.update`** (`{ "order_id": 3001, "order_status": "Delivered" }` — cancelling restores stock and recalculates client balance)
- **`order.delete`** (Soft cancels order, Admin & Manager)

### 6.6 Order Items (`orderItem.*`)
- **`orderItem.create`** (Admin, Manager — deducts stock, recalculates order & client)
- **`orderItem.update`** (Admin, Manager — adjusts stock delta, recalculates)
- **`orderItem.delete`** (Admin, Manager — restores stock, recalculates)
- **`orderItem.getAll`** (optional `order_id`, `product_id`)
- **`orderItem.getByOrder`** (`{ "order_id": 3001 }`)

### 6.7 Payments (`payment.*`)
- **`payment.create`** (Admin, Manager, Staff — appends to ledger, supports `idempotency_key`, recalculates order & client)
```json
{
  "action": "payment.create",
  "token": "SESSION_TOKEN",
  "data": {
    "idempotency_key": "pay-1735460100-xyz",
    "order_id": 3001,
    "amount": 180,
    "payment_method": "Cash",
    "payment_date": "2026-12-30",
    "transaction_reference": "",
    "notes": "Balance settled on delivery"
  }
}
```
- **`payment.getAll`** (optional `client_id`, `order_id`, `payment_method`, `start_date`, `end_date`, `query`)
- **`payment.getByClient`** (`{ "client_id": 1001 }`)
- **`payment.getByOrder`** (`{ "order_id": 3001 }`)
- **`payment.delete`** (Admin only — voids payment & recalculates balances)

### 6.8 Users (`user.*`)
- **`user.create`** (Admin creates any role; Manager creates Staff only)
- **`user.update`** (Admin edits any; Manager cannot edit Admin or promote to Admin)
- **`user.resetPassword`** (Admin any; Manager non-Admin)
- **`user.delete`** (Admin only — soft deactivate)
- **`user.getAll`** (Admin, Manager — passwords never returned)
- **`user.getById`** (Staff can only read own profile)

### 6.9 Dashboard Analytics (`dashboard.*`)
- **`dashboard.getSummary`** (supports optional `start_date`, `end_date`)
- **`dashboard.getMonthlyAnalytics`** (Admin, Manager — optional `start_date`, `end_date`)
- **`dashboard.getAreaAnalytics`** (Admin, Manager — optional `start_date`, `end_date`)

### 6.10 Images (`image.*`)
- **`image.upload`** (`category`: `clients` | `products` | `users`)
```json
{
  "action": "image.upload",
  "token": "SESSION_TOKEN",
  "data": {
    "category": "products",
    "file_name": "elephant.jpg",
    "mime_type": "image/jpeg",
    "base64_data": "data:image/jpeg;base64,/9j/4AAQ..."
  }
}
```
- **`image.delete`** (Admin, Manager — `{ "file_id": "..." }` or `{ "url": "..." }`)

---

## 7. Testing with Postman / REST Client

1. **Method:** `POST`
2. **URL:** Your Apps Script Web App URL (`https://script.google.com/macros/s/.../exec`)
3. **Header:** `Content-Type: text/plain`
4. **Body:** raw JSON from any example above.
5. Note: Apps Script redirects POST responses via HTTP 302. Postman follows this automatically. If using `curl`, pass `-L`.
6. Start with `system.healthCheck`, then `auth.login`, then copy the returned `token` into subsequent requests.

---

## 8. Security & Free-Tier Limits

### Practical Security Model
- Passwords hashed with salted iterated SHA-256 (`v1$1000$salt$hash`). Plaintext passwords are never stored.
- Session tokens are cryptographically random UUID pairs; only their SHA-256 hashes are stored in `auth_sessions`.
- Backend enforces authentication and RBAC on every protected action.
- **Apps Script Web App Limitation:** Because Google Apps Script runs as "Execute as: Me" with "Anyone" access so external React clients can call it without Google OAuth, rate limiting is minimal and Google does not expose raw client IP addresses. Always use strong passwords, rotate compromised sessions, and keep Spreadsheet sharing strictly private to your Google account.

### Free-Tier Quotas to Know
- Google Apps Script execution timeout: 6 minutes per invocation (web app HTTP calls should stay well under ~30s).
- Google Sheets cell limit: 10 million cells per spreadsheet (100–500 clients and thousands of orders fit comfortably).
- Google Drive free storage: 15 GB shared across Gmail/Drive/Photos (browser-side image compression keeps uploads ~80–250 KB each).
- Daily triggers/quotas apply on free Gmail accounts; batch reads/writes and frontend caching minimize call volume.
