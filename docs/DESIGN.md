# SHARK Inventory Management System: Design Specification

**Status:** approved design, ready to build. This file is the source of truth for the coding agent. If anything elsewhere conflicts with it, this file wins. To change a rule, change this file first, then the code.

**Build context:** solo developer, one week, a coding agent doing most of the typing. The scope in section 1 is the one-week MVP. Items marked **[deferred]** are fully designed but must not be built unless the schedule has slack.

---

## 1. Overview and scope

SHARK manages stock for a **single warehouse or store selling electronics and gadgets**. It is a capstone project. It records what is ordered from suppliers, what arrives, what leaves and why, and it keeps a trustworthy history of every change.

It is **not** a point-of-sale system. It has no sales records, customers, invoices, or payments.

### Users

| role | who | can do |
|---|---|---|
| Admin | owner | everything |
| Storekeeper | warehouse staff | receive stock, issue stock, view everything; read-only on catalog and purchase orders |

### Stack

- Frontend: React + TypeScript (strict), Tailwind CSS, shadcn/ui, React Router, TanStack Query, React Hook Form + Zod, axios, Recharts
- Backend: Django, Django REST Framework, simplejwt, django-filter, drf-spectacular, django-cors-headers
- Database: Oracle Database, installed locally (via the python-oracledb driver)
- Tooling: VS Code, Git, GitHub, SQL Developer, Postman, pytest-django, Vitest + React Testing Library (no Docker)

### Environment

- Oracle Database is **installed locally** on the developer machine and managed with **SQL Developer**. There is no Docker in this project.
- The application connects as a dedicated SHARK schema (user), never as SYS, SYSTEM, or another DBA account.
- Temporary local connection-check exception: the user directed Django to use an existing SHARK account reported to be in `CDB$ROOT` with broad privileges. This account is permitted only for the read-only `SELECT 1 FROM DUAL` check; do not run migrations, DDL, or application writes until a least-privilege user is provisioned in the intended PDB.
- Django's test runner on Oracle creates and drops its own test user and tablespaces, so the SHARK user needs the extra privileges Django documents for that. The agent writes these grants as a SQL script file for the developer to review and run in SQL Developer. The agent never runs DBA-level SQL itself.
- Connection details (host, port, service name, user, password) live in `.env` and are never committed. The agent must ask for them instead of guessing.
- Python runs in a virtualenv, the frontend runs with Node. The README must document every step to run everything from zero.

### Scope

**In scope for the one-week MVP**
- authentication, users, two roles
- categories (flat), suppliers, products
- purchase orders with lines and a lifecycle
- receiving against purchase orders (partial receipts allowed)
- issuing stock with a reason
- stock adjustments (admin only)
- stock history (documents and ledger)
- low-stock and out-of-stock monitoring
- dashboard (trimmed set of widgets, see section 7)
- reports: stock on hand, low stock

**Deferred (designed, build only with slack)**
- serial number tracking (the `tracks_serial` column exists on products but the UI hides it and every product is quantity-only; the `product_serials` table is not created until this is built)
- dashboard widgets: top movers, slow stock; the integrity-check button (the `verify_stock` command stays in scope)
- reports: stock valuation, movements, purchase orders (the dashboard, history page, and PO list cover most of this)
- CSV export, PO approval step, barcode scanning, stocktake workflow, warranty tracking, change history on products and users

**Cut entirely:** sales, customers, invoices, multi-warehouse and transfers, product variants, batch and expiry tracking, multi-currency, supplier portal, payments.

---

## 2. Decisions log

| area | decision |
|---|---|
| project type | capstone, single warehouse or store |
| stock domain | electronics and gadgets |
| roles | Admin and Storekeeper, stored as a column on users (no roles table) |
| stock in | only by receiving against a purchase order; partial receipts allowed |
| over-receipt | blocked (receiving cannot exceed the outstanding quantity on a PO line) |
| stock out | "issues" with a mandatory reason: SALE, DAMAGED_LOST, RETURN_TO_SUPPLIER, INTERNAL_USE. There is no sales module |
| adjustments | admin only, entered as a counted quantity plus a mandatory note |
| fixing wrong entries | through adjustments only. No reversals or voids in v1 |
| negative stock | never allowed; blocked by code and by a database check |
| purchase orders | created and managed by admin only; storekeeper reads and receives |
| PO partially received, never completed | admin can cancel the remainder; stock already received stays |
| catalog | admin manages categories, products, suppliers; storekeeper is read-only |
| categories | flat list, no nesting |
| variants | none. Each model or configuration is its own product |
| serial numbers | flagged per product; foundation and model active, service behavior implemented in serial sections |
| money | each item carries unit cost and selling price. No revenue or profit reporting, because sales are not recorded |
| cost method | each receipt stores its cost on the ledger line; the product's current cost updates to the latest receipt; stock value = on hand x current cost |
| audit trail | the stock ledger is the only audit trail in v1 (no change history on products or users) |
| authentication | JWT. Access token 15 minutes, refresh token 1 day, rotating and blacklisted. Access token held in memory, refresh token in localStorage for v1 |
| dashboard | same dashboard for both roles; only quick actions differ |
| deletion | nothing referenced is hard-deleted; products, suppliers, users are deactivated |

---

## 3. Business rules

These are the rules that make SHARK a real inventory system. They are enforced in the service layer and, where possible, by database constraints. **Never bypass them.**

