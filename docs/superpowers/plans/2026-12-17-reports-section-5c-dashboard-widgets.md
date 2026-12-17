# Dashboard Widgets Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the five approved read-only dashboard widget endpoints for movement, category value, low stock, open purchase orders, and recent activity.

**Architecture:** The reports app stays model-free. Thin DRF views validate query parameters and call focused functions in `apps/reports/services.py`; serializers define period validation and response-shaped data remains in service dictionaries.

**Tech Stack:** Django, Django REST Framework, django-filter, pytest-django, Django ORM, UTC-aware datetime handling, configured business timezone

**Spec:** `prompts/reports-section-5c-dashboard-widgets.md`

## Global Constraints

- ORM only: no raw SQL or model/migration changes.
- Every endpoint uses `IsActiveUser`; Admin and Storekeeper receive `200`.
- Movement accepts `period=7`, `30`, or `90`, default `30`, and rejects repeated or invalid values.
- Movement uses RECEIPT as in, ISSUE as out, excludes ADJUSTMENT, and uses local business-day or ISO-week buckets.
- Low stock excludes out-of-stock products and active-only; open POs include only ORDERED/PARTIALLY_RECEIVED.
- Recent activity is at most 10 documents ordered newest first.
- Store UTC; convert to the configured business timezone for grouping and overdue dates.
- No top movers, slow stock, integrity check, or frontend UI.

## Review Focus

- Local-midnight timezone boundary: exact UTC boundaries must include the local-midnight transaction and exclude the immediately preceding local second. Owned by movement service tests.
- 90-day partial ISO weeks: no buckets outside the selected window and no duplicate week labels. Owned by movement tests.
- Open PO missing expected dates: not overdue and sorted after dated open POs. Owned by open-PO tests.
- Low-stock on-order: repeated PO lines aggregate once per product across open POs only. Owned by low-stock tests.
- Large 10-document activity pages: exactly 10 newest documents and stable tie-breaking. Owned by recent-activity tests.

---

### Task 1: Add movement endpoint tests and fixtures

**Files:**
- Modify: `backend/apps/reports/tests/test_api.py`

**Interfaces:**
- Consumes: existing `User`, `Category`, `Product`, `PurchaseOrder`, `StockDocument`, `StockTransaction` models.
- Produces: `/api/v1/dashboard/movement` contract.

- [ ] **Step 1: Extend the reports test fixture with fixed movement receipt, issue, and adjustment documents.**

Create transactions on known local dates in the 30-day fixed window. The fixed totals are receipts `15`, issues `13`, and adjustments excluded.

- [ ] **Step 2: Add movement role, authentication, period, and empty-data tests.**

Assert Admin `200`, Storekeeper `200`, unauthenticated `401`, omitted period `30`, 7/30/90 valid periods, invalid/repeated periods `400`, and empty transaction result with zero buckets.

- [ ] **Step 3: Add fixed movement bucket assertions.**

For a known 30-day window assert Day 1 receipt `12`/issue `5`, Day 2 receipt `3`/issue `0`, Day 3 receipt `0`/issue `8`, all intervening and remaining buckets zero, and 90-day bucket totals equal `15` in and `13` out.

- [ ] **Step 4: Add the Asia/Manila local-midnight test.**

Mock local now to `2026-01-11 12:00 UTC`, create a transaction exactly at `2026-01-04 16:00 UTC` and one at `2026-01-04 15:59:59 UTC`, then assert the exact-midnight transaction is included in `2026-01-05` and the preceding transaction is excluded.

- [ ] **Step 5: Run focused tests and verify they fail for missing movement URL/service behavior.**

Run: `cd backend && python manage.py test apps.reports.test_api.DashboardSection5CTests.test_movement_fixed_buckets`
Expected: FAIL with missing endpoint or missing response fields.

### Task 2: Implement movement service and API

**Files:**
- Modify: `backend/apps/reports/services.py`
- Modify: `backend/apps/reports/serializers.py`
- Modify: `backend/apps/reports/views.py`
- Modify: `backend/apps/reports/urls.py`

**Interfaces:**
- Consumes: `get_business_window(period_days)` from the existing service.
- Produces: `get_dashboard_movement(period_days) -> dict`
- Response shape: `{"period_days": int, "bucket": "day"|"week", "buckets": list[dict]}`

- [ ] **Step 1: Add `DashboardMovementPeriodSerializer` with ChoiceField choices `"7"`, `"30"`, `"90"` and default `"30"`.**

- [ ] **Step 2: Add `DashboardMovementView` and route `dashboard/movement` using `IsActiveUser`.**

Reject repeated period values and return the standard validation response shape.

- [ ] **Step 3: Implement `get_dashboard_movement(period_days)` with UTC-aware business-window bounds.**

Generate daily buckets for 7/30 and populate receipt/issue totals. Generate Monday-aligned ISO weeks for 90, returning no bucket outside the window. Use only ORM filters and aggregates.

- [ ] **Step 4: Run movement tests and verify they pass.**

Run: `cd backend && python manage.py test apps.reports.test_api.DashboardSection5CTests`
Expected: PASS for the movement test methods.

### Task 3: Add category value and low-stock endpoint tests

**Files:**
- Modify: `backend/apps/reports/tests/test_api.py`

