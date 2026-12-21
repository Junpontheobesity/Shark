# Phase 6C — Issue Stock

## Goal

Complete the Issue Stock checkpoint for serialized and quantity-only products while preserving the existing issue API, validation rules, permissions, request-key behavior, and backend business logic.

## Skills and design docs read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
- Frontend checkpoint requirements: `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- Checkpoint tracker: `docs/IMPLEMENTATION-PROGRESS.md`
- Repository skills: `incremental-implementation`, `test-driven-development`, `frontend-ui-engineering`

## Existing code inspected

- `frontend/src/features/stock/pages/IssueStockPage.tsx`
- `frontend/src/features/stock/pages/IssueStockPage.test.tsx`
- `frontend/src/features/stock/schemas.ts`
- `frontend/src/features/stock/schemas.test.ts`
- `frontend/src/features/stock/types.ts`
- `frontend/src/features/stock/api.ts`
- `frontend/src/features/stock/hooks.ts`
- `frontend/src/features/stock/errorMapper.ts`
- `frontend/src/components/LineItemsEditor.tsx`
- `frontend/src/components/SerialInput.tsx`
- Backend issue serializer and issue service
- Existing receive-stock serial implementation

## Decisions and assumptions

- Reuse the existing `SerialInput` and `LineItemsEditor`; do not add a new serial selector or serial-list API dependency.
- Serialized products expose `tracks_serial === 1` in existing product search results.
- Manual serial entry is trimmed and uppercased before submission.
- The frontend requires exactly one serial per issued unit for a serialized line.
- Quantity-only products omit `serials` from their API line.
- Duplicate serial values and missing/extra serial counts are frontend feedback; backend validation remains authoritative.
- Preserve existing reason codes, line-item behavior, insufficient-stock mapping, request-key semantics, and submit locking.
- Both Admin and Storekeeper may issue stock.

## Files likely to change

- `frontend/src/features/stock/types.ts`
- `frontend/src/features/stock/schemas.ts`
- `frontend/src/features/stock/schemas.test.ts`
- `frontend/src/features/stock/pages/IssueStockPage.tsx`
- `frontend/src/features/stock/pages/IssueStockPage.test.tsx`
- `frontend/src/components/LineItemsEditor.tsx` only if serial/disabled/error behavior requires a focused correction
- `frontend/src/components/LineItemsEditor.test.tsx` only if shared behavior needs a regression case

## Implementation requirements

- Extend `IssueLineInput` with optional `serials: string[]`.
- Extend Issue Stock line validation to require exactly `quantity` serial entries for tracked products.
- Reject duplicate serial entries within and across issue lines.
- Reject tracked lines with missing or extra serial entries before mutation.
- Normalize serial values with `trim()` and `toUpperCase()` before payload submission.
- Omit `serials` for quantity-only products.
- Render `SerialInput` only for tracked products with `tracks_serial === 1`.
- Preserve the on-hand display and insufficient-stock matching for the affected product line.
- Map backend `serials` validation errors to the matching line when a product line can be identified.
- Keep all product, quantity, serial, add/remove, and submit controls disabled while pending.
- Preserve failed-request request-key reuse and success-only request-key regeneration.
- Do not modify issue routes, backend serializers/services/models, OpenAPI, stock calculations, or permissions.

## Business and security rules

- Every issue requires one mandatory reason from `SALE`, `DAMAGED_LOST`, `RETURN_TO_SUPPLIER`, or `INTERNAL_USE`.
- Quantity must be a positive whole number and cannot exceed on-hand stock.
- Serialized issues must name exact in-stock serial numbers.
- Backend remains the authority for stock availability and serial ownership/status.
- Storekeeper and Admin may issue stock.
- Purchase orders and adjustments remain outside this checkpoint.
- No sales recording or sales assumptions are added.

## Acceptance criteria

- Tracked products show serial entry and exact serial count feedback.
- Quantity-only products do not show or submit serial fields.
- Mixed serialized and quantity-only payloads submit each line correctly.
- Too few, too many, duplicate, or empty serial values are rejected with accessible line-level feedback.
- Insufficient-stock API errors remain mapped to the matching line.
- The request key is reused after failures and regenerated only after success.
- Submit and every editable control remain locked while pending.
- Existing reason, duplicate-product, no-line, quantity, and retry behavior remains intact.
- No backend or API contract changes beyond optional frontend payload serialization.

## Checks

From `frontend/`:

- `npm test -- --run src/features/stock/schemas.test.ts`
- `npm test -- --run src/features/stock/pages/IssueStockPage.test.tsx`
- `npm test -- --run src/components/LineItemsEditor.test.tsx src/components/SerialInput.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

From `backend/`:

- `python manage.py check`
- `python manage.py test apps.inventory.tests.test_services apps.inventory.tests.test_api`

From repository root:

- `git diff --check`

## Manual test steps

1. Start Django and Vite, log in as Admin or Storekeeper, and open `/stock/issue`.
2. Confirm quantity-only products show on-hand quantity but no serial field.
3. Select a serialized product and confirm `SerialInput` appears and reports the entered/required serial count.
4. Enter too few or too many serials and submit. Confirm mutation is blocked and the line shows an accessible error.
5. Enter duplicate serials and submit. Confirm mutation is blocked.
6. Submit a valid serialized issue with normalized serial text. Confirm the issue succeeds and the payload contains uppercase serials.
7. Submit a mixed serialized/quantity-only issue. Confirm only the tracked line contains `serials`.
8. Force an insufficient-stock response and confirm it maps to the matching product line.
9. Double-submit while pending and confirm controls are disabled and only one mutation is sent.
10. Retry a failed mutation and confirm the request key remains unchanged; confirm success generates a new key.
11. Test at 320 px, 768 px, 1024 px, and 1440 px widths.
12. Watch both Django and frontend terminals for errors.