- **BR-01 Ledger.** Every stock change is a row in `stock_transactions`, grouped under a `stock_documents` header. Rows are never updated or deleted. There are no update or delete endpoints for them.
- **BR-02 Current stock.** Current stock of a product is the sum of its ledger `quantity_change`. The product keeps a cached `quantity_on_hand`, updated in the same database transaction as the ledger row. The ledger is the truth; the cache must always be rebuildable from it.
- **BR-03 Stock in.** Only through a RECEIPT document against a purchase order in status ORDERED or PARTIALLY_RECEIVED. Receiving more than `quantity_ordered - quantity_received` on a line is rejected.
- **BR-04 Stock out.** Only through an ISSUE document. Requires a reason code, quantity greater than zero, and quantity not exceeding stock on hand.
- **BR-05 No negative stock.** Checked inside the transaction with the product rows locked. A database check (`quantity_on_hand >= 0`, `balance_after >= 0`) is the last line of defense.
- **BR-06 Adjustments.** Admin only. The admin enters the counted quantity and a note; the service computes the difference and writes signed ledger lines. An adjustment may never drive stock below zero.
- **BR-07 Corrections.** Wrong entries are fixed with an adjustment. There are no reversal or void operations.
- **BR-08 Duplicate prevention.** Every stock form sends a unique `request_key`. If a document with that key already exists, the service returns the original result and writes nothing. A unique constraint on `request_key` catches two identical requests racing each other.
- **BR-09 Locking.** Services lock the affected product rows (and PO line rows on receive) with `select_for_update`, always in ascending id order, to prevent lost updates and deadlocks.
- **BR-10 PO lifecycle.** DRAFT, ORDERED, PARTIALLY_RECEIVED, RECEIVED, CANCELLED. Status changes only through the actions and the receive service, never by a plain update. Lines are editable only in DRAFT. Admin can cancel from DRAFT, ORDERED, or PARTIALLY_RECEIVED (cancelling a partially received PO cancels only the remainder).
- **BR-11 Cost.** Every ledger line stores the unit cost at the time. A receipt updates the product's current cost to the receipt line's cost.
- **BR-12 Deactivation.** Products, suppliers, and users are deactivated, never deleted once referenced (foreign keys use PROTECT).
- **BR-13 Serial products.** Flagged products track serial numbers per unit. Serials are unique system-wide with status IN_STOCK or OUT. Receiving and issuing must name the exact serials, and for these products on hand equals the count of IN_STOCK serials. Receipts create IN_STOCK serial rows; issues and negative adjustments move named IN_STOCK serials to OUT; positive adjustments create IN_STOCK serial rows.
- **BR-14 Low stock.** Low: `0 < quantity_on_hand <= reorder_level`. Out of stock: `quantity_on_hand = 0`. Active products only.
- **BR-15 Accuracy.** A `verify_stock` command compares each product's cached on hand against the ledger sum. If they disagree, the repair rebuilds the cache from the ledger. It never edits the ledger.
- **BR-16 Time.** Store UTC. Use one business timezone (configured) for grouping by day and for display.

---

## 4. Database design (Oracle)

Nine tables of our own plus Django's built-in auth and session tables. Conventions:

- every table has `id` as an identity primary key and `created_at` / `updated_at` TIMESTAMP, except `stock_transactions`, which has only `created_at` because it is immutable
- money is `NUMBER(12,2)`, quantities are `NUMBER(10)`, booleans are `NUMBER(1)` with a 0/1 check, text is `VARCHAR2`
- Oracle treats an empty string as NULL, so optional text columns are nullable
- Oracle does not index foreign keys automatically, so every foreign key column gets an index
- declare the checks and unique constraints below as Django `CheckConstraint` and `UniqueConstraint` so migrations create them

### users (Django custom user model)

| column | type | rules |
|---|---|---|
| username | VARCHAR2(150) | unique, not null |
| password | VARCHAR2(128) | hashed |
| full_name | VARCHAR2(150) | not null |
| email | VARCHAR2(254) | optional |
| role | VARCHAR2(20) | ADMIN or STOREKEEPER |
| is_active | NUMBER(1) | default 1 |

The custom user model **must** be defined before the first migration is ever run.

### categories

| column | type | rules |
|---|---|---|
| name | VARCHAR2(100) | unique, not null |
| description | VARCHAR2(255) | optional |
| image | BLOB | optional, one image per category |
| image_name | VARCHAR2(255) | optional, original upload filename |
| image_content_type | VARCHAR2(100) | optional, stored MIME type |

### suppliers

| column | type | rules |
|---|---|---|
| name | VARCHAR2(150) | unique, not null |
| contact_person | VARCHAR2(100) | optional |
| phone | VARCHAR2(30) | optional |
| email | VARCHAR2(254) | optional |
| address | VARCHAR2(255) | optional |
| is_active | NUMBER(1) | default 1 |
| image | BLOB | optional, one image per supplier |
| image_name | VARCHAR2(255) | optional, original upload filename |
| image_content_type | VARCHAR2(100) | optional, stored MIME type |

### products

| column | type | rules |
|---|---|---|
| sku | VARCHAR2(50) | unique, not null, trimmed and uppercased on input |
| name | VARCHAR2(200) | not null |
| category_id | FK categories | not null |
| description | VARCHAR2(1000) | optional |
| unit_cost | NUMBER(12,2) | not null, >= 0 |
| selling_price | NUMBER(12,2) | not null, >= 0 |
| reorder_level | NUMBER(10) | not null, >= 0 |
| quantity_on_hand | NUMBER(10) | cached, not null, >= 0 |
| tracks_serial | NUMBER(1) | 0 or 1 (unused in the one-week build) |
| is_active | NUMBER(1) | default 1 |
| image | BLOB | optional, one image per product |
| image_name | VARCHAR2(255) | optional, original upload filename |
| image_content_type | VARCHAR2(100) | optional, stored MIME type |

### purchase_orders

| column | type | rules |
|---|---|---|
| po_number | VARCHAR2(30) | unique, not null, generated server-side with a PO prefix |
| supplier_id | FK suppliers | not null |
| status | VARCHAR2(20) | DRAFT, ORDERED, PARTIALLY_RECEIVED, RECEIVED, CANCELLED |
| order_date, expected_date | DATE | optional |
| notes | VARCHAR2(500) | optional |
| created_by | FK users | not null |

### purchase_order_items

