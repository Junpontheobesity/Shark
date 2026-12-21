# Phase 7A - Reports

## Goal

Improve the presentation and test coverage of the existing Reports page without changing report APIs, calculations, permissions, or data contracts.

## Skills and design docs read

- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `emil-design-eng` design-engineering guidance

## Existing code inspected

- `frontend/src/features/reports/pages/ReportsPage.tsx`
- `frontend/src/features/reports/pages/ReportsPage.test.tsx`
- `frontend/src/features/reports/api.ts`
- `frontend/src/features/reports/hooks.ts`
- `frontend/src/features/reports/types.ts`
- `frontend/src/components/DataTable.tsx`
- `backend/apps/reports/views.py`
- `backend/apps/reports/services.py`
- `backend/apps/reports/tests/test_api.py`

## Decisions and assumptions

- Use one USD currency formatter for Unit cost and Stock value.
- Use existing server-returned values; do not calculate stock or low-stock quantities in the frontend.
- Keep separate stock-on-hand and low-stock pagination, category filtering, and independent query loading/error states.
- Combine SKU and product name into one primary report cell only when it improves the existing table hierarchy.
- Keep the existing DataTable component unchanged unless a concrete limitation blocks the approved presentation.
- Preserve URL parameters and independent `stock_page` and `low_stock_page` values.

## Files likely to change

- `frontend/src/features/reports/pages/ReportsPage.tsx`
- `frontend/src/features/reports/pages/ReportsPage.test.tsx`
- `docs/IMPLEMENTATION-PROGRESS.md`

## Implementation requirements

- Format unit cost and stock value as USD with exactly two decimal places and thousands separators.
- Make report table primary fields visually dominant:
  - stock-on-hand: Product/SKU first, on hand prominent, category and reorder secondary
  - low-stock: Product/SKU first, on hand, reorder level, shortfall, and on order readable and right-aligned
- Reuse existing semantic theme tokens, `DataTable`, and table pagination behavior.
- Preserve the existing category select and all URL query parameters.
- Reset `stock_page` and `low_stock_page` to `1` only when the category changes.
- Preserve independent next/previous pagination for both reports.
- Preserve loading, empty, error, and retry behavior.
- Keep the page usable at mobile widths by retaining horizontal table overflow and avoiding fixed-width layouts.
- Do not add charts or report exports.

## Business rules that apply

- Stock-on-hand and low-stock rows come only from the existing report APIs.
- Low-stock and stock value calculations remain backend-authoritative.
- The reports route remains available to both Admin and Storekeeper roles.
- No report row is editable or deletable.

## Security requirements

- Preserve `GET /api/v1/reports/stock-on-hand` and `GET /api/v1/reports/low-stock`.
- Preserve authenticated active-user access for both roles.
- Do not add frontend authorization or API behavior decisions.
- No backend or permission changes.

## Acceptance criteria

- Unit cost and stock value render in clear USD format.
- The primary SKU/product and inventory quantity fields read first in both tables.
- Category filtering updates both report queries and resets both report pages.
- Changing a category preserves unrelated URL parameters.
- Stock and low-stock pagination remain independent.
- Loading, empty, error, and retry states remain visible and usable.
- Mobile presentation has no fixed-width overflow outside the existing table viewport.
- Admin and Storekeeper routes continue to work with the existing route setup.
- No dependency, API, backend, database, or calculation changes.

## Checks to run

From `frontend/`:

```powershell
npm test -- --run src/features/reports/pages/ReportsPage.test.tsx
npm run typecheck
npm run lint
npm run build
```

From `backend/`:

```powershell
python manage.py check
python manage.py test apps.reports
```

From the repository root:

```powershell
git diff --check
```

## Exact manual test steps

1. Start the Django and frontend development servers.
2. Log in as Admin and open `/reports`.
3. Confirm both report tables, category filter, loading/empty/error behavior, and independent pagination.
4. Select a category and confirm both report tables reset to page 1.
5. Use one report's Next page control and confirm the other report's page is unchanged.
6. Repeat the route and read-only report review as Storekeeper.
7. At 320px, 375px, 768px, 1024px, and 1440px, confirm no page-level horizontal overflow and that tables remain usable through horizontal overflow.
