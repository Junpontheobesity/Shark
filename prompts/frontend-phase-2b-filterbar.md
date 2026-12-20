# Phase 2B - FilterBar Foundation

## Goal

Complete only the shared `FilterBar` foundation checkpoint from `docs/FRONTEND-IMPLEMENTATION-PLAN.md`. Preserve and verify its debounced search, URL synchronization, existing filter controls, clear behavior, and unrelated URL parameters. Add only the pagination reset necessary to keep filtering on the first results page.

## Skills and design docs read

- User-requested: `brainstorming`, `writing-plans`, `test-driven-development`
- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` - Phase 2B
- `docs/IMPLEMENTATION-PROGRESS.md`

## Existing code inspected

- `frontend/src/components/FilterBar.tsx`
- `frontend/src/components/FilterBar.test.tsx`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- Existing URL-filter implementations in Purchase Orders, Stock History, Reports, and Suppliers
- `frontend/package.json`

## Current usage and gap

- `FilterBar` is currently used only by `ProductsListPage`.
- It defines the Products search plus `category`, `low_stock`, and `is_active` controls.
- Reports, Purchase Orders, Stock History, and Suppliers use separate, established filter controls; they are not current `FilterBar` consumers and are out of scope.
- Existing FilterBar tests pass, but the suite does not cover clearing filters/search or reset of pagination.
- Search/filter changes currently leave `page` in the URL. This can return an empty or invalid results page after a filter is applied from a later Products page. Purchase Orders and Stock History already reset `page` when filters change, so the shared behavior should match that established navigation behavior.

## Decisions and assumptions

- Preserve the existing `FilterBarProps` API and default values:
  - `filters = []`
  - `searchKey = 'search'`
  - `searchLabel = 'Search'`
  - `debounceMs = 300`
- Do not add a general Clear All control unless the approved design explicitly requires one.
- Keep individual filter Clear buttons and native search clearing.
- Preserve `replace: true` URL updates.
- Preserve unrelated URL parameters, including `keep`, sorting, report-style parameters, and other page parameters not owned by the FilterBar.
- Reset the Products `page` parameter when a search or configured filter actually changes it. Do not reset it merely because a URL navigation externally supplies the same search value or the component mounts with an existing search.
- No redesign of Products or other pages.
- No dependencies or backend changes.

## Files likely to change

- `frontend/src/components/FilterBar.tsx`
- `frontend/src/components/FilterBar.test.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx` for integration coverage if needed
- `docs/IMPLEMENTATION-PROGRESS.md` after approval and implementation, if the checkpoint review is recorded

## Implementation requirements

1. Preserve initialization of the search input and configured filters from the current URL.
2. Preserve debounced search updates with the existing `debounceMs` behavior.
3. Preserve URL synchronization for external navigation:
   - A URL navigation that changes `searchKey` must update the input.
   - External navigation must not lose unrelated parameters or incorrectly alter filter values.
4. When a filter is selected or cleared:
   - Set or delete only the selected filter key.
   - Delete `page` so filtering returns to the first page.
   - Preserve all unrelated parameters.
5. When search content changes after the debounce:
   - Set `searchKey` when trimmed search text is non-empty.
   - Delete `searchKey` when trimmed search text is empty.
   - Delete `page` only when the search value changed because of user input.
   - Preserve all unrelated parameters.
6. Do not alter the existing filter option shape or Radix Select behavior.
7. Do not add general page/business logic to `FilterBar` beyond URL query management.

## Business rules and security

- Presentation and URL-state foundation only.
- No stock, catalog, or purchasing business logic in the frontend.
- No role changes or backend permission changes.
- Search and filter values remain query parameters; backend serializers remain authoritative.

## Acceptance criteria

- Debounced search writes the configured search key after 250ms or another configured delay.
- Trimming a search value removes only leading/trailing whitespace before URL synchronization.
- Clearing search removes the configured search parameter, resets `page`, and preserves unrelated parameters.
- Selecting a configured filter writes its key/value, resets `page`, and preserves unrelated parameters.
- Clearing an individual filter deletes only that filter key, resets `page`, and preserves unrelated parameters and other active filters.
- External URL navigation updates search state and configured filter state without losing unrelated parameters.
- Existing page navigation through `DataTable` remains intact.
- Filter changes do not remove `keep`, `sort`, or any unrelated parameter.
- The component remains responsive and accessible: labeled search, labeled comboboxes, clear button labels, and keyboard Select behavior remain unchanged.
- No backend API, contract, dependency, or other page behavior changes.

## TDD tasks

### Task 1: Protect clear and pagination behavior

**Files:**
- Modify: `frontend/src/components/FilterBar.test.tsx`

Add failing tests that assert:
- Clearing a selected filter removes `category`, deletes `page`, and preserves `keep=original` and another active filter.
- Clearing search removes `search`, deletes `page`, and preserves `keep=original` and `category=1`.
- Typing and debouncing search from a page 3 URL deletes `page`, sets `search=speaker`, and preserves `keep=original`.
- External URL navigation to a search value on a later page updates the input without deleting `page` when navigation supplies the same search key.

Run the focused test and verify it fails before implementation for the missing pagination/clear behavior.

### Task 2: Implement minimal URL-state fix

**Files:**
- Modify: `frontend/src/components/FilterBar.tsx`

Implement the smallest change that makes the Task 1 tests pass while preserving the existing props, markup, debounced search, external URL synchronization, and Select behavior.

Run the focused test and verify it passes.

### Task 3: Add Products integration coverage

**Files:**
- Modify: `frontend/src/features/products/pages/ProductsListPage.test.tsx` if the existing mock setup can observe search/filter params.

Add or update a test that proves a later-page Products URL receiving a FilterBar change sends `page` as 1 or omits `page` and preserves the other query-derived product parameters.

Run the focused FilterBar and Products tests.

### Task 4: Regression and review

Run:
- `npm test -- --run src/components/FilterBar.test.tsx src/features/products/pages/ProductsListPage.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Before completion, confirm:
- No diff changes outside the Phase 2B files and explicitly approved progress documentation.
- Existing 19 focused tests plus all new tests pass.
- A browser check confirms search/filter/clear behavior at desktop and narrow widths.
- The worktree is not dirty with unrelated changes after implementation.

## Manual test steps

1. Start the frontend dev server and log in as an admin.
2. Open `/products?page=3&keep=original`.
3. Change the Category filter.
4. Confirm the URL keeps `keep=original`, adds or changes `category`, and removes `page`.
5. Clear that Category filter.
6. Confirm `category` is removed, `keep=original` remains, and `page` stays absent.
7. Navigate to `/products?page=3&search=laptop&category=1&keep=original`.
8. Change the search to `speaker`.
9. Wait for the debounce and confirm `search=speaker`, `category=1`, `keep=original`, and no `page`.
10. Clear the search input.
11. Confirm `search` is removed, `page` remains absent, and `category=1` plus `keep=original` remain.
12. Repeat on a narrow viewport to confirm the controls wrap and remain usable.
13. Log in as a storekeeper and confirm read-only Products access is unchanged.
14. Watch the frontend terminal for errors.
