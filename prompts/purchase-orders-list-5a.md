# Phase 5A — Purchase Order List Implementation Prompt

## Goal

Complete the frontend-only Phase 5A purchase-order list checkpoint with a small theme-consistency pass and regression tests for existing URL-driven filters and server-side pagination.

## Skills and design documents read

- `emil-design-eng` — retain restrained, consistent interface styling; no unnecessary motion or redesign.
- `docs/superpowers/specs/2026-12-20-purchase-orders-5a-design.md`
- `docs/superpowers/plans/2026-12-20-purchase-orders-5a.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` — approved Phase 5A scope and API limitation.
- `docs/IMPLEMENTATION-PROGRESS.md` — Phase 5A review gate/status.
- `docs/api/openapi.yml` — existing purchase-order list contract and authenticated access.
- `AGENTS.md` — architecture, business rules, security, and check requirements.

## Existing code inspected

- `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.test.tsx`
- `frontend/src/features/categories/pages/CategoriesPage.tsx` — existing primary action convention.
- `frontend/src/components/ui/button.tsx` — semantic theme tokens and dimensions.
- `frontend/src/components/DataTable.tsx` — existing server-pagination controls.
- `frontend/src/features/purchase-orders/types.ts`
- `frontend/src/features/purchase-orders/api.ts`

## Decisions and assumptions

- Keep the work frontend-only and preserve the existing purchase-order list API.
- Continue displaying the numeric supplier ID returned by the API; do not resolve names from other data sources.
- Do not calculate outstanding quantity or value in the frontend.
- Keep PO number, supplier ID, status, order date, expected date, and line count as the table columns.
- Keep `page_size` at 20 and preserve current filter/query mappings.
- Preserve `New purchase order` as a link to `/purchase-orders/new`, visible only to Admin.
- Existing URL filter and pagination behavior is already present; the tests pin it without changing business behavior.

## Files likely to change

- `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.test.tsx`

Do not modify backend files, API schemas, database docs, dependencies, routes, or unrelated progress entries.

## Implementation requirements

### Behavior and data

- Preserve the existing status filter and numeric supplier-ID filter.
- Preserve URL-to-hook mapping for `status`, `supplier`, `page`, and `page_size: 20`.
- Changing either filter must preserve the other filter and unrelated URL parameters, and remove `page` so the result returns to the first page.
- Server paging must preserve active filters and unrelated query parameters while changing only `page`.
- Keep existing PO detail links and all current table columns.
- Keep the list read-only; do not add lifecycle actions or local business calculations.

### Visual interpretation

- Keep the current compact list layout, heading, filter placement, and table unchanged.
- Style the existing create link with the established semantic primary theme tokens instead of slate colors. Keep its current route, accessible label, approximately 44px height, and existing spacing.
- Change filter label text from hard-coded slate to the existing semantic secondary text token.
- Preserve the existing heading typography (`text-2xl font-semibold`), control sizes, table design, and status-badge styling.
- Do not introduce animation, new components, extra columns, cards, or a new visual hierarchy.
- At desktop and narrow mobile widths, preserve current responsive wrapping and horizontal-table behavior; introduce no new overflow.
- Match existing shared theme conventions rather than introducing raw palette values; pixel-level changes are limited to the create-link and filter-label colors.

### Business and security requirements

- Purchase-order operations are Admin-only under the approved business rules. This checkpoint only exposes the existing Admin-only creation navigation; it adds no purchase-order operation.
- Both authenticated Admin and Storekeeper users may read the list according to the existing API contract.
- Backend authorization remains authoritative; conditional UI visibility is not an authorization boundary.
- Do not add or infer sales, stock, receiving, cancellation, or adjustment behavior.

## Acceptance criteria

- Admin sees `New purchase order`, which navigates to `/purchase-orders/new`; Storekeeper does not see it.
- The create link and filter labels use existing semantic theme tokens.
- The list fields, supplier-ID presentation, status options, filter controls, page size, and server pagination remain unchanged.
- Tests cover query-hook parameter mapping and filter/paging preservation of other URL parameters.
- No unsupported supplier-name or outstanding quantity/value field is introduced.
- No API, backend, database, dependency, or business-rule changes are made.

## Checks to run

From `frontend`:

```powershell
npm test -- --run src/features/purchase-orders/pages/PurchaseOrdersListPage.test.tsx
npm run typecheck
npm run lint
npm run build
```

From `backend`:

```powershell
python manage.py check
```

From the repository root:

```powershell
git diff --check
```

Report exact outcomes and distinguish any pre-existing lint warnings from newly introduced issues.

## Manual test steps

1. Start the Django server and frontend dev server; monitor both terminals for errors.
2. Log in as Admin and open the Purchase orders page.
3. Confirm the themed **New purchase order** link is visible and opens the existing creation route.
4. Choose a status and enter a supplier ID. Confirm the table reflects the server response and both filters are preserved when moving to the next page.
5. Change either filter while on a later page. Confirm the page parameter is cleared and the other filter remains.
6. Log in as Storekeeper and open Purchase orders. Confirm the list remains readable and **New purchase order** is absent.
7. Check desktop and narrow mobile widths (including 320px and 375px); confirm the page has no new overflow and the table retains its existing responsive behavior.
8. Do not mark Phase 5A complete until implementation checks, review, and explicit user approval are complete.
