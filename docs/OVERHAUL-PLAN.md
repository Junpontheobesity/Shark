# SHARK v2 Overhaul Plan

## 1. Goal & Branch
- **Branch:** `overhaul/v2` (branched from `compact-density`; **never touch `main`**).
- **Goal:** Clean, navigable capstone repo, fixed backend/frontend/ops bugs, redesigned calm/readable warehouse UI, accurate docs.

## 2. Decisions Locked In
- Keep existing Django `db_table` names (no table renames).
- Keep `Supplier` in `apps/purchasing` (do not move to `apps/catalog`).
- Keep Oracle BLOB images on `Category`, `Product`, `Supplier`; N+1 fixed via `.defer("image")`, `has_image` from `image_content_type`, dedicated `/{id}/image/` endpoint with `Cache-Control`, and shared mixins in `backend/core/`.
- Local Oracle (`localhost:1521/freepdb1`), **no Docker**. Backups use `manage.py dumpdata` to gitignored `backend/backups/` (Data Pump `SHARK_BACKUPS` dir not provisioned on dev machine).
- Keep `.agents/` intact.

## 3. Locked Product & Domain Rules
- Inventory system only, **not a POS**: no sales, customers, invoices, payments, revenue/profit.
- `stock_transactions` is append-only (no update/delete/reversal; fix mistakes via admin adjustments).
- No hard deletes on referenced records (deactivate only; FKs use `PROTECT`).
- Stock in only via PO receipt; no over-receiving; admin may cancel remainder of partially received PO.
- Issues require a reason code (`SALE`, `DAMAGED_LOST`, `RETURN_TO_SUPPLIER`, `INTERNAL_USE`); negative stock blocked in service + DB.
- Adjustments are admin-only. Storekeeper can receive/issue stock and is read-only on catalog, POs, history, reports.
- Dashboard is the same for both roles (only quick actions differ).

## 4. Working Rules
- One commit per concern, conventional commits (`feat:`, `fix:`, `refactor:`, `chore:`, `docs:`), `git mv` for moves, tests for every fix.
- Before any migration: run `manage.py dumpdata` into `backend/backups/` and query live Oracle for rows violating any new check constraint (if any exist, stop and ask).
- After every phase, run and report exact output of:
  - Backend: `manage.py check`, `manage.py makemigrations --check --dry-run`, `manage.py test apps.catalog apps.purchasing apps.inventory apps.accounts apps.reports core --keepdb`, `manage.py verify_stock`.
  - Frontend: `npm run typecheck`, `npm run lint`, `npm test -- --run`, `npm run build`.
- Never mark a phase done if any check failed or couldn't run. Stop and ask before big irreversible deletes.
- **Continuity rule:** Update this checklist with status + commit hashes in each phase's last commit. When Phase 10 finishes, fold lasting info into `docs/ARCHITECTURE.md` and delete `docs/OVERHAUL-PLAN.md` plus the top pointer line in `AGENTS.md`.

## 5. Phase Checklist

- [x] **Phase 1 — Snapshot, Repo Cleanup & Structure** (`02eef59..5e4a55c`)
- [x] **Phase 2a — BLOB N+1 Fix & Shared Mixins** (`022dbb7`)
- [x] **Phase 2b — Stock Service Fixes & Migrations** (`535ad39..e9288b8`)
- [x] **Phase 2c — Reports/API Enrichment & Ops Fixes** (`072df02..1fabb98`)
  - Fixed `reports/services.py`: eliminated N+1 aggregates, DB-level pagination, `DecimalField(18, 2)` sums, unified `LOW_STOCK_Q` (`0 < qty <= reorder_level`) & `OUT_OF_STOCK_Q` (`qty == 0`, with dashboard low-stock widget returning out-of-stock first + low-stock), added trailing slashes on `/dashboard/*/` and `/reports/*/` (backend + frontend), and added streamed UTF-8 BOM CSV export for Stock on Hand & Low Stock.
  - Enriched PO list (`supplier_name`, `line_count`, `outstanding_quantity`, `total_cost`) and Stock Documents/Transactions (`created_by_name`, `product_sku`, `product_name`); paginated `GET /products/{id}/serials/` with `?status=`.
  - Fixed `core/exceptions.py` (preserve `Retry-After` on 429, proper 405/406/415 codes).
  - Fixed ops: `wsgi.py`/`asgi.py` default to `config.settings.prod`, `prod.py` `SECURE_HSTS_INCLUDE_SUBDOMAINS` typo + `STATIC_ROOT`, `scripts/restore_shark.cmd` `SCHEMAS=%SOURCE_SCHEMA%`, `create_admin` password validation, `verify_stock` non-zero exit on mismatch, stage-idempotent `seed_demo` with serialized products + adjustments.