| column | type | rules |
|---|---|---|
| po_id | FK purchase_orders | not null |
| product_id | FK products | not null |
| quantity_ordered | NUMBER(10) | > 0 |
| quantity_received | NUMBER(10) | cached, >= 0, never above ordered |
| unit_cost | NUMBER(12,2) | >= 0 |

Unique on (po_id, product_id). Check: `quantity_received <= quantity_ordered`.

### stock_documents (header: one form submission)

| column | type | rules |
|---|---|---|
| doc_number | VARCHAR2(30) | unique, not null, generated, prefix per type |
| doc_type | VARCHAR2(20) | RECEIPT, ISSUE, ADJUSTMENT |
| po_id | FK purchase_orders | required for RECEIPT only |
| reason_code | VARCHAR2(30) | required for ISSUE: SALE, DAMAGED_LOST, RETURN_TO_SUPPLIER, INTERNAL_USE |
| note | VARCHAR2(500) | required for ADJUSTMENT |
| request_key | VARCHAR2(64) | unique, not null |
| created_by | FK users | not null |

### stock_transactions (the ledger, one row per product line)

| column | type | rules |
|---|---|---|
| doc_id | FK stock_documents | not null |
| product_id | FK products | not null |
| quantity_change | NUMBER(10) | not zero; positive in, negative out |
| balance_after | NUMBER(10) | not null, >= 0 |
| unit_cost | NUMBER(12,2) | cost snapshot |
| po_item_id | FK purchase_order_items | receipt lines only |

Sign rule (enforced in the service layer): RECEIPT lines are positive, ISSUE lines are negative, ADJUSTMENT lines may be either.

### product_serials

| column | type | rules |
|---|---|---|
| product_id | FK products | not null |
| serial_number | VARCHAR2(100) | unique system-wide, trimmed and uppercased |
| status | VARCHAR2(10) | IN_STOCK or OUT |
| in_txn_id | FK stock_transactions | not null |
| out_txn_id | FK stock_transactions | set only when status is OUT |

### Indexes

Every foreign key column, plus:
- `stock_transactions (product_id, created_at)`: product history
- `stock_transactions (created_at)`: dashboard date ranges
- `stock_documents (doc_type, created_at)`
- `purchase_orders (status)`
- `products (name)`: search
- `product_serials (product_id, status)`

Unique constraints (sku, serial, po_number, doc_number, request_key, username) create their own indexes.

### Normalization

Third normal form. The only deliberate duplication is the cached numbers: `products.quantity_on_hand`, `purchase_order_items.quantity_received`, `stock_transactions.balance_after`, and the cost snapshot on ledger lines. Each is written in the same database transaction as its ledger row and can be checked against the ledger.

### Left out on purpose

roles table, goods-receipt table (documents cover it), stock-balance table (cached on products), audit-log table, settings table. The dashboard has no tables of its own; everything derives from products and the ledger.

### ERD

```mermaid
erDiagram
    USERS ||--o{ PURCHASE_ORDERS : creates
    USERS ||--o{ STOCK_DOCUMENTS : creates
    CATEGORIES ||--o{ PRODUCTS : groups
    SUPPLIERS ||--o{ PURCHASE_ORDERS : supplies
    PURCHASE_ORDERS ||--|{ PURCHASE_ORDER_ITEMS : contains
    PRODUCTS ||--o{ PURCHASE_ORDER_ITEMS : ordered_as
    PURCHASE_ORDERS ||--o{ STOCK_DOCUMENTS : received_by
    STOCK_DOCUMENTS ||--|{ STOCK_TRANSACTIONS : has
    PRODUCTS ||--o{ STOCK_TRANSACTIONS : moves
    PURCHASE_ORDER_ITEMS ||--o{ STOCK_TRANSACTIONS : fulfilled_by
    PRODUCTS ||--o{ PRODUCT_SERIALS : has
    STOCK_TRANSACTIONS ||--o{ PRODUCT_SERIALS : serial_in
    STOCK_TRANSACTIONS |o--o{ PRODUCT_SERIALS : serial_out

    USERS {
        NUMBER id PK
        VARCHAR2 username
        VARCHAR2 role
    }
    CATEGORIES {
        NUMBER id PK
        VARCHAR2 name
    }
    SUPPLIERS {
        NUMBER id PK
        VARCHAR2 name
    }
    PRODUCTS {
        NUMBER id PK
        VARCHAR2 sku
        NUMBER category_id FK
        NUMBER unit_cost
        NUMBER selling_price
        NUMBER reorder_level
        NUMBER quantity_on_hand
        NUMBER tracks_serial
    }
    PURCHASE_ORDERS {
        NUMBER id PK
        VARCHAR2 po_number
        NUMBER supplier_id FK
        NUMBER created_by FK
        VARCHAR2 status
    }
    PURCHASE_ORDER_ITEMS {
        NUMBER id PK
        NUMBER po_id FK
        NUMBER product_id FK
        NUMBER quantity_ordered
        NUMBER quantity_received
    }
    STOCK_DOCUMENTS {
        NUMBER id PK
        VARCHAR2 doc_number
        VARCHAR2 doc_type
        NUMBER po_id FK
        VARCHAR2 request_key
        NUMBER created_by FK
    }
    STOCK_TRANSACTIONS {
        NUMBER id PK
        NUMBER doc_id FK
        NUMBER product_id FK
        NUMBER po_item_id FK
        NUMBER quantity_change
        NUMBER balance_after
    }
    PRODUCT_SERIALS {
        NUMBER id PK
        NUMBER product_id FK
        VARCHAR2 serial_number
        VARCHAR2 status
        NUMBER in_txn_id FK
        NUMBER out_txn_id FK
    }
```

### Workflow check

- **receive:** one RECEIPT document, one ledger line per product, the PO line's received count goes up, product on hand and cost update, PO status recalculated.
- **issue:** one ISSUE document with a reason, negative ledger lines, product on hand goes down.
- **adjust:** one ADJUSTMENT document with a note, signed ledger lines.
- **low stock:** `0 < quantity_on_hand <= reorder_level` (out of stock: `quantity_on_hand = 0`), active products only, no extra table.

