# Shared UI Components Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the requested reusable React components and ProductPicker's typed, endpoint-backed data hook without adding pages or domain workflows.

**Architecture:** Keep shared components controlled and presentation-focused. Product search lives in a typed products API and TanStack Query hook; callers pass its data/state to ProductPicker. Use shadcn/ui primitives with Tailwind and integrate the shared toaster in the existing app provider.

**Tech Stack:** React 19, TypeScript, React Router 7, TanStack Query 5, React Hook Form 7, Tailwind CSS 4, shadcn/ui, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-15-shared-ui-components-design.md`

## Global Constraints

- “Filters and pagination live in the URL query string.”
- “Components never call the API directly. Flow: page, feature hook, feature `api.ts`, axios client.”
- “The frontend displays what the API returns. It does not decide stock quantities and does not duplicate business logic.”
- “Zod validation is for user feedback. The backend is the authority and validates everything again.”
- Use the existing axios API client and its authentication behavior.
- Do not add pages, backend/database changes, serial handling, or stock workflows.
- Follow the configured `radix-nova` shadcn style, neutral CSS variables, and existing Tailwind conventions.

## Review Focus

- URL filter updates must preserve unrelated parameters and respond to browser navigation; verify FilterBar reads initial query values, preserves an unrelated parameter, and reflects a back/forward update.
- Product search can return no matches or fail; verify ProductPicker exposes empty and error states distinctly from loading.
- A selected product may not be in the current search result page; verify ProductPicker still shows the selected product.
- Hiding unit cost must not leave a cost input in any row; verify LineItemsEditor both with and without the optional column.
- Editing/removing one row must not corrupt other line items; verify independent row edits and removal.

---

## Files and responsibilities

- `frontend/src/components/ui/`: shadcn primitives used by the shared components.
- `frontend/src/components/DataTable.tsx`: generic controlled server-side table, paging, sorting, and request states.
- `frontend/src/components/FilterBar.tsx`: debounced search and URL-backed configured filters.
- `frontend/src/components/FormField.tsx`: React Hook Form wrappers for input, select, number, and textarea.
- `frontend/src/components/StatusBadge.tsx`: neutral/status-colored badge presentation.
- `frontend/src/components/ConfirmDialog.tsx`: accessible controlled confirmation dialog.
- `frontend/src/components/FilterBar.test.tsx`: URL-backed filter behavior tests.
- `frontend/src/components/ProductPicker.tsx`: controlled product search/selection UI.
- `frontend/src/components/LineItemsEditor.tsx`: controlled product/quantity rows with optional unit cost.
- `frontend/src/features/products/api.ts`: typed `GET /products/` call using the existing `apiClient`.
- `frontend/src/features/products/hooks.ts`: TanStack Query hook for product search.
- `frontend/src/types/product.ts`: product and paginated response types.
- `frontend/src/app/providers.tsx`: shared Sonner toaster setup.
- `frontend/src/components/ProductPicker.test.tsx`: picker behavior tests.
- `frontend/src/components/LineItemsEditor.test.tsx`: line item editor behavior tests.
- `frontend/package.json` and `frontend/package-lock.json`: only dependencies required by the shadcn primitives.

### Task 1: Add required shadcn primitives and toast setup

**Files:**
- Create the minimal files in `frontend/src/components/ui/` needed for the requested controls.
- Modify `frontend/src/app/providers.tsx` to mount the shared toaster.
- Modify `frontend/package.json` and `frontend/package-lock.json` only if the selected shadcn primitives require dependencies absent from the current manifest.

**Interfaces:**
- Produces reusable accessible UI primitives and one app-level toast host.
- Preserve the current `AppProviders` nesting and query/auth behavior.

- [ ] Inspect available shadcn CLI/component options and add only primitives required by this scope (button, input, label, select, dialog, popover/command, table, and Sonner as needed).
- [ ] Confirm `AppProviders` still wraps existing providers and the toaster is rendered once.
- [ ] Run `npm run typecheck` and `npm run lint` from `frontend/`.

### Task 2: Implement non-product shared components

**Files:**
- Create `frontend/src/components/DataTable.tsx`.
- Create `frontend/src/components/FilterBar.tsx`.
- Create `frontend/src/components/FormField.tsx`.
- Create `frontend/src/components/StatusBadge.tsx`.
- Create `frontend/src/components/ConfirmDialog.tsx`.
- Create `frontend/src/components/FilterBar.test.tsx`.

**Interfaces:**
- `DataTable<T>` receives columns, rows, page/pageSize/total, sort state, callbacks, and loading/error state; it never fetches.
- `FilterBar` receives configured filter definitions and uses React Router search params for URL state.
- Form wrappers register fields through React Hook Form and render accessible labels and validation messages.
- `ConfirmDialog` receives controlled `open`, `onOpenChange`, `onConfirm`, title, and description.
- `StatusBadge` receives a status string and renders unknown values neutrally.

- [ ] Write `FilterBar.test.tsx` cases for URL initialization, preservation of unrelated parameters, and navigation updates using a memory router.
- [ ] Run `npm test -- --run src/components/FilterBar.test.tsx` and confirm the tests fail for missing behavior.
- [ ] Implement the controlled components with responsive Tailwind styles and accessible labels/states; make FilterBar debounce search and reflect URL navigation.
- [ ] Run `npm test -- --run src/components/FilterBar.test.tsx` and confirm it passes.
- [ ] Run `npm run typecheck` and `npm run lint` from `frontend/`.

### Task 3: Implement typed product search and ProductPicker

**Files:**
- Create `frontend/src/types/product.ts`.
- Create `frontend/src/features/products/api.ts`.
- Create `frontend/src/features/products/hooks.ts`.
- Create `frontend/src/components/ProductPicker.tsx`.
- Create `frontend/src/components/ProductPicker.test.tsx`.

**Interfaces:**
- `Product` has the API fields needed for display and line items: numeric `id`, `sku`, `name`, decimal-string `unit_cost`, `quantity_on_hand`, and `is_active`.
- `searchProducts(search: string): Promise<ProductPage>` calls `/products/` with `search` through `apiClient`; `ProductPage` models the DRF `count`, `next`, `previous`, and `results` response.
- `useProductSearch(search: string)` exposes typed TanStack Query data/loading/error state.
- `ProductPicker` receives `products`, `value`, `search`, loading/error state, `onValueChange`, and `onSearchChange`; it does not fetch.

- [ ] Write ProductPicker tests for selecting a product, search updates, loading, empty results, error state, and selected products absent from current results.
- [ ] Run `npm test -- --run src/components/ProductPicker.test.tsx` and confirm the tests fail before implementation.
- [ ] Implement the API, query hook, and accessible searchable picker using shadcn primitives.
- [ ] Run the focused ProductPicker tests and confirm they pass.

### Task 4: Implement LineItemsEditor and tests

**Files:**
- Create `frontend/src/components/LineItemsEditor.tsx`.
- Create `frontend/src/components/LineItemsEditor.test.tsx`.

**Interfaces:**
- `LineItemValue` contains a stable row key, `Product | null`, numeric quantity, and optional unit-cost value.
- `LineItemsEditor` receives controlled rows, `onChange`, product search/results/loading/error props, and `showUnitCost` (default `false`).
- Rows support product selection, quantity editing, add, and remove; unit cost is rendered only when enabled.

- [ ] Write tests for row addition, independent product/quantity edits, row removal, and optional unit-cost visibility; verify existing rows remain intact when another row changes.
- [ ] Run `npm test -- --run src/components/LineItemsEditor.test.tsx` and confirm the tests fail before implementation.
- [ ] Implement the controlled editor using ProductPicker and shared field primitives.
- [ ] Run the focused LineItemsEditor tests and confirm they pass.

### Task 5: Final verification

**Files:**
- No new files.

- [ ] Run `npm run typecheck` from `frontend/` and confirm it exits successfully.
- [ ] Run `npm run lint` from `frontend/` and confirm it exits successfully.
- [ ] Run `npm test -- --run` from `frontend/` and confirm all frontend tests pass.
- [ ] Run `npm run build` from `frontend/` and confirm the production build succeeds.
- [ ] Review the final diff to confirm there are no pages or out-of-section changes.