- [x] **Phase 3 — Frontend Foundations & Shared Components** (`d181ad9..02e3bf6`, plus shared-components & motion-removal commit)
  - Moved Axios client to `src/lib/apiClient.ts` with single-flight 401 refresh deduplication (`POST /auth/refresh/` called once across parallel 401s, single logout/clear on failure) and HTTP `status` on `ApiError`.
  - Restored `:root { font-size: 100%; }`, added `--color-surface-muted` token, and set `index.html` title to `SHARK — Inventory Management`.
  - Configured `QueryClient` defaults (`src/lib/queryClient.ts`: `staleTime: 30s`, `gcTime: 5m`, no 4xx retries, no focus refetch), centralized `src/lib/queryKeys.ts` and `src/lib/formatters.ts`, and moved `src/types/*` into feature `types.ts` + `lib/apiClient.ts`.
  - Moved shared components into `src/components/shared/`, added `Spinner`, `Skeleton`, `PageHeader`, `StatCard`, inlined `CleanMinimalSignIn` into `LoginPage`, deleted `xevrion-loader-set` and `clean-minimal-sign-in`, replaced `motion` with CSS transitions in `AppLayout`/`DesktopSidebar`, removed `lib/animationTiming.ts`, and uninstalled `motion`.
- [x] **Phase 4 — App Shell, Router & Dashboard** (`7b800e2..9cfe678`)
  - Reorganized sidebar groups into `Overview`, `Inventory`, `Operations` (including `Purchase orders`, `Issue stock`, `Adjust stock`, `Stock history`), `Insights`, and `Admin` (`navigationConfig.ts`).
  - Split 807L `AppLayout.tsx` into `AppLayout.tsx` (131L), `Sidebar.tsx` (collapsible desktop rail `lg:flex` at `5rem`/`14rem` + tablet/mobile drawer below `1024px`, truncated labels), and `TopBar.tsx` (single user menu, removed duplicate sidebar menu and always-on notification polling, design-token search/focus states, `min-w-0` / `overflow-x-clip` shell guards).
  - Added `GuestRoute` redirecting authenticated users away from `/login` to `/dashboard` and catch-all `*` `NotFoundPage`.
  - Extracted chart helper modules (`stockMovementChartUtils.ts`, `inventoryValueChartUtils.ts`) clearing all dashboard Fast Refresh lint warnings (down to 2 pre-existing warnings in `PurchaseOrderReceiveForm.tsx`).
  - Streamlined and split `DashboardPage.tsx` (195L) into `DashboardQuickActions`, `DashboardAttentionBanner`, and `DashboardKpiRow`; removed redundant `LowStockGapChart`, `OpenPurchaseOrderCommitmentChart`, and `KpiCard`; used `PageHeader` and `StatCard`; wired period switcher (`7/30/90 days`) to both `useDashboardSummary` and `useDashboardMovement`; kept out-of-stock sorted first with non-wrapping `Out`/`Low` badges; wrapped tables in `DashboardWidget` with `min-w-0 overflow-x-auto`.
- [x] **Phase 5 — Catalog (Products, Categories, Suppliers)** (`36c38d5..8bd8eeb`)
  - Wired URL-synced pagination (`page`, `page_size=20`) on `CategoriesPage` and `SuppliersPage`, resetting `page` when changing the supplier status filter.
  - Standardized `ProductsListPage`, `ProductFormPage`, `CategoriesPage`, and `SuppliersPage` on `PageHeader` and `DataTable`, added `showSearch={false}` support to `FilterBar` for `SuppliersPage`, and gated `CatalogImage` / `CatalogImageField` requests on `has_image` (with `ProductInfo` showing `category_name` + thumbnail).
  - Added paginated `Serials` tab (`IN_STOCK` / `OUT` filter, URL-synced) to `ProductDetailPage` for serialized products using `GET /products/{id}/serials/` (read-only for both roles; `OUT` badge added to `StatusBadge`).
  - Invalidated `dashboard` and `reports` query keys on product, category, and supplier mutations (plus `products` lists on category update), keeping storekeeper read-only across catalog pages.
- [x] **Phase 6 — Purchase Orders** (`6c6532a..9b79e37`)
  - Displayed `supplier_name`, `outstanding_quantity`, and `total_cost` in `PurchaseOrdersListPage` with `PageHeader`.
  - Split `PurchaseOrderDetailPage`, `PurchaseOrderFormPage`, and `PurchaseOrderReceiveForm` into focused components (`PurchaseOrderActions`, `PurchaseOrderHeaderFields`, `PurchaseOrderErrorSummary`, `PurchaseOrderLinesTable`, `PurchaseOrderReceiptsSection`, `ReceiveLineCard`, `ReceiveLineRow`, `utils.ts`), clearing the last 2 `oxlint` warnings (0 warnings / 0 errors).
  - Gated stock receipt posting behind `ConfirmDialog` (lines/units/serials summary, Escape isolation, focus restoration to `Receive stock`), fixed `Create purchase order` submit button wrapping, and invalidated `dashboard` + `reports` queries on PO and receipt mutations.