---

## 5. Backend architecture (Django REST Framework)

The one idea that matters: **all stock changes go through one place, the service layer.** No endpoint, admin page, or shell command may bypass it.

### Structure: 5 apps, split by domain

```
shark_backend/
  config/          settings (base, dev, prod), root urls
  core/            shared: timestamp base model, permissions, custom exceptions, error handler, pagination
  apps/
    accounts/      users, login, roles
    catalog/       categories, products
    purchasing/    suppliers, purchase orders and items
    inventory/     documents, ledger, (serials), stock services
    reports/       dashboard and reports (read-only queries, no models)
```

Each app has the same files: `models`, `serializers`, `views`, `services`, `urls`, `tests`.

### Who does what

- **models:** mirror the tables in section 4 and declare the database constraints. No stock logic inside models, no stock logic in `save()`.
- **serializers:** shape and field-level checks only (required, types, ranges). Stock form serializers take nested lines, for example an issue has `request_key`, `reason_code`, and a list of `{product, quantity}`.
- **views and viewsets:** thin. Check permission, validate with a serializer, call a service, return the result. Plain CRUD (categories, products, suppliers, users) uses standard viewsets. Purchase orders use custom actions. Stock forms are create-only endpoints.
- **services:** all business rules and all writes to the ledger, cached numbers, and PO status. Only `inventory/services` may write the ledger, `quantity_on_hand`, `quantity_received`, and PO status. Functions such as `receive_stock`, `issue_stock`, `adjust_stock`, and PO functions (`mark_ordered`, `cancel`).

### What every stock service does, in order

1. Open one database transaction (`transaction.atomic()`).
2. Look up the `request_key`. If that document already exists, return it as-is. If two identical requests race, the unique constraint raises an integrity error; catch it and return the original.
3. Lock the affected product rows (and PO line rows for a receipt) with `select_for_update`, sorted by id. Keep those queries simple (Oracle restricts `FOR UPDATE` combined with DISTINCT, GROUP BY, and some joins).
4. Check the rules: enough stock, not over the PO's outstanding quantity, status allows it.
5. Write the document and ledger lines (with `balance_after` and the cost snapshot), update on hand, cost, PO line counts and PO status.
6. Commit. Any error rolls everything back. Read endpoints use no transaction.

### Authentication

JWT via simplejwt. Access token 15 minutes, refresh token 1 day, refresh rotation on, used refresh tokens blacklisted, logout blacklists. Login is throttled (about 5 attempts per minute per IP). Passwords use Django's standard hashing, minimum length 10, common-password validator on. First admin is created by a management command, never through the API. An admin cannot deactivate or demote themselves or the last remaining admin.

### Permissions

Two permission classes: admin, and any logged-in active user. Default is deny: the global default is "authenticated and active", and every endpoint declares its own.

| area | admin | storekeeper |
|---|---|---|
| users | manage | none (own password only) |
| categories, products, suppliers | full | read |
| purchase orders | create, edit, order, cancel | read |
| receive stock | yes | yes |
| issue stock | yes | yes |
| adjustments | yes | no |
| history, low stock, dashboard, reports | yes | yes |

The backend enforces roles. The frontend only hides what a role cannot use.

### Endpoints (all under `/api/v1/`)

| group | endpoints |
|---|---|
| auth | `POST auth/login`, `auth/refresh`, `auth/logout`, `auth/change-password`; `GET auth/me` |
| users | `users/` CRUD (admin) |
| catalog | `categories/`, `products/` CRUD; products accept `search`, `category`, `low_stock`, `is_active`; `GET products/{id}/history` |
| suppliers | `suppliers/` CRUD |
| purchase orders | `purchase-orders/` CRUD (lines sent inside the PO, editable only in DRAFT); `POST purchase-orders/{id}/mark-ordered`, `purchase-orders/{id}/cancel` |
| stock forms | `POST stock/receipts`, `stock/issues`, `stock/adjustments` |
| stock history | `GET stock/documents` (+ detail), `GET stock/transactions` (ledger, read-only, filterable) |
| dashboard | see section 7 |
| reports | `GET reports/stock-on-hand/`, `reports/low-stock/`; **[deferred]** `reports/stock-valuation/`, `reports/movements/`, `reports/purchase-orders/` |
| serials **[deferred]** | `GET products/{id}/serials` |

PO status can never be set by a plain update; it changes only through the actions and the receive service.

### Validation, three layers

- **serializer:** required fields, formats, quantity above zero
- **service:** anything that depends on current data (stock available, PO outstanding, status allows it), checked inside the locked transaction
- **database:** checks and uniques as the last line of defense

Also: ORM only (no hand-built SQL); trim and uppercase SKUs; sane upper bounds on quantities; a max page size on lists.

### Errors

One JSON shape everywhere: `code`, `message`, `details`. Custom exceptions are mapped by one handler:

| code | HTTP |
|---|---|
| validation_error | 400 |
| not_authenticated | 401 |
| permission_denied | 403 |
| not_found | 404 |
| insufficient_stock | 409 |
| over_receipt | 409 |
| invalid_status_transition | 409 |
| duplicate_serial | 409 |
| unexpected error | 500 with a generic message; detail goes to the log only |

A repeated `request_key` is not an error: it returns the original result.

### Supporting pieces

django-filter and pagination on list endpoints; drf-spectacular for generated OpenAPI with Swagger UI at `/api/docs/`; django-cors-headers allow-listing only the React origin; settings split by environment with secrets in `.env`; pytest-django.

---

## 6. Frontend architecture (React + TypeScript)

### Stack decisions

