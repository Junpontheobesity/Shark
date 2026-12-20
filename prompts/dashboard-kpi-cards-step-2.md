# SHARK Dashboard KPI Cards — Step 2 Prompt

## Goal

Implement only the second approved dashboard step: replace the existing four dashboard KPI cards with the specified responsive KPI card row.

Do not start the next dashboard step, add backend changes, add new dashboard endpoints, add revenue/profit figures, or change dashboard operational widgets.

## Skills and design docs read

- `AGENTS.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/DESIGN.md`
- `docs/api/openapi.yml`
- `frontend/package.json`
- `brainstorming`
- `frontend-ui-engineering`
- `test-driven-development`

## Existing code inspected

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx`
- `frontend/src/features/dashboard/components/KpiCard.test.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.tsx`
- `frontend/src/features/dashboard/components/DashboardWidget.test.tsx`
- `frontend/src/features/dashboard/types.ts`
- `frontend/src/features/dashboard/formatters.ts`
- `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/index.css`

## Decisions and assumptions

1. Keep the existing `GET /api/v1/dashboard/summary` endpoint and response shape.
2. The required overdue count already exists as `alert_counts.overdue_purchase_orders`; no backend field is missing.
3. The purchase-order list already supports status, supplier, and page URL parameters, but no open-PO status filter exists. Link the open-PO card to `/purchase-orders` without inventing a status filter.
4. Extend the existing `KpiCard` rather than creating a parallel KPI component.
5. Reuse `DashboardWidget` for its existing loading, empty, error, retry, and empty-state behavior where that component is already used. Do not alter `DashboardWidget` unless a direct regression requires it.
6. The summary query is a single object, so the KPI row has no empty-data state. Loading and error behavior remain represented by `KpiCard`.
7. Use existing project semantic tokens and Lucide icons. Do not add dependencies.
8. Preserve the existing dashboard alert strip and operational widgets; this step changes only the KPI card row.

## Files likely to change

- `frontend/src/features/dashboard/components/KpiCard.tsx`
- `frontend/src/features/dashboard/components/KpiCard.test.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `prompts/dashboard-kpi-cards-step-2.md`

The formatter may be extended only if the existing formatter cannot support whole-dollar formatting cleanly. Do not change global formatting behavior for unrelated dashboard values.

## Implementation requirements

### Card order and content

Render four cards in this exact order:

1. Out of stock
2. Low stock
3. Open purchase orders
4. Inventory value

### Out-of-stock card

- Label: `Out of stock`
- Big number: `summary.data.out_of_stock_count`
- Positive state:
  - red accent
  - strongest card in the row
  - subtext: `needs reorder`
- Zero state:
  - neutral/green treatment
  - subtext: `All stocked`
- Link target: `/products?out_of_stock=true`

### Low-stock card

- Label: `Low stock`
- Big number: `summary.data.low_stock_count`
- Positive state:
  - amber accent
  - subtext: `at or below reorder level`
- Zero state:
  - neutral/green treatment
  - subtext: `All stocked`
- Link target: `/products?low_stock=true`

### Open-purchase-orders card

- Label: `Open purchase orders`
- Big number: `summary.data.open_purchase_orders.count`
- Subtext: `${formatted outstanding value} outstanding`
- When `alert_counts.overdue_purchase_orders > 0`, show a red `N overdue` pill.
- Link target: `/purchase-orders`
- Do not append a status query parameter because the existing list has no open-PO filter.

### Inventory-value card

- Label: `Inventory value`
- Big number: cost stock value with no decimals and thousands separators, for example `$70,318`
- Subtext: `retail $104,209` with no decimals and thousands separators
- No margin or profit figure
- Link target: `/products`

### Shared KpiCard behavior

- Add only the props required for:
  - icon
  - accent/tone
  - whole-card link target
  - optional overdue/status pill
- Keep existing loading and error behavior.
- The entire card is one link, not just an arrow or footer.
- Loading and error cards must not expose a fake link target.
- Keep the big number with `tabular-nums`.
- Add visible hover and keyboard-focus states to the whole card link.
- Preserve a readable, semantic label and number structure.

### Visual interpretation

