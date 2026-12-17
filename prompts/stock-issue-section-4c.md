# SHARK Frontend Section 4C: Stock Issue Page

## Goal

Add the stock issue form at `/stock/issue`:

- Use `LineItemsEditor` and `ProductPicker`.
- Show each selected product's current `quantity_on_hand` next to its quantity
  field.
- Require a reason with exactly these choices: `SALE`, `DAMAGED_LOST`,
  `RETURN_TO_SUPPLIER`, and `INTERNAL_USE`.
- Generate one `request_key` for the form with `useRequestKey`.
- Reuse the key after a failed retry and regenerate it only after success.
- Disable submit while the mutation or form submission is pending.
- Map `insufficient_stock` to the right product line and show the error beside
  or below that line.
- Add the route and sidebar navigation for both admin and storekeeper roles.
- Add focused form tests for validation, request-key retry behavior, and
  backend error mapping.

Stop after Section 4C. Do not implement adjustment UI, stock history, serial
tracking, sales recording, or backend changes.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
  - Section 6: frontend architecture, routes, layouts, reusable components,
    and forms and validation
  - Section 3: BR-08 duplicate prevention
  - Section 5: issue endpoint and role matrix
  - Section 10: FR-12 issue stock
- Existing frontend implementation:
  - `frontend/src/features/stock/api.ts`
  - `frontend/src/features/stock/hooks.ts`
  - `frontend/src/features/stock/types.ts`
  - `frontend/src/features/stock/useRequestKey.ts`
  - `frontend/src/features/stock/errorMapper.ts`
  - `frontend/src/features/products/hooks.ts`
  - `frontend/src/components/LineItemsEditor.tsx`
  - `frontend/src/components/ProductPicker.tsx`
- Existing route, layout, form, and test patterns
- Skills:
  - `using-superpowers`
  - `brainstorming`
  - `frontend-ui-engineering`

## Existing Code Inspected

- `POST /api/v1/stock/issues/` is already implemented in the stock API
  infrastructure.
- `useIssueStock()` already returns a TanStack mutation and invalidates product,
  stock, and dashboard queries after success.
- `useRequestKey()` already generates a UUID once, preserves it on failure,
  and regenerates it only through the explicit regeneration callback.
- `mapStockError()` already supports field details and `insufficient_stock`
  product-name mapping.
- `LineItemsEditor` currently supports product, quantity, and optional unit
  cost rows. It does not display quantity-on-hand or a per-line quantity error.
- `ProductPicker` provides searchable product selection.
- `useProductSearch(search)` provides live product data.
- `AppLayout` has one navigation list shared by desktop and mobile.
- `/stock/issue` is not currently routed.
- Receipt UI demonstrates the existing Zod + React Hook Form + Sonner pattern.

## Decisions and Assumptions

- Add `frontend/src/features/stock/schemas.ts`.
- Add `frontend/src/features/stock/pages/IssueStockPage.tsx`.
- Add `frontend/src/features/stock/pages/IssueStockPage.test.tsx`.
- A form value stores `product: Product | null` and `quantity: number` in the
  existing `LineItemValue` shape.
- Reason is a string form value and is validated as a four-value enum.
- Duplicate product lines are invalid.
- At least one line is required.
- Each line requires a selected product.
- Quantity must be a positive integer.
- Frontend validation provides immediate feedback only. The backend remains
  the authority for available stock and permissions.
- The ProductPicker search is page-level state or local state in the issue page.
- The stock issue form is allowed for both active roles. It must not use
  `AdminRoute`.
- The sidebar link is shown for both roles.
- No sales recording behavior is introduced. `SALE` is only a reason code sent
  to the stock issue API.

## Files Likely to Change

- `frontend/src/features/stock/schemas.ts`
- `frontend/src/features/stock/pages/IssueStockPage.tsx`
- `frontend/src/features/stock/pages/IssueStockPage.test.tsx`
- `frontend/src/app/router.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/components/LineItemsEditor.tsx`, only if it needs a backward-
  compatible on-hand display and line error extension
- `frontend/src/components/LineItemsEditor.test.tsx`, only if shared component
  behavior changes

No backend, model, migration, OpenAPI, serial, adjustment, history, or sales
files.

## Implementation Requirements

### Page and Route

1. Create an issue stock page at `/stock/issue`.
2. Add the page to the authenticated route tree under `ProtectedRoute`.
3. Do not wrap the route in `AdminRoute`.
4. Add `Issue stock` to the shared sidebar navigation for both roles.
5. Use the existing app shell, page title, typography, spacing, border, and
   button styles.

### Form

6. Build the form with React Hook Form and Zod.
7. Add a labeled reason select with a placeholder and:
   `SALE`, `DAMAGED_LOST`, `RETURN_TO_SUPPLIER`, `INTERNAL_USE`.
8. Render `LineItemsEditor` with product search and the product list returned
   by `useProductSearch(search)`.
9. Show one of the product's current on-hand quantities next to the quantity
   field for every selected product. The text should be clear, for example
   `On hand: 8`.
10. Require at least one line.
11. Reject duplicate products.
12. Reject missing products.
13. Reject zero, negative, fractional, or otherwise invalid quantities.
14. Use `useRequestKey()` once for the mounted form.
15. Submit:
   `{ request_key, reason_code, lines: [{ product: id, quantity }] }`.
