# Suppliers Phase 4C Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Apply minimal theme-consistent polish to the Suppliers page while preserving all current data, URL filtering, dialog, and role behavior.

**Architecture:** Keep the existing Suppliers page, `DataTable`, status badge, hooks, and dialog. Replace only the Admin create action with the shared `Button` labelled “New supplier”; extend the page tests to pin the accessible action and existing `is_active` URL-to-hook mapping.

**Tech Stack:** React, TypeScript, Tailwind CSS, Vitest, React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-20-suppliers-4c-design.md`

## Global Constraints

- “Storekeepers are read-only on categories, products, and suppliers.”
- Supplier list reads are authenticated; supplier create and update/deactivate are Admin-only.
- Preserve `is_active`, `page`, and `page_size` query behavior and the current Admin edit dialog.
- Do not add a visible filter control, image thumbnails, new actions, or a new supplier workflow.
- Do not change backend behavior, API contracts, schemas, database objects, or dependencies.
- Reuse existing shared components and theme tokens.

## Review Focus

- `?is_active=true`, `?is_active=false`, and no valid `is_active` value must continue to map to `true`, `false`, and `undefined` respectively; the page test will assert each hook argument.
- Storekeepers must not see the create or edit action; keep the existing role test.
- Admin create/edit wiring must remain unchanged; keep existing dialog tests and manually verify the active checkbox can deactivate/reactivate.
- The new action label must remain accessible and explicit; the focused test will query “New supplier”.
- At narrow widths, the header/action and existing horizontally scrollable table must not cause page-level overflow; verify manually because jsdom does not measure layout.

---

### Task 1: Polish the Suppliers create action

**Files:**
- Modify: `frontend/src/features/suppliers/pages/SuppliersPage.tsx`
- Test: `frontend/src/features/suppliers/pages/SuppliersPage.test.tsx`

**Interfaces:**
- Consumes: Existing `Button` from `@/components/ui/button`, `useSearchParams`, `useSuppliers`, `StatusBadge`, `useAuth`, and `SupplierDialog`.
- Produces: The Admin-only create action is a shared primary button named “New supplier”; the supplier query arguments and all other page interfaces remain unchanged.

- [ ] **Step 1: Update the focused page tests**

In `SuppliersPage.test.tsx`, update every create-action query to use the accessible name `New supplier`. Capture the arguments passed to `useSuppliers` and use `it.each` to assert that the page passes `is_active: true`, `is_active: false`, or `undefined` for `/suppliers?is_active=true`, `/suppliers?is_active=false`, `/suppliers`, and `/suppliers?is_active=invalid` respectively, always retaining `page_size: 20`. Keep existing row, role, create-dialog, and edit-dialog assertions.

- [ ] **Step 2: Run the focused tests and confirm the changed action test fails**

Run from `frontend`:

```powershell
npm run test -- --run src/features/suppliers/pages/SuppliersPage.test.tsx src/features/suppliers/api.test.ts
```

Expected: the Admin-action test fails because the current button is still named `New`; the active-filter assertions and existing supplier API tests pass.

- [ ] **Step 3: Use the shared button in `SuppliersPage.tsx`**

Import `Button` from `@/components/ui/button` and replace the custom create `<button>` with `<Button onClick={openCreate}>New supplier</Button>`. Keep it conditional on `role === 'admin'`. Do not change the `is_active` parsing, hook arguments, columns, status badge, or `SupplierDialog` props.

- [ ] **Step 4: Run the focused tests**

Run the same focused test command. Expected: all Supplier page and API tests pass, including the Admin create/edit and Storekeeper read-only cases.

- [ ] **Step 5: Run checkpoint checks**

From `frontend`, run `npm run test -- --run`, `npm run typecheck`, `npm run lint`, and `npm run build`. From `backend`, run `python manage.py check`. From the repository root, run `git diff --check`. Expected: all commands pass; report any existing warnings accurately.

- [ ] **Step 6: Manually review the page**

As Admin, open Suppliers; verify “New supplier” opens the existing creation dialog. Open an existing supplier, turn off Active, save, and verify it becomes Inactive; repeat to reactivate. Check URLs with `?is_active=true`, `?is_active=false`, and no filter and confirm the results match. As Storekeeper, verify supplier rows remain visible but New/Edit are absent. Check 320px, 375px, 768px, 1024px, and 1440px widths for page-level horizontal overflow and confirm the table retains its existing responsive behavior.
