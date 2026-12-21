# Products On-Hand Visibility

## Goal

Make current stock quantity easier to scan in the Products table by presenting it in a dedicated, emphasized “On hand” column.

## Skills and design docs read

- `ui-ux-pro-max`: searched UX guidance for numeric-table emphasis and shadcn table guidance; no specific matching numeric emphasis recommendation was found, so follow SHARK's approved table rules.
- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md` — Products shared table behavior
- `docs/IMPLEMENTATION-PROGRESS.md`

## Existing code inspected

- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/ui/table.tsx`
- `frontend/src/index.css`

## Decisions and assumptions

- Add a dedicated “On hand” column immediately after Product so it remains close to the product identity, including on narrow scrollable tables.
- Right-align the quantity with tabular figures and stronger/larger type; do not rely on color alone.
- Remove the duplicated inline “N on hand” text from the Product cell. Keep SKU and the existing stock-status badge with product identity.
- Keep quantity exactly as returned by the API; do not calculate stock or add a new API field.
- Preserve the existing semantic DataTable, column order outside this addition, filters, paging, product actions, and role permissions.

## Visual interpretation

The current quantity is secondary text in the Product cell beside SKU and the stock-status badge. It is easy to miss while scanning.

The updated table will surface it in a dedicated right-aligned numeric column:

```text
Product                           On hand   Category   ...
Bluetooth Speaker                    3       Audio      ...
SPK-001  Low Stock
```

Use the existing warm paper/navy theme and semantic table structure. Make the number visibly stronger than secondary metadata but do not use a colored KPI badge or compete with the stock-status badge. Keep Product and On hand adjacent for mobile priority; the existing horizontal scrolling handles narrower widths.

## Files likely to change

- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`

## Implementation requirements

- Add a `DataTableColumn<ProductDetail>` with `id: 'quantity_on_hand'`, header `On hand`, `align: 'right'`, and a cell showing `quantity_on_hand` as received.
- Style the numeric value with tabular figures and stronger type.
- Remove the inline quantity string from the Product cell without removing SKU or stock-status badge.
- Update focused tests to verify the dedicated column, alignment/typography, and retained product identity/status signals.
- Preserve existing table APIs and selection behavior.

## Business rules and security

- The backend/API remains the source of truth for stock quantity and stock status.
- Do not calculate quantity or alter any stock business rules.
- Existing Admin/Storekeeper read permissions and Admin-only product actions remain unchanged.
- No API, model, migration, or backend changes.

## Acceptance criteria

- Every row presents on-hand quantity in a dedicated, right-aligned “On hand” column.
- The value has stronger typographic emphasis and tabular alignment.
- Product cell retains SKU and the existing stock-status indicator, without duplicate quantity text.
- On hand remains immediately adjacent to Product.
- Existing filters, pagination, selection, links, actions, and role behavior remain unchanged.
- No page-level horizontal overflow is introduced.

## Checks to run

From `frontend/`:

- `npm test -- --run src/features/products/pages/ProductsListPage.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Backend:

- `python manage.py check`

## Exact manual test steps

1. Start the Django and frontend dev servers and log in as Admin.
2. Open Products and verify a dedicated On hand column appears immediately after Product.
3. Confirm quantities are right-aligned, visually stronger than supporting text, and show the API value without recalculation.
4. Confirm SKU and stock-status badges remain with product identity and that the quantity no longer appears inline.
5. Test at desktop and 375px widths; horizontal table scrolling should keep Product and On hand adjacent.
6. Log in as Storekeeper and verify on-hand values remain visible while Admin-only product actions stay hidden.
7. Watch both terminal outputs for errors.
