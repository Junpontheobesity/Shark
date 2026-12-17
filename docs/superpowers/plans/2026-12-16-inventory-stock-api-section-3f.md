# Inventory Stock API Section 3F Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expose the existing stock services and read-only inventory ledger through authenticated API endpoints.

**Architecture:** Use explicit DRF API/generic views with operation-specific serializers. POST views call the existing inventory services; GET views query existing models, filter ledger rows, and use standard pagination. No model or service behavior changes.

**Tech Stack:** Django, Django REST Framework, Oracle, existing inventory services and permission classes.

**Spec:** `docs/superpowers/specs/2026-12-16-inventory-stock-api-section-3f-design.md`; implementation details: `prompts/inventory-stock-section-3f-api.md`

## Global Constraints

- Every route requires an active authenticated user.
- Receipt and issue are allowed to admins and storekeepers; adjustment is admin-only; all reads allow both roles.
- Use the existing services for all stock writes; stock changes and ledger writes remain atomic there.
- Errors use `code`, `message`, and `details`; insufficient stock and over-receipt return 409.
- Posted documents and ledger transactions have no update or delete endpoint.
- Preserve existing worktree changes in inventory services and core exception handling.

## Review Focus

- Replayed request keys must return the original document without duplicate ledger rows; pin this separately for receipt, issue, and adjustment in endpoint tests.
- Date bounds are inclusive and reversed dates are rejected; cover exact boundary rows and `date_from > date_to` in transaction-filter tests.
- Unknown/inactive/mismatched related IDs must not create stock rows; test invalid PO-item ownership and inactive/missing product input with a 400 response.
- Invalid filter IDs and document types must use the shared 400 error envelope; cover each invalid filter class.
- Unsupported PUT/PATCH/DELETE methods must not mutate posted records; test each method against document and transaction routes and assert 405.

---

### Task 1: Endpoint and permission regression tests

**Files:**
- Create: `backend/apps/inventory/tests/test_api.py`
- Modify: `backend/apps/accounts/tests/test_permission_matrix.py`

**Interfaces:**
- Consumes: Current services `receive_stock(*, actor, po, request_key, lines)`, `issue_stock(*, actor, request_key, reason_code, lines)`, and `adjust_stock(*, actor, request_key, note, lines)`.
- Produces: API contract tests for the seven specified route patterns and role matrix; no production API interfaces yet.

- [ ] **Step 1: Add focused endpoint tests**

Add API tests for receipt, issue, adjustment, document list/detail, transaction list, and product history. Assert successful response status and expected header/line fields. Add service-backed sequential replay tests for all three POSTs and assert the same document ID and unchanged document/transaction counts.

- [ ] **Step 2: Run tests to verify the API is missing**

Run from `backend`: `python manage.py test apps.inventory.tests.test_api`

Expected: FAIL because the stock routes are not implemented yet; record any database configuration failure separately rather than treating it as a product failure.

- [ ] **Step 3: Extend the permission matrix**

Add coverage proving admin and storekeeper can receive, issue, and read stock history; admin can adjust; storekeeper receives 403 on adjustment. Assert the standard error shape for role denial and 401 for unauthenticated access.

- [ ] **Step 4: Add API error and immutability tests**

Cover 400 validation/filter errors, 404 missing document/product, 409 insufficient stock and over-receipt, and `code`/`message`/`details` on each error. Assert PUT/PATCH/DELETE return 405 for document and transaction routes.

- [ ] **Step 5: Run the expanded failing tests**

Run from `backend`: `python manage.py test apps.inventory.tests.test_api apps.accounts.tests.test_permission_matrix`

Expected: endpoint-related failures until Task 2; no existing permission-matrix regression.

### Task 2: Stock serializers, views, and URL integration

**Files:**
- Create: `backend/apps/inventory/serializers.py`
- Create: `backend/apps/inventory/views.py`
- Create: `backend/apps/inventory/urls.py`
- Modify: `backend/config/urls.py`
- Test: `backend/apps/inventory/tests/test_api.py`

**Interfaces:**
- Consumes: Existing `StockDocument`, `StockTransaction`, `PurchaseOrder`, `PurchaseOrderItem`, `Product`, `User`, role permissions, and service functions.
- Produces: `ReceiptRequestSerializer`, `IssueRequestSerializer`, `AdjustmentRequestSerializer`, `StockDocumentHeaderSerializer`, `StockDocumentDetailSerializer`, `StockTransactionSerializer`, and explicit API views for each route.

- [ ] **Step 1: Implement request and response serializers**

Validate receipt `po` plus `request_key` and nested `po_item`/`quantity` lines; issue `reason_code` plus nested `product`/`quantity` lines; adjustment `note` plus nested `product`/`counted_quantity` lines. Reject unknown input fields. Serialize document headers, detail with nested transactions, and transaction rows using persisted fields only.

- [ ] **Step 2: Implement three POST views**

Create explicit receipt, issue, and adjustment views. Each validates with its serializer, calls only its matching service using `request.user`, then returns the serialized service result with HTTP 201. Declare `IsActiveUser` for receipt and issue and `IsAdmin` for adjustment. Do not write stock tables in views.

- [ ] **Step 3: Implement document and ledger GET views**

Create a paginated document header list and read-only document detail with nested ledger rows. Create a paginated transaction list with validated `product`, `type`, `date_from`, `date_to`, and `user` filters; date bounds include the full dates and reversed bounds return 400.

- [ ] **Step 4: Implement product history and routes**

Create a read-only product history view returning that product's ledger rows, with 404 for a missing product. Route the seven endpoints with trailing slashes. Include inventory URLs in `config/urls.py`. Expose only GET on reads and POST on stock actions; do not route PUT/PATCH/DELETE.

- [ ] **Step 5: Run endpoint and permission tests**

Run from `backend`: `python manage.py test apps.inventory.tests.test_api apps.accounts.tests.test_permission_matrix`

Expected: PASS for endpoint happy paths, role limits, idempotency, filter behavior, error shape/status, and method restrictions.

### Task 3: Final verification

**Files:**
- Verify: `backend/apps/inventory/serializers.py`
- Verify: `backend/apps/inventory/views.py`
- Verify: `backend/apps/inventory/urls.py`
- Verify: `backend/config/urls.py`
- Verify: `backend/apps/inventory/tests/test_api.py`
- Verify: `backend/apps/accounts/tests/test_permission_matrix.py`

**Interfaces:**
- Consumes: Task 2 API implementation.
- Produces: Verified section 3F behavior without changes to models, migrations, or service logic.

- [ ] **Step 1: Run the Django system check**

Run from `backend`: `python manage.py check`

Expected: `System check identified no issues (0 silenced).`

- [ ] **Step 2: Run all inventory tests**

Run from `backend`: `python manage.py test apps.inventory.tests`

Expected: PASS, including existing service and model tests; if Oracle is unavailable, report the exact connection failure as an environment blocker.

- [ ] **Step 3: Review scope and diff**

Confirm changes are limited to the serializers, views, URLs, endpoint tests, and permission-matrix extension; no model, migration, service, frontend, or posted-record mutation was introduced.
