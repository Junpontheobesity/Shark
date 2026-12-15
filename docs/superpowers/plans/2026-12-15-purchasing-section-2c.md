# Purchasing Models and Supplier CRUD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the approved Supplier, PurchaseOrder, and PurchaseOrderItem models plus supplier CRUD APIs and focused tests.

**Architecture:** Keep the Django purchasing app responsible for purchasing persistence and supplier API validation. DRF viewsets remain thin; model metadata owns database constraints and PO number uniqueness remains protected by the database unique constraint.

**Tech Stack:** Django, Django REST Framework, django-filter, drf-spectacular, Oracle

**Spec:** [prompts/purchasing-section-2c.md](../../../prompts/purchasing-section-2c.md)

## Global Constraints

- Oracle is the source of truth; do not add tables or columns outside the approved design.
- Every stock-meaningful write remains out of scope; implement no receive, issue, adjust, or PO action endpoints.
- Admin can fully manage suppliers; storekeepers may only read suppliers.
- Supplier and PO FKs use `PROTECT`.
- No hard-delete route for suppliers.
- PO status is limited to DRAFT, ORDERED, PARTIALLY_RECEIVED, RECEIVED, and CANCELLED.
- PO numbers start with `PO-`, are generated server-side, and are unique.

## Review Focus

- PO number generation under repeated creates: verify prefixes and uniqueness, owned by model tests.
- Database constraints must reject invalid quantities and status values even outside the API, owned by model tests.
- Supplier uniqueness and deactivation: verify duplicate names and retained rows, owned by model/API tests.
- Role boundaries: verify storekeepers receive 403 and unauthenticated callers receive 401, owned by supplier API tests.
- No destructive or status-changing route: verify DELETE and PO routes are absent, owned by API tests and URL inspection.

---

### Task 1: Purchasing Model Tests and Constraints

**Files:**
- Create: `backend/apps/purchasing/tests/__init__.py`
- Create: `backend/apps/purchasing/tests/test_models.py`
- Create: `backend/apps/purchasing/models.py`
- Create: `backend/apps/purchasing/migrations/0001_initial.py`

**Interfaces:**
- Consumes: `apps.catalog.models.Product`, `apps.accounts.models.User`
- Produces: `Supplier`, `PurchaseOrder`, `PurchaseOrderItem`

- [ ] **Step 1: Write model tests for supplier uniqueness/deactivation, PO generation/uniqueness, item constraints, status checks, and protected supplier deletion.**

- [ ] **Step 2: Run `python manage.py test apps.purchasing.tests.test_models -v 2` from `backend/`; expected to fail because purchasing models do not exist.**

- [ ] **Step 3: Implement the three models and explicit constraints.**

- [ ] **Step 4: Generate `backend/apps/purchasing/migrations/0001_initial.py`, inspect it, and migrate it.**

- [ ] **Step 5: Run `python manage.py test apps.purchasing.tests.test_models -v 2`; expected all model tests pass.**

### Task 2: Supplier API Tests

**Files:**
- Create: `backend/apps/purchasing/tests/test_api.py`
- Create: `backend/apps/purchasing/serializers.py`
- Create: `backend/apps/purchasing/views.py`
- Create: `backend/apps/purchasing/urls.py`
- Modify: `backend/config/urls.py`

**Interfaces:**
- Consumes: `Supplier`, `IsActiveUser`, `IsAdmin`, `StandardPagination`
- Produces: `SupplierSerializer`, `SupplierViewSet`, `/api/v1/suppliers/` routes

- [ ] **Step 1: Write API tests for admin create/update/deactivate, storekeeper read/write permissions, unauthenticated access, filtering, missing DELETE route, and OpenAPI supplier paths.**

- [ ] **Step 2: Run `python manage.py test apps.purchasing.tests.test_api -v 2` from `backend/`; expected to fail because the supplier serializer, viewset, and routes do not exist.**

- [ ] **Step 3: Implement `SupplierSerializer`, `SupplierViewSet`, purchasing URLs, and root URL inclusion.**

- [ ] **Step 4: Run `python manage.py test apps.purchasing.tests.test_api -v 2`; expected all supplier API tests pass.**

### Task 3: Migration and Full Purchasing Verification

**Files:**
- Modify: none beyond files from Tasks 1 and 2
- Test: `backend/apps/purchasing/tests/test_models.py`
- Test: `backend/apps/purchasing/tests/test_api.py`

- [ ] **Step 1: Run `python manage.py migrate`, `python manage.py check`, and `python manage.py makemigrations --check --dry-run`.**

- [ ] **Step 2: Run `python manage.py test apps.purchasing.tests -v 2` and `python -m pytest apps/purchasing/tests -v`.**

- [ ] **Step 3: Generate the OpenAPI schema and verify `/api/v1/suppliers/` summaries are present.**

- [ ] **Step 4: Inspect the final git diff and run the final backend verification commands from `backend/`.**