- Vite + React + TypeScript (strict) + Tailwind + shadcn/ui
- React Router for routing
- TanStack Query for all server data (caching, loading and error states, invalidation). No Redux.
- React Hook Form + Zod for forms
- axios instance for the API client
- Recharts for charts
- Auth lives in one React context. Everything else is server data (TanStack Query) or local component state. Filters and pagination live in the URL query string.

### Structure: by feature

```
src/
  app/          providers, router, route guards
  layouts/      AuthLayout, AppLayout (sidebar + topbar)
  features/
    auth/  products/  categories/  suppliers/
    purchase-orders/  stock/  dashboard/  reports/  users/
  components/   shared UI: DataTable, FormField, ProductPicker, LineItemsEditor, ...
  lib/          api client, query client, formatters
  types/        API types
  hooks/        usePermissions, useDebounce, ...
```

Each feature folder holds `api.ts` (typed calls), `hooks.ts` (queries and mutations), `schemas.ts` (Zod), `components/`, `pages/`.

### API layer

Components never call the API directly. Flow: page, feature hook, feature `api.ts`, axios client. The client attaches the access token and, on a 401, tries one refresh before logging out. Tokens: access token in memory, refresh token in localStorage (v1; known XSS tradeoff, revisit with an httpOnly cookie later). API types may be generated from the OpenAPI schema (nice to have).

### Pages and routes

| page | route | who |
|---|---|---|
| login | `/login` | all |
| dashboard | `/dashboard` | both |
| products list / detail | `/products`, `/products/:id` | both (detail shows info and history) |
| product form | `/products/new`, `/products/:id/edit` | admin |
| categories, suppliers | `/categories`, `/suppliers` | both read, admin edits (dialogs, no extra pages) |
| purchase orders list / detail | `/purchase-orders`, `/purchase-orders/:id` | both read, admin does status actions |
| PO form | `/purchase-orders/new`, `/purchase-orders/:id/edit` | admin, DRAFT only |
| receive | `/purchase-orders/:id/receive` | both |
| issue stock | `/stock/issue` | both |
| adjust stock | `/stock/adjust` | admin |
| history | `/stock/history`, `/stock/documents/:id` | both |
| reports | `/reports` | both |
| users | `/users` | admin |
| profile | `/profile` | both |

Low stock is not its own page: it is the products list filtered by `low_stock`, and the dashboard alert links to it. Receiving starts from the PO.

### Layouts and guards

- `AuthLayout`: just the login card.
- `AppLayout`: sidebar grouped as overview, inventory, purchasing, reports, admin, plus a top bar with the user menu. The sidebar collapses to a drawer on small screens (storekeepers may use a tablet).
- Two route guards: logged in, and admin only. Hiding menu items is cosmetic; the backend is the enforcement.

### Reusable components

`DataTable` (server-side paging and sorting; loading, empty, error states), `FilterBar`, `FormField` wrappers, `StatusBadge`, `ConfirmDialog`, toasts, `KpiCard`, `ChartCard`. The two that matter most:

- **`ProductPicker`:** searchable dropdown used anywhere a product is chosen.
- **`LineItemsEditor`:** rows of product and quantity (serials later). The PO, receive, issue, and adjust forms all use it.

### Forms and validation

Zod schemas mirror the backend's simple rules for instant feedback; the backend stays the authority. Backend `{code, message, details}` errors map onto form fields; anything unmapped becomes a toast. Two details implement duplicate prevention (BR-08):

- every stock form generates its `request_key` (a UUID) when it opens, reuses it on retry, and creates a new one only after success
- the submit button disables while the request is in flight

After a successful mutation, invalidate related queries. A receipt refreshes the PO, products, stock history, and dashboard.

---

## 7. Dashboard and analytics

Rule: every widget answers a real question and comes from data we already store. **There are no revenue or profit charts**, because SHARK does not record sales and the ledger does not store selling price at issue time.

The page is a grid of independent widgets, each with its own query, loading state, and error state, so one failing widget does not blank the page. Same dashboard for both roles; only quick actions differ.

### KPI cards

| widget | meaning | data from | calculation |
|---|---|---|---|
| stock value | money tied up in stock; sub-line shows retail value | products | sum of on hand x unit cost (active). Retail = sum of on hand x selling price |
| low / out of stock | what needs reordering now | products | low: 0 < on hand <= reorder level. Out: on hand = 0. Active only |
| open purchase orders | stock on the way and money committed | purchase orders and items | count of ORDERED and PARTIALLY_RECEIVED. Value = sum of (ordered - received) x PO unit cost |
| losses (period) | shrinkage, an accuracy signal | ledger and documents | sum of absolute quantity x ledger cost for DAMAGED_LOST issues plus negative adjustment lines in the period |

### Charts

| widget | meaning | data from | calculation |
|---|---|---|---|
| stock movement | units in vs out per day (per week for 90 days) | ledger and documents | in = RECEIPT lines, out = ISSUE lines. Adjustments excluded (corrections, not flow) |
| value by category | where the money sits | products and categories | sum of on hand x unit cost per category (horizontal bars) |
| top movers **[deferred]** | fastest products | ledger and documents | sum of absolute quantity of ISSUE lines with reason SALE in the period, top 5 |

### Lists

| widget | meaning | data from | calculation |
|---|---|---|---|
| low-stock list | what to order; "on order" column prevents double ordering | products and PO items | sorted by shortfall (reorder level - on hand). On order = sum of (ordered - received) on open POs |
| open POs | what to expect or chase, overdue first | purchase orders | status open, sorted by expected date. Overdue = expected date before today |
| slow stock **[deferred]** | dead capital | products and ledger | on hand > 0, no SALE issue in 90 days, product older than 90 days; shows value tied up |
| recent activity | accountability: last 10 documents (type, number, units, who, when) | documents and users | latest by created_at |

### Alerts and actions

