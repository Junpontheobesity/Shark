# SHARK Section 2G: Purchase Orders Frontend

## Goal

Implement the approved Section 2G purchase-order frontend only:

- Add the `purchase-orders/` feature folder with API types, data hooks, Zod schema, and pages.
- Add a purchase-order list page at `/purchase-orders`.
- Add a purchase-order detail page at `/purchase-orders/:id`.
- Add a purchase-order create/edit page at `/purchase-orders/new` and `/purchase-orders/:id/edit`.
- Add the routes and navigation entry for purchase orders.
- Use `DataTable`, `StatusBadge`, `ConfirmDialog`, `LineItemsEditor`, `ProductPicker`, and React Hook Form/Zod patterns already present in the project.
- Restrict create/edit/mark-ordered/cancel controls to admins.
- Allow both active roles to list and view purchase orders.
- Implement no receive UI or receive API call.

Stop after Section 2G. Do not implement receiving, stock, serial tracking, sales, reports, or backend changes.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
  - Section 6: frontend architecture, routes, reusable components, and form validation
  - Section 4 or the approved API model: purchase-order and purchase-order-item fields
  - Section 5 or the approved API behavior: PO services and role restrictions
- Existing implementation:
  - `backend/apps/purchasing/views.py`
  - `backend/apps/purchasing/serializers.py`
  - `backend/apps/purchasing/services.py`
  - `backend/apps/purchasing/urls.py`
- Existing frontend patterns:
  - `frontend/src/app/router.tsx`
  - `frontend/src/app/routeGuards.tsx`
  - `frontend/src/layouts/AppLayout.tsx`
  - `frontend/src/features/products/`
  - `frontend/src/features/suppliers/`
  - `frontend/src/components/DataTable.tsx`
  - `frontend/src/components/ConfirmDialog.tsx`
  - `frontend/src/components/StatusBadge.tsx`
  - `frontend/src/components/LineItemsEditor.tsx`
  - `frontend/src/components/ProductPicker.tsx`
  - `frontend/src/features/auth/useAuth.ts`
- Existing 2C, 2D, and 2E implementation prompts and shared component code.
- Superpowers skills:
  - `using-superpowers`
  - `brainstorming`
  - `frontend-ui-engineering`
  - `impeccable`

## Existing Code Inspected

- The backend already exposes authenticated PO CRUD and actions:
  - `GET /api/v1/purchase-orders/`
  - `POST /api/v1/purchase-orders/`
  - `GET /api/v1/purchase-orders/{id}/`
  - `PATCH /api/v1/purchase-orders/{id}/`
  - `POST /api/v1/purchase-orders/{id}/mark-ordered/`
  - `POST /api/v1/purchase-orders/{id}/cancel/`
- Supplier and product data already have active-role read access and admin write flows.
- Shared `DataTable`, `StatusBadge`, `ConfirmDialog`, `LineItemsEditor`, `ProductPicker`, and Sonner toast setup already exist.
- The app has `ProtectedRoute` and `AdminRoute`; all PO writes must still use backend permission checks even though UI controls are hidden.

## Decisions and Assumptions

- Keep the frontend architecture feature-based:
  - `features/purchase-orders/types.ts`
  - `features/purchase-orders/api.ts`
  - `features/purchase-orders/hooks.ts`
  - `features/purchase-orders/schemas.ts`
  - `features/purchase-orders/pages/PurchaseOrdersListPage.tsx`
  - `features/purchase-orders/pages/PurchaseOrderDetailPage.tsx`
  - `features/purchase-orders/pages/PurchaseOrderFormPage.tsx`
  - focused page tests
- Use React Router search params for list filters and pagination.
- Use TanStack Query for PO, supplier, and product server state.
- Use React Hook Form plus Zod for PO header and line validation.
- The backend remains authoritative for status transitions and line edits.
- The frontend may hide controls from storekeepers and non-DRAFT detail states, but must never use those UI conditions as authorization.
- PO edit exists only for DRAFT POs. A direct visit to `/purchase-orders/:id/edit` for another status must redirect or show an explicit read-only message; it must not submit or expose editable fields.
- No receive button or receiving route is added.

## Visual Interpretation

- Operate-mode UI: compact, scanable, and consistent with existing SHARK pages.
- Use the incumbent neutral slate palette, existing shadcn primitives, 1rem/0.75rem spacing rhythm, and the configured radii/borders; do not introduce a new theme.
- PO list: page heading, admin “New purchase order” action, URL-backed filters, responsive `DataTable`, status badge, and PO-number link to detail.
- PO detail: page heading with PO number, status badge, supplier and date metadata, line table or responsive table, and admin-only action controls.
- PO form: clear header fields, supplier picker/select, line editor with product, quantity, unit cost, add/remove, validation states, and submit/cancel actions.
- On mobile, let tables scroll horizontally, stack metadata and form fields, and keep action controls usable.
- Preserve loading, empty, error, success, role, and non-DRAFT states.

