# SHARK Revised Frontend Implementation Plan

This document preserves the complete revised frontend implementation plan. It does not authorize implementation beyond the current checkpoint. Implement one checkpoint at a time and review it before starting the next; progress and approval status are tracked in [IMPLEMENTATION-PROGRESS.md](./IMPLEMENTATION-PROGRESS.md).

## Recommended implementation order

1. Application shell and navigation
2. Shared components
3. Dashboard
4. Products
5. Categories
6. Suppliers
7. Purchase Orders
8. Stock History
9. Receive Stock
10. Issue Stock
11. Reports
12. User Management
13. Login and final responsive review

Implementation proceeds one checkpoint at a time. Each completed checkpoint must be reviewed before starting the next one.

---

# Phase 1 — Application shell and navigation

## Checkpoints

### 1A. Define the navy shell

**Files likely changed**

- `AppLayout.tsx`
- `AppLayout.test.tsx`
- `index.css`

**Implementation**

- Fixed 240px desktop sidebar.
- Navy `#1E3A5F` sidebar.
- Existing white or pale slate content surface.
- Active item: white background with navy text.
- Inactive item: `#CBD5E1` text.
- Existing navigation sections preserved.
- Existing mobile drawer preserved with navy styling.
- Header remains 64px.

**Reusable components**

- Existing `NavLink`, Lucide icons, `Spinner`, `RouteTransition`.

**API dependencies**

- Authentication context and role only.
- No API contract changes.

**Regression risks**

- Role visibility
- Drawer focus handling
- Logout behavior
- Route transition behavior
- Existing navigation tests

**Tests**

- Admin and storekeeper navigation.
- Desktop and mobile rendering.
- Escape, focus restoration, and tab containment.
- Active-route styling.
- Logout pending state.

**Acceptance criteria**

- One definitive sidebar design is used everywhere.
- Existing grouped navigation and role rules remain unchanged.
- Mobile drawer uses identical colors and active states.
- Keyboard navigation remains complete.

**Stop after this checkpoint for review.**

---

# Phase 2 — Shared components

Create visual foundations only. Do not alter business logic or API behavior.

## Shared components and dependencies

| Component | Feature pages that depend on it |
|---|---|
| `DataTable` | Products, POs, Stock History, reports, product detail, stock document detail |
| `FilterBar` | Products, potentially Reports and future catalog lists |
| `QueryState` | Dashboard, detail pages, Reports, loading/empty/error surfaces |
| `FormField` | Product forms, PO forms, user and catalog dialogs |
| `PageHeader` | All routed pages; create only if repeated markup proves it is justified |
| `StatusBadge` | Products, POs, stock documents, suppliers |
| `ConfirmDialog` | Catalog, PO, and stock actions |

## Checkpoints

### 2A. DataTable foundation

**Files**

- `DataTable.tsx`
- `DataTable.test.tsx`
- `table.tsx`

**Changes**

- 40px headers and 48px rows.
- Sticky desktop headers.
- Numeric-column alignment helpers.
- Improved pagination and result-count presentation.
- Stable loading, empty, and error rows.
- Preserve existing sorting, page, and retry behavior.

No table will force one uniform column set or mobile layout.

### 2B. FilterBar foundation

**Files**

- `FilterBar.tsx`
- `FilterBar.test.tsx`

Preserve:

- Debounced search
- URL synchronization
- Existing filter parameters
- Clear-filter behavior
- Non-filter URL parameters

### 2C. Query and form state

**Files**

- `QueryState.tsx`
- `FormField.tsx`
- Relevant shared component tests

Standardize loading, empty, error, retry, validation, and pending states without changing API mapping.

### 2D. Page-header decision

Create a shared page-header component only if it eliminates meaningful duplication across at least:

- Dashboard
- Products
- POs
- Stock History
- Reports

It should provide:

- Breadcrumb/context
- Title
- Description
- Primary and secondary actions
- Stable mobile wrapping

## Shared table behavior

### Products

- **Essential:** Product, SKU, on hand, stock status.
- **Secondary:** Category, costs, active status.
- **Mobile priority:** Name/SKU, on hand, stock status.
- **Numeric alignment:** On hand and costs right-aligned.
- **Actions:** Add Product, edit, reactivate/deactivate for admins.
- Preserve search, category/stock/status filters, paging, and low-stock URL parameters.

### Purchase orders

- **Essential:** PO number, supplier, status, expected date.
- **Secondary:** Order date, line count, outstanding quantity/value.
- **Mobile priority:** PO number, supplier, status.
- **Numeric alignment:** Quantity and value right-aligned.
- **Actions:** Receive, edit, mark ordered, cancel according to status and role.
- Preserve existing status/supplier filters and document links.