- **Alert strip** (top): out-of-stock count and overdue PO count, both from the summary call.
- **Integrity check [deferred in the UI]:** admin-only on-demand endpoint comparing cached on hand to the ledger sum. The `verify_stock` management command is in scope.
- **Quick actions:** receive stock (picks an open PO), issue stock. Admin also: new PO, adjust stock, add product.

### Layout, top to bottom

alerts, 4 KPI cards, movement chart + value by category, low-stock + open POs, recent activity. A single range selector (7 / 30 / 90 days) drives the period widgets.

### Endpoints

`GET dashboard/summary/` (KPIs + alert counts), `dashboard/movement/`, `dashboard/value-by-category/`, `dashboard/low-stock/`, `dashboard/open-purchase-orders/`, `dashboard/recent-activity/`. **[deferred]:** `dashboard/top-movers`, `dashboard/slow-stock`, admin-only `dashboard/integrity-check`. All are live ORM queries over products and the ledger; use ORM aggregation, no raw SQL.

---

## 8. Security and data integrity

**Permissions**
- default deny; every endpoint declares who may call it
- roles enforced in the backend, never only in the UI
- first admin created from the command line
- no self-demotion, no deactivating the last admin
- a test that loops over every endpoint and role against the permission matrix

**Authentication**
- JWT lifetimes and rotation as in section 5; throttled login
- deployment basics: HTTPS only in production, `DEBUG` off, CORS allow-list limited to the React origin, secrets and DB credentials in `.env` (never in git), `ALLOWED_HOSTS` set, Django security headers on

**Input validation**
- ORM only, no SQL injection surface; React escapes output (no `dangerouslySetInnerHTML`)
- trim and uppercase SKUs (and serials); sane upper limits on quantities; max page size
- catalog images are supported through direct Oracle BLOB storage: one optional image per category, product, and supplier; no other file uploads or filesystem storage

**Transaction integrity**
- atomic services, locked rows in a fixed order, request keys, database check constraints
- ledger and documents have no update or delete endpoints and are read-only or unregistered in Django admin. Optional later hardening: an Oracle trigger rejecting UPDATE and DELETE on those tables
- required test: two simultaneous issues of the last unit; exactly one succeeds

**Audit trail**
- the ledger covers every stock change: document, user, timestamp, reason or note
- POs and documents record `created_by`; `updated_at` exists everywhere
- app log records logins (success and failure), permission denials, and stock errors, never passwords or tokens

**Data consistency**
- `verify_stock` command (and later the dashboard button) compares cached on hand to the ledger sum; the repair rebuilds the cache from the ledger only
- PO status is recalculated by the receive service, never typed in
- store UTC, configure one business timezone, group "per day" charts by local date

**Backup and recovery**
- nightly Oracle Data Pump export (`expdp`), keep the last 7, copy them off the machine (RMAN for a real deployment)
- the local Oracle data files are not a backup; `expdp` needs a DIRECTORY object on the database server, which the runbook documents
- back up before every migration and before the demo; restore once on purpose
- target: lose at most a day, recover within hours

---

## 9. Diagrams

### System architecture

```mermaid
flowchart LR
    subgraph Client
        B[Browser: React + TypeScript + Tailwind]
    end
    subgraph Server["Django backend"]
        A[DRF views and serializers] --> S[Service layer]
        S --> M[Models and ORM]
        A -.-> D[OpenAPI docs and Swagger]
    end
    DB[(Oracle Database)]
    BK[/Nightly backups: expdp/]
    B -- "HTTPS, JSON, JWT" --> A
    M --> DB
    DB --> BK
```

### Use cases

```mermaid
flowchart LR
    AD([Admin])
    SK([Storekeeper])
    subgraph SHARK
        UC1(Log in and change password)
        UC2(View dashboard)
        UC3(View products, suppliers, purchase orders)
        UC4(View stock history and reports)
        UC5(Receive stock against a PO)
        UC6(Issue stock)
        UC7(Manage products, categories, suppliers)
        UC8(Create and manage purchase orders)
        UC9(Adjust stock)
        UC10(Manage users)
        UC11(Run integrity check)
    end
    SK --> UC1 & UC2 & UC3 & UC4 & UC5 & UC6
    AD --> UC1 & UC2 & UC3 & UC4 & UC5 & UC6
    AD --> UC7 & UC8 & UC9 & UC10 & UC11
```

### Data flow diagram, level 1

Level 0 is SHARK as one process between admin, storekeeper, and supplier.

```mermaid
flowchart LR
    ADM[/Admin/]
    STK[/Storekeeper/]
    SUP[/Supplier/]
    P1((1 Manage catalog and users))
    P2((2 Manage purchase orders))
    P3((3 Receive stock))
    P4((4 Issue stock))
    P5((5 Adjust stock))
    P6((6 Dashboard and reports))
    D1[(Products and categories)]
    D2[(Suppliers)]
    D3[(Purchase orders)]
    D4[(Stock ledger)]
    D5[(Serials)]
    D6[(Users)]
    ADM -->|catalog and user details| P1
    P1 --> D1
    P1 --> D2
    P1 --> D6
    ADM -->|PO details| P2
    D1 --> P2
    D2 --> P2
    P2 --> D3
    P2 -.->|purchase order document| SUP
    SUP -.->|goods and delivery note| STK
    STK -->|receipt details and serials| P3
    D3 --> P3
    P3 --> D3
    P3 --> D4
    P3 --> D5
    P3 --> D1
    STK -->|issue details and reason| P4
    P4 --> D4
    P4 --> D5
    P4 --> D1
    ADM -->|counted quantities and note| P5
    P5 --> D4
    P5 --> D5
    P5 --> D1
    D1 --> P6
    D3 --> P6
    D4 --> P6
    P6 -->|kpis, lists, reports| ADM
    P6 -->|kpis, lists, reports| STK
```

### Activity: receive stock

