# Purchase Orders Section 4B: Receive Page and PO Receipts

## Goal

Implement the purchase-order receive experience from approved frontend Section 6:

- Add `/purchase-orders/:id/receive` for both Admin and Storekeeper roles.
- Show only outstanding PO lines on the receive page.
- Let the user enter one received quantity per line.
- Prevent and explain over-receipt in the client; the backend remains the final authority.
- Submit a receipt through `POST /api/v1/stock/receipts/` using a stable request key.
- Disable submit while the mutation is pending and prevent double-submit behavior.
- Add a Receive link/button to the PO detail page for `ORDERED` and `PARTIALLY_RECEIVED`, visible to both roles.
- Show receipts associated with the PO on the PO detail page.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`.
- Approved design: `docs/DESIGN.md`
  - Section 6: Frontend architecture and route table.
  - Relevant business rules: receiving is PO-based, partial receipts are allowed, over-receipt is blocked, receipts are available to both roles.
- Existing project request-key helper: `frontend/src/features/stock/useRequestKey.ts`.

No repository `.agents/skills/` directory is currently present, so no project-local skill file was available to read.

## Existing Code Inspected

- Frontend routing: `frontend/src/app/router.tsx`.
- Purchase-order detail page: `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.tsx`.
- Purchase-order detail test: `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.test.tsx`.
- Purchase-order API and hooks: `frontend/src/features/purchase-orders/api.ts`, `frontend/src/features/purchase-orders/hooks.ts`.
- Purchase-order types: `frontend/src/features/purchase-orders/types.ts`.
- Stock API, hooks, types, and request-key helper:
  - `frontend/src/features/stock/api.ts`
  - `frontend/src/features/stock/hooks.ts`
  - `frontend/src/features/stock/types.ts`
  - `frontend/src/features/stock/useRequestKey.ts`
- Shared form conventions and existing Vitest tests.
- Backend receipt endpoint and service:
  - `backend/apps/inventory/views.py`
  - `backend/apps/inventory/serializers.py`
  - `backend/apps/inventory/services.py`
- Backend document list endpoint and tests:
  - `backend/apps/inventory/views.py`
  - `backend/apps/inventory/tests/test_api.py`

## Decisions and Assumptions

- The existing receipt API and `useReceiveStock` mutation are retained; this section does not create a second receipt implementation.
- The receive route is protected by authentication but is available to both active roles.
- A receive quantity may be omitted or entered as `0`; no line should be submitted for a line with a quantity of `0`.
- At least one positive quantity is required before submit.
- Outstanding quantity is `quantity_ordered - quantity_received` for each PO line.
- Completed, cancelled, and draft POs cannot be received through the UI.
- For receipts on the detail page, use a PO-specific stock-document query if a complete API filter is added; otherwise filter the returned document page by `po`, while ensuring pagination is not silently incomplete. The preferred implementation is an optional `po` filter on `GET /api/v1/stock/documents/`.
- No serial-number fields are added; serial tracking is deferred.
- No PO remainder cancellation or sales recording is added.

## Files Likely to Change

- `frontend/src/app/router.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.test.tsx`
- New receive page under `frontend/src/features/purchase-orders/pages/`
- New receive-page test under `frontend/src/features/purchase-orders/pages/`
- `frontend/src/features/stock/api.ts`
- `frontend/src/features/stock/types.ts`
- `frontend/src/features/stock/hooks.ts`
- `backend/apps/inventory/views.py` only if a PO filter is implemented
- `backend/apps/inventory/tests/test_api.py` only if a PO filter is implemented

## Implementation Requirements

### Receive Page

- Route: `/purchase-orders/:id/receive`.
- Load the PO with the existing `usePurchaseOrder` hook.
- While loading, show a loading state.
- If loading fails or the PO is missing, show an accessible error state.
- For status `ORDERED` or `PARTIALLY_RECEIVED`, display outstanding PO lines.
- Exclude lines whose outstanding quantity is `0`.
- Show each line's product, ordered quantity, already received quantity, and outstanding quantity.
- Provide a number input for the quantity to receive.
- Add a Zod or React Hook Form schema that validates:
  - quantity is a whole number;
  - quantity is not negative;
  - quantity does not exceed the line's outstanding quantity;
  - at least one positive quantity is submitted;
  - no submitted line is duplicated.
- Prefer Zod cross-field validation for the outstanding quantity, while keeping backend validation authoritative.
- Prevent the browser submit path from issuing a mutation more than once while pending.
- Use `useReceiveStock` and `useRequestKey`.
- Build the request with:
  - `po: po.id`
  - `request_key: requestKey`
  - `lines: [{ po_item: line.id, quantity }]` for positive quantities only
- Reuse the same request key for rerenders and mutation retries; regenerate it only after a successful receipt.
- Navigate to the PO detail page after success and show success feedback.
- Show server or network errors through the existing consistent UI error pattern.

### PO Detail Page

- Show a Receive link for `ORDERED` and `PARTIALLY_RECEIVED` to both roles.
- The Receive link must go to `/purchase-orders/:id/receive`.
- Do not show Receive for `DRAFT`, `RECEIVED`, or `CANCELLED`.
- Keep existing admin-only Mark ordered and Cancel controls unchanged.
- Show a "Receipts" section with associated receipt documents.
- Each receipt should show document number, created date/time, and creator if available.
- Show a loading state and an empty state.
- If receipt-detail data is required to show receipt line quantities, load each associated detail or provide the fields through the existing list/detail API as appropriate. Do not invent unrelated API fields.

### API and Query Integration

- Reuse the existing receipt endpoint: `POST /api/v1/stock/receipts/`.
- Reuse `useReceiveStock`, which invalidates stock and purchase-order queries after success.
- Add only a minimal PO-document filter if needed:
  - `GET /api/v1/stock/documents/?po=<po_id>` for receipt documents
  - Filter to `doc_type=RECEIPT` in the backend or through a typed client if the API contract supports it.
- Do not add update or delete endpoints for stock documents or ledger rows.
- Add typed frontend parameters and tests for any API filter added.

## Business Rules

- Stock in is purchase-order-based.
- Receiving is allowed only for `ORDERED` and `PARTIALLY_RECEIVED`.
- Receiving cannot exceed `quantity_ordered - quantity_received` on a line.
- Receiving updates the PO status from receipt service rules.
- Stock-document and ledger writes remain atomic in the backend.
- Admin and Storekeeper may receive.
- Purchase-order create/edit/status actions remain admin-only.
- Duplicate receipt submissions are protected by the stable request key and backend replay behavior.

## Security and Role Requirements

- Both roles may open `/purchase-orders/:id/receive` and call the receive endpoint.
- Existing JWT authentication remains required.
- Missing or invalid credentials return `401`; wrong-role behavior follows backend permissions.
- The frontend role is not treated as security; the backend permission and service validate the receipt.
- The receive form must not submit a quantity above the outstanding quantity as displayed by the API.

## Visual Interpretation

- Match the existing purchase-order detail and form page styling.
- Use Tailwind, neutral slate borders, a restrained single primary receive action, accessible labels, and an error color for inline validation.
- Layout:
  - Page heading: "Receive purchase order"
  - A PO number/subtitle and status
  - A responsive table or stacked list of outstanding lines
  - Number inputs aligned in a quantity column
  - Primary "Receive stock" submit button
  - Secondary "Back" or "Cancel" navigation
- On mobile, inputs and actions remain usable without horizontal overflow.
- Do not add decorative imagery, charts, or non-requested UI.

## Acceptance Criteria

- [ ] `/purchase-orders/:id/receive` exists and is available to both roles.
- [ ] Outstanding lines are the only receive candidates.
- [ ] A quantity over outstanding is blocked client-side and explained inline.
- [ ] Zero quantities are omitted and at least one positive quantity is required.
- [ ] Submitting sends the PO id, stable request key, and only positive line quantities.
- [ ] Submit is disabled while pending.
- [ ] Rapid repeated submission creates only one mutation call in the UI.
- [ ] Successful receive regenerates the request key for future submissions and refreshes PO/detail data.
- [ ] The PO detail page shows Receive for `ORDERED` and `PARTIALLY_RECEIVED` to both roles.
- [ ] The PO detail page shows associated receipts and an empty state.
- [ ] Existing receive backend behavior and role permissions remain intact.

## Tests

Minimum frontend tests:

- Validation rejects a quantity above outstanding.
- Validation rejects an all-zero or empty receive attempt.
- Validation rejects fractional, negative, or non-numeric quantities.
- Successful submit sends the expected payload.
- Submit is disabled while pending.
- Rapid double-submit invokes the mutation once.
- The request key remains stable across rerenders and a failed submit does not regenerate it.
- Receive button visibility on PO detail for both roles and both open statuses.
- Receive button hidden for non-open statuses.
- Receipts section displays associated receipts and empty state.

Backend tests only if API filtering changes:

- PO filter returns only matching RECEIPT documents.
- PO filter excludes other document types.
- Document list remains authenticated and role-accessible to both roles.

## Checks to Run

Frontend:

- `npm run typecheck`
- `npm run lint`
- `npm run test -- --run`
- `npm run build`

Backend only if changed:

- `python manage.py check`
- `python manage.py makemigrations --check --dry-run`
- `python manage.py test apps.inventory`

## Exact Manual Test Steps After Implementation

1. Start the Django and Vite dev servers.
2. Log in as Admin.
3. Open an `ORDERED` purchase order and confirm Receive is visible.
4. Open Receive and verify outstanding lines only.
5. Enter a quantity above outstanding and confirm inline validation blocks submit.
6. Enter a valid partial receipt and submit.
7. Confirm submit disables while pending and repeated clicks create no second UI submission.
8. Return to the PO detail page and confirm status, received quantities, and new receipt are visible.
9. Log out and repeat Receive as Storekeeper.
10. Confirm Storekeeper receives successfully and does not see admin-only PO mutation controls.
11. Confirm receive validation and backend rejection for over-receipt.
