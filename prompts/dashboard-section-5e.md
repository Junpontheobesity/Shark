# Dashboard Section 5E: Frontend Dashboard Skeleton

## Goal

Replace the placeholder dashboard page with the approved Section 5E frontend skeleton:

- top alert strip
- four KPI cards
- 7 / 30 / 90 day range selector
- role-aware quick actions
- independent dashboard widget loading and error states

Do not add charts or lists in this section.

## Skills and design docs read

- `AGENTS.md`
- `docs/DESIGN.md`
  - Section 5: frontend architecture and dashboard query rules
  - Section 7: dashboard layout, KPI definitions, alerts, quick actions, and range behavior
  - Section 8: role and permission behavior
- `prompts/reports-section-5c-dashboard-widgets.md`
- `prompts/reports-section-5d.md`

## Existing code inspected

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/stock/hooks.ts`
- `frontend/src/features/auth/useAuth.ts`
- `frontend/src/features/auth/authContext.ts`
- `frontend/src/app/router.tsx`
- `frontend/src/app/routeGuards.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/lib/authTokens.ts`
- `frontend/src/features/auth/api.ts`
- `frontend/src/components/ui/button.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `backend/apps/reports/views.py`
- `backend/apps/reports/services.py`

## Decisions and assumptions

- Use the existing `GET /api/v1/dashboard/summary?period=<7|30|90>` endpoint.
- The summary response supplies the alert strip and all four KPI cards:
  - stock value
  - low / out of stock
  - open purchase orders
  - losses for the selected period
- A single TanStack Query summary hook is appropriate for this section because the backend exposes summary as one endpoint. Alert and KPI presentations share that query and therefore share loading and error states while remaining visually independent components.
- The range selector updates local dashboard state and refetches summary with the selected period. Its default is `30`.
- No chart or list endpoint is called in Section 5E.
- Alert counts:
  - out of stock links to `/products?low_stock=true`
  - overdue purchase orders links to `/purchase-orders`
- The route behavior already exists or is expected:
  - receive stock: `/purchase-orders`
  - issue stock: `/stock/issue`
  - new purchase order: `/purchase-orders/new`
  - add product: `/products/new`
- No stock adjustment page or route exists yet. Render an admin-only Adjust Stock quick action as disabled until that route is implemented.
- Role values from `useAuth()` are normalized to `admin` or `storekeeper`.
- Use `$` as the placeholder currency because the approved design leaves currency open and uses a placeholder symbol.

## Files likely to change

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/api.ts` (new)
- `frontend/src/features/dashboard/hooks.ts` (new)
- `frontend/src/features/dashboard/types.ts` (new)
- `frontend/src/features/dashboard/components/KpiCard.tsx` (new)
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx` (new)
- `frontend/src/app/router.test.tsx` (possibly update only if route behavior is affected)

No backend changes, models, migrations, or API response shape changes are expected.

## Implementation requirements

### Dashboard page structure

From top to bottom:

1. Page heading `Dashboard`
2. Alert strip
3. Four KPI cards
4. 7 / 30 / 90 range selector
5. Quick actions

The range selector belongs near the KPI/loss section and is clearly associated with the period value in the losses KPI.

### Alert strip

- Show when either count is greater than zero.
- Render out-of-stock count and overdue purchase-order count as separate linked items.
- Out-of-stock link must use `/products?low_stock=true`.
- Overdue purchase-order link must use `/purchase-orders`.
- For zero counts, do not render a warning alert or misleading button.
- When summary is loading, show a compact neutral loading state.
- When summary fails, show a compact error state and a retry action.
- Use accessible link text that includes the count, for example `3 out-of-stock products`.

### KPI cards

Create a reusable `KpiCard` component. It should accept at least:

- title
- value
- optional sub-value or sub-line
- optional loading state
- optional error state
- optional period label

Required cards:

1. **Stock Value**
   - primary: summary `stock_value.cost`
   - sub-line: `Retail value: <summary.stock_value.retail>`
2. **Low / Out of Stock**
   - primary: low-stock count
   - sub-line: `<out count> out of stock`
3. **Open Purchase Orders**
   - primary: open PO count
   - sub-line: `<outstanding value> outstanding`
4. **Losses**
   - primary: losses `amount`
   - sub-line: selected range, for example `Last 30 days`

Cards are responsive:

- 1 column on narrow screens
- 2 columns at `sm`
- 4 columns at `lg`