```mermaid
flowchart TD
    A([Start: storekeeper opens an ordered PO]) --> B[Choose Receive]
    B --> C[Enter quantity per line, serials for flagged products]
    C --> D{Form valid?}
    D -- No --> C
    D -- Yes --> E[Submit with request key]
    E --> F{Request key already used?}
    F -- Yes --> G[Return the original receipt]
    F -- No --> H[Lock products and PO lines]
    H --> I{Within outstanding quantity and serials unique?}
    I -- No --> J[Roll back and show error]
    J --> C
    I -- Yes --> K[Write document and ledger lines]
    K --> L[Update on hand, cost, PO line counts, PO status, serials]
    L --> M[Commit]
    M --> N([End: receipt confirmed])
    G --> N
```

### Activity: issue stock

```mermaid
flowchart TD
    A([Start: storekeeper opens Issue stock]) --> B[Pick products, quantities, reason]
    B --> C[Pick serials for flagged products]
    C --> D{Form valid?}
    D -- No --> B
    D -- Yes --> E[Submit with request key]
    E --> F{Request key already used?}
    F -- Yes --> G[Return the original issue]
    F -- No --> H[Lock product rows in id order]
    H --> I{Enough stock and serials in stock?}
    I -- No --> J[Roll back and show insufficient stock]
    J --> B
    I -- Yes --> K[Write document and negative ledger lines]
    K --> L[Reduce on hand, mark serials OUT]
    L --> M[Commit]
    M --> N([End: issue confirmed])
    G --> N
```

Adjust stock has the same shape as issue: the admin enters the counted quantity and a note, the system computes the difference, blocks any result below zero, and writes signed ledger lines.

### Purchase order lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> ORDERED : admin marks ordered
    DRAFT --> CANCELLED : admin cancels
    ORDERED --> PARTIALLY_RECEIVED : first partial receipt
    ORDERED --> RECEIVED : full receipt
    ORDERED --> CANCELLED : admin cancels
    PARTIALLY_RECEIVED --> RECEIVED : remaining quantity received
    PARTIALLY_RECEIVED --> CANCELLED : admin cancels the remainder
    RECEIVED --> [*]
    CANCELLED --> [*]
```

---

## 10. Requirements

### Functional

- **access:** FR-01 login, logout, token refresh. FR-02 change own password. FR-03 admin creates, edits, deactivates users and assigns a role. FR-04 every endpoint enforces role permissions.
- **catalog:** FR-05 admin manages categories, products (sku, cost, price, reorder level), and suppliers, with deactivation instead of deletion. FR-06 all users can list, search, and filter products.
- **purchasing:** FR-07 admin creates and edits draft purchase orders with lines. FR-08 admin marks ordered or cancels (including the remainder of a partial PO). FR-09 PO status updates automatically from receipts.
- **receiving:** FR-10 receive against an ordered PO, partial allowed, never above outstanding. FR-11 serials entered for flagged products, unique system-wide **[deferred]**.
- **issuing:** FR-12 issue stock with a mandatory reason, never below zero. FR-13 serials chosen for flagged products **[deferred]**.
- **adjusting:** FR-14 admin adjusts stock by counted quantity with a mandatory note.
- **history:** FR-15 view stock documents and the ledger, filterable. FR-16 per-product history.
- **monitoring:** FR-17 low-stock and out-of-stock list with alerts. FR-18 dashboard widgets with a 7/30/90-day range. FR-19 admin integrity check (command now, UI **[deferred]**).
- **reports:** FR-20 stock on hand and low stock now; valuation, movements, purchase orders **[deferred]**.
- **safety:** FR-21 duplicate submissions are ignored through request keys.

### Non-functional (targets are proposals)

- **performance:** lists under 1 second with about 10,000 products; dashboard under 3 seconds; stock forms under 2 seconds.
- **concurrency:** two simultaneous issues of the last unit never oversell; exactly one succeeds.
- **integrity:** no negative stock, an immutable ledger, cached numbers always rebuildable from it.
- **security:** the controls in section 8.
- **recoverability:** nightly backup, restore tested once, lose at most a day.
- **usability:** responsive down to tablet, keyboard-friendly forms, clear loading, empty, and error states.
- **maintainability:** layered backend where only services write stock; required tests: permission matrix, concurrency, service rules; TypeScript strict mode.
- **compatibility:** current Chrome, Edge, and Firefox.
- **portability:** the README steps reproduce the project from zero on another machine (local Oracle, Python virtualenv, Node).
- **traceability:** every stock change answers who, when, what, and why.

---

## 11. Roadmap, testing, definition of done

### Phases and dependencies

```mermaid
flowchart LR
    P0[0 Setup] --> P1[1 Auth and users]
    P1 --> P2[2 Catalog]
    P2 --> P3[3 Purchasing]
    P3 --> P4[4 Stock core]
    P4 --> P5[5 Serials]
    P4 --> P6[6 Dashboard and reports]
    P5 --> P7[7 Hardening and demo data]
    P6 --> P7
    P7 --> P8[8 Release and defense]
