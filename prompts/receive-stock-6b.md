# Phase 6B — Receive Stock

## Goal

Complete the Receive Stock page so it supports serialized products safely while preserving the existing receipt API, PO line identities, quantity validation, permissions, and backend behavior.

## Skills and design docs read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
- Frontend checkpoint requirements: `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- Checkpoint tracker: `docs/IMPLEMENTATION-PROGRESS.md`
- Relevant repository skills: none were required from `.agents/skills/`

## Existing code inspected

- `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.test.tsx`
- `frontend/src/features/purchase-orders/schemas.ts`
- `frontend/src/features/purchase-orders/types.ts`
- `frontend/src/features/stock/types.ts`, `api.ts`, `hooks.ts`, and `useRequestKey.ts`
- Existing product detail query/API/types and the shared `SerialInput`
- Backend receipt serializer/service and the documented receipt API contract

## Decisions and assumptions

- The user approved the investigation plan and the four added safeguards; this prompt records that authorization to execute.
- Use the existing product-detail endpoint and TanStack Query detail cache keys. Do not change PO responses, receipt routes, backend code, or OpenAPI.
- Continue showing the existing per-line outstanding quantities; do not calculate a PO-wide total.
- Resolve product metadata for each fixed PO line. Loading or failed metadata blocks submission; no fallback treats unavailable metadata as a quantity-only product.
- Reuse `SerialInput`; show it only for products whose loaded `tracks_serial` flag is true.
- Frontend validation is user feedback only. Backend validation remains authoritative.

## Files likely to change

- `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.test.tsx`
- `frontend/src/features/purchase-orders/schemas.ts`
- `frontend/src/features/stock/types.ts`
- `docs/IMPLEMENTATION-PROGRESS.md` (checkpoint tracking only)

The PO `types.ts` is expected to remain unchanged unless implementation demonstrates it is required; the PO response must not be expanded.

## Implementation requirements

- Preserve the current PO status gate (`ORDERED` and `PARTIALLY_RECEIVED` only), fixed PO lines, per-line outstanding quantities, request key, success toast/navigation, and existing query invalidation.
- Use existing product-detail query behavior to show product names and determine serial tracking.
- Prevent submission while any required metadata is loading or has failed; provide visible error/retry feedback.
- For tracked products, collect normalized serials and require exactly one non-empty serial per positive received unit. Include the `serials` array only on serialized receipt lines. Do not add a `serials` property to ordinary product lines.
- Preserve quantity rules: non-negative whole number, not above outstanding, and at least one positive line. Submit only positive lines.
- Keep the request key after failure and regenerate only after successful submission. Use one pending state for all editable controls and the submit button; prevent duplicate submission.
- Do not add dependencies, endpoints, database changes, backend changes, or stock behavior/permission changes.

## Business and security rules

- Receiving is against an `ORDERED` or `PARTIALLY_RECEIVED` PO only; over-receipt remains blocked by the backend.
- Every receipt submits the existing unique `request_key`; failed attempts reuse it and success renews it.
- Serialized receipt lines must name the exact serials; preserve existing normalization and backend uniqueness checks.
- Both Admin and Storekeeper may receive stock, enforced by the existing authenticated-active-user backend permission.
- Do not edit or delete posted documents/ledger rows; no reversal or adjustment workflow is part of this checkpoint.

## Acceptance criteria

- Product names appear where metadata is available.
- Serial input is present only for serialized products, with exact count validation against the received quantity.
- Loading/error metadata prevents receipt submission and never defaults to non-serialized.
- Receipt payload includes serial arrays only for serialized lines and omits zero-quantity lines.
- Existing quantity validation, status restrictions, request-key semantics, pending locking, duplicate-submit protection, success navigation, and query invalidation remain intact.
- No backend/API/OpenAPI/schema/migration changes.
- Preserve unrelated worktree changes and do not mark Phase 6B complete.

## Checks

From `frontend/`:

- `npm test -- --run src/features/purchase-orders/pages/PurchaseOrderReceivePage.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

From `backend/`:

- `python manage.py check`
- `python manage.py test apps.inventory.tests.test_api`

From repository root:

- `git diff --check`

## Manual test steps

1. Log in as Admin and open an `ORDERED` PO containing one serialized and one ordinary product.
2. Confirm product names, per-line outstanding quantities, and serial fields for only the serialized product.
3. Enter a positive quantity and exactly that many serials; leave the ordinary product without serials. Submit and confirm the success toast and return to PO detail.
4. Repeat as Storekeeper to confirm receiving remains available to both roles.
5. Try blank/zero-only, negative, fractional, and over-outstanding quantities; confirm no receipt is submitted.
6. Enter too few or too many serials; confirm client-side validation blocks submission. Verify server errors remain visible for duplicate serials or other backend validation failures.
7. Force a failed request and retry; confirm the same request key is reused. After success, confirm a new key is generated.
8. While the request is pending, confirm all editable controls and submit are disabled; double-submit and confirm only one request is sent.
9. Open a `RECEIVED` and a `CANCELLED` PO receive URL; confirm both show that receiving is unavailable.
10. Watch both Django and frontend terminals for errors.
