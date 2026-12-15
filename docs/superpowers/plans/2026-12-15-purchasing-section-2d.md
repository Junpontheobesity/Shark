# Purchase Order Lifecycle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add purchase-order CRUD with nested lines, DRAFT-only edits, mark-ordered/cancel actions, and role and transition tests.

**Architecture:** DRF serializers validate input and shape responses; thin views call purchasing services; purchasing services own PO lifecycle writes and status guards inside transactions.

**Tech Stack:** Django, Django REST Framework, django-filter, drf-spectacular, pytest-django, Oracle

**Spec:** [prompts/purchasing-section-2d.md](../../../prompts/purchasing-section-2d.md)

## Global Constraints

- Purchase-order writes are admin-only; list/retrieve is available to both active roles.
- Lines are editable only while status is DRAFT.
- Status changes only through `create_po`, `update_po`, `mark_ordered`, and `cancel`.
- No receiving, stock, serial, sales, or adjustment behavior.
- Invalid lifecycle transitions return `409` with `invalid_status_transition`.

## Review Focus

- Replacing nested lines must not merge stale line rows or allow duplicate products.
- Non-DRAFT update and illegal actions must leave status and lines unchanged.
- Storekeepers must receive 403 for every write/action route.
- Readonly fields must not allow status or received quantity writes.
- Cancelled partial POs must preserve already received quantities.

---

### Task 1: Status transition exception

**Files:**
- Modify: `backend/core/exceptions.py`
- Test: `backend/core/tests/test_api_contract.py`

- [ ] **Step 1: Add a test that `InvalidStatusTransition` maps to 409 and `invalid_status_transition`.**
- [ ] **Step 2: Run the core exception test and verify it fails before implementation.**
- [ ] **Step 3: Add `InvalidStatusTransition(APIException)` and map it in `custom_exception_handler`.**
- [ ] **Step 4: Run the core exception test and verify it passes.**

### Task 2: PO lifecycle service tests

**Files:**
- Create: `backend/apps/purchasing/tests/test_services.py`
- Create: `backend/apps/purchasing/services.py`

**Interfaces:**
- `create_po(*, actor: User, supplier_id: int, lines: list[dict], order_date=None, expected_date=None, notes=None) -> PurchaseOrder`
- `update_po(*, po: PurchaseOrder, actor: User, validated_data: dict) -> PurchaseOrder`
- `mark_ordered(*, po: PurchaseOrder) -> PurchaseOrder`
- `cancel(*, po: PurchaseOrder) -> PurchaseOrder`

- [ ] **Step 1: Add service tests for create, DRAFT update, line replacement, all legal transitions, all illegal transitions, readonly service guards, and partial cancel preservation.**
- [ ] **Step 2: Run `python manage.py test apps.purchasing.tests.test_services -v 2` and verify failures before implementation.**
- [ ] **Step 3: Implement the four service functions with transactions and locked PO/item lookups.**
- [ ] **Step 4: Run the service tests and verify they pass.**

### Task 3: PO serializers and API

**Files:**
- Modify: `backend/apps/purchasing/serializers.py`
- Modify: `backend/apps/purchasing/views.py`
- Modify: `backend/apps/purchasing/urls.py`
- Modify: `backend/apps/purchasing/tests/test_api.py`

- [ ] **Step 1: Add API tests for admin create/update/actions, storekeeper reads/writes, 401/403/409 responses, readonly status, and route absence.**
- [ ] **Step 2: Run `python manage.py test apps.purchasing.tests.test_api -v 2` and verify failures before implementation.**
- [ ] **Step 3: Implement line, create, update, response serializers with readonly lifecycle fields and nested-line validation.**
- [ ] **Step 4: Implement thin CRUD/action view methods that call the services and enforce IsAdmin/IsActiveUser.**
- [ ] **Step 5: Run PO API tests and core/purchasing tests.**

### Task 4: OpenAPI and verification

**Files:**
- Modify: `backend/schema.yml`

- [ ] **Step 1: Run `python manage.py check`.**
- [ ] **Step 2: Run `python manage.py makemigrations --check --dry-run`; expect no changes.**
- [ ] **Step 3: Run `python manage.py test apps.purchasing.tests core.tests -v 2`.**
- [ ] **Step 4: Run `python -m pytest apps/purchasing/tests core/tests -v`.**
- [ ] **Step 5: Regenerate `backend/schema.yml` and verify PO CRUD/action paths exist without PUT or DELETE.**
