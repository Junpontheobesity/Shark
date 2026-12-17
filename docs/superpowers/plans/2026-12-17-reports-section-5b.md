# Reports Section 5B Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement `GET /api/v1/dashboard/summary` with fixed KPI and alert calculations.

**Architecture:** Keep the reports app read-only. A thin DRF view validates `period` and delegates to an ORM aggregation service, with a serializer-shaped response.

**Tech Stack:** Django, DRF, Django ORM, pytest-django/Django TestCase.

**Spec:** `prompts/reports-section-5b.md`

## Global Constraints

- ORM aggregation only; no raw SQL and no new tables or migrations.
- Both active roles may call the endpoint; unauthenticated calls receive 401.
- Period accepts 7, 30, or 90 days only and uses configured business timezone day boundaries.
- Losses include damaged-lost issue quantities and negative adjustment quantities only.

## Review Focus

- Invalid period values must return the standard 400 shape.
- Business-timezone boundaries must include/exclude the correct local days.
- Open PO outstanding values must exclude received, cancelled, and draft POs.
- Inactive products must not affect stock or stock alerts.
- Empty datasets must return decimal `"0.00"` values and integer zero counts.

---

### Task 1: Add dashboard summary tests

**Files:**
- Create: `backend/apps/reports/tests/test_api.py`
- Create: `backend/apps/reports/tests/__init__.py`
- Modify: `backend/config/settings/base.py`

- [ ] Write fixed-dataset tests for all summary numbers and both roles.
- [ ] Write invalid-period, unauthenticated, empty-dataset, and timezone-boundary tests.
- [ ] Run `python manage.py test apps.reports` and confirm the new tests fail because the route or implementation is missing.

### Task 2: Implement summary calculations

**Files:**
- Create: `backend/apps/reports/serializers.py`
- Create: `backend/apps/reports/services.py`
- Modify: `backend/config/settings/base.py`

- [ ] Implement validated period days and business-timezone window calculation.
- [ ] Implement active product stock value and low/out counts with ORM aggregates.
- [ ] Implement open PO count/outstanding value and overdue PO count.
- [ ] Implement period losses with ORM aggregation expressions.

### Task 3: Add the API route

**Files:**
- Create: `backend/apps/reports/views.py`
- Create: `backend/apps/reports/urls.py`
- Modify: `backend/config/urls.py`

- [ ] Add the active-user-only summary view.
- [ ] Register `dashboard/summary/` under the reports app and `/api/v1/`.
- [ ] Run `python manage.py test apps.reports` and confirm fixed-dataset tests pass.

### Task 4: Verify the section

**Files:**
- Modify only files necessary for fixes found by verification.

- [ ] Run `python manage.py check`.
- [ ] Run `python manage.py makemigrations --check --dry-run`.
- [ ] Run `python manage.py test apps.reports`.
- [ ] Perform a final diff review for raw SQL, migrations, and role leakage.
