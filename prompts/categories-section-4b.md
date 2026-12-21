# Implementation Prompt: Categories — Phase 4B

## Goal

Apply minimal theme-consistent polish to the Categories page while preserving its existing Name/Description table, Admin dialog, API behavior, and Storekeeper read-only access. Make the Admin create action explicit and consistent with the shared UI by using the existing primary `Button` and labeling it **New category**.

## Skills and design docs read

- `AGENTS.md`
- `.agents/skills/emil-design-eng/SKILL.md`
- Superpowers: brainstorming, writing-plans, executing-plans, and test-driven-development
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` — Phase 4B
- `docs/IMPLEMENTATION-PROGRESS.md` — Phase 4A approved complete; Phase 4B pending prompt approval
- `docs/api/openapi.yml` — category list, create, retrieve, and update permissions/contracts
- `docs/superpowers/specs/2026-12-20-categories-4b-design.md`
- `docs/superpowers/plans/2026-12-20-categories-4b.md`

## Existing code inspected

- `frontend/src/features/categories/pages/CategoriesPage.tsx`
- `frontend/src/features/categories/pages/CategoriesPage.test.tsx`
- `frontend/src/features/categories/components/CategoryDialog.tsx`
- `frontend/src/features/categories/hooks.ts`
- `frontend/src/features/categories/api.ts`
- `frontend/src/types/category.ts`
- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/ui/button.tsx`
- `frontend/package.json`
- `frontend/src/features/suppliers/pages/SuppliersPage.tsx` as an existing catalog-page pattern

## Decisions and assumptions

- Keep the current Name and Description columns and existing `DataTable`.
- Replace only the Categories page's custom create button with `Button` from `@/components/ui/button`, and change its visible/accessibility name from `New` to `New category`.
- Keep the existing `CategoryDialog` unchanged, including its current name, description, image, validation, error, and pending-submit behavior.
- Keep category images within the dialog; do not add thumbnails to list rows.
- Preserve hooks, query parameters, page size, loading/error/empty states, and existing category data.
- Preserve all uncommitted workspace work. Do not revert, overwrite, or reformat unrelated changes.
- No dependencies, API changes, backend changes, or schema changes.

## Visual interpretation

- Preserve the page's simple left-aligned “Categories” heading and table composition.
- Keep the primary action at the right of the heading on wider screens; allow the existing flex layout to adapt at narrow widths.
- Use the shared `Button` default variant so the create action follows the current semantic primary color, focus ring, minimum height, and control styling.
- Keep the existing table surface, row density, typography, and shared responsive/scroll behavior. Do not add a card layout, decorative elements, new theme tokens, or category-image column.
- Follow the app's warm-paper/deep-navy theme and existing spacing. Do not change global typography, shell spacing, motion, or unrelated screens.
- No independent visual redesign is requested. At 320px, 375px, 768px, 1024px, and 1440px, preserve usability and avoid page-level horizontal overflow.

## Implementation requirements

1. In `CategoriesPage.tsx`, import and use the shared `Button` for the Admin-only create action, with visible text “New category”.
2. Keep the Admin-only conditional and `openCreate` behavior unchanged.
3. Keep the existing edit action, columns, `CategoryDialog` props, query, and `DataTable` state handling unchanged.
4. Update all create-action queries in `CategoriesPage.test.tsx` to use the accessible name “New category”. Keep coverage for the category row, Storekeeper action hiding, and create/edit dialog behavior.
5. Do not change `CategoryDialog`, hooks, API client, schemas, types, backend, database, or unrelated components.

## Applicable business and permission rules

- Categories are flat; do not add nesting or variants.
- Storekeepers are read-only on categories.
- Both authenticated roles may read categories. Creating and updating categories are Admin-only in the API; backend enforcement remains authoritative.
- The frontend's hidden controls are presentation only, not an authorization boundary.
- Do not add deletion, new category behavior, or changes to the existing dialog's image controls.

## Security requirements

- Keep existing authenticated category reads and Admin-only API mutations.
- Do not add routes, endpoints, permissions, credentials, or data storage.
- Do not expose tokens or secrets.

## Acceptance criteria

- Admin sees a shared primary button named “New category”; it opens the existing creation dialog.
- Admin can still open the existing edit dialog for a category.
- Storekeeper sees neither the create nor edit control.
- Existing category table columns, query states, data, and dialog behavior remain unchanged.
- No category thumbnails or new workflow are added.
- The page remains usable at 320px, 375px, 768px, 1024px, and 1440px without page-level horizontal overflow.
- Focused category tests, frontend typecheck/lint/build, backend `check`, and `git diff --check` pass. Report exact commands and results; do not claim unrun checks passed.

## Checks to run

From `frontend`:

- `npm run test -- --run src/features/categories/pages/CategoriesPage.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

From `backend`:

- `python manage.py check`

From the repository root:

- `git diff --check`

## Exact manual test steps

1. Log in as Admin and open Categories. Confirm the heading and “New category” action are visible.
2. Select “New category”; confirm the existing creation dialog opens. Close it without saving.
3. Select Edit on a category; confirm the existing edit dialog opens with that category's current values. Close it without saving.
4. Log in as Storekeeper and open Categories. Confirm the same category rows are readable and there are no create or edit controls.
5. Check 320px, 375px, 768px, 1024px, and 1440px widths. Confirm the heading/action remain usable, the table is usable with its existing responsive behavior, and the page has no horizontal overflow.
6. Watch the Django dev server and frontend dev server terminals for errors.
