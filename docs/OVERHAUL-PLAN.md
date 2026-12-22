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
- [ ] **Phase 3 — Frontend Foundations & Shared Components** *(NEXT)*
  - Remove `motion`, delete `components/ui/xevrion-loader-set.tsx` and `clean-minimal-sign-in.tsx`, set `index.html` title (`SHARK — Inventory Management`).
  - Restore `:root { font-size: 100%; }` in `index.css` and apply v2 slate/navy + semantic stock/PO tokens with compact padding (no rem-scale hack).
  - Move Axios client to `src/lib/apiClient.ts` with in-flight 401 refresh deduplication; configure `QueryClient` defaults (`staleTime`, no 4xx retry); centralize `src/lib/queryKeys.ts` and `src/lib/formatters.ts`.
  - Move `src/types/*` into feature `types.ts` (trailing slashes on dashboard/report API calls already aligned in Phase 2c).
  - Separate `components/ui/` (pure shadcn) from `components/shared/` (`PageHeader`, `DataTable`, `FilterBar`, `StatusBadge`, `StatCard`, `FormField`, `ConfirmDialog`, `EmptyState`, `QueryState`, `Spinner`/`Skeleton`, `ProductPicker`, `LineItemsEditor`, `SerialInput`, `CatalogImage*`).
- [ ] **Phase 4 — App Shell, Router & Dashboard**
  - Split 775L `AppLayout.tsx` into `AppLayout`, `Sidebar` (CSS transitions, rail + tablet drawer), `TopBar` (single user menu, remove duplicate sidebar menu & always-on notification polling).
  - Group nav cleanly (`Overview`, `Inventory`, `Operations`, `Insights`, `Admin`; move `Issue Stock` under `Operations`).
  - Add `*` 404 route and redirect authenticated users away from `/login`.
  - Streamline `DashboardPage`: 4 KPIs + 2 charts (cut redundant `LowStockGapChart` & `OpenPurchaseOrderCommitmentChart`) + 2 tables + Recent Activity; wire `7/30/90d` period switcher to both summary and movement; clear chart Fast Refresh lint warnings.
- [ ] **Phase 5 — Catalog (Products, Categories, Suppliers)**
  - Fix broken URL-synced pagination on `CategoriesPage` and `SuppliersPage`.
  - Standardize on `PageHeader`, `FilterBar`, `DataTable`, `has_image` thumbnails.
  - Add paginated Serials tab (`IN_STOCK`/`OUT` filter) to `ProductDetailPage` for tracked products.
  - Invalidate `dashboard` and `reports` query keys on catalog mutations.
- [ ] **Phase 6 — Purchase Orders**
  - Display `supplier_name`, `outstanding_quantity`, and `total_cost` in `PurchaseOrdersListPage`.
  - Split giant `PurchaseOrderReceiveForm`, `PurchaseOrderFormPage`, `PurchaseOrderDetailPage`; fix `form.watch()` lint warning.
  - Gate receipt posting behind `ConfirmDialog` (summary of lines/units/serials); invalidate `dashboard` + `reports` on mutations.
- [ ] **Phase 7 — Stock Movements & Ledger**
  - Refactor `IssueStockPage` and `AdjustStockPage` to RHF + `zodResolver` + `useFieldArray`.
  - Gate Issue and Adjust posting behind `ConfirmDialog`.
  - Use backend `product_sku`/`product_name`/`created_by_name` in `StockHistoryPage` (drop 100-item lookup cap) and fetch active tab only; invalidate `products`, `stock`, `dashboard`, `reports`.
- [ ] **Phase 8 — Reports, Users, Login & Profile**
  - Add CSV export button on `ReportsPage`.
  - Add `/profile` Change Password page wired to `POST /api/v1/auth/change-password/`.
  - Move login header into `features/auth/components/`; tighten `LoginPage`, `UsersPage`, `UserDialog`.
- [ ] **Phase 9 — Polish & Full Verification**
  - Replace remaining hardcoded Tailwind palette colors with design tokens.
  - Regenerate `docs/api/openapi.yml` and `docs/api/postman_collection.json` via `scripts/export_postman.py`.
  - Verify desktop (1440px) + tablet (768px) and Admin vs Storekeeper flows; reach 0 lint warnings/errors and full green checks.
- [ ] **Phase 10 — `AGENTS.md`, `README.md` & `docs/ARCHITECTURE.md`**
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
- Frontend `oxlint` currently has 14 pre-existing warnings (13 `only-export-components` in dashboard charts + receive form, 1 `form.watch()` in `PurchaseOrderReceiveForm`); cleared in Phases 4 and 6.
- `:root { font-size: 75%; }` hack in `frontend/src/index.css` and concurrent 401 refresh race in `features/auth/api.ts` are still pending for Phase 3.