- [x] **Phase 7 — Stock Movements & Ledger** (`96129e7..63c1daf`)
  - Enriched `StockDocument` and `StockTransaction` types with `created_by_name`, `product_sku`, and `product_name`; updated `StockHistoryPage` and `StockDocumentDetailPage` to display backend names/SKUs (dropping the 100-item lookup cap) and fetch only the active tab (`enabled` option on `useStockTransactions`/`useStockDocuments`); strengthened `hooks.test.ts` invalidation checks for `stock`, `products`, `dashboard`, and `reports`.
  - Refactored `IssueStockPage` and `AdjustStockPage` to full RHF + `zodResolver` + `useFieldArray` (`IssueLineRow`, `AdjustLineRow`, `useWatch`, 0 `oxlint` warnings).
  - Gated Issue and Adjust posting behind `ConfirmDialog` (`utils.ts` summary formatters, Escape/Cancel form preservation + focus restoration, double-submit blocking, `request_key` reuse on failure/`409 idempotency_conflict` and regeneration on success).
  - Standardized stock pages on `PageHeader`, prevented submit button wrapping, and replaced the 100-item `<Select>` product filter in `StockHistoryPage` with searchable `ProductPicker` + clear control.
- [x] **Phase 8 — Reports, Users, Login & Profile** (`46c47c9..8b89599`)
  - Fixed `UserDialog` silent error swallowing when `ApiError.details` is empty and `UserRowActions` reading `details.is_active` for self-deactivation errors (`46c47c9`).
  - Updated `UsersPage` to use `PageHeader` and normalize invalid `?page=` query params to page 1 (`07f8dba`).
  - Added independent **Export CSV** buttons on `ReportsPage` (with `PageHeader`), `CORS_EXPOSE_HEADERS = ["Content-Disposition"]` in `base.py`, `Content-Disposition` filename parsing, and async `Blob` JSON error decoding in `apiClient.ts` (`8c34b1c`). Confirmed backend `_safe_csv_cell` already escapes formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
  - Added `/profile` Change Password page (`ProfilePage`) wired to `POST /api/v1/auth/change-password/`, lazy route under `<ProtectedRoute>` for both roles, and `Profile` link in the `TopBar` account menu (`8b89599`). Skipped `LoginHeader` extraction, `UserDialog` form split, error-mapping dedupe, and optional polish per user scope.
- [x] **Phase 9 — Polish & Full Verification** (`81ef407..8daa620`)
  - Fixed `ProductPicker` `CommandItem` click-to-close (`data-[disabled=true]` in `command.tsx`) and `ConfirmDialog` confirm button wrapping (`whitespace-nowrap sm:w-auto sm:min-w-44`).
  - Added schema-only `@extend_schema` summary + binary `200` response on `CatalogImageViewMixin.image` (`d0e4cf9`) and regenerated `docs/api/openapi.yml` (`--validate --fail-on-warn`) and `docs/api/postman_collection.json` (49 requests, no real tokens/passwords) (`8daa620`).
  - All backend (`check`, `makemigrations --check --dry-run`, 262 tests, `verify_stock`) and frontend (`typecheck`, `lint` 0 warnings/0 errors, 74 files / 452 tests, `build`) checks green. Optional visual polish skipped; manual 1440px/768px Admin vs Storekeeper click-through ready for user verification.
- [ ] **Phase 10 — `AGENTS.md`, `README.md` & `docs/ARCHITECTURE.md`** *(NEXT)*
  - Rewrite `AGENTS.md` (~120 lines, accurate v2 map/rules/commands/never-do).
  - Rewrite `README.md` (local Oracle setup, `seed_demo`, `verify_stock`, `--keepdb`).
  - Write `docs/ARCHITECTURE.md` (single source of truth; fold security checklist + lasting notes), then delete `docs/OVERHAUL-PLAN.md` and the `AGENTS.md` pointer line.

## 6. Cut Order (If Capstone Deadline Gets Tight)
1. CSV export (Phase 2c/8)
2. `/profile` page (Phase 8)
3. Phase 9 visual polish
4. Extras in Phases 5 and 8 (Serials tab, login/users refinement)

## 7. Known Notes
- Legacy pre-2b `StockDocument` rows have `payload_hash = NULL`; `_verify_idempotent_match` enforces `doc_type` on legacy rows and `doc_type + payload_hash` on all new rows.
- Frontend `oxlint` is at 0 warnings and 0 errors (last 2 pre-existing warnings cleared in Phase 6).
