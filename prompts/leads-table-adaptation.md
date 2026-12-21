# LeadsTable Pattern Adaptation

## Goal

Adapt useful interaction patterns from the pasted LeadsTable component into SHARK's existing shared `DataTable` and expose selection on the Products list, without introducing CRM/lead concepts or fake lead actions.

Use the existing shadcn/Radix table primitives and Tailwind theme. The Products list should show selected-product count and a Clear selection control only. Selection is informational UI; do not introduce product bulk mutations.

Do not copy the LeadsTable as a standalone component or add a Leads page.

## Skills and design docs read

- `ui-ux-pro-max` skill: focused `ux` searches for bulk actions and table overflow, plus `shadcn` table guidance
- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- Existing Phase 2A DataTable prompt

## Existing code inspected

- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/DataTable.test.tsx`
- `frontend/src/components/ui/table.tsx`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/dashboard/components/DashboardTables.tsx`
- `frontend/src/features/stock/pages/StockHistoryPage.tsx`
- `frontend/src/app/providers.tsx`
- `frontend/src/index.css`
- `frontend/package.json`

## Component investigation

The pasted component provides:

- row and select-all checkboxes
- indeterminate select-all state
- date sorting
- source/status/probability pills
- sparklines
- row hover actions
- a fixed bottom multi-selection action bar

It does not fit SHARK as pasted:

- it depends on `next-themes` and `framer-motion`, which are not configured in this project
- it is the only theme hook assumption and is unnecessary because SHARK has semantic theme tokens
- its 7-column CSS grid is not semantic HTML and cannot be used as an accessible table
- it uses a fixed desktop layout and has no safe narrow-screen card treatment
- its default leads and CRM fields are unrelated to inventory
- its export, delete, engage, and group actions are console-only demos
- its row action appears on hover only, excluding keyboard and touch users

SHARK already uses:

- semantic shadcn table markup
- Lucide icons
- `motion/react` for supported application motion
- a shared controlled `DataTable`
- semantic Tailwind theme tokens
- TanStack Query and route/query-state-driven data

## Approach considered

Recommended: add a small optional selection API to the existing shared `DataTable`, and expose it on the Products list with a selection count and clear action. This gives users a real selection interaction to test without inventing a bulk operation.

Alternatives:

- Copy the component into `src/components/ui/leads-data-table.tsx`: rejected because it adds fake CRM data, unsafe demo actions, incompatible dependencies, and a non-semantic grid.
- Adapt the entire visual pattern into Stock History: rejected because Ledger/Documents needs server-side paging and filtering and has no safe bulk ledger mutations; posted stock documents and transactions must remain immutable.
- Adapt the visual pattern onto Products with a selection-only summary and clear control: chosen after the user requested a screen to test selection. This is intentionally not a bulk action.

## Decisions and assumptions

- There is no sales, lead, CRM, or delete-leads feature in SHARK.
- Do not add fake data, mock callbacks, CSV export, delete, engage, or create-group actions.
- No sales or stock business rules may move to the frontend.
- The shared component remains generic and controlled; it must not fetch inventory data or decide quantities.
- Products selection is available to both roles and does not change read/write permissions.
- Selected IDs are retained by the Products page while it remains mounted; select-all applies to the currently loaded rows, while the summary reports the current selected total.
- The only action in the selection summary is Clear selection.
- Existing sorting, paging, loading, empty, error, and retry behavior remains intact.
- Use existing semantic theme colors and motion rules. Do not install `next-themes` or `framer-motion`.
- No new dependencies are required.
- Responsive behavior uses semantic table markup with horizontal scroll or a page-specific compact layout, not a forced 7-column grid.

## Files likely to change

- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/DataTable.test.tsx`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- `docs/IMPLEMENTATION-PROGRESS.md`, only after implementation has been approved and reviewed

## Implementation requirements

### Shared DataTable selection

- Add optional generic selection props such as `selectedRowIds`, `onSelectedRowIdsChange`, and `isRowSelectable`, with only the minimum API needed.
- Add a checkbox column when selection is enabled.
- Set `aria-label` for the select-all and row checkboxes.
- Support checked, unchecked, and indeterminate select-all states.
- Selection must operate only within the current loaded page unless the API explicitly supports cross-page selection.
- Preserve server paging and sorting.
- Do not let a row become selectable when it is loading or in an error/empty state.
- Keep numeric alignment, sticky desktop headers, 70vh desktop scroll, and current pagination behavior.

### Products selection summary

- Render a compact, responsive summary in normal document flow when one or more Products are selected.
- Display the number of selected products with correct singular/plural copy and `aria-live="polite"`.
- Provide one clearly named Clear selection button.
- Do not add bulk deactivate/reactivate, delete, export, or any other mutation.

### Responsive behavior

- Preserve semantic `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<th>`, and `<td>` markup.
- Keep existing table-level horizontal overflow.
- Do not hide essential columns merely to create a card layout.
- Page-specific mobile priority remains owned by the page, not by the generic DataTable.
- Controls must remain at least 44px high on touch-sized layouts.

### Interaction and accessibility

- Selection and sort controls expose correct checked, indeterminate, and `aria-sort` states.
- Row hover styles must not be the only affordance for actions.
- Keyboard focus must remain visible and never be obscured by sticky headers or fixed surfaces.
- Drag-only, hover-only, and animation-only behaviors are prohibited.
- Respects `prefers-reduced-motion`.
- Use `aria-hidden="true"` for decorative icons; name icon controls where needed.
- Confirm destructive operations before mutation.

## Business rules

- Stock and quantity values remain server-calculated.
- Posted stock documents and stock transactions remain immutable.
- No sales, lead, customer, revenue, or profit behavior.
- Storekeepers remain read-only on catalog mutations.
- Admin-only mutations remain backend-authorized and UI guards are cosmetic only.
- No API contracts or stock calculations change.

## Security requirements

- No role bypass or hidden bulk permissions.
- Existing backend authorization remains the source of truth.
- No credentials or tokens in test fixtures or logs.
- Selection must never imply authorization for a server action.
- Failed mutations must not be presented as success.

## Acceptance criteria

- No Leads, CRM, fake CSV export, fake delete, fake engage, or fake group behavior exists.
- Existing DataTable tests continue to pass.
- Selection works with visible checkboxes and correct accessible names.
- Select-all supports checked, unchecked, and indeterminate states.
- Products shows selection count and Clear selection; this works for Admin and Storekeeper without adding mutations.
- Existing server paging, sorting, loading, empty, error, and retry behavior remains unchanged.
- No bulk mutation appears in the selection summary.
- The table remains usable at 320px, 375px, 768px, 1024px, and 1440px.
- No page-level horizontal overflow is introduced.
- No new dependencies are added.
- Existing role restrictions remain unchanged.

## Checks to run

From `frontend/`:

- `npm test -- --run src/components/DataTable.test.tsx src/components/ui/table.test.tsx`
- Existing focused product/page tests if Products is changed
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Backend:

- `python manage.py check` only if a backend mutation or permission surface is changed; otherwise not applicable

If a real bulk backend action is required, it must be specified and approved separately; this prompt does not authorize backend changes.

## Exact manual test steps

1. Start the Django and frontend dev servers.
2. Log in as Admin and open Products.
3. Select one product and verify the row checkbox and “1 product selected” summary.
4. Select another product and verify the count updates with plural copy.
5. Use select-all and verify checked, unchecked, and indeterminate states; confirm no bulk mutations are offered.
6. Click Clear selection and verify all visible checkboxes clear and the summary disappears.
7. Repeat selection as Storekeeper and confirm selecting rows does not expose Admin actions or mutations.
8. Use keyboard-only navigation and verify visible focus and descriptive checkbox labels.
9. Resize to 320px, 375px, 768px, 1024px, and 1440px; verify the summary and table remain usable without page-level horizontal overflow.
10. Watch both terminals for errors.
