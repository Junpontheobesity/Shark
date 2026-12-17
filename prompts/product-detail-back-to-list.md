# SHARK: Return to Products from Product Details

## Goal

After product creation, keep showing the created product’s detail page, but provide a clear way to return to the product list instead of showing only the Edit action.

## Skills and Design Docs Read

- `AGENTS.md`
- `docs/DESIGN.md`, especially the frontend route/permission matrix
- `docs/superpowers/specs/2026-12-16-product-detail-back-to-list-design.md`
- Frontend UI engineering guidance

## Existing Code Inspected

- `frontend/src/features/products/pages/ProductDetailPage.tsx`
- `frontend/src/features/products/pages/ProductDetailPage.test.tsx`
- `frontend/src/features/products/pages/ProductFormPage.tsx` (successful save navigates to `/products/${saved.id}`)
- `frontend/src/app/router.tsx` (products list and detail routes)

## Decisions and Assumptions

- Keep the existing post-save navigation to the created product detail.
- Add a visible “Back to products” link targeting `/products`.
- Show this read-navigation link to both roles.
- Keep “Edit product” restricted to Admin.
- Use a `Link` from React Router; do not rely on history state or `navigate(-1)`.

## Files Likely to Change

- `frontend/src/features/products/pages/ProductDetailPage.tsx`
- `frontend/src/features/products/pages/ProductDetailPage.test.tsx`

## Implementation Requirements

- Add the Back to products link on the product detail page.
- Keep the existing product title and detail information.
- Keep the existing Admin-only Edit product link and target route.
- Use current slate styles and a compact layout; avoid unrelated visual changes.
- Preserve keyboard accessibility with a native React Router `Link`.
- Do not alter APIs, data fetching, product creation, schema, or permissions.

## Visual Interpretation

Above the detail content:

`Back to products`

`Bluetooth Speaker                                        Edit product` (Admin only)

The return link is a modest secondary text link. The existing title and edit button retain their current hierarchy and appearance. At narrow widths, controls can wrap naturally without horizontal overflow.

## Business Rules

- Products are readable by Admin and Storekeeper.
- Storekeepers remain read-only on products.
- Product edits remain Admin-only.
- Products are deactivated rather than deleted; this change adds no delete action.

## Security and Roles

- No backend authorization changes.
- Backend permissions remain authoritative.
- The list link is available to both authenticated roles.
- The edit link remains visible only to Admin.

## Acceptance Criteria

- Admin sees a “Back to products” link targeting `/products`.
- Storekeeper sees the same return link.
- Clicking the link returns to the product list route.
- Admin still sees “Edit product” targeting `/products/:id/edit`.
- Storekeeper still does not see the Edit action.
- Successful product creation continues to land on that newly created product’s detail page.

## Checks to Run

From `frontend/`:

- `npm run test -- --run src/features/products/pages/ProductDetailPage.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run test -- --run`
- `npm run build`

## Exact Manual Test Steps

1. Log in as Admin and create a product.
2. Confirm the app opens that product’s detail page.
3. Confirm “Back to products” and “Edit product” are visible.
4. Click “Back to products” and confirm the product list opens.
5. Open any product detail page as Storekeeper.
6. Confirm “Back to products” is visible and “Edit product” is absent.
7. Click “Back to products” and confirm the product list opens.
8. Watch both Django and frontend terminals for errors.
