# Implementation Prompt: Products List Redesign

## Goal

Redesign only the Products list page for faster inventory scanning. Keep product identity, SKU, on-hand quantity, and the API-provided stock-status badge together in the first table cell so staff can see the essential inventory signals without horizontally scrolling. Preserve all existing data, interactions, and role rules.

## Skills and design docs read

- `AGENTS.md`
- UI/UX Pro Max skill; focused responsive-table and typography guidance
- Brainstorming, writing-plans, executing-plans, and test-driven-development workflows
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` — Phase 4A
- `docs/IMPLEMENTATION-PROGRESS.md` — Phase 4A is next
- `docs/DESIGN.md`
- `docs/superpowers/specs/2026-12-20-products-list-redesign-design.md`
- `docs/superpowers/plans/2026-12-20-products-list-redesign.md`
- `docs/superpowers/specs/2026-12-17-product-table-information-design.md`
- `prompts/product-table-information.md`
- `docs/api/README.md`

The user approved superseding the earlier Product List Information Design's layout-only restriction. Its field meanings, business rules, and behavior constraints remain in force.

## Existing code inspected

- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/FilterBar.tsx`
- `frontend/src/components/CatalogImage.tsx`
- `frontend/src/components/StatusBadge.tsx`
- `frontend/src/index.css`
- `frontend/src/features/dashboard/dashboardTheme.css`
- `frontend/package.json`

## Decisions and assumptions

- Keep the shared `DataTable`; do not implement a separate mobile card view or modify shared table APIs.
- Combine product image/name, SKU, on-hand quantity, and `stock_status` in the Product cell. Keep Category, Selling Price, Unit Cost, product Active/Inactive status, and admin Actions as secondary columns.
- Display the existing API values only. Do not calculate stock status or quantity in the frontend.
- Keep current query parameters, URL synchronization, page size, default ordering, loading/error/empty states, product links, price formatting, and status treatment.
- Preserve the current uncommitted workspace changes. Do not revert, overwrite, or reformat unrelated work.
- No new package, backend change, schema change, or API call is approved.

## Visual interpretation

- Retain the app-wide Freight Manifest theme: warm-paper canvas, deep-navy ink, and semantic surface, border, focus, and status tokens already defined in `frontend/src/index.css`.
- Reuse the global Inter typography and the existing page-header hierarchy. Do not introduce a new font, palette, global token, or decorative illustration.
- Keep the catalog thumbnail at its existing compact size. Arrange the product name as the primary text and the SKU, on-hand quantity, and stock badge as compact, clearly labeled secondary details in that same cell.
- Use the existing `StatusBadge` variants so stock status and Active/Inactive status remain distinct in both text and meaning; color must not be the only status cue.
- Keep the filter controls in their existing row and preserve the current table surface, sticky desktop header, pagination, and horizontal scrolling for secondary columns.
- Follow the existing compact table density and 4/8px spacing rhythm. Avoid increasing row height or adding card-like surfaces unless the current component's content naturally requires it.
- Keep keyboard focus indicators, descriptive product/image labels, and usable row actions.

## Responsiveness and visual acceptance

- At 320px and 375px, no page-level horizontal overflow. The first Product cell must show the product identity, SKU, on-hand value, and stock badge before any table scrolling; secondary columns may remain in the existing horizontally scrollable table viewport.
- At 768px, 1024px, and 1440px, preserve a compact, aligned table with secondary columns and actions reachable.
- Long product names must wrap or truncate without hiding the SKU, on-hand quantity, stock status, or image alternative text.
- Preserve existing thumbnail dimensions, app theme tokens, row/action semantics, and table pagination geometry. Do not change global typography, shell spacing, motion, or unrelated page visuals.

## Implementation requirements

1. Update `ProductsListPage.tsx` so the first Product cell contains the existing image/placeholder, product link/name, SKU, `quantity_on_hand`, and `StatusBadge` for the backend `stock_status`.
2. Keep separate Category, Selling Price, Unit Cost, product Status, and admin-only Actions columns. Right-align both prices.
3. Keep Admin Add/Edit/Activate/Deactivate actions unchanged and keep all product mutation actions hidden for Storekeepers.
4. Preserve category, low-stock, active-status, search, and out-of-stock URL filter behavior; preserve pagination and unrelated query parameters.
5. Update the product-list tests for the revised columns and add a focused test that verifies all essential fields remain together when the product name is long.
6. Do not modify `DataTable`, API hooks, API types, backend code, design tokens, or other page components unless a directly caused defect makes that unavoidable; stop and flag any such need.

## Applicable business rules

- The backend is authoritative for stock quantity and stock-status classification.
- Storekeepers are read-only on categories, products, and suppliers.
- Do not add product variants, stock workflows, stock-history features, product/user change history, sales, revenue, or profit.
- Do not add, rename, or drop database objects or API fields.

## Security and permissions

- The page uses existing authenticated product reads for Admin and Storekeeper roles.
- Product creation and mutation actions remain Admin-only in the UI; backend permissions remain authoritative.
- Storekeepers must see none of the Add, Edit, Activate, or Deactivate controls.
- Do not expose credentials, tokens, or new API data.

## Acceptance criteria

- Product identity, SKU, current on-hand quantity, and API-provided stock status are grouped in the first Product cell and visible without horizontal scrolling.
- Category, selling price, unit cost, active/inactive status, and permitted actions remain present as secondary data.
- Stock status remains independent of product active status and is rendered through the existing badge mapping.
- Existing search, filters, URL state, pagination, default ordering, query states, product navigation, and role behavior remain unchanged.
- No page-level overflow at the specified widths; horizontal scrolling is confined to the existing table viewport.
- Focused tests, frontend typecheck/lint/build, backend `check`, and `git diff --check` pass. Report exact commands and outputs; do not claim unrun checks passed.

## Checks to run

From `frontend`:

- `npm run test -- --run src/features/products/pages/ProductsListPage.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

From `backend`:

- `python manage.py check`

From the repository root:

- `git diff --check`

## Manual test steps

1. Log in as Admin and open Products. Confirm the Product cell keeps name, SKU, on-hand quantity, and stock badge together; confirm secondary columns and the existing Add/Edit/Activate/Deactivate actions.
2. Log in as Storekeeper and open Products. Confirm the same permitted read-only product information and no Add/Edit/Activate/Deactivate actions.
3. Review at 320px, 375px, 768px, 1024px, and 1440px. At mobile widths, verify the key inventory fields remain visible before horizontal scrolling and only secondary table content needs horizontal scrolling.
4. Test a long product name and a product without an image; verify the stock details and accessible placeholder remain available.
5. Search, filter by Category, Stock, and Status, remove an active out-of-stock filter if present, and paginate. Confirm URLs and results behave as before.
6. Watch the Django and frontend terminals for errors.