```

| phase | main tasks | done when | key tests |
|---|---|---|---|
| 0 setup | repo with backend, frontend, docs; local Oracle setup (dedicated SHARK schema plus the privileges Django's test runner needs, scripted for the developer to run in SQL Developer); Python virtualenv and Node setup; Django settings split and Oracle driver; Vite + React + TS + Tailwind + shadcn; lint, format, CI; `.env`; health endpoint | React page shows "api ok" from Django, which read from Oracle | health check; tests run against Oracle, not SQLite |
| 1 auth and users | custom user model with role (before the first migration); JWT login, refresh, logout; throttling; permission classes; create-admin command; users CRUD; login page, app shell, route guards | log in as admin and storekeeper, sidebar differs | auth flow, last-admin lockout, first permission-matrix tests |
| 2 catalog | categories, suppliers, products with DB constraints; search, filter, deactivate; `DataTable`, `FormField`, `ProductPicker` | admin maintains the catalog, storekeeper is read-only | model constraints, serializer rules, permissions |
| 3 purchasing | PO and items, draft editing, mark ordered, cancel (including remainder); `LineItemsEditor`; list, detail, form | admin builds and orders a PO | status transitions, draft-only edits, permissions |
| 4 stock core | documents and ledger tables; receive, issue, adjust services (transaction, locks, request key); error handler; forms, history pages, low-stock filter | full cycle: PO, receive, issue, adjust, history. **This is the MVP.** | the big five (below) |
| 5 serials **[deferred]** | serial table; serial rules inside the three services; `SerialInput`; per-product serial list | flagged products tracked per unit | duplicate serial, issuing an unavailable serial, count equals quantity |
| 6 dashboard and reports | one endpoint per widget; Recharts widgets, range selector, alerts, quick actions; reports; `verify_stock` command | dashboard matches known seeded numbers | aggregation tests on fixed data, timezone bucket test, integrity check catches a tampered cache |
| 7 hardening and demo | security checklist; logging; tablet pass; empty, loading, error states; `expdp` backup script and one restore test; realistic electronics seed data; OpenAPI cleanup, Postman export | demo-ready and documented | permission matrix over every endpoint; manual test script |
| 8 release and defense | run from zero on a clean machine following the README; demo script; final backup | works on another laptop | full regression plus manual script |

### The big five tests (phase 4)

1. Two simultaneous issues of the last unit: exactly one succeeds.
2. The same request key sent twice: one document, same response.
3. Receiving more than outstanding on a PO: blocked.
4. Any stock-out that would go below zero: blocked.
5. A failure halfway through a service: nothing is written.

Plus one invariant checked after every scenario: cached on hand equals the ledger sum.

### Testing approach

- backend: pytest-django. Service tests matter most, then API tests with the role matrix, then constraint tests. Concurrency tests need a real transaction-capable database, which is why tests run on Oracle.
- frontend: Vitest and React Testing Library for `LineItemsEditor`, `ProductPicker`, and the stock forms. Optional: Playwright for 2 or 3 golden paths (receive, issue, low-stock alert).
- every phase ends with a manual walkthrough of what it added.

### Definition of done, per feature

Backend endpoint with permissions and tests, visible in the OpenAPI docs. Frontend page with loading, empty, and error states and the right role guard. Docs updated. Merged through a pull request, even when working solo.

### Risks

- **Local Oracle plus the Django driver** (schema, privileges, service name, driver mode) is the biggest unknown; phase 0 front-loads it. Timebox it. Oracle quirks to test early: empty string is NULL, identifier length limits, `select_for_update` restrictions.
- **Scope creep.** Use the cut list.
- **Serials** are the most complex rule set; they sit after the MVP and are deferred.

### If time runs short, cut in this order

1. serials (already deferred)
2. extra reports (keep stock on hand and low stock)
3. top movers and slow stock widgets
4. integrity-check button (keep the command)
5. tablet polish

**Never cut:** the ledger, request keys, row locks, the negative-stock block, backend permissions.

---

## 12. Open items (confirm before or during the build)

- **Currency:** single currency, formatted through one constant. Placeholder symbol: `$`. Confirm.
- **Business timezone:** set `TIME_ZONE` in config. Until confirmed it defaults to UTC, which makes daily chart buckets wrong at local midnight.
- **Document number format:** generated server-side with a prefix per type (PO, RCV, ISS, ADJ). Exact format is the agent's choice; it must be unique and human-readable.
- **Reorder levels and demo data:** the seed script should include realistic electronics products, suppliers, POs in every status, and a few low-stock and out-of-stock items so the dashboard shows something meaningful.

## 13. Design implementation divergences

The following implementation choices are different from or additional to the original design text.

| Area | Approved design | Implemented behavior | Reason | Status |
|---|---|---|---|---|
| API export location | Section 11 required OpenAPI cleanup and a Postman export, but no repository path was approved. | Machine-readable exports are committed at `docs/api/openapi.yml` and `docs/api/postman_collection.json`; `backend/schema.yml` is kept synchronized. | Gives the project a stable documentation handoff location and a reproducible export workflow. | Approved implementation choice |
| Demo seed command | Section 12 required the demo data but did not require a specific command. | `python manage.py seed_demo` creates repeatable demo categories, suppliers, products, POs, receipts, and issue activity, and makes no changes when demo POs already exist. | Provides zero-to-running demo setup and avoids a second manual data-loading mechanism. | Approved implementation choice |
| Health endpoint | The design listed a health endpoint in phase 0 but did not state whether it was protected. | `GET /api/v1/health/` requires an authenticated active user and is documented as such. | Reuses the global active-user permission and avoids exposing database health without authentication. | Approved implementation choice |
| Dashboard integrity UI | The integrity-check button was deferred; the `verify_stock` command remained in scope. | The command is implemented, but no dashboard integrity endpoint or button is exposed. | Matches the approved scope and avoids adding a deferred endpoint. | Intentionally deferred |
| Serial tracking | Serial tracking was deferred, and no `product_serials` table or serial UI was to be built. | Section 6B-1 adds the `ProductSerial` model, migration, writable `tracks_serial` product flag, frontend checkbox, and duplicate error foundation. Section 6B-2 adds receive, issue, adjustment, and verification service behavior. | Matches the approved serial foundation and service scope. | Implemented in Sections 6B-1 and 6B-2 |
| Top movers and slow stock | Both dashboard widgets were deferred. | They are not exposed and their endpoints are not generated. | Matches the approved scope cut. | Intentionally deferred |
| Additional stock reports | Stock valuation, movement, and purchase-order reports were deferred. | Only stock-on-hand and low-stock reports are implemented. | Matches the approved report scope. | Intentionally deferred |
| Zero-to-running setup | The design required README portability but did not specify a seed command or export script location. | README includes Oracle SQL, environment setup, migration, admin creation, seed, server, test, and troubleshooting commands. | Makes the repository reproducible on a clean Windows machine with Oracle installed. | Approved implementation choice |