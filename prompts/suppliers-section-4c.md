# Implementation Prompt: Suppliers — Phase 4C

## Goal

Apply minimal theme-consistent polish to the Suppliers page while preserving all current columns, URL-driven active filtering, the Admin create/edit dialog, and Storekeeper read-only access. Replace the Admin create action with the existing shared primary `Button`, labelled **New supplier**.

## Skills and design docs read

- `AGENTS.md`
- `.agents/skills/emil-design-eng/SKILL.md`
- Superpowers: using-superpowers, brainstorming, writing-plans, executing-plans, and test-driven-development
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` — Phase 4C
- `docs/IMPLEMENTATION-PROGRESS.md` — Phase 4B completed; Phase 4C awaits prompt approval
- `docs/api/openapi.yml` — supplier list/create/retrieve/update permissions and active filter
- `docs/superpowers/specs/2026-12-20-suppliers-4c-design.md`
- `docs/superpowers/plans/2026-12-20-suppliers-4c.md`

## Existing code inspected

- `frontend/src/features/suppliers/pages/SuppliersPage.tsx`
- `frontend/src/features/suppliers/pages/SuppliersPage.test.tsx`
- `frontend/src/features/suppliers/components/SupplierDialog.tsx`
- `frontend/src/features/suppliers/hooks.ts`
- `frontend/src/features/suppliers/api.ts`
- `frontend/src/features/suppliers/api.test.ts`
- `frontend/src/features/suppliers/schemas.ts`
- `frontend/src/types/supplier.ts`
- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/StatusBadge.tsx`
- `frontend/src/components/ui/button.tsx`
- `frontend/package.json`
- `frontend/src/features/categories/pages/CategoriesPage.tsx` as the just-approved shared-button pattern

## Decisions and assumptions

- Keep all current columns: Name, Contact, Phone, Email, Address, Status, and Admin Actions.
- Replace only the Admin create action with the shared `Button` and visible/accessibility name “New supplier”.
- Preserve the current URL mapping: `is_active=true` → `true`, `is_active=false` → `false`, absent or other values → `undefined`; continue passing `page_size: 20` to `useSuppliers`.
- Preserve the current StatusBadge mapping and Admin edit dialog, including its activation checkbox, fields, image behavior, validation, and error/pending handling.
- Do not add a visible filter control or list thumbnails; active filtering continues to be driven by the existing URL parameter.
- Preserve all uncommitted workspace work. Do not revert, overwrite, or reformat unrelated changes.
- No dependencies, API changes, backend changes, or schema changes.

## Visual interpretation

- Preserve the existing left-aligned “Suppliers” heading and current table composition.
- Keep the Admin primary action aligned to the heading on wider screens; allow the existing flex header to adapt at narrow widths.
- Use the shared `Button` default variant so the create action uses existing semantic primary colors, focus ring, minimum height, and control styling.
- Keep the existing table surface, all seven columns, status badge treatment, row density, and shared horizontal-scroll behavior.
- Follow the app's warm-paper/deep-navy theme and existing catalog spacing. Do not add cards, thumbnails, a new filter bar, new theme tokens, or decorative elements.
- At 320px, 375px, 768px, 1024px, and 1440px, preserve usability and avoid page-level horizontal overflow. The existing table viewport may continue to scroll horizontally where required.
- Do not change global typography, shell spacing, motion, or unrelated screens.

## Implementation requirements

1. In `SuppliersPage.tsx`, import and use `Button` from `@/components/ui/button` for the Admin-only create action, with visible text “New supplier”.
2. Keep the Admin-only conditional and `openCreate` behavior unchanged.
3. Keep all columns, `is_active` parsing, `useSuppliers` arguments, `StatusBadge`, error/loading/empty states, and `SupplierDialog` props unchanged.
4. Update every create-action query in `SuppliersPage.test.tsx` to use the accessible name “New supplier”.
5. Add a focused `it.each` test that captures the arguments passed to `useSuppliers` and asserts `is_active: true`, `false`, or `undefined` for the URL states `?is_active=true`, `?is_active=false`, no filter, and `?is_active=invalid`; always assert `page_size: 20`.
6. Preserve tests for Admin visibility, Storekeeper hiding, create-dialog behavior, edit-dialog behavior, and the supplier API filter behavior.
7. Do not modify `SupplierDialog`, API hooks/client, schemas, types, backend, database, or unrelated components.

## Applicable business and permission rules

- Both Admin and Storekeeper may read suppliers.
- Storekeepers are read-only on suppliers.
- Supplier creation and updates, including activation/deactivation, are Admin-only in the API; backend permissions remain authoritative.
- Supplier records are deactivated, not hard-deleted, once referenced.
- Do not add supplier lifecycle actions or alter existing deactivation behavior.

## Security requirements

- Keep existing authenticated supplier reads and Admin-only API mutations.
- Do not add routes, endpoints, permissions, credentials, or data storage.
- Do not treat hidden UI controls as an authorization boundary.
- Do not expose tokens or secrets.

## Acceptance criteria

- Admin sees “New supplier” and can open the existing create dialog.
- Admin can still edit a supplier and use the existing Active checkbox to deactivate/reactivate it.
- Storekeeper sees supplier data but no create/edit controls.
- URL filter mapping for `true`, `false`, absent, and invalid values remains unchanged; every query retains `page_size: 20`.
- All seven table columns and the existing Active/Inactive status treatment remain.
- No visible filter control, image thumbnail, or new workflow is added.
- The page remains usable at the specified widths without page-level horizontal overflow.
- Focused supplier tests, frontend typecheck/lint/build, backend `check`, and `git diff --check` pass. Report exact commands and results; do not claim unrun checks passed.

## Checks to run

From `frontend`:

- `npm run test -- --run src/features/suppliers/pages/SuppliersPage.test.tsx src/features/suppliers/api.test.ts`
- `npm run test -- --run`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

From `backend`:

- `python manage.py check`

From the repository root:

- `git diff --check`

## Exact manual test steps

1. Log in as Admin and open Suppliers. Confirm “New supplier” is visible and opens the existing creation dialog; close without saving.
2. Open Edit for an existing supplier. Confirm existing values and the Active checkbox are present.
3. Turn off Active and save. Confirm the supplier is now Inactive; edit it again, turn Active on, and save to confirm reactivation.
4. Open `/suppliers?is_active=true`, `/suppliers?is_active=false`, `/suppliers`, and `/suppliers?is_active=invalid`. Confirm results correspond to active, inactive, unfiltered, and unfiltered states.
5. Log in as Storekeeper and open Suppliers. Confirm the same permitted supplier information is visible and New/Edit controls are absent.
6. Check 320px, 375px, 768px, 1024px, and 1440px widths. Confirm the heading/action remain usable, the table retains its existing responsive behavior, and the page has no horizontal overflow.
7. Watch the Django dev server and frontend dev server terminals for errors.