## Files Likely to Change

- `frontend/src/features/purchase-orders/api.ts`
- `frontend/src/features/purchase-orders/hooks.ts`
- `frontend/src/features/purchase-orders/schemas.ts`
- `frontend/src/features/purchase-orders/types.ts`
- `frontend/src/features/purchase-orders/pages/PurchaseOrdersListPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderFormPage.tsx`
- `frontend/src/features/purchase-orders/pages/*.test.tsx`
- `frontend/src/app/router.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/types/purchase-order.ts` if the project keeps types in `src/types/`; choose one existing convention and use it consistently
- `frontend/src/components/LineItemsEditor.tsx` only if a genuine bug blocks PO form integration

Do not change backend files or add receiving, stock, or sales UI.

## API Contract

Use the existing API client and TanStack Query patterns.

Define typed models for:

- Purchase order header:
  - `id`
  - `po_number`
  - `supplier`
  - `status`
  - `order_date`
  - `expected_date`
  - `notes`
  - `created_by`
  - `lines`
  - `created_at`
  - `updated_at`
- Purchase-order line:
  - `id`
  - `product`
  - `quantity_ordered`
  - `quantity_received`
  - `unit_cost`
- Standard DRF paginated response:
  - `count`
  - `next`
  - `previous`
  - `results`

List params should support `page`, `page_size`, `status`, and `supplier`.

Create input:

```json
{
  "supplier": 1,
  "order_date": "2026-12-15",
  "expected_date": "2026-12-22",
  "notes": "December restock",
  "lines": [
    {
      "product": 12,
      "quantity_ordered": 5,
      "unit_cost": "299.99"
    }
  ]
}
```

Update input uses the same editable header fields and a complete replacement `lines` array.

Action calls use empty POST bodies:

- `/purchase-orders/{id}/mark-ordered/`
- `/purchase-orders/{id}/cancel/`

## Implementation Requirements

### Shared API and Hooks

- Add typed API calls for list, detail, create, update, mark ordered, and cancel.
- Use `supplierKeys` and `productKeys` for supplier and product data.
- Supplier options should load active suppliers only.
- Product options should remain controlled through `useProductSearch`.
- Invalidate PO list/detail queries after create, update, or action mutation.
- Map `ApiError` details to form fields where possible; send unmapped errors to a toast.

### PO List Page

- Route: `/purchase-orders`.
- Protected for both roles.
- Show generated PO number, supplier ID or supplier name if the API shape provides it, status, order date, expected date, and item count.
- Use `StatusBadge` for the PO status.
- Make PO number a link to detail.
- Admin-only “New purchase order” action links to `/purchase-orders/new`.
- Storekeepers see no create action and no edit/action controls.
- Use `DataTable` for loading, error, empty, pagination, and rows.
- Filter by status and supplier if existing shared `FilterBar` fits; otherwise use a small existing-style URL-backed filter control.
- Preserve unrelated query parameters.

### PO Detail Page

- Route: `/purchase-orders/:id`.
- Protected for both roles.
- Show PO number, status badge, supplier, order date, expected date, notes, and PO lines.
- Show quantity ordered and quantity received for each line.
- Admin-only mark-ordered action appears only for `DRAFT`.
- Admin-only edit action appears only for `DRAFT`.
- Admin-only cancel action appears for `DRAFT`, `ORDERED`, or `PARTIALLY_RECEIVED`.
- Use `ConfirmDialog` for mark-ordered and cancel actions.
- Confirm dialogs must include the PO number/status and explain that mark ordered or cancellation changes the PO lifecycle.
- Cancel and mark ordered must close the dialog on success and refresh detail/list data.
- No receive button or receive route.
- Storekeepers see only read-only information.

### PO Form Page

- Routes:
  - `/purchase-orders/new`
  - `/purchase-orders/:id/edit`
- Wrap in `AdminRoute`.
- Create mode starts a DRAFT PO.
- Edit mode loads detail and redirects/shows a clear read-only state when status is not `DRAFT`.
- Supplier picker/select uses active suppliers.
- Use `LineItemsEditor` with `showUnitCost=true`.
- Require at least one line.
- Zod validation:
  - supplier required
  - at least one line
  - unique products
  - positive integer quantity
  - nonnegative unit cost
  - expected date not before order date
- Display loading and mutation states.
- Disable submit and action controls during mutations.
- On create success, navigate to the new PO detail page.
- On edit success, navigate to the edited PO detail page.
- Preserve existing line values in edit mode.
- Do not display or submit `status`, `po_number`, `created_by`, or `quantity_received`.

### Navigation and Routing

- Add PO list/detail/form imports and routes to `app/router.tsx`.
- Add a “Purchase orders” item to `AppLayout` navigation for both roles.
- Keep `/products/:id` and `/purchase-orders/:id` route specificity clear.
- Direct storekeeper visits to create/edit routes must resolve through `AdminRoute`.

