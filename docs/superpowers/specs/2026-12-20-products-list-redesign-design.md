# Products List Redesign

## Intent

Make the Products page faster for admins and storekeepers to scan for an item and understand its current stock position. The stock-critical fields should remain visible on narrow screens without replacing the existing shared table or changing its behavior.

## Goals

- Give the product identity, SKU, on-hand quantity, and backend-provided stock status the strongest visual priority.
- Group those stock-critical details in the first product cell so they remain visible before horizontal scrolling.
- Keep category, selling price, unit cost, product active status, and admin actions available as secondary table columns.
- Retain the current Freight Manifest theme, compact catalog image, and shared `DataTable` behavior.
- Preserve existing search, URL filters, pagination, default ordering, loading/error/empty states, and product links.

## Non-goals and anti-goals

- No new metrics, summary cards, API fields, backend calculations, or business rules.
- No shared `DataTable` redesign, new table library, or second mobile-only data/pagination implementation.
- No changes to product forms, detail pages, stock workflows, role policy, or product data.
- Do not hide or remove product, category, price, stock, status, or permitted action information.
- Do not change the app-wide typography, theme, shell, or animation behavior.

## Constraints

- The current page uses React, TypeScript, Tailwind, `FilterBar`, `DataTable`, `CatalogImage`, and `StatusBadge`.
- Product data and stock status already come from existing API responses. The frontend displays those values and does not derive inventory state.
- Admins retain Add, Edit, Activate, and Deactivate controls. Storekeepers retain read-only catalog access.
- The prior Product List Information Design says not to redesign the page. The user explicitly chose the newer Phase 4A compact redesign, superseding only that layout restriction; its field meanings, business rules, permissions, and behavior constraints remain in force.
- The approved Phase 4A checkpoint requires a compact table and mobile-priority fields. The existing shared table already supports horizontal overflow and pagination.
- UI/UX Pro Max's responsive-table guidance permits horizontal scrolling or a card layout for narrow screens. Grouping the essential stock fields in the first cell uses the existing table pattern and avoids duplicating table state.

## Approaches

1. **Keep the current column layout.** This minimizes visual change and honors the old layout restriction, but leaves on-hand quantity and stock status beyond the initial columns on narrow screens. It does not satisfy the current redesign request or Phase 4A's mobile priority.
2. **Use a product-first compact row with grouped stock details (selected).** Keep one shared table and place product name, SKU, on-hand quantity, and stock badge together in its first cell. Keep category, prices, active status, and admin actions in separate secondary columns. This preserves current table behavior while making the key inventory signals immediately scannable.
3. **Create separate desktop-table and mobile-card presentations.** This could optimize each viewport independently, but duplicates row presentation and complicates shared loading, error, empty, pagination, and action behavior for a single page.

The user delegated the design choice and approved superseding the earlier layout restriction. The selected approach best meets the newer checkpoint while keeping the change local and behavior-preserving.

## Visual and interaction design

- Keep the page header and Add Product action in their existing hierarchy and retain the existing category, stock, and status filters.
- Use the first table cell as the product's compact identity-and-stock summary: thumbnail, product name, SKU, quantity on hand, and the stock-status badge. Keep text readable and allow long names to wrap or truncate without hiding the stock values.
- Retain separate Category, Selling Price, Unit Cost, Status, and Actions columns. Right-align monetary values and keep the stock badge visually distinct from Active/Inactive.
- Reuse existing semantic theme tokens and status colors. Do not introduce per-page hex colors or color-only status cues.
- Retain the existing table's horizontal scrolling, sticky headers, pagination, and responsive behavior; secondary columns remain reachable by horizontal scroll.
- Keep the product image at its current compact size and preserve its accessible alternative text and placeholder.

## Existing code and design references

- `AGENTS.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` — Phase 4A
- `docs/IMPLEMENTATION-PROGRESS.md` — Phase 4A is next
- `docs/DESIGN.md` — frontend, catalog, and role rules
- `docs/superpowers/specs/2026-12-17-product-table-information-design.md` — product fields and business constraints; its layout restriction is superseded as recorded above
- `prompts/product-table-information.md`
- `frontend/src/features/products/pages/ProductsListPage.tsx` and `ProductsListPage.test.tsx`
- `frontend/src/components/DataTable.tsx`, `FilterBar.tsx`, `CatalogImage.tsx`, and `StatusBadge.tsx`
- `frontend/src/index.css` and `frontend/src/features/dashboard/dashboardTheme.css`

## Likely implementation scope

- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` and `docs/IMPLEMENTATION-PROGRESS.md` only to record the approved checkpoint start and completion after their respective gates

No backend, API, shared component, product detail, database, or dependency changes are expected.

## Acceptance criteria

- Product name, SKU, on-hand quantity, and backend stock status are visible together without horizontal scrolling.
- All existing secondary product fields remain available in the table; their values and meanings are unchanged.
- Product status remains independent of stock status.
- Search, filters, URL parameters, pagination, default ordering, query states, product links, and admin-only actions behave as before.
- Storekeepers see no product mutation controls.
- The existing theme, image placeholder behavior, keyboard focus, and accessible names are preserved.
- No new calculations, API calls, dependencies, or backend changes are introduced.
- At 320px, 375px, tablet, and desktop widths, the page has no viewport-level horizontal overflow; only the existing table viewport may scroll horizontally.

## Verification

- Focused `ProductsListPage` tests, including storekeeper visibility, URL filters, pagination, stock/status distinction, and mobile-priority fields.
- Frontend typecheck, lint, build, and the relevant frontend tests.
- Backend `python manage.py check`.
- Manual visual review at 320px, 375px, 768px, 1024px, and 1440px with Admin and Storekeeper accounts.

## Manual test outline

1. Log in as Admin, open Products, verify the grouped product/stock details, secondary columns, and admin actions.
2. Log in as Storekeeper, verify the same read-only inventory information and no Add/Edit/Activate/Deactivate actions.
3. At a narrow viewport, confirm the product identity, quantity, and stock badge remain visible; scroll the table to reach secondary information.
4. Search, change category/stock/status filters, clear an active filter, and paginate; confirm existing URL state and results behavior.
5. Watch both Django and frontend terminals for errors.
