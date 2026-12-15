# SHARK Section 2E: Shared UI Components

## Goal

Implement only the shared frontend components listed below, following the approved reusable-component direction in `docs/DESIGN.md` section 6. Do not build or wire pages. The user’s requested component checklist is the scope boundary; `docs/DESIGN.md` does not contain a separately labeled “Section 2E.”

Components:

- `DataTable`: server-side pagination and sorting, loading, empty, and error states.
- `FilterBar`: debounced search and filters stored in the URL query string.
- React Hook Form wrappers for input, select, number, and textarea.
- `StatusBadge`.
- `ConfirmDialog`.
- Global toast setup.
- `ProductPicker`: searchable product dropdown backed by the products endpoint.
- `LineItemsEditor`: product and quantity rows, with optional unit-cost column.

## Skills and design docs read

- `AGENTS.md`: project workflow, architecture, security, testing, and scope rules.
- `docs/DESIGN.md`: decisions log and section 6 (frontend architecture and reusable components); no separate Section 2E label exists.
- `docs/superpowers/specs/2026-12-15-shared-ui-components-design.md`: approved component design and controlled ProductPicker decision.
- `docs/superpowers/plans/2026-12-15-shared-ui-components.md`: approved task breakdown and interfaces.
- Installed skills: `using-superpowers`, `brainstorming`, `writing-plans`, `executing-plans`, `test-driven-development`, `incremental-implementation`, `frontend-ui-engineering`, and `source-driven-development`.

Official references consulted:

