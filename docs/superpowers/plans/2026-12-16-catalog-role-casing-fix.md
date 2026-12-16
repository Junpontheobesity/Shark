# Catalog Role Casing Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Normalize uppercase backend roles in the frontend authentication boundary so admin and storekeeper controls work.

**Architecture:** Add one typed role-normalization helper in the auth API module and apply it in `getCurrentUser()`. UI role checks and backend permissions remain unchanged.

**Tech Stack:** React, TypeScript, Vitest, Axios, Django roles.

**Spec:** `docs/superpowers/specs/2026-12-16-catalog-role-casing-fix-design.md`

## Global Constraints

- Preserve the existing lowercase frontend `AuthRole` values: `admin` and `storekeeper`.
- Preserve uppercase Django role values in the backend.
- Keep backend permissions authoritative.
- Do not alter product CRUD, deactivation, or routing behavior.

## Review Focus

- Unknown role values must not silently become a privileged role.
- Uppercase `ADMIN` must restore all existing lowercase admin checks.
- Uppercase `STOREKEEPER` must preserve existing read-only UI behavior.
- Existing lowercase API test fixtures must remain compatible.

---

### Task 1: Add failing auth role normalization tests

**Files:**
- Modify: `frontend/src/features/auth/api.test.ts`

**Interfaces:**
- Consumes: existing `getCurrentUser()` API function.
- Produces: no new exported interface for the test; assertions cover `AuthUser.role`.

- [ ] **Step 1: Update the current-user test to return the backend uppercase admin role**

Change the mocked `/auth/me/` data in `frontend/src/features/auth/api.test.ts` from `role: 'admin'` to `role: 'ADMIN'`, while preserving the expected result `role: 'admin'`.

- [ ] **Step 2: Add a storekeeper normalization assertion**

Add a separate test named `normalizes an uppercase storekeeper role from the auth API` that mocks `/auth/me/` with `role: 'STOREKEEPER'` and expects `role: 'storekeeper'`.

- [ ] **Step 3: Run the focused auth API test**

Run:

```powershell
Set-Location D:\Project\Shark\frontend
npm run test -- --run src/features/auth/api.test.ts
```

Expected: the uppercase-admin test fails because `getCurrentUser()` currently returns `ADMIN`, and the storekeeper test fails for the same reason.

### Task 2: Implement role normalization at the auth boundary

**Files:**
- Modify: `frontend/src/features/auth/api.ts`

**Interfaces:**
- Produces: `normalizeAuthRole(role: string): AuthRole`
- Produces: `getCurrentUser(): Promise<AuthUser>` with normalized `role`

- [ ] **Step 1: Export a typed role normalizer**

In `frontend/src/features/auth/api.ts`, add `normalizeAuthRole(role: string): AuthRole`.

- [ ] **Step 2: Map only known backend role values**

Map exactly:

- `ADMIN` -> `admin`
- `STOREKEEPER` -> `storekeeper`

For an unknown value, throw `ApiError` with `code: 'unexpected_error'`, message `Unexpected authentication role.`, and `details: {}`.

- [ ] **Step 3: Normalize the `/auth/me/` response**

In `getCurrentUser()`, read the response into an unknown-role shape, call `normalizeAuthRole`, and return an `AuthUser` whose only role transform is lowercase. Preserve `id`, `username`, `full_name`, `email`, `is_active`, and any existing fields.

- [ ] **Step 4: Run the focused auth API test**

Run:

```powershell
Set-Location D:\Project\Shark\frontend
npm run test -- --run src/features/auth/api.test.ts
```

Expected: both uppercase role tests pass.

### Task 3: Verify product UI role behavior

**Files:**
- Test: `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- Test: `frontend/src/app/router.test.tsx`

**Interfaces:**
- Consumes: normalized `AuthRole` from `AuthProvider`.
- Produces: existing admin/storekeeper product controls.

- [ ] **Step 1: Confirm existing product tests cover both roles**

Run:

```powershell
Set-Location D:\Project\Shark\frontend
npm run test -- --run src/features/products/pages/ProductsListPage.test.tsx src/app/router.test.tsx
```

Expected: existing admin Add/Edit/status tests pass and Storekeeper mutation controls remain hidden.

### Task 4: Run repository frontend and backend verification

**Files:**
- No further file changes unless verification exposes a defect.

- [ ] **Step 1: Run frontend typecheck**

```powershell
Set-Location D:\Project\Shark\frontend
npm run typecheck
```

Expected: exit code `0`.

- [ ] **Step 2: Run frontend lint**

```powershell
npm run lint
```

Expected: exit code `0`.

- [ ] **Step 3: Run the frontend test suite**

```powershell
npm run test -- --run
```

Expected: all tests pass.

- [ ] **Step 4: Run the frontend build**

```powershell
npm run build
```

Expected: successful production build.

- [ ] **Step 5: Run backend check**

```powershell
Set-Location D:\Project\Shark\backend
python manage.py check
```

Expected: Django system check reports no issues.
