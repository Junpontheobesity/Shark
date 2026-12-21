# Phase 5B — Purchase Order Detail

## Goal

Improve the existing Purchase Order Detail page's lifecycle-action hierarchy, ordered/received/outstanding quantity presentation, and receipt history. Keep this checkpoint frontend-only: do not add backend endpoints, alter API contracts, add dependencies, or change PO lifecycle behavior.

## Skills and approved design docs read

- `AGENTS.md`: repository workflow, architecture, security, and business rules.
- `docs/DESIGN.md`: PO lifecycle and permission rules (BR-03, BR-10; permissions and endpoint/page tables).
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`: Phase 5B scope and stop/review gate.
- `docs/IMPLEMENTATION-PROGRESS.md`: Phase 5A completion confirmation and Phase 5B pending status.
- `ui-ux-pro-max`: searched the UX domain for PO lifecycle/receipt presentation. The first results were generic and not a verified match; a narrower query returned no matches. The React stack search returned existing lazy-route/concurrency guidance not specific to this screen. The shadcn search recommends AlertDialog for destructive confirmation, but the current proposal retains the existing shared `ConfirmDialog` to avoid unrelated shared-component changes and preserve existing behavior.

## Existing code inspected

- `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.test.tsx`
- `frontend/src/features/purchase-orders/types.ts`
- `frontend/src/features/purchase-orders/api.ts`
- `frontend/src/features/purchase-orders/hooks.ts`
- `frontend/src/features/stock/types.ts`
- `frontend/src/features/stock/api.ts`
- `frontend/src/features/stock/hooks.ts`
- `frontend/src/features/stock/pages/StockDocumentDetailPage.tsx`
- `frontend/src/components/ConfirmDialog.tsx`
- `frontend/src/components/StatusBadge.tsx`
- `frontend/src/components/DataTable.tsx`
- `frontend/src/app/router.tsx`
- `docs/api/openapi.yml`

## Findings and decisions

- The PO detail response includes `status`, `supplier`, dates, notes, creator, and lines with `product`, `quantity_ordered`, `quantity_received`, and `unit_cost`. It does not include supplier or product names, so keep the current ID-based labels.
- `quantity_ordered - quantity_received` is the documented per-line remaining quantity. Show it as presentation derived only from these PO fields; do not use it to authorize or submit actions. Avoid calling an unreceived, cancelled remainder an active outstanding delivery.
- Receipt list data comes from the existing paginated `GET /api/v1/stock/documents/?po=<id>&doc_type=RECEIPT` request already used by the page. The backend also supports `type`; OpenAPI documents that alias. Header fields include document ID/number, creator, and timestamp. The existing document-detail endpoint includes transaction product and quantity fields. The shared paginator caps `page_size` at 100; the current page requests 100 and ignores pagination metadata.
- The current detail page places all status actions in one ungrouped row, omits the per-line remaining quantity, uses a raw receipt table without pagination, and displays receipt numbers as plain text. The cancel confirmation does not distinguish an unreceived order from a partially received order.
- Reuse existing query hooks, `DataTable`, status badge, loading/error/empty states, confirmation dialogs, and `/stock/documents/:id` route. No new endpoint, API shape, dependency, role, or business rule is needed.
- Keep Phase 5B **PENDING** until the plan and prompt are reviewed and approved. After approval to start implementation, record it as active before changing application code.

## Current lifecycle actions and restrictions

| PO status | Admin actions | Storekeeper actions |
|---|---|---|
| `DRAFT` | Edit, Mark ordered, Cancel | None |
| `ORDERED` | Receive, Cancel | Receive |
| `PARTIALLY_RECEIVED` | Receive, Cancel remainder | Receive |
| `RECEIVED` | None | None |
| `CANCELLED` | None | None |

These are current UI and approved backend rules, not new behavior. The API remains authoritative for authorization and transition validation.

## Proposed files

- `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.test.tsx`
- `docs/IMPLEMENTATION-PROGRESS.md` only after the user approves starting Phase 5B and, later, after its review gate is passed. Do not mark Phase 5B complete before approval.

No changes are expected in `types.ts`, `api.ts`, `hooks.ts`, stock-document pages, backend code, OpenAPI documents, or dependencies.

## Implementation requirements

1. Group lifecycle actions by priority while preserving route paths and eligibility:
   - Admin on `DRAFT`: primary “Mark ordered”; secondary “Edit purchase order” and cancel.
   - Both roles on `ORDERED` or `PARTIALLY_RECEIVED`: primary “Receive” link to the current receive route.
   - Admin on `ORDERED`: retain cancel.
   - Admin on `PARTIALLY_RECEIVED`: describe cancellation as cancelling only the remainder; stock already received remains.
   - No mutation actions on `RECEIVED` or `CANCELLED`.
   - Storekeepers never see Admin-only edit, mark-ordered, or cancel actions.
2. Keep the existing `ConfirmDialog` flows and pending-state disabling. Make confirmation copy status-aware so it accurately explains whole-order cancellation versus remainder-only cancellation. Do not change API calls or success/error handling.
3. Present ordered, received, and remaining quantities with numeric alignment and clear labels. Use only `quantity_ordered` and `quantity_received`; for closed/cancelled states, do not imply that the unreceived amount is still expected. Do not add a total value, forecast, or unsupported metric.
4. Present receipt document, created time, and creator using the existing stock-document fields. Use the existing paginated query and `DataTable` controls (20 rows per page) so receipt history beyond the first page is reachable; do not silently omit rows. Link document numbers to the existing stock-document detail route. Preserve the current loading, error/retry, and empty states.
5. Keep existing Supplier and Product ID labels, status badge, notes, date fields, edit/receive routes, and shared app styling. Make the layout remain usable at narrow widths without horizontal page overflow; numeric columns may use the table's existing horizontal scroll behavior.
6. Do not change backend authorization, API requests/responses, lifecycle transitions, or stock receiving/cancellation behavior.

## Business and security rules

- PO lifecycle statuses are `DRAFT`, `ORDERED`, `PARTIALLY_RECEIVED`, `RECEIVED`, and `CANCELLED`.
- Only Admin may create/edit/order/cancel POs; Storekeeper may read POs and receive stock.
- Admin may cancel from `DRAFT`, `ORDERED`, or `PARTIALLY_RECEIVED`; cancelling a partially received PO cancels only the remainder, and already received stock remains.
- Receiving is available only for `ORDERED` and `PARTIALLY_RECEIVED` POs to both roles. Existing backend validation remains authoritative and blocks over-receipt.
- Keep every API request authenticated through the existing client. UI action visibility is not an authorization boundary.

## Acceptance criteria

- The visual hierarchy makes the next allowed lifecycle action easy to find and separates it from secondary Admin actions.
- All five statuses and both roles retain the matrix above.
- Ordered, received, and remaining quantities are readable and derive only from existing line fields; a cancelled remainder is not presented as an expected delivery.
- Receipt history supports pagination, links to the existing document-detail route, and retains loading, error/retry, and empty behavior.
- Existing routes, API payloads, status transitions, confirmations, mutation pending states, and toast/error behavior remain intact.
- No production backend changes, new API contract, new dependency, or unrelated shared-component change is introduced.
- Focused tests, frontend typecheck/lint/build, backend `check`, and `git diff --check` pass.

## Tests and verification

Add focused coverage in `PurchaseOrderDetailPage.test.tsx` for:

- Admin and Storekeeper action availability in each PO status.
- Receive route availability only in `ORDERED` and `PARTIALLY_RECEIVED`.
- Ordered, received, and remaining values for a partial receipt, plus accurate cancelled-remainder wording.
- Mark-ordered and cancel confirmation copy, and disabled pending controls.
- Receipt document links, page changes, and receipt loading/error/empty states.

Regression risks to guard against:

- Exposing Admin-only actions to Storekeepers or hiding the Storekeeper's valid Receive action.
- Enabling Receive or cancellation in a closed status, or changing the existing PO status-transition API calls.
- Describing a cancelled remainder as stock still expected, or using the display-only quantity in client-side business decisions.
- Losing receipt rows past the first page, breaking the existing `doc_type` filter, or linking to a route that is not already registered.
- Replacing existing mutation pending/error/success behavior, query invalidation, loading/retry, or empty-state behavior.
- Breaking the existing PO edit/receive routes, responsive layout, or shared app theme.

Run:

- From `frontend/`: `npx vitest run src/features/purchase-orders/pages/PurchaseOrderDetailPage.test.tsx`
- From `frontend/`: `npm run typecheck`
- From `frontend/`: `npm run lint`
- From `frontend/`: `npm run build`
- From `backend/`: `python manage.py check`
- From repository root: `git diff --check`

## Manual test steps after implementation

1. Log in as Admin and open purchase orders. Open a `DRAFT` PO; verify Mark ordered, Edit, and Cancel. Open the Mark ordered and Cancel confirmations, verify their wording, dismiss them, and confirm the PO remains unchanged.
2. Mark the draft ordered. Verify the status updates and the Receive action navigates to the existing receive page.
3. Open an `ORDERED` PO as Storekeeper. Verify the detail is readable, Receive is available, and Edit/Mark ordered/Cancel are absent.
4. Open a `PARTIALLY_RECEIVED` PO as Admin. Verify ordered, received, and remaining quantities; verify the cancel confirmation explicitly says only the remainder is cancelled and received stock remains.
5. Open `RECEIVED` and `CANCELLED` POs as both roles. Verify no lifecycle mutation actions appear and the cancelled unreceived amount is not described as expected.
6. On a PO with receipts, verify receipt document, timestamp, creator, page controls when there are multiple pages, and the document link's destination. Also verify the no-receipts, loading, and retryable error states where available.
7. Watch the Django and frontend terminals for errors during the checks and manual flows.