- [shadcn/ui Table](https://ui.shadcn.com/docs/components/table)
- [shadcn/ui Dialog](https://ui.shadcn.com/docs/components/dialog)
- [shadcn/ui Select](https://ui.shadcn.com/docs/components/select)
- [shadcn/ui Command](https://ui.shadcn.com/docs/components/command)
- [shadcn/ui Sonner](https://ui.shadcn.com/docs/components/sonner)
- [React Router `useSearchParams`](https://reactrouter.com/api/hooks/useSearchParams)
- [TanStack Query `useQuery`](https://tanstack.com/query/latest/docs/framework/react/reference/useQuery)
- [React Hook Form `useController`](https://react-hook-form.com/docs/usecontroller)
- [Tailwind CSS responsive design](https://tailwindcss.com/docs/responsive-design)

## Existing code inspected

- Frontend manifest and lockfile, `components.json`, `src/index.css`, and `src/lib/utils.ts`.
- `src/app/providers.tsx`, `src/app/App.tsx`, `src/main.tsx`, test setup, and current frontend tests.
- Existing axios/auth API pattern in `src/features/auth/api.ts`.
- Backend product view, serializer, and pagination implementation in `backend/apps/catalog/` and `backend/core/pagination.py`.
- Existing API contract: authenticated `GET /api/v1/products/`; supports `search`, and returns the standard paginated result shape.

Baseline check: `npm test -- --run` from `frontend/` passed (5 test files, 19 tests).

## Decisions and assumptions

- Use the controlled ProductPicker design: product data and query state come from a typed `features/products` API/query hook; the shared component receives results, search, loading, and error props. Do not call the API directly from a shared component.
- Keep DataTable controlled and generic. Callers provide server paging/sorting state and callbacks; the component does not fetch or sort page data locally.
- FilterBar uses React Router search params and preserves unrelated query parameters. Clone search params before mutation and update them through `setSearchParams`.
- Use the existing `radix-nova` shadcn configuration and neutral Tailwind styling. Add only required shadcn primitives/dependencies; do not introduce a table library or a new design theme.
- Mount the shared Sonner toaster once in `AppProviders`.
- Test FilterBar URL behavior as required by the approved plan, in addition to the specifically requested ProductPicker and LineItemsEditor tests.
- No UI route/page is added. Callers will wire the controlled component props in later sections.

## Files likely to change

- `frontend/src/components/ui/` (only required shadcn primitives)
- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/FilterBar.tsx` and `FilterBar.test.tsx`
- `frontend/src/components/FormField.tsx`
- `frontend/src/components/StatusBadge.tsx`
- `frontend/src/components/ConfirmDialog.tsx`
- `frontend/src/components/ProductPicker.tsx` and `ProductPicker.test.tsx`
- `frontend/src/components/LineItemsEditor.tsx` and `LineItemsEditor.test.tsx`
- `frontend/src/features/products/api.ts` and `hooks.ts`
- `frontend/src/types/product.ts`
- `frontend/src/app/providers.tsx`
- `frontend/package.json` and `frontend/package-lock.json` only if required UI dependencies are missing

Do not change backend files, routes, models, migrations, frontend pages, or existing feature flows.

## Implementation requirements

### Shared behavior

- Use accessible shadcn primitives and Tailwind utility classes, with semantic HTML, labels, keyboard interaction, focus visibility, and readable loading/error/empty states.
- Keep components small and controlled. No broad catches or silent error fallbacks.
- Use responsive, mobile-first layouts. On narrow screens, allow table horizontal scrolling and let filter controls wrap/stack; preserve usable controls at 320px and above.
- Use the existing neutral typography, borders, spacing scale, and colors. Do not add gradients, arbitrary one-off colors, or oversized rounded/shadow styling.
- There is no supplied Figma reference. Pixel-level expectations are alignment with the configured shadcn `radix-nova` primitives, existing neutral tokens, and consistent Tailwind spacing—not a new visual theme.

### DataTable

- Generic controlled columns and rows.
- Accept server-side page, page size, total, sort state, page/sort callbacks, loading, and error props.
- Render keyboard-accessible sort controls for sortable columns, loading status, an informative empty state, an explicit error state, and pagination controls.
- Do not fetch, locally paginate, or locally sort the supplied server result set.

### FilterBar

- Provide a controlled search field with debounced URL updates and configured filter controls whose values are read from/written to query parameters.
- Preserve unrelated URL parameters, remove a filter parameter when cleared, and reflect query changes from browser navigation.
- Use stable query keys supplied by the caller; do not implement catalog or stock business rules.

### Form wrappers

- Provide input, select, number, and textarea wrappers with React Hook Form field registration, accessible label, optional description, and validation message.
- Preserve the underlying native input semantics and caller-supplied field types/options.
- Do not add a form builder or duplicate backend validation.

### StatusBadge and ConfirmDialog

- StatusBadge accepts a status string, displays the text, maps known lifecycle states to semantic neutral/success/warning/destructive tokens, and renders unknown states neutrally. Do not own status transitions.
- ConfirmDialog is controlled, accessible, supports cancel/confirm labels, and invokes the provided confirmation handler only after the user confirms.

### Toast

- Mount one global Sonner toaster in `AppProviders`; preserve the current TanStack Query and Auth provider nesting.
- Use toast calls for explicit transient feedback where the shared components need it; do not swallow API failures.

### ProductPicker and products query

- Use the existing authenticated `apiClient` and `GET /products/` endpoint with the `search` query parameter; do not create a backend endpoint.
- Keep product API types aligned with the serializer (`id`, `sku`, `name`, `unit_cost`, `quantity_on_hand`, and `is_active`) and model DRF pagination (`count`, `next`, `previous`, `results`).
- Query through TanStack Query in `features/products/hooks.ts`; keep ProductPicker presentational and controlled.
- Display SKU and product name, support keyboard search/selection, retain the selected product label if it is absent from the current search result page, and show distinct loading, no-results, and error states.

### LineItemsEditor

- Controlled rows support product, positive integer quantity, add/remove, and an optional editable unit-cost column.
- Use ProductPicker in each row; reuse the supplied product query state and search callback.
- Keep row updates isolated and preserve untouched rows. Do not calculate stock, totals, or apply purchasing/stock permissions or serial-number logic.

## Business rules

- Products and catalog records are server data. Admins may manage catalog records; storekeepers are read-only. This section performs no catalog writes.
- Product search is a read-only authenticated request. Both authorized roles may read products; the backend remains authoritative for access control.
- Purchase orders and stock adjustments are admin-only, but those workflows are out of scope and these shared components must not enforce role rules.
- No stock changes, ledger writes, reversals, serial assignment, sales, or inventory calculations are introduced.

## Security requirements

- All requests use the existing axios `apiClient`, which attaches the access token and handles refresh; do not create an unauthenticated parallel client.
- Only use the existing product `GET` endpoint. Do not add write calls.
- Backend role checks remain authoritative: Admin and Storekeeper may read products; unauthenticated calls receive 401 and backend-denied roles receive 403 using the existing error response.
- Do not read or expose secrets, persist product data in local/browser storage, broaden CORS, or put private configuration into the frontend bundle.

## Acceptance criteria

- Every requested shared component exists and is exported with typed props.
- DataTable supports controlled server pagination and sorting and all four requested states.
- FilterBar debounces search, stores filters in URL params, preserves unrelated params, and responds to browser navigation.
- Form wrappers cover input, select, number, and textarea with accessible errors.
- ConfirmDialog supports keyboard-accessible confirmation/cancellation; StatusBadge has a neutral unknown fallback; toaster is mounted once.
- ProductPicker uses controlled props backed by the typed products query hook and covers selection, search, loading, empty, error, and selected-outside-current-results behavior.
- LineItemsEditor supports isolated row edits, add/remove, positive quantity, and optional unit cost.
- Focused tests for FilterBar, ProductPicker, and LineItemsEditor pass; full frontend tests, typecheck, lint, and build pass.
- No pages, backend changes, or out-of-section features are added.

## Checks to run

From `frontend/`:

1. `npm test -- --run src/components/FilterBar.test.tsx`
2. `npm test -- --run src/components/ProductPicker.test.tsx`
3. `npm test -- --run src/components/LineItemsEditor.test.tsx`
4. `npm run typecheck`
5. `npm run lint`
6. `npm test -- --run`
7. `npm run build`

No backend check is needed because no backend file or API contract is changed.

## Exact manual test steps

There is no page that uses these components yet, and adding a demo page is explicitly out of scope. Verify interactions with the focused Testing Library tests above. For an application smoke check:

1. Start Django with `python manage.py runserver` in `backend/`.
2. Start the frontend with `npm run dev` in `frontend/`.
3. Open `http://localhost:5173/login` and confirm the existing login screen renders without console or terminal errors.
4. Confirm component behavior through the focused ProductPicker, LineItemsEditor, and FilterBar tests; do not add a temporary or permanent page to expose them.
5. Watch both the Django and frontend terminals for errors.
