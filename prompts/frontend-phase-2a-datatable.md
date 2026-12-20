# Phase 2A — DataTable Foundation

## Goal

Complete only the shared DataTable foundation checkpoint from `docs/FRONTEND-IMPLEMENTATION-PLAN.md`: improve header and row sizing, desktop sticky headers, numeric alignment, pagination/result-count presentation, and reliable loading/empty/error states while preserving current behavior.

## Skills and design docs read

- Installed skill: `emil-design-eng`
- `AGENTS.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` — Phase 2A and shared table behavior
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/DESIGN.md` — Frontend architecture and reusable components

## Existing code inspected

- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/DataTable.test.tsx`
- `frontend/src/components/ui/table.tsx`
- `frontend/src/components/ui/table.test.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/components/FilterBar.tsx`
- Existing DataTable consumers: product list/detail, purchase-order list, reports, stock history, stock-document detail
- Existing dashboard table usage of the shared table primitives

## Decisions and assumptions

- Extend the existing generic, controlled `DataTable`; do not replace it or move data fetching into it.
- Add an explicit per-column alignment option and apply it only to numeric columns already identified in the approved plan. Keep existing columns, cell content, routes, server paging, and query parameters unchanged.
- Keep each page's existing column set and responsive priorities. Do not redesign any feature page or impose a shared mobile layout.
- Improve the result-count text while retaining the existing page indicator and Previous/Next controls.
- Use the existing shadcn table primitives and Tailwind tokens. Add no dependencies and no animation.
- Use exact pixel dimensions for the 40px header and 48px row because the application root font is scaled to 87.5%; rem-based sizing utilities would render smaller than specified.
- The user has approved starting Phase 2A; this prompt does not authorize work beyond that checkpoint.

## Files likely to change

- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/DataTable.test.tsx`
- `frontend/src/components/ui/table.tsx`
- `frontend/src/components/ui/table.test.tsx`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.tsx`
- `frontend/src/features/reports/pages/ReportsPage.tsx`
- `frontend/src/features/stock/pages/StockHistoryPage.tsx`
- `frontend/src/features/products/pages/ProductDetailPage.tsx`
- `frontend/src/features/stock/pages/StockDocumentDetailPage.tsx`
- `docs/IMPLEMENTATION-PROGRESS.md` when work starts and after the checkpoint is completed and approved

## Implementation requirements

- Set table headers to exactly 40px and data rows to at least 48px using pixel-based utilities; the root font is scaled to 87.5%, so rem-based `h-10`/`h-12` utilities would render smaller than specified.
- Make DataTable headers sticky within a desktop table viewport capped at `70vh`; use internal vertical scrolling on desktop while preserving the existing horizontal scrolling on narrow screens.
- Add a typed alignment option to `DataTableColumn<T>`; right-align both headers and cells for numeric values and use tabular figures where appropriate.
- Mark the existing numeric columns for alignment: product selling price, unit cost, and on-hand quantity; PO line count; report quantities, costs, stock value, reorder level, shortfall, and on-order quantity; stock-history and stock-document quantities, balances, and unit costs.
- Present a clear result range and total, including the zero-results case, while preserving the existing page indicator and callbacks.
- Preserve server-side sorting and its `aria-sort` state, page boundary behavior, retry behavior, loading feedback, empty copy, error presentation, and horizontal overflow.
- Keep table-level loading, empty, and error rows stable and accessible. Do not add fallback data or suppress errors.
- Do not change API contracts, data fetching, URL state, role checks, page actions, or backend behavior.

## Business rules and security

- This is a presentation-only checkpoint. No stock quantities or business rules may be calculated in the frontend.
- Existing backend authorization remains authoritative. Do not change authentication, permissions, role-specific actions, or routes.
- No new endpoints, API fields, dependencies, storage, or application data behavior.

## Acceptance criteria

- Headers are 40px and data rows are at least 48px.
- Desktop headers remain visible while scrolling within the bounded table viewport; mobile tables continue to scroll horizontally without a forced column layout.
- Numeric columns expose and use the explicit alignment option consistently; text columns remain left-aligned.
- Result range/total is correct for populated and empty results; page controls and page indicator remain correct.
- Sorting emits the same sort state transitions and retains accessible sort direction.
- Loading, error with retry, and empty states render as distinct, stable table rows.
- Existing page-specific columns, routes, filters, URL parameters, server paging, permissions, and row actions are unchanged.
- No application behavior outside the DataTable foundation changes.

## Checks to run

From `frontend/`:

- `npm test -- --run src/components/DataTable.test.tsx src/components/ui/table.test.tsx`
- Run the existing focused consumer tests for Products, Purchase Orders, Reports, Stock History, Product Detail, and Stock Document Detail.
- `npm run typecheck`
- `npm run lint`
- `npm run build`

## Manual test steps

1. Start the frontend and log in as an admin.
2. Visit Products, Purchase Orders, Reports, Stock History, a Product Detail page, and a Stock Document Detail page.
3. Confirm table headings are 40px, rows are at least 48px, numeric columns align right, and desktop headers stay visible during vertical scrolling.
4. Resize to a narrow viewport and confirm the table scrolls horizontally without forcing the same columns or layout on each page.
5. Use Previous/Next on a paginated list and confirm the existing URL parameters and page data update as before.
6. Confirm the result range and total for populated results and the zero-results state.
7. Exercise loading, empty, error, and retry states where available; verify the error can be retried and is not shown as success.
8. Log in as a storekeeper and confirm shared read-only lists remain accessible and existing role restrictions/actions are unchanged.
9. Watch the frontend terminal for errors.
