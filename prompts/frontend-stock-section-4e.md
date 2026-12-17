# SHARK Frontend Section 4E: Stock History and Product History

## Goal

Implement Section 4E only:

- Add `/stock/history` as a read-only stock history page.
- Show ledger transactions and stock documents, with shared URL-backed filters
  for product, document type, and date range.
- Add `/stock/documents/:id` as a read-only document detail page.
- Extend `/products/:id` with the product's on-hand quantity and its ledger
  history.
- Add or refine the products-list low-stock control so it binds
  `low_stock=true` in the URL and calls the existing products API filter.

Do not implement reports, dashboard widgets, serial tracking, sales, stock
mutations, document editing/deletion, or backend schema changes.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- User-provided `using-superpowers` and `brainstorming` skill instructions
- `docs/DESIGN.md`
  - Section 3: ledger and immutable document rules
  - Section 4: stock document and transaction fields
  - Section 5: stock API endpoints and read role matrix
  - Section 6: routes, filters in the URL, query state, layout, and UI patterns
- Existing implementation prompts:
  - `prompts/inventory-stock-section-3f-api.md`
  - `prompts/frontend-stock-section-4a.md`
- Existing backend/API code and frontend patterns listed below

## Existing Code Inspected

- `backend/apps/inventory/views.py`
- `backend/apps/inventory/serializers.py`
- `backend/apps/inventory/urls.py`
- `backend/apps/catalog/views.py`
- `backend/apps/catalog/tests/test_api.py`
- `frontend/src/app/router.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/features/stock/api.ts`
- `frontend/src/features/stock/hooks.ts`
- `frontend/src/features/stock/types.ts`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductDetailPage.tsx`
- `frontend/src/features/products/components/ProductInfo.tsx`
- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/FilterBar.tsx`

## Decisions and Assumptions

- History is read-only for active JWT users with the `admin` or `storekeeper`
  role.
- Use one history page with two tabs or two clearly separated tables:
  Ledger and Documents.
- Keep filters and pagination in the URL query string. Filter values may include
  `product`, `type`, `date_from`, `date_to`, and `page`.
- The Ledger tab uses `GET /api/v1/stock/transactions/`.
- The Documents tab uses `GET /api/v1/stock/documents/`.
- Document detail uses `GET /api/v1/stock/documents/{id}/`.
- Product detail history uses `GET /api/v1/products/{id}/history/` if it is
  wired in the stock frontend API/hook layer; otherwise it may use the
  transaction endpoint filtered by `product={id}`. The implementation must not
  duplicate server-side product filtering.
- Backend document-list filtering must be added for `product`, `date_from`, and
  `date_to` so the Documents tab can work across server pages. Existing
  `doc_type` and `po` filters remain supported. This is an API-query change,
  with no migration or model change.
- Invalid filter values return the existing standard 400 response shape.
- Use `DataTable` and `FilterBar` where practical. Use native date inputs only
  if no existing date filter component is present.
- Use existing page, loading, error, empty, and pagination patterns.
- Preserve existing product and stock API hooks and add no global state.

## Files Likely to Change

- `backend/apps/inventory/views.py`
- `backend/apps/inventory/serializers.py`
- `backend/apps/inventory/tests/test_api.py`
- `frontend/src/app/router.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/features/stock/api.ts`
- `frontend/src/features/stock/hooks.ts`
- `frontend/src/features/stock/types.ts`
- `frontend/src/features/stock/pages/StockHistoryPage.tsx`
- `frontend/src/features/stock/pages/StockDocumentDetailPage.tsx`
- `frontend/src/features/stock/pages/*.test.tsx` for the new pages
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductDetailPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- `frontend/src/features/products/pages/ProductDetailPage.test.tsx`

No migration or model change is expected.

## Implementation Requirements

### Stock History Page

1. Add a protected route at `/stock/history`.
2. Add "Stock history" to desktop and mobile navigation for both roles.
3. Render a page heading, Ledger/Documents sections or tabs, a filter bar, and
   paginated server data.
4. Bind URL query parameters to:
   - `product` as a product ID
   - `type` as `RECEIPT`, `ISSUE`, or `ADJUSTMENT`
   - `date_from` and `date_to` as ISO `YYYY-MM-DD`
   - `page` as an integer greater than or equal to 1
