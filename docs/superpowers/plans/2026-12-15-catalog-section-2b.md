# Catalog Section 2B Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add authenticated category and product CRUD APIs with role permissions, catalog filters, pagination, deactivation, OpenAPI summaries, and focused tests.

**Architecture:** Thin DRF viewsets use existing model constraints and shared permissions/pagination/error handling. Serializers validate API input and ProductViewSet applies django-filter/search filtering plus BR-14 low-stock logic. No catalog business writes move outside the API boundary.

**Tech Stack:** Django, Django REST Framework, django-filter, drf-spectacular, pytest-django

**Spec:** `prompts/catalog-section-2b.md`

## Global Constraints

- All routes remain under `/api/v1/`.
- Every route requires an active authenticated user except login and refresh.
- Admin has full category/product access; storekeeper has read-only catalog access.
- Missing/invalid JWT is `401 not_authenticated`; wrong role is `403 permission_denied`.
- Products are deactivated through `PATCH`, never hard-deleted.
- Low stock is active products with `0 < quantity_on_hand <= reorder_level` (BR-14).
- List pagination defaults to 20 and caps `page_size` at 100.
- OpenAPI summaries exist on every exposed list/detail/write endpoint.
- Do not implement suppliers, sales, serial behavior, variants, or stock history.

## Review Focus

- Deactivate one product and verify the row remains persisted and inactive: `test_admin_can_deactivate_product`.
- Filter low stock and exclude inactive/out-of-stock rows: `test_low_stock_filter`.
- Reject category and product writes for storekeepers: `test_storekeeper_catalog_writes_return_403`.
- Reject unauthenticated catalog reads and writes: `test_unauthenticated_catalog_requests_return_401`.
- Cap overlarge page sizes rather than allowing unbounded result sets: `test_page_size_is_capped`.

---

### Task 1: Add Catalog API Contract Tests

**Files:**
- Create: `backend/apps/catalog/tests/test_api.py`
- Modify: `backend/apps/accounts/tests/test_permission_matrix.py`

**Interfaces:**
- Consumes: existing `User`, `Category`, `Product`, `RefreshToken`, `StandardPagination`, `IsAdmin`, `IsActiveUser`.
- Produces: API behavior expectations for `/api/v1/categories/` and `/api/v1/products/`.

- [ ] **Step 1: Add category/product API setup with admin and storekeeper users and two categories.**

Create users with existing `RefreshToken` authentication pattern. Create an active and inactive low-stock product, an out-of-stock product, and a normal product.

- [ ] **Step 2: Add tests that fail until category and product viewsets exist.**

Add tests for admin create/PATCH, storekeeper denied writes, unauthenticated denied reads/writes, deactivation persistence, exact category filtering, case-insensitive SKU/name search, BR-14 low-stock filtering, active-state filtering, default pagination, page-size capping, and absence of DELETE.

- [ ] **Step 3: Run the focused tests and verify they fail for missing catalog URLs/viewsets.**

Run: `cd backend && python -m pytest apps/catalog/tests/test_api.py apps/accounts/tests/test_permission_matrix.py -v`

Expected: catalog URL failures or 404 responses, not implementation success.

- [ ] **Step 4: Extend the existing permission-matrix test with catalog list/detail/create/PATCH cases for storekeeper, unauthenticated, and admin.**

The matrix should assert the existing `{code,message,details}` error shape for 401/403 responses.

### Task 2: Add Serializers

**Files:**
- Create: `backend/apps/catalog/serializers.py`

**Interfaces:**
- Consumes: `apps.catalog.models.Category`, `apps.catalog.models.Product`.
- Produces: `CategorySerializer`, `ProductSerializer`.

- [ ] **Step 1: Add `CategorySerializer` with id, timestamps, and category fields read-only where appropriate.**

Unknown fields must be rejected. `id`, `created_at`, and `updated_at` must be read-only.

- [ ] **Step 2: Add `ProductSerializer` with id, cached quantity, timestamps, and created fields read-only as specified.**

Fields: `id`, `sku`, `name`, `category`, `description`, `unit_cost`, `selling_price`, `reorder_level`, `quantity_on_hand`, `tracks_serial`, `is_active`, `created_at`, `updated_at`.

Reject unknown fields by checking `data.keys()` before DRF validation, matching the account serializer pattern.

### Task 3: Add Category and Product ViewSets and URLs

**Files:**
- Create: `backend/apps/catalog/views.py`
- Create: `backend/apps/catalog/urls.py`
- Modify: `backend/config/urls.py`

**Interfaces:**
- Consumes: `CategorySerializer`, `ProductSerializer`, `IsActiveUser`, `IsAdmin`, `StandardPagination`, django-filter search backend.
- Produces: category and product list/detail/create/PATCH routes only.

- [ ] **Step 1: Implement `CategoryViewSet` with active-user reads and admin writes.**

Expose list/retrieve/create/partial update only. Do not expose full update or destroy.

- [ ] **Step 2: Implement `ProductViewSet` with active-user reads and admin writes.**

Expose list/retrieve/create/partial update only. Add `SearchFilter` for `search` over `sku` and `name`. Implement exact `category` and `is_active` filtering and BR-14 `low_stock=true` filtering.

- [ ] **Step 3: Add drf-spectacular summaries and filter parameter documentation on every exposed action.**

Use `extend_schema` for list/retrieve/create/partial update on both viewsets.

- [ ] **Step 4: Register catalog routes under `/api/v1/`.**

Add `path("api/v1/", include("apps.catalog.urls"))` to `backend/config/urls.py`.

- [ ] **Step 5: Run the catalog and permission-matrix tests.**

Run: `cd backend && python -m pytest apps/catalog/tests/test_api.py apps/accounts/tests/test_permission_matrix.py -v`

Expected: all focused tests pass.

### Task 4: Verify OpenAPI and Repository Checks

**Files:**
- Modify: none unless verification identifies a required mismatch.

- [ ] **Step 1: Run Django system checks and migration dry-run.**

Run: `cd backend && python manage.py check`

Expected: exit code 0 and no system errors.

Run: `cd backend && python manage.py makemigrations --check --dry-run`

Expected: no model changes; this section does not require migrations.

- [ ] **Step 2: Generate and inspect the OpenAPI schema.**

Run: `cd backend && python manage.py spectacular --file schema.yml`

Expected: exit code 0, with category/product paths and summaries.

- [ ] **Step 3: Run the backend test suite area.**

Run: `cd backend && python manage.py test apps.catalog.tests.test_api apps.accounts.tests.test_permission_matrix`

Expected: all catalog and permission-matrix tests pass.