### Role and Error Behavior

- UI role checks are only presentation; backend permissions remain authoritative.
- Storekeepers receive no create/edit/action controls.
- Missing or invalid API credentials return existing auth handling.
- Expected `403` responses remain toastable errors and must not show success.
- Illegal transitions use existing `ApiError` handling and must not update UI optimistically.
- Keep the existing one consistent `{code, message, details}` error display behavior.

## Business Rules

- Purchase orders are admin-only for create, edit, mark ordered, and cancel.
- Both active roles may list/retrieve purchase orders.
- Mark ordered is allowed only from DRAFT.
- Cancel is allowed only from DRAFT, ORDERED, or PARTIALLY_RECEIVED.
- Lines may be edited only while DRAFT.
- Receiving more than ordered quantity is out of scope.
- Stock ledger, stock documents, adjustments, reversals, serial assignment, sales, and revenue/profit remain out of scope.

## Security Requirements

- Every route remains behind `ProtectedRoute`.
- Create/edit routes remain behind `AdminRoute`.
- Backend permissions stay authoritative.
- Do not add new unauthenticated API clients or browser-storage product/PO data.
- Only the existing authenticated `apiClient` may access supplier/product/PO endpoints.
- Do not expose or submit secrets.

## Acceptance Criteria

- As admin, I can navigate to Suppliers, create a supplier, and use it in a new PO.
- As admin, I can navigate to Products, create a product, and use it in a PO line.
- As admin, I can open `/purchase-orders/new`, choose an active supplier, add one or more PO lines with positive quantities and valid costs, and create a DRAFT PO.
- As admin, I can open a DRAFT PO detail and mark it ordered through a confirmation dialog.
- As admin, I can open another DRAFT PO detail and cancel it through a confirmation dialog.
- As admin, I can edit a DRAFT PO and replace its lines.
- As admin, I cannot edit non-DRAFT POs and see no receive control.
- As storekeeper, I can open the PO list and detail pages for all POs.
- As storekeeper, I see no create/edit/mark-ordered/cancel controls.
- Direct storekeeper visits to `/purchase-orders/new` and `/purchase-orders/:id/edit` are blocked or redirected by `AdminRoute`.
- Storekeeper write attempts still receive backend `403` in API testing.
- Invalid status transitions show existing API error handling and no success toast.
- Loading, empty, error, and mutation states are visible and usable on desktop and mobile.
- Focused PO frontend tests cover list/detail/form, role controls, DRAFT-only edit, mark/cancel confirm actions, and storekeeper restrictions.
- No receive route, receive button, stock write, or backend change is introduced.

## Checks to Run

From `frontend/`:

1. `npm run typecheck`
2. `npm run lint`
3. `npm test -- --run`
4. `npm run build`

From `backend/`:

1. `python manage.py check`

No migrations or backend model changes should be required.

## Exact Manual Test Steps

### Prepare Supplier and Product

1. Start Django and frontend.
2. Log in as admin.
3. Open Suppliers, create an active supplier, and confirm it appears.
4. Open Products, create or confirm an active product, and confirm it appears.

### Admin Creates a PO

1. Log in as admin.
2. Open Purchase orders.
3. Click New purchase order.
4. Select the supplier.
5. Add a line, select the product, enter quantity `5`, and enter unit cost.
6. Submit.
7. Confirm navigation to the detail page shows status `Draft`, quantity ordered `5`, and no receive button.

### Admin Marks a PO Ordered

1. Open the DRAFT PO detail.
2. Click Mark ordered.
3. Confirm in the dialog.
4. Confirm status changes to `Ordered`.
5. Confirm the edit and mark-ordered controls disappear and cancel may remain available.

### Admin Cancels a PO

1. Open another DRAFT or ORDERED PO detail.
2. Click Cancel.
3. Confirm in the dialog.
4. Confirm status changes to `Cancelled`.
5. Confirm no edit or lifecycle action remains.

### Storekeeper Read-Only Check

1. Log out and log in as storekeeper.
2. Open Purchase orders.
3. Confirm PO rows and status badges are visible.
4. Open a PO detail.
5. Confirm no New, Edit, Mark ordered, or Cancel control is visible.
6. Directly visit `/purchase-orders/new` and `/purchase-orders/<id>/edit`.
7. Confirm `AdminRoute` blocks or redirects.

### Optional API Confirmation

Use the existing access token:

```http
GET /api/v1/purchase-orders/
Authorization: Bearer <access-token>
```

Expected: `200` for admin and storekeeper.

```http
POST /api/v1/purchase-orders/
Authorization: Bearer <storekeeper-access-token>
Content-Type: application/json
```

Expected: `403` `permission_denied`.

Watch both Django and frontend terminals for errors.