### Range selector

- Render buttons or segmented controls labeled `7 days`, `30 days`, `90 days`.
- `30` is the initial selection.
- The selected button must be visually distinct and expose `aria-pressed`.
- Selecting a range calls summary for that period.
- Preserve the current period while loading new summary data when TanStack Query supports placeholder data.

### Quick actions

Both roles:

- **Receive stock** -> `/purchase-orders`
- **Issue stock** -> `/stock/issue`

Admin only:

- **New Purchase Order** -> `/purchase-orders/new`
- **Adjust Stock** -> disabled and labeled `Adjust stock` until the implementation route exists
- **Add Product** -> `/products/new`

Storekeepers must not see admin-only actions.

### Loading and error behavior

- Use TanStack Query typed API hooks.
- Summary loading must not blank the page.
- Summary error must not blank quick actions or range controls.
- Provide retry behavior from the summary widget.
- Do not invent or display fallback business numbers as real data.
- Render `—` only for pending/error card values, never fake zeroes.

## API and types

Add a typed dashboard summary response matching the backend:

```ts
interface DashboardSummary {
  period_days: 7 | 30 | 90
  stock_value: { cost: string; retail: string }
  low_stock_count: number
  out_of_stock_count: number
  open_purchase_orders: {
    count: number
    outstanding_value: string
  }
  losses: { amount: string }
  alert_counts: {
    out_of_stock: number
    overdue_purchase_orders: number
  }
}
```

Format money using a shared frontend money formatter with the existing project patterns. Do not truncate or round in the card component.

## Visual interpretation

- Match the existing Tailwind/slate UI in the app shell.
- Use a white alert strip with an amber or red warning treatment only when there is a count.
- KPI cards use a white background, 1px slate border, rounded corners, small title text, and a large numeric/monetary value.
- Keep consistent page spacing: outer page gap 24px; card grid gap 16px; compact alert padding.
- Avoid charts, graphs, tables, recent activity, and any unrequested list content.
- Preserve keyboard focus styles and semantic landmarks.

## Security and role behavior

- Backend permissions remain the authority.
- Both roles may read dashboard summary.
- Frontend hides admin-only quick actions for storekeepers.
- The adjustment quick action is disabled, not an implied backend action.
- Do not store app data in browser storage.

## Business rules

- Low stock and out-of-stock counts come only from the summary API.
- Losses use the selected period.
- No frontend calculation of stock values or quantities.
- No sales or revenue data.

## Acceptance criteria

- `/dashboard` replaces the placeholder with the alert strip, KPI cards, range selector, and quick actions.
- The summary endpoint is requested with period `30` by default.
- Selecting 7, 30, or 90 refetches summary and updates the Losses period label.
- All API money values are displayed consistently.
- Out-of-stock alert links to `/products?low_stock=true`.
- Overdue PO alert links to `/purchase-orders`.
- Both roles see receive and issue actions.
- Storekeepers do not see admin-only actions.
- Admins see all five admin/action entries; Adjust Stock is disabled.
- Summary loading does not blank the page.
- Summary error shows an actionable retry state.
- No charts or lists are rendered.
- The page is responsive and keyboard usable.

## Checks to run

Frontend:

1. `cd frontend`
2. `npm run typecheck`
3. `npm run lint`
4. `npm run test -- --run`
5. `npm run build`

Backend:

- No backend code changes are expected, so no backend checks are required for this section.

## Manual test steps expected after implementation

1. Start the frontend and Django servers.
2. Log in as Admin.
3. Open `/dashboard`.
4. Confirm alert, KPI, range, and quick-action sections appear without charts or lists.
5. Confirm the summary request uses `period=30`.
6. Click `7 days`, `30 days`, and `90 days`; confirm the summary request changes and loading does not remove the page shell.
7. Confirm out-of-stock alert opens `/products?low_stock=true` when its count is visible.
8. Confirm overdue PO alert opens `/purchase-orders`.
9. Confirm Receive, Issue, New PO, Adjust Stock, and Add Product are visible to Admin.
10. Confirm Adjust Stock is disabled.
11. Log out and log in as Storekeeper.
12. Confirm Receive and Issue are visible and no admin-only actions are visible.
13. Confirm summary failure displays an error and retry control; confirm quick actions and range remain visible.
14. Confirm the layout at mobile and desktop widths.
