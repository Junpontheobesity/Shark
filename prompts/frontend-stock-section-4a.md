# SHARK Frontend Section 4A: Stock API Infrastructure

## Goal

Add only the stock feature frontend infrastructure described for Section 4A:

- Add a `useRequestKey` hook that creates a UUID when a stock form opens,
  reuses that key on failed retries, and creates a new key only after a
  successful mutation.
- Add a utility that maps backend `{code, message, details}` errors onto form
  fields. `insufficient_stock` must identify the product by name. Unmapped
  errors must become a toast.
- Add `features/stock/api.ts` and `features/stock/hooks.ts` for the receipt,
  issue, and adjustment mutations plus stock document and transaction queries.
- Apply the approved TanStack Query invalidation rules: every successful stock
  mutation refreshes stock history and dashboard data; a receipt also refreshes
  purchase orders.
- Add focused Vitest tests for request-key reuse and regeneration, and for
  backend error mapping.

Stop after Section 4A. Do not add pages or routes, shared UI, stock schemas,
Zod forms, navigation, serial tracking, sales, or backend changes.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
  - Section 6: frontend architecture and forms and validation
  - Section 3: BR-08 duplicate prevention
  - Section 5: stock endpoints and role matrix
- Backend implementation patterns:
  - `backend/apps/inventory/serializers.py`
  - `backend/apps/inventory/views.py`
  - `backend/apps/inventory/urls.py`
  - `backend/core/exceptions.py`
- Existing frontend implementation:
  - `frontend/src/features/auth/api.ts`
  - `frontend/src/types/auth.ts`
  - `frontend/src/features/products/api.ts`
  - `frontend/src/features/products/hooks.ts`
  - `frontend/src/features/purchase-orders/api.ts`
  - `frontend/src/features/purchase-orders/hooks.ts`
  - existing Vitest tests and setup
- Superpowers skills:
  - `using-superpowers`
  - `brainstorming`
  - `writing-plans`

## Existing Code Inspected

- Stock write and read API routes already exist:
  - `POST /api/v1/stock/receipts/`
  - `POST /api/v1/stock/issues/`
  - `POST /api/v1/stock/adjustments/`
  - `GET /api/v1/stock/documents/`
  - `GET /api/v1/stock/documents/{id}/`
  - `GET /api/v1/stock/transactions/`
- Existing mutations use the shared authenticated `apiClient` and throw
  `ApiError` with `{code, message, details}`.
- Existing feature hooks use exported query-key objects and
  `useQueryClient().invalidateQueries`.
- Existing product and PO keys are:
  - `productKeys.all = ['products']`
  - `purchaseOrderKeys.all = ['purchase-orders']`
- No dashboard query-key convention exists yet. Section 4A must introduce a
  stable prefix that dashboard hooks can reuse later.
- No stock feature files exist beyond `.gitkeep`.

## Decisions and Assumptions

- Place Section 4A files in `frontend/src/features/stock/`:
  - `useRequestKey.ts`
  - `errorMapper.ts`
  - `api.ts`
  - `hooks.ts`
  - `useRequestKey.test.ts`
  - `errorMapper.test.ts`
- `api.ts` is only a typed API client. It must not decide stock quantities,
  PO status, permissions, or invalidate queries.
- `hooks.ts` owns TanStack Query keys, mutation hooks, read hooks, and
  invalidation. UI components must call hooks, never `api.ts` directly.
- Stock types may live in `features/stock/types.ts` if needed. Do not introduce
  new global types unless an existing pattern requires it.
- Use browser/JS `crypto.randomUUID()` for request keys. In Vitest/jsdom, tests
  may mock `crypto.randomUUID`.
- The request key hook is React-only and does not persist the key outside
  component state.
- The error mapper is framework-independent. It may call an injected field-error
  callback and/or return a result, but must not import Sonner or a form library.
- Unmapped errors become toast responsibility at the call site. The mapper
  may expose `unmappedMessage`; it must not display a toast itself.