**Interfaces:**
- Consumes: fixed categories, products, and open PO items.
- Produces: value-by-category and low-stock endpoint contracts.

- [ ] **Step 1: Add category fixture with Phones `1150.00`, Accessories `200.00`, and zero-stock Audio.**

- [ ] **Step 2: Add value-by-category tests for roles, auth, fixed values, inactive exclusion, descending sorting, and empty data.**

Assert Phones then Accessories, inactive product excluded, and zero-stock Audio omitted.

- [ ] **Step 3: Add low-stock fixture P2 and P4 with fixed on-order quantities `4` and `6`.**

- [ ] **Step 4: Add low-stock tests for role/auth/empty data and assert P2 then P4 by equal shortfall and SKU.**

Assert no out-of-stock or inactive products are returned.

- [ ] **Step 5: Run focused tests and verify missing endpoints fail.**

Run: `cd backend && python manage.py test apps.reports.test_api.DashboardSection5CTests.test_value_by_category apps.reports.test_api.DashboardSection5CTests.test_low_stock`
Expected: FAIL before endpoint implementation.

### Task 4: Implement category value and low-stock services and APIs

**Files:**
- Modify: `backend/apps/reports/services.py`
- Modify: `backend/apps/reports/views.py`
- Modify: `backend/apps/reports/urls.py`

**Interfaces:**
- Produces: `get_dashboard_value_by_category() -> list[dict]`
- Produces: `get_dashboard_low_stock() -> list[dict]`

- [ ] **Step 1: Implement category ORM aggregation by active products, expression `quantity_on_hand * unit_cost`, descending value/name sorting.**

Omit categories whose active-stock value is `0.00`.

- [ ] **Step 2: Implement low-stock active-product filtering and on-order aggregation across open PO items.**

Sort by descending shortfall and ascending SKU.

- [ ] **Step 3: Add thin views and routes for `dashboard/value-by-category` and `dashboard/low-stock`.**

- [ ] **Step 4: Run category and low-stock tests and verify pass.**

Run: `cd backend && python manage.py test apps.reports.test_api.DashboardSection5CTests`
Expected: PASS for category and low-stock test methods.

### Task 5: Add open PO and recent-activity endpoint tests

**Files:**
- Modify: `backend/apps/reports/tests/test_api.py`

**Interfaces:**
- Consumes: open and closed POs plus stock documents/transactions.
- Produces: open-PO and recent-activity contracts.

- [ ] **Step 1: Add open PO fixtures for old overdue, future partial, missing date, received, and draft POs.**

- [ ] **Step 2: Add open-PO fixed assertions for quantities, values, overdue flags, and sort order.**

Assert OLD-ORDERED first, FUTURE-PARTIAL second, NO-DATE last.

- [ ] **Step 3: Create 11 documents and assert recent activity returns the newest 10 in created-at descending order.**

Add an exact tie case and assert ID descending breaks ties.

- [ ] **Step 4: Add role/auth/empty-data tests for both endpoints.**

- [ ] **Step 5: Run focused tests and verify they fail before implementation.**

Run: `cd backend && python manage.py test apps.reports.test_api.DashboardSection5CTests.test_open_purchase_orders apps.reports.test_api.DashboardSection5CTests.test_recent_activity`
Expected: FAIL before endpoint implementation.

### Task 6: Implement open PO and recent-activity services and APIs

**Files:**
- Modify: `backend/apps/reports/services.py`
- Modify: `backend/apps/reports/views.py`
- Modify: `backend/apps/reports/urls.py`

**Interfaces:**
- Produces: `get_dashboard_open_purchase_orders() -> list[dict]`
- Produces: `get_dashboard_recent_activity() -> list[dict]`

- [ ] **Step 1: Implement open-PO aggregation by PO status and item remaining quantity/value.**

Mark overdue using the business timezone date; sort overdue, dated, missing-date, then PO number.

- [ ] **Step 2: Implement recent activity query for latest 10 stock documents and absolute ledger units.**

Include username and null reason code for non-issue documents.

- [ ] **Step 3: Add thin views and routes for both endpoints.**

- [ ] **Step 4: Run reports tests and verify pass.**

Run: `cd backend && python manage.py test apps.reports`
Expected: PASS for existing summary and all Section 5C endpoints.

### Task 7: Complete OpenAPI and verification

**Files:**
- Modify: `backend/apps/reports/views.py`
- Modify: `backend/apps/reports/serializers.py`

- [ ] **Step 1: Add OpenAPI summaries/descriptions and movement period parameter documentation.**

- [ ] **Step 2: Run Django checks and migration check.**

Run: `cd backend && python manage.py check`
Expected: `System check identified no issues (0 silenced).`

Run: `cd backend && python manage.py makemigrations --check --dry-run`
Expected: `No changes detected`

- [ ] **Step 3: Run the reports test suite.**

Run: `cd backend && python manage.py test apps.reports`
Expected: PASS. If Oracle test infrastructure is unavailable, record the exact infrastructure error instead of claiming pass.

- [ ] **Step 4: Review the branch diff for deferred-widget absence and ORM-only queries.**

Confirm no top-movers, slow-stock, integrity-check code, raw SQL, model additions, or migrations.