16. Preserve the existing key after mutation failure.
17. Call `regenerateRequestKey()` exactly once after mutation success.
18. Disable submit while `useIssueStock().isPending` or an internal submission
   guard is true.
19. On success, show a Sonner success toast and leave the form usable with a
   fresh request key. Do not navigate unless the existing project pattern
   requires it.
20. On failure, show the mapped field error or unmapped toast.

### LineItemsEditor

21. Reuse `LineItemsEditor`; do not build a second stock line editor.
22. If shared props are needed, add optional backward-compatible props such as
   `showOnHand` and per-line errors. Defaults must preserve PO form behavior.
23. If on-hand text is added to `LineItemsEditor`, use the selected product's
   `quantity_on_hand` from the existing `Product` type.
24. Map `insufficient_stock` to the right line. The right-side value is the
   line containing `details.product_id`; its quantity or product area must show
   the backend message clearly.
25. Keep field-level Zod errors near the affected field or line.

### Error Mapping

26. Convert `ApiError` with `mapStockError()` or its existing exported utility.
27. For `insufficient_stock`, resolve the product name and set the field error
   on the matching line. Include available and requested quantities.
28. For ordinary detail keys, preserve the existing mapper behavior.
29. For unmapped errors, show one Sonner toast with `unmappedMessage` or the
   backend message.
30. Do not show duplicate field and toast errors for a mapped stock shortage.

## Visual Interpretation

- Follow the existing slate/white app shell: compact sidebar, white content
  surface, restrained borders, and 16px page spacing on mobile / 24px on wider
  screens.
- Use one clear page title: `Issue stock`.
- Place the reason field above the line editor.
- Keep each line readable at tablet width.
- Put on-hand and quantity in the same visual row or directly adjacent, never
  detached at the top or bottom of the card.
- Show insufficient stock as a concise red text state beside or below the
  affected quantity field.
- At mobile width, stack product, quantity/on-hand, and remove controls.
- Preserve keyboard labels and accessible roles for the select, combobox,
  quantity input, add item button, remove button, and submit button.

## Business and Security Requirements

- Issue is permitted to both admin and storekeeper roles by the backend.
- The frontend must not duplicate stock availability decisions beyond
  displaying and validating the positive quantity.
- No negative stock: this is enforced by the backend.
- A successful stock mutation invalidates product, stock, and dashboard data
  through the existing mutation hook.
- The request key is a form-local duplicate-prevention key, not a persisted
  value.
- Use only the authenticated API client through `useIssueStock()`.
- Never rely on UI role checks to enforce API authorization.
- Do not implement serial selection.

## Acceptance Criteria

- `/stock/issue` renders under authenticated admin and storekeeper sessions.
- The Issue stock sidebar link appears for both roles on desktop and mobile.
- The route is not admin-only.
- The reason select is mandatory and accepts only the four approved values.
- At least one valid product line is required.
- Duplicate product lines are rejected.
- Zero and fractional quantities are rejected.
- A selected product's `quantity_on_hand` appears adjacent to its quantity
  control.
- The submit button is disabled while the mutation is pending.
- A failed mutation keeps the same request key for retry.
- A successful mutation regenerates the request key.
- Repeated requests with the same key continue to rely on backend idempotency.
- `insufficient_stock` identifies the matching product and available/requested
  quantities on the right line.
- Unmapped backend errors produce one toast.
- No backend or adjustment/history/sales code changes occur.

## Tests

Add focused `IssueStockPage.test.tsx` coverage for:

1. Missing reason validation.
2. Missing product and invalid/zero quantity validation.
3. Duplicate product or at least-one-line validation.
4. Request-key reuse after mutation retry: submit twice with the mocked
   mutation and verify both calls receive the same key.
5. Request-key regeneration after success.
6. `insufficient_stock` mapping: verify the matching line displays the product
   name, available quantity, and requested quantity.
7. Unmapped error mapping: verify one toast and no duplicate field error.
8. Submit disabled while pending.

Preserve and run existing `LineItemsEditor`, `ProductPicker`, and stock
infrastructure tests that are relevant.

## Checks

From `frontend/`:

1. `npm run typecheck`
2. `npm run lint`
3. `npm test -- --run features/stock`
4. `npm run build`

If a backend process is started for manual verification, run
`python manage.py check` in `backend/` before reporting readiness.

## Exact Manual Test Steps

For both roles:

1. Log in as admin, open `/stock/issue`, and confirm the page is visible.
2. Log in as storekeeper and open `/stock/issue` directly.
3. Confirm `Issue stock` appears in the desktop and mobile sidebar.
4. Submit with no reason and no lines; confirm validation messages.
5. Add a product and confirm `On hand: <quantity>` appears next to quantity.
6. Enter an invalid quantity and confirm the quantity validation.
7. Choose a valid reason and quantity, submit once, then retry a failed
   submission. Confirm the network body uses the same `request_key`.
8. After success, confirm a success toast, disabled-submit behavior ends, and
   a later submit uses a new `request_key`.
9. Submit more units than are on hand. Confirm `insufficient_stock` appears on
   the matching product line and no general duplicate error is shown.

Watch the Django terminal and frontend dev terminal for errors. If stored data
is changed during manual testing, verify the stock document and ledger rows in
SQL Developer.