## Files Likely to Change

- `frontend/src/features/stock/useRequestKey.ts`
- `frontend/src/features/stock/errorMapper.ts`
- `frontend/src/features/stock/api.ts`
- `frontend/src/features/stock/hooks.ts`
- `frontend/src/features/stock/types.ts`, only if needed for typed API shapes
- `frontend/src/features/stock/useRequestKey.test.ts`
- `frontend/src/features/stock/errorMapper.test.ts`

No page, route, layout, navigation, backend, schema, or migration files.

## API Contract

Receipt input:

```json
{
  "po": 1,
  "request_key": "<uuid>",
  "lines": [
    { "po_item": 10, "quantity": 5 }
  ]
}
```

Issue input:

```json
{
  "request_key": "<uuid>",
  "reason_code": "INTERNAL_USE",
  "lines": [
    { "product": 12, "quantity": 2 }
  ]
}
```

Adjustment input:

```json
{
  "request_key": "<uuid>",
  "note": "Cycle count",
  "lines": [
    { "product": 12, "counted_quantity": 7 }
  ]
}
```

The document response shape is:

- `id`
- `doc_number`
- `doc_type`
- `po`
- `reason_code`
- `note`
- `created_by`
- `created_at`
- `transactions` on document detail

The transaction response shape is:

- `id`
- `doc`
- `doc_type`
- `product`
- `quantity_change`
- `balance_after`
- `unit_cost`
- `po_item`
- `created_at`

List endpoints use the standard paginated shape:

- `count`
- `next`
- `previous`
- `results`

## Implementation Requirements

### Request Key

Implement `useRequestKey()` to return at least:

- `requestKey: string`
- `regenerateRequestKey(): void`

Behavior:

- Generate a UUID once when the hook instance mounts.
- Return the same string across rerenders and mutation retries.
- Do not change the key when a mutation fails.
- Call `regenerateRequestKey()` exactly once after mutation success.
- `regenerateRequestKey()` must produce a new UUID and update state.

Do not expose or add a key outside the hook.

### Error Mapping

Create a typed utility in `features/stock/errorMapper.ts` that accepts an
`ApiError` and field-mapping context. The utility must:

- Map detail keys to form field names supplied by the caller.
- Preserve each field's first message for `string` or `string[]` details.
- Map `insufficient_stock` specially:
  - Read `details.product_id`, `details.available`, and `details.requested`.
  - Read a caller-supplied product-name resolver for `product_id`.
  - Set an error on the product/line field supplied by the caller.
  - The message must include the product name and both available/requested
    quantities, for example:
    `Insufficient stock for Wireless Speaker: 1 available, 2 requested.`
  - If no product name can be resolved, use `Product #<id>` rather than an
    unmapped toast, because stock errors must name the product.
- Treat unmapped detail keys and non-field-level errors as unmapped.
- Return enough data for the caller to set field errors and show one toast for
  all unmapped errors.
- Do not suppress the backend `message` for an error that has no valid field
  mapping.

Likely result shape:

```ts
interface StockErrorMapping {
  fieldErrors: Record<string, string>
  unmappedMessage: string | null
}
```

The exact exported names and signature are implementation choices, but tests
must cover the behavior.

### API Types and Calls

Add typed API functions for:

- `receiveStock(input): Promise<StockDocument>`
- `issueStock(input): Promise<StockDocument>`
- `adjustStock(input): Promise<StockDocument>`
- `getStockDocuments(params?): Promise<StockDocumentPage>`
- `getStockDocument(id): Promise<StockDocumentDetail>`
- `getStockTransactions(params?): Promise<StockTransactionPage>`

Document list params may support `page` and `page_size`. Transaction params
must support `page`, `page_size`, `product`, `type`, `date_from`, `date_to`,
and `user`.

Use existing trailing-slash routes and the existing authenticated `apiClient`.
Do not call APIs outside `api.ts`.

### Query Keys and Hooks