### Stock History

- **Ledger essential:** Date, document, type, product, quantity change.
- **Ledger secondary:** Balance after, unit cost.
- **Documents essential:** Document, type, date.
- **Documents secondary:** PO, reason/note, creator.
- **Mobile priority:** Date, document/type, product or quantity.
- Preserve Ledger/Documents tabs and all URL filters.

### Stock document detail

- **Essential:** Document number, type, date, quantity lines.
- **Secondary:** PO, reason, note, creator.
- Preserve document links and immutable behavior.

### Reports

- **Essential:** SKU, product, on hand.
- **Secondary:** Category, unit cost, stock value, reorder level.
- **Low-stock:** Quantity, reorder level, shortfall, on order.
- Use existing report pagination and category parameters.

### Acceptance criteria

- Shared components retain existing behavior.
- Tables do not share one forced layout or column set.
- Sorting and URL synchronization remain intact.
- Numeric fields align consistently.
- Role actions remain enforced by backend and guards.
- Mobile priority fields remain visible.

**Stop after shared components and review.**

---

# Dashboard API verification

## Field mapping

| Dashboard element | Actual endpoint | Actual response field | Period support |
|---|---|---|---|
| Cost stock value | `GET /api/v1/dashboard/summary` | `stock_value.cost` | No period: current inventory value |
| Retail stock value | `GET /api/v1/dashboard/summary` | `stock_value.retail` | No period: current inventory value |
| Low-stock count | `GET /api/v1/dashboard/summary` | `low_stock_count` | No period |
| Out-of-stock count | `GET /api/v1/dashboard/summary` | `out_of_stock_count` | No period |
| Open PO count | `GET /api/v1/dashboard/summary` | `open_purchase_orders.count` | No period |
| Outstanding PO value | `GET /api/v1/dashboard/summary` | `open_purchase_orders.outstanding_value` | No period |
| Damaged/lost and negative-adjustment loss | `GET /api/v1/dashboard/summary` | `losses.amount` | Yes: 7, 30, or 90 |
| Out-of-stock alert | `GET /api/v1/dashboard/summary` | `alert_counts.out_of_stock` | No period |
| Overdue PO alert | `GET /api/v1/dashboard/summary` | `alert_counts.overdue_purchase_orders` | No period |
| Stock movement | `GET /api/v1/dashboard/movement` | `buckets[].units_in`, `buckets[].units_out` | Yes: 7/30 daily, 90 weekly |
| Movement date | Movement endpoint | `buckets[].date` | 7/30 |
| Movement week | Movement endpoint | `buckets[].week_start` | 90 |
| Value by category | `GET /api/v1/dashboard/value-by-category` | `category_name`, `value` | No period |
| Low-stock list | `GET /api/v1/dashboard/low-stock` | `sku`, `name`, `quantity_on_hand`, `reorder_level`, `shortfall`, `on_order` | No period |
| Open PO list | `GET /api/v1/dashboard/open-purchase-orders` | `id`, `po_number`, `status`, `supplier_name`, `expected_date`, `is_overdue`, `outstanding_quantity`, `outstanding_value` | No period |
| Recent activity | `GET /api/v1/dashboard/recent-activity` | `id`, `doc_number`, `doc_type`, `reason_code`, `units`, `created_by`, `created_at` | No period |

## Important API findings

- Summary, movement, and loss amount accept 7, 30, and 90.
- Value by category, low-stock, open POs, and recent activity do not accept a period.
- Recent activity limits backend output to the latest 10 records.
- The frontend currently has types only for summary.
- Dashboard types, API functions, and hooks must be expanded for existing endpoints.
- No dashboard metric should be calculated from unrelated frontend data.

---

# Phase 3 — Dashboard

## Checkpoint 3A. Typed dashboard hooks

**Files**

- `dashboard/types.ts`
- `dashboard/api.ts`
- `dashboard/hooks.ts`
- New or updated dashboard hook tests

Add typed hooks for:

- Summary
- Movement
- Value by category
- Low stock
- Open POs
- Recent activity

## Checkpoint 3B. Summary and alerts

**Files**

- `DashboardPage.tsx`
- `DashboardPage.test.tsx`
- `KpiCard.tsx`

Add:

- 7/30/90 period selector
- Four compact KPI cards
- Out-of-stock and overdue-PO alert strip
- Independent loading and error states