- Each card has a small icon in a tinted square.
- The icon and visible label carry severity information; do not rely on color alone.
- Out-of-stock is red and visually strongest.
- Low-stock is amber.
- Open POs use neutral styling plus a red overdue pill only when overdue count is present.
- Inventory value is neutral.
- Zero out-of-stock and low-stock cards use neutral/green styling.
- Keep the existing project spacing, radius, border, and typography scale.
- Use the existing semantic `destructive`, `warning`, `success`, and neutral tokens.
- Keep the card row compact and avoid adding decorative gradients, shadows, or generic AI-style treatment.

### Responsive layout

- 4 columns on desktop (`xl` and above)
- 2 columns on tablet (`md` to below `xl`)
- 1 column on small screens
- Keep the existing `gap-3` spacing.

## Business rules

- Frontend displays server-returned counts and values.
- Do not calculate stock quantities or derive business metrics beyond the existing API fields.
- Out-of-stock and low-stock zero states are presentation-only.
- No backend, stock writes, adjustments, reversals, sales, revenue, or profit behavior.
- No change history or unsupported dashboard metrics.

## Security and role behavior

- Dashboard summary remains authenticated and readable by Admin and Storekeeper.
- The KPI row uses the same summary query for both roles.
- Keep backend role enforcement authoritative.
- Card links preserve existing route behavior:
  - product filters are existing product-page query parameters
  - purchase orders remain an authenticated route
  - products remain an authenticated route

## Acceptance criteria

- Four KPI cards render in the exact requested order.
- Out-of-stock and low-stock cards use their exact link targets.
- Open-purchase-orders links to `/purchase-orders` without an invented status filter.
- Inventory value links to `/products`.
- Positive out-of-stock card is red and visually strongest.
- Positive low-stock card is amber.
- Zero out-of-stock and low-stock cards are neutral/green and show `All stocked`.
- Open POs show a red `N overdue` pill only when overdue count is greater than zero.
- Inventory value and retail subtext are formatted with no decimals and thousands separators.
- The whole card is a link and has visible hover/focus states.
- Cards show icon, label, big number, and subtext.
- Loading and error states remain accessible and do not expose fake card links.
- 4/2/1 responsive columns are preserved.
- Existing dashboard alert strip and operational widgets remain unchanged.
- Existing `DashboardWidget` loading, empty, error, and retry behavior remains intact.
- No backend changes or new API fields are introduced.

## Tests

Add focused tests for:

- Exact card order.
- Each card link target.
- Positive and zero out-of-stock/low-stock treatments.
- Overdue pill present and absent.
- Loading state.
- Error state.
- Whole-dollar formatting with thousands separators and no decimals.
- Whole-card link semantics and visible focus/hover classes.

Prefer existing `DashboardPage.test.tsx` for page behavior and `KpiCard.test.tsx` for reusable card behavior.

## Checks to run

From `frontend`:

- `npm run test -- --run src/features/dashboard/components/KpiCard.test.tsx src/features/dashboard/pages/DashboardPage.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Also run:

- `git diff --check`

The Django backend does not change, so no backend check is required for this step.

## Exact manual test steps

1. Start the frontend dev server and watch its terminal for errors.
2. Log in as Admin and open `/dashboard`.
3. Confirm the KPI row has four cards in this order: Out of stock, Low stock, Open purchase orders, Inventory value.
4. Confirm the out-of-stock card is red and visually strongest, and the low-stock card is amber.
5. Confirm the out-of-stock card links to `/products?out_of_stock=true`.
6. Confirm the low-stock card links to `/products?low_stock=true`.
7. Confirm the open-PO card links to `/purchase-orders` and shows the outstanding value.
8. If overdue POs exist, confirm the card shows a red `N overdue` pill; if none exist, confirm no pill appears.
9. Confirm the inventory-value card links to `/products`.
10. Confirm its big number and retail subtext use no decimals and thousands separators.
11. Tab through the four cards and confirm each whole card is keyboard focusable with a visible focus ring.
12. Hover each card and confirm a visible hover state.
13. Resize to desktop, tablet, and small widths; confirm 4, 2, and 1 columns respectively.
14. Log out and log in as Storekeeper; repeat the card/link checks.
15. Confirm the existing dashboard alert strip and operational widgets remain unchanged.
