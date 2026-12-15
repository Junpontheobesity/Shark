# Shared UI Components Design

## Intent and scope

Build the reusable frontend components listed for this section: `DataTable`, `FilterBar`, input/select/number/textarea form wrappers, `StatusBadge`, `ConfirmDialog`, toast setup, `ProductPicker`, and `LineItemsEditor`. This gives later feature pages a consistent UI foundation. The requested component checklist is the scope boundary; `DESIGN.md` does not label a separate “Section 2E.”

No pages, backend endpoint/schema changes, database changes, stock workflows, serial handling, or additional feature UI are included.

## Constraints and visual direction

Use the existing React, TypeScript, React Router, TanStack Query, React Hook Form, Tailwind, and shadcn configuration. Follow the configured neutral `radix-nova` style and existing project conventions. Keep server data in typed feature APIs/hooks, keep reusable components independent of page logic, and keep filters (and table state where used) compatible with URL query parameters. Components must be accessible and responsive; use the existing typography and spacing conventions rather than introducing a new theme.

The backend exposes authenticated `GET /api/v1/products/` with `search` and standard paginated `results`; product records include `id`, `sku`, `name`, `unit_cost`, `quantity_on_hand`, and `is_active`.

## Approaches

- **Controlled ProductPicker with a feature query hook (selected):** the component receives product results, loading/error state, and search updates; the products feature owns typed API calls and TanStack Query. This preserves the documented page → hook → API separation and keeps UI behavior testable without an API.
- **ProductPicker owns its query:** simpler to drop into a form, but couples shared UI directly to server state and the product API.
- **Fetch callback owned by each consumer:** keeps UI independent, but duplicates endpoint/query behavior across future consumers.

The controlled component plus shared feature hook was selected because it follows the approved frontend architecture while still providing a single endpoint-backed search implementation.

## Component behavior

- `DataTable` is generic and controlled: callers provide rows, columns, server pagination/sorting state and callbacks. It renders loading, empty, and error states without performing requests.
- `FilterBar` debounces search and reads/writes configured filter values in the URL query string, preserving unrelated parameters.
- Form wrappers provide accessible labels, descriptions, and validation errors for input, select, number, and textarea fields, following the existing React Hook Form approach.
- `StatusBadge` maps a supplied status to a consistent visual badge without owning business rules.
- `ConfirmDialog` provides accessible confirmation/cancel actions; toast setup is global and uses the configured shared UI style.
- `ProductPicker` supports searchable selection, loading/error/empty states, and a controlled value; its caller supplies results from the products query hook.
- `LineItemsEditor` supports controlled rows of product and positive quantity, optional unit-cost column, and add/remove/edit actions. It does not calculate stock or apply backend business rules.

## Tests and acceptance

Add focused Vitest coverage for `ProductPicker` selection/search/loading/error behavior and `LineItemsEditor` row add/edit/remove behavior, including unit cost being optional. Run frontend typecheck, lint, focused tests, and build. No backend checks are relevant because the backend is unchanged.

## Builder decisions

Keep prop APIs small and typed, reuse existing project dependencies where practical, and add only the shadcn primitives/dependencies needed for the requested components. Do not add product pages or wire components into existing pages in this section.