Export a `stockKeys` object with stable prefixes for:

- all stock data
- document lists
- document details
- transaction lists

Add hooks:

- `useReceiveStock()`
- `useIssueStock()`
- `useAdjustStock()`
- `useStockDocuments(params?)`
- `useStockDocument(id)`
- `useStockTransactions(params?)`

Each mutation hook must use its matching API function and invalidate only on
success.

### Invalidation Rules

Define one shared invalidation helper used by all three mutations:

- Every successful stock mutation:
  - invalidate `stockKeys.all`
  - invalidate `productKeys.all`
  - invalidate `['dashboard']`
- A successful receipt additionally invalidates `purchaseOrderKeys.all`.
- Issuing or adjusting stock must not invalidate purchase orders.

No optimistic stock update is allowed. No mutation may invalidate before
success.

## Business Rules

- BR-08: every stock form sends a unique UUID, retries reuse it, and a success
  generates a new key only after success.
- Receiving is purchase-order-based and is not a generic stock-in mutation.
- Issue requires reason code and positive quantities.
- Adjustment is admin-only and may contain counted quantities.
- No frontend business-rule calculation for stock quantities or PO outstanding
  quantities.
- No serial tracking, sales, reversals, or stock document editing.

## Security and Permissions

- Use only the existing authenticated `apiClient`.
- Receipt and issue are permitted to both active roles by the backend.
- Adjustment is admin-only by the backend.
- The frontend must not add admin authorization state or bypass backend
  enforcement.
- Do not persist stock data or request keys in `localStorage`.

## Acceptance Criteria

- A mounted request-key hook returns a valid UUID and never changes it on
  rerender or mutation failure.
- Reusing the hook's retry submission sends the same key.
- A success callback/regeneration call produces a new key.
- Field-level backend details map to caller-specified form fields.
- `insufficient_stock` with `product_id: 12`, available `1`, and requested `2`
  produces a field error and a message naming `Product #12` or the supplied
  product name.
- Unmapped details and unknown codes produce an unmapped toast message equal to
  the backend message.
- The stock API functions call the exact approved endpoints and omit undefined
  transaction filter values.
- Receipt mutation success invalidates PO, product, stock, and dashboard keys.
- Issue/adjustment success invalidates product, stock, and dashboard keys,
  but not purchase orders.
- Mutation failure invalidates nothing.
- Repeated POST keys are handled by the backend and return the original result;
  the frontend does not add duplicate logic.
- Focused tests pass and no pages/routes are added.

## Tests

Write focused tests for:

1. Request-key initialization.
2. Request-key reuse across rerenders and a failed mutation callback.
3. Request-key regeneration after success.
4. Field detail mapping for a mapped key.
5. `insufficient_stock` product-name mapping.
6. `insufficient_stock` fallback naming `Product #<id>`.
7. Unmapped details return `unmappedMessage`.
8. Unknown error codes return the backend message as unmapped.

Do not write tests that depend on pages or router setup.

## Checks

From `frontend/`:

1. `npm run typecheck`
2. `npm run lint`
3. `npm test -- --run features/stock`

Run `npm run build` only if the stock infrastructure affects the Vite build.
It should not require a backend change.

If no stock tests are present before implementation, add the focused tests
described above.

## Exact Manual Test Steps

Section 4A has no UI. Verification is through unit tests and code review.

1. Run the focused stock test command and confirm request-key reuse,
   success regeneration, field mapping, insufficient-stock product naming,
   and unmapped toast behavior.
2. In a component test or hook test, trigger receipt success and inspect
   invalidated query prefixes:
   `['stock']`, `['products']`, `['purchase-orders']`, `['dashboard']`.
3. Trigger issue or adjustment success and verify `['purchase-orders']` was
   not invalidated.
4. Trigger mutation failure and verify no success invalidation occurred.
5. Call stock API functions with mocked axios and verify exact routes and query
   parameters.

Watch the frontend terminal for errors. No backend or Django server work is
needed for this section.
