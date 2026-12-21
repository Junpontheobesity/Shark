# Categories (Phase 4B) Design

## Intent

Make the Categories screen feel consistent with the approved SHARK theme while keeping category management compact and predictable for the Admin and Storekeeper roles.

## Goals

- Keep the existing Name and Description table.
- Keep category create/edit in the existing dialog, including its current image field.
- Keep category mutations Admin-only; Storekeepers remain read-only.
- Apply only focused presentation and accessibility polish that does not alter API or form behavior.

## Non-goals

- Do not add category thumbnails to the table.
- Do not add search, filtering, pagination changes, category nesting, or new actions.
- Do not change API contracts, backend behavior, schemas, or database objects.

## Constraints

- Follow the Phase 4B checkpoint in `docs/FRONTEND-IMPLEMENTATION-PLAN.md`.
- Preserve the existing category hooks, table state handling, dialog behavior, and form validation.
- Use existing shared components, theme tokens, and responsive patterns.

## Approaches

- **Minimal table polish (selected):** Retain the current Name/Description table and Admin-only actions, making only directly relevant visual, responsive, and accessibility refinements. This matches the approved checkpoint and keeps the screen compact.
- **Image-led list:** Add existing category images as table thumbnails. This may improve visual recognition but adds row density and is outside the selected minimal scope.

The user selected minimal table polish for this checkpoint.

## Implementation decisions

- Keep the Name and Description columns and the existing loading, error, empty, and retry states.
- Keep the Admin-only create and edit dialog actions and the Storekeeper read-only view.
- Keep image upload/removal inside the current dialog; do not surface images in the list.
- Keep current endpoint usage, query behavior, validation, and mutation semantics unchanged.
- The builder may make small, directly relevant refinements to spacing, responsive behavior, theme-token usage, and accessible action labels.

## Acceptance

- Admin can create and edit categories using the existing dialog.
- Storekeeper sees category data but no create or edit controls.
- Existing form, table, and query-state behavior remains unchanged.
- The page remains usable at narrow and desktop widths without page-level horizontal overflow.
- Focused category tests, frontend typecheck/lint/build, backend check, and `git diff --check` pass.