## Checkpoint 3C. Operational widgets

Add existing-data widgets only:

- Movement visualization
- Value-by-category visualization
- Low-stock table
- Open-PO table
- Recent activity table

No chart dependency is approved. Use a native visualization or a compact accessible data display.

## Acceptance criteria

- No unsupported frontend metrics.
- Period controls do not imply that periodless widgets changed.
- Independent widget failures remain isolated.
- Loss is limited to its existing 7/30/90 interpretation.
- No revenue or profit data.
- No backend additions.

**Stop after dashboard review and testing.**

---

# Checkpoint 3E — App-wide Freight Manifest theme

This focused checkpoint was added after the user approved the Phase 3D review gate and approved the theme implementation prompt. It runs before Phase 4A.

**Files likely changed**

- `frontend/src/index.css`
- `frontend/src/features/dashboard/dashboardTheme.css`
- Shared shell, UI, and feature files where hard-coded colors represent app surfaces or conflict with semantic theme tokens

**Implementation**

- Apply the approved deep-navy and warm-paper palette across the application.
- Use semantic shared tokens for the workspace canvas, panel surfaces, ink, muted text, borders, and focus rings.
- Preserve white branding and intentional inverse-content treatments.
- Keep success, warning, and critical colors reserved for their existing inventory-status meanings.
- Ensure input and other meaningful control boundaries reach at least 3:1 contrast; use a stronger border token where needed.
- Align the dashboard palette with the shared tokens without changing its chart-first layout or behavior.
- Do not change typography, spacing, layout, motion, APIs, roles, or business behavior.

**Acceptance criteria**

- Shared shell, dashboard, content surfaces, forms, tables, dialogs, and popovers read as one warm-paper/navy theme.
- Text, semantic status labels, focus indicators, and control boundaries remain legible against their actual surfaces.
- Responsive layouts and existing behavior remain unchanged.
- No dependencies or backend changes.

**Checks**

- Frontend typecheck, lint, focused tests and full frontend tests if shared components are affected, and build.
- Backend `python manage.py check`.
- Manual review at 320px, 375px, 768px, 1024px, and 1440px with Admin and Storekeeper accounts.

**Stop for review before the later-approved Phase 3F follow-up.**

---

# Checkpoint 3F — Global top bar and Dashboard action hierarchy

This user-approved follow-up checkpoint runs after Phase 3E and before Phase 4A. Keep the existing app shell and Dashboard responsibilities separate; do not create a generic `PageHeader`.

**Files likely changed**

- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`
- `frontend/src/layouts/navigationConfig.ts`
- `frontend/src/layouts/navigationConfig.test.ts`
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/dashboardTheme.css`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`

**Implementation**

- Add a route context derived from existing navigation configuration.
- Center and expand the existing product search, add Ctrl+K / Cmd+K focus, and keep the existing products-by-name/SKU submit behavior.
- Add an accessible count from existing out-of-stock, low-stock, and overdue-PO values to the notification trigger; keep its popover and data fetching.
- Add a compact initials chip and chevron to the account trigger.
- Keep `New purchase order` as the sole solid CTA; keep `Add product` outlined and admin-only.
- Group receive, issue, and the existing disabled admin-only adjustment action in a keyboard-accessible `Stock actions` popover. Clearly explain that adjustment is unavailable; do not add a workflow.
- Place the light 7/30/90-day selector on its own row and preserve selected state and existing hooks.
- Use existing theme tokens and controls. Preserve routes, handlers, permissions, alert content, API behavior, and data fetching.

**Acceptance criteria**

- Top bar content has clear context/search/utility hierarchy without collisions.
- Search shortcut focuses the existing field; its copy accurately describes products and SKUs, not POs.
- Existing notification, account, logout, and search behavior remains intact.
- Admin and storekeeper see their existing allowed actions; disabled adjustment is still disabled and explained.
- Dashboard has one solid action, one outlined product action, one stock-actions popover, and a visually distinct period selector.
- No clipping or overlap at 1280x800, 1366x768, or 1440x900; narrower layouts do not introduce horizontal overflow.
- Focused frontend tests, frontend typecheck/lint/build, backend `check`, and `git diff --check` pass.

**Stop for user review and approval before Phase 4A.**

---

# Phase 4 — Products, Categories, and Suppliers

## Checkpoint 4A. Products

**Files**

- `ProductsListPage.tsx`
- `ProductsListPage.test.tsx`

Revise only Products first.

Preserve:

- Existing query parameters
- Existing server sorting/paging
- Existing 32–40px catalog thumbnails
- Existing row actions
- Admin/storekeeper restrictions
- Product detail links

**Acceptance**

- Compact table
- Clear stock status
- Product image remains compact
- Existing search/filter/paging tests pass
- Mobile priority fields remain visible

**Stop and report the result before Categories.**

## Checkpoint 4B. Categories

**Files**

- `CategoriesPage.tsx`
- `CategoryDialog.tsx`
- Related tests

Preserve read-only storekeeper behavior and existing admin dialogs.

**Stop and report the result before Suppliers.**

## Checkpoint 4C. Suppliers

**Files**

- `SuppliersPage.tsx`
- `SupplierDialog.tsx`
- Related tests

Preserve existing active filtering and deactivation behavior.

---

# Phase 5 — Purchase Orders

Implement the PO list, detail, and form as separate checkpoints.

## 5A. Purchase order list

- Status and supplier-ID filters
- PO number, supplier ID, status, dates, and the existing line-count presentation
- Use only fields returned by the existing purchase-order list API
- Do not calculate outstanding quantity or value in the frontend
- Existing server paging
- Admin-only creation

**Approved scope decision (2026-12-20):** Keep 5A frontend-only and preserve the existing API contract. The list response currently returns a numeric supplier ID and line data, but no supplier name or precomputed outstanding quantity/value. Defer those display fields until a separate API contract change is approved; do not calculate them from line data or substitute the Dashboard endpoint for the complete paginated list.

## 5B. Purchase order detail

- Lifecycle action grouping
- Ordered/received/outstanding quantities
- Receipt history
- Existing status actions and confirmation dialogs

## 5C. Purchase order form

- Existing supplier, date, notes, and line-item fields
- Existing Zod validation
- Existing line-item component
- Existing API error mapping
- Existing draft-only route rules

**Stop after each PO checkpoint for review.**

---

# Phase 6 — Stock workflows

## 6A. Stock History

- Ledger/Documents tabs
- Existing URL filters
- Signed quantities
- Document links
- Product names where already available
- No edit/delete controls

## 6B. Receive Stock

- Outstanding quantity summary
- Existing line-item validation
- Request-key behavior
- Serial fields only for serialized products
- Existing role and backend constraints

## 6C. Issue Stock

- Existing reason and line-item fields
- Existing on-hand information
- Existing insufficient-stock mapping
- Request-key behavior
- Existing submit locking

**Stop after each stock checkpoint for review.**

---

# Phase 7 — Reports and User Management

## 7A. Reports

- Existing stock-on-hand report
- Existing low-stock report
- Existing category filter
- Existing pagination
- No new report endpoints or calculations

## 7B. User Management

- No new user functionality
- Do not introduce create/edit/deactivate behavior unless it already exists and is within approved scope
- Preserve admin-only routing
- Keep placeholder status only if no approved backend implementation exists

**Stop after each checkpoint for review.**

---

# Phase 8 — Login and final responsive review

## Checkpoint 8A. Login refinement

**Files**

- `AuthLayout.tsx`
- `LoginPage.tsx`
- `LoginPage.test.tsx`

Preserve:

- Existing `bg_login.gif`
- Existing authentication API
- Existing JWT behavior
- Existing password visibility control
- Existing inline and API error mapping

Improve:

- Card contrast
- Surface opacity
- Readability
- Field and button contrast
- SHARK identity
- Mobile composition
- Reduced-motion behavior

## Checkpoint 8B. Final cross-screen review

Test:

- 320px
- 375px
- 768px
- 1024px
- 1440px
- Keyboard navigation
- Reduced motion
- Loading, empty, error, success, and confirmation states
- Admin and storekeeper flows

---

# Scope protections

The implementation will not introduce:

- New backend endpoints
- New API contracts
- New stock business rules
- Hard deletion for catalog records
- New user-management capabilities
- New permissions
- New dependencies without explicit approval
- Revenue, profit, or sales metrics

---

# Original first implementation checkpoint — Phase 1A

Phase 1A, now marked complete in [IMPLEMENTATION-PROGRESS.md](./IMPLEMENTATION-PROGRESS.md), was limited to:

- Navy sidebar
- Existing desktop navigation structure
- Existing mobile drawer restyling
- Existing header shell
- Existing role and route behavior
- Related `AppLayout` tests

During Phase 1A, no dashboard, catalog, purchasing, stock, report, login, or shared-component implementation started before this checkpoint was reviewed.

Do not modify application files until the relevant checkpoint has explicit approval. Persisting this plan does not authorize Phase 2A or any application-code changes.
