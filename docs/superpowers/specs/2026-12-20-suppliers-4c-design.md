# Suppliers (Phase 4C) Design

## Intent

Keep supplier management compact and consistent with SHARK's shared UI while preserving the existing supplier data, active-state filtering, and Admin deactivation workflow.

## Goals

- Retain the current Name, Contact, Phone, Email, Address, Status, and Actions columns.
- Keep the Admin-only create/edit dialog and its existing active checkbox and image controls.
- Preserve `is_active` URL-to-API filtering exactly.
- Use the shared primary button for the Admin create action and make its label explicit.
- Keep Storekeepers read-only.

## Non-goals

- Do not regroup or remove table columns, add a new filter UI, or add category/supplier image thumbnails to the table.
- Do not add supplier lifecycle actions, search, new pagination behavior, or new API operations.
- Do not change backend behavior, API contracts, schemas, or database objects.

## Constraints

- Follow the Phase 4C checkpoint in `docs/FRONTEND-IMPLEMENTATION-PLAN.md`.
- Preserve the current supplier hooks, API mapping, status badge, query-state handling, form validation, and role behavior.
- Reuse existing shared components, theme tokens, and responsive patterns.

## Approaches

- **Minimal table polish (selected):** Retain all current columns and table behavior, use the shared primary button labelled “New supplier”, and keep filtering/deactivation logic unchanged. This follows the approved checkpoint without inventing new supplier workflows.
- **Compact identity cell:** Group supplier name and contact person to reduce the table's width while keeping other fields separate. This may improve mobile scanning but changes the established layout beyond the selected minimal scope.

The user selected minimal table polish for this checkpoint.

## Implementation decisions

- Replace only the Admin create action's custom button with the shared `Button` and label it “New supplier”.
- Preserve the current `is_active` parsing: `"true"` maps to `true`, `"false"` maps to `false`, and absent or other values map to `undefined`; continue passing it to `useSuppliers` with `page_size: 20`.
- Keep all current columns, status badge, dialog wiring, supplier fields, image behavior, and activation/deactivation checkbox.
- Do not add a visible filter control or change how filter values arrive through the URL.
- Keep the page visually consistent with the shared warm-paper/navy theme and existing catalog-page spacing.

## Acceptance

- Admin sees “New supplier” and can create/edit suppliers using the existing dialog.
- Admin can still deactivate/reactivate a supplier through the existing edit form.
- Storekeeper sees supplier data but no create/edit controls.
- Active, inactive, and unfiltered URL query states continue to select the same supplier query behavior.
- All seven existing table columns and the existing Active/Inactive status treatment remain.
- The page remains usable at narrow and desktop widths without page-level horizontal overflow.
- Focused supplier tests, frontend typecheck/lint/build, backend check, and `git diff --check` pass.