5. Use existing product data for the product filter options or for a readable
   product picker. Do not require the frontend to calculate stock quantities.
6. For Ledger:
   - Call `useStockTransactions()` with the URL filters.
   - Show document number or document ID, document type, product, signed
     quantity change, balance after, unit cost, and created date/time.
   - Link document numbers/IDs to `/stock/documents/:id`.
   - Keep a single shared filter state so switching tabs does not silently
     lose filters.
7. For Documents:
   - Call `useStockDocuments()` with `doc_type`, `page`, and any new
     `product/date_from/date_to` parameters supported by the API.
   - Show document number, type, PO if present, reason or note if present,
     creator, and created date/time.
   - Link each document to `/stock/documents/:id`.
8. Reset or preserve page deliberately when filters change. At minimum, reset
   `page=1` when product, type, or date filters change.
9. Show loading, error, empty, and pagination states without blanking the page.

### Document Detail Page

1. Add a protected route at `/stock/documents/:id`.
2. Validate the ID; invalid IDs show the existing not-found/invalid input
   pattern rather than calling the API.
3. Call `useStockDocument(id)`.
4. Show document number, type, PO, reason code, note, creator, and created
   time.
5. Show all detail `transactions` in a read-only table or list:
   product ID or name, signed quantity change, balance after, unit cost, and PO
   item when present.
6. Add a link back to `/stock/history`.
7. Do not add update, delete, reverse, or void actions.

### Product Detail

1. Preserve the existing product information and admin-only edit action.
2. Continue to show `quantity_on_hand` in the product information card so it is
   visible to both roles.
3. Add a "Stock history" section for the product.
4. Fetch that product's ledger with `getProductHistory(productId)` or
   `useStockTransactions({ product: productId })` and the existing paginated
   response shape.
5. Show a read-only history table with document, type, quantity change, balance
   after, unit cost, and date/time.
6. Link each document to `/stock/documents/:id`.
7. Show loading, error, and empty states. Add pagination only if the existing
   hook/table supports it cleanly.

### Low-Stock Filter

1. Preserve the existing products URL/filter behavior.
2. Present a clear low-stock control on `/products`, for example a select option
   labeled "Low stock" or a checkbox labeled "Low stock only".
3. Selecting the low-stock view must set `low_stock=true` in the URL.
4. Clearing the control must remove `low_stock` from the URL.
5. The existing `useProducts({ low_stock: true })` request must send
   `low_stock=true` through the typed API client.
6. A reload/direct URL visit to `/products?low_stock=true` must preselect the
   control and return only active low/out-of-stock? The backend's approved
   low-stock rule is `0 < quantity_on_hand <= reorder_level`; out-of-stock is
   `quantity_on_hand = 0` and is not included in the existing low-stock
   backend filter. The UI must describe the control as "Low stock", not
   "Low/out of stock", and must not claim out-of-stock rows are included.

### Backend Document Filters

1. Add validated `product`, `date_from`, `date_to`, and existing `type` alias
   behavior for `GET /api/v1/stock/documents/`.
2. `product` filters documents that contain at least one transaction for that
   product.
3. `date_from` and `date_to` are inclusive calendar-date bounds.
4. `date_from > date_to` is a 400 validation error using the existing standard
   error envelope.
5. Invalid `product`, `type`, or date values are 400, not silently empty.
6. Distinct documents must be returned once.
7. Existing `po` and `doc_type` behavior remains supported.
8. Do not expose POST, PUT, PATCH, or DELETE methods on document or transaction
   views.

## Business Rules

- Stock history remains the immutable `stock_transactions` ledger grouped under
  `stock_documents`.
- Ledger quantity changes are signed. Never reverse or recalculate them in the
  frontend.
- Receiving is a positive receipt; issue is negative; adjustment may be positive
  or negative.
- `balance_after` and `unit_cost` come from the API and are read-only display
  values.
- Low stock means `0 < quantity_on_hand <= reorder_level`, as enforced by the
  backend. Zero on-hand is out of stock and is outside this filter.
- No sales, serial tracking, document reversals, or edit/delete actions.

## Security and Permissions

- Every history/document route requires authentication.
- Admin and storekeeper may read history and document details.
- No admin-only control is added to stock history or document detail.
- Backend remains the authorization authority; frontend role checks only change
  presentation.
