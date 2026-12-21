# Categories Phase 4B Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Apply minimal theme-consistent polish to the Categories page without changing its table, dialog, API, or role behavior.

**Architecture:** Keep the existing Categories page and shared `DataTable`. Replace the page's custom create button with the shared `Button` component and use the explicit accessible label “New category”; preserve all existing columns, hooks, and dialog wiring.

**Tech Stack:** React, TypeScript, Tailwind CSS, Vitest, React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-20-categories-4b-design.md`

## Global Constraints

- “Storekeepers are read-only on categories, products, and suppliers.”
- Preserve the existing category API, validation, query-state handling, and Admin dialog behavior.
- Do not add category thumbnails to the table or add search, filtering, pagination changes, or new actions.
- Do not change backend behavior, API contracts, schemas, database objects, or dependencies.
- Reuse existing shared components and theme tokens.

## Review Focus

This presentational change introduces no new data or mutation paths. The relevant regression risks are already covered by the Categories page tests: Admin create/edit behavior, Storekeeper read-only visibility, and the category row. The changed accessible action name is pinned by updating the Admin-action test. At desktop and narrow widths, manually confirm the heading/action and existing table remain usable; no layout behavior is intentionally changed.

---

### Task 1: Polish the Categories create action

**Files:**
- Modify: `frontend/src/features/categories/pages/CategoriesPage.tsx`
- Test: `frontend/src/features/categories/pages/CategoriesPage.test.tsx`

**Interfaces:**
- Consumes: Existing `Button` from `@/components/ui/button`, `useAuth`, `useCategories`, and `CategoryDialog`.
- Produces: The Admin-only page action is exposed as a shared primary button named “New category”; no other page interface changes.

- [ ] **Step 1: Update the focused page test**

In `CategoriesPage.test.tsx`, update every create-action query to use the accessible name `New category`, including the Admin visibility assertion, Storekeeper absence assertion, and create-dialog interaction. Keep the existing row and edit-dialog assertions.

- [ ] **Step 2: Run the focused test and confirm it fails**

Run from `frontend`:

```powershell
npm run test -- --run src/features/categories/pages/CategoriesPage.test.tsx
```

Expected: the Admin-action test fails because the current button is still named `New`.

- [ ] **Step 3: Use the shared button in `CategoriesPage.tsx`**

Import `Button` from `@/components/ui/button` and replace the custom create `<button>` with `<Button onClick={openCreate}>New category</Button>`. Keep it conditional on `role === 'admin'`; do not change the table columns or `CategoryDialog` props.

- [ ] **Step 4: Run the focused test**

Run the same focused test command. Expected: all `CategoriesPage` tests pass, including the Admin create/edit dialog and Storekeeper read-only cases.

- [ ] **Step 5: Run checkpoint checks**

From `frontend`, run `npm run typecheck`, `npm run lint`, and `npm run build`. From `backend`, run `python manage.py check`. From the repository root, run `git diff --check`. Expected: all commands pass; report any existing warnings accurately.

- [ ] **Step 6: Manually review the page**

As Admin, open Categories and verify “New category” opens the existing creation dialog and Edit still opens the selected category. As Storekeeper, verify neither action appears. Check 320px, 375px, 768px, 1024px, and 1440px widths for page-level horizontal overflow and confirm the existing table remains usable.