- Missing/invalid credentials return 401; wrong role returns 403 if applicable;
  invalid filters return 400.
- Use only the existing authenticated `apiClient`.

## Visual Interpretation

- Reuse existing Tailwind/shadcn and slate visual hierarchy.
- Desktop: filter bar above tables; tables in bordered white cards; clear
  column headings and compact 12-14px metadata.
- Mobile/tablet: the sidebar collapses to a drawer, filters wrap vertically,
  tables remain usable via horizontal scrolling, and no controls overflow.
- Use neutral text for normal rows, red or amber sparingly for negative/out-of-
  stock states, and keep status/type labels concise.
- Keep page headings and back links consistent with existing product and PO
  detail pages.
- Loading, empty, and error states must occupy the table's full width.
- No new visual theme or unrelated component system.

## Acceptance Criteria

- `/stock/history` exists and is reachable from desktop and mobile navigation.
- Both roles can open history and document detail.
- Ledger and documents are visible, read-only, paginated, and filterable.
- Product/type/date URL filters are sent to the correct endpoints and remain
  in the URL after reload.
- Document detail shows nested transaction lines and all available header fields.
- Product detail shows on-hand and that product's stock history.
- `/products?low_stock=true` preselects the control and sends
  `low_stock=true`; clearing/removing the control removes the parameter.
- Invalid IDs and API failures have clear states.
- No document or ledger update/delete UI exists.
- Existing product and stock behavior continues to pass.

## Tests

Add focused frontend tests for:

1. `/stock/history` renders ledger/document tabs and both role access.
2. URL filter values are parsed and passed to the stock hooks/API.
3. Page reset occurs when a filter changes.
4. Document detail renders header fields and nested transaction lines.
5. Invalid document/product IDs do not call detail/history hooks.
6. Product detail shows on hand and stock-history rows.
7. Products list low-stock control sets/removes `low_stock` in the URL.
8. Direct `/products?low_stock=true` preselects low stock and passes
   `low_stock: true` to `useProducts`.
9. Loading/error/empty states render without crashes.

Add backend API tests for:

1. Document list filter by product.
2. Document list filter by `doc_type`/`type` and inclusive date bounds.
3. Invalid document filters and reversed date range return 400.
4. Document list remains paginated and returns each matching document once.

## Checks

Backend, from `backend/`:

```powershell
python manage.py check
python manage.py test apps.inventory.tests.test_api
```

Run `python manage.py makemigrations --check --dry-run` if the implementation
touches serializers/views only and no migrations are expected; this check
should report no changes.

Frontend, from `frontend/`:

```powershell
npm run typecheck
npm run lint
npm test -- --run
npm run build
```

Run only the smallest targeted test file set during iteration, then the full
frontend test command above before completion.

## Exact Manual Test Steps

API:

1. As admin or storekeeper, authenticate and `GET
   <api>/api/v1/stock/transactions/?product=<product_id>&type=ISSUE&date_from=<start>&date_to=<end>&page=1`.
2. Expect 200, paginated ledger rows matching all filters.
3. `GET <api>/api/v1/stock/documents/?product=<product_id>&type=ISSUE&date_from=<start>&date_to=<end>&page=1`.
4. Expect 200, only matching documents with no duplicate rows.
5. `GET <api>/api/v1/stock/documents/<document_id>/`.
6. Expect 200 and nested `transactions`.
7. Repeat a reversed date range or invalid product/type and expect 400 with
   `code`, `message`, and `details`.
8. Test missing/invalid JWT for history; expect 401.

UI:

1. Log in as admin, open `/stock/history`.
2. Switch between Ledger and Documents and apply product, type, and date
   filters. Reload the page and confirm filters remain in the URL and results
   stay filtered.
3. Open a document link and confirm header data and ledger lines.
4. Open `/products`, choose Low stock, and confirm the URL contains
   `low_stock=true`; reload it and confirm the filter remains selected.
5. Clear the low-stock control and confirm `low_stock` is removed.
6. Open `/products/<id>` as both roles and confirm on-hand and stock history
   are visible; confirm only admin sees Edit product.
7. Log in as storekeeper and confirm `/stock/history` and document detail are
   readable and no mutation controls appear.
8. Watch the Django and frontend dev-server terminals for errors.
