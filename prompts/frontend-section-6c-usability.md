# Frontend Section 6C Usability

## Goal

Complete only the approved Section 6 / NFR usability work:

- responsive down to tablet width
- touch-usable controls
- consistent loading, empty, and error states
- clear success and error toasts
- keyboard-friendly stock forms

Do not add features, routes, business rules, or data-model changes.

## Skills and design docs read

- `AGENTS.md`
- `docs/DESIGN.md`, Section 6 and the usability target in Section 10
- `.agents/skills` frontend and browser-testing guidance used for this change

## Existing code inspected

- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/FormField.tsx`
- `frontend/src/components/LineItemsEditor.tsx`
- `frontend/src/components/ProductPicker.tsx`
- `frontend/src/components/ui/button.tsx`
- `frontend/src/components/ui/dialog.tsx`
- `frontend/src/components/ui/sonner.tsx`
- `frontend/src/features/stock/pages/IssueStockPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderFormPage.tsx`
- Existing page, layout, stock, and table tests

## Baseline

- Frontend typecheck passes.
- Frontend test suite passes: 35 test files and 131 tests.
- There are unrelated worktree changes. Preserve and do not revert them.

## Issues to fix

1. The small-screen navigation drawer is not a complete keyboard dialog: it has no Escape handling, focus trap, focus restoration, or body scroll lock.
2. The drawer overlay is itself a tab-stop because it is a full-screen button, while the drawer navigation can remain outside the modal focus boundary.
3. Drawer, header, pagination, and dialog controls do not consistently provide touch-sized targets.
4. The purchase-order receive screen presents a five-column table at every width. At tablet width it is horizontal overflow instead of an easy touch form; received quantities need a responsive card or minimum-width table with clear row labels.
5. Repeated received-quantity inputs use the same `"Received quantity"` accessible name, so keyboard and screen-reader users cannot associate an input with a PO line.
6. Line quantity and unit-cost inputs do not consistently connect validation text to the control with `aria-describedby`.
7. The visible product label in `LineItemsEditor` is not correctly associated with the actual `ProductPicker` combobox, because it points to a wrapper `div`.
8. Stock submit controls disable while pending but keep their ordinary label, so users get no clear in-progress feedback.
9. Loading states vary from plain text to table text to dashboard skeletons; they are not consistently announced or visually equivalent.
10. Error states vary between plain text, alert paragraphs, table cells, and dashboard cards; retry/recovery behavior is not consistent where a query can be retried.
11. Empty states are mostly table text and may not provide a clear next action or consistent presentation.
12. Success and error toasts are inconsistent: some mutations only navigate, some actions have no success toast, and generic errors may rely on backend text or no server context.
13. Tables do not provide a dedicated retry action when data loading fails.
14. The receive and issue forms do not consistently expose submission state through `aria-busy` or live status text.
15. Dialog content can exceed a short tablet viewport and has no explicit scroll/max-height behavior.
16. The app main area has no skip link for keyboard users.
17. Pagination and sort controls have smaller than desirable touch targets.

## Decisions and assumptions

- Use existing shadcn/Radix primitives; do not add a component library or dependency.
- Use one shared state component pattern for loading, error, and empty states.
- Use a clear in-app state language: loading, no results, and could not load with retry where available.
- Use the existing Sonner toaster. No new toast library or notification model.
- Keep browser behavior to the approved breakpoints: 768 px tablet and 1024 px tablet/laptop; no mobile-only redesign beyond existing Tailwind breakpoints.
- Preserve existing routes, API calls, role permissions, and business rules.

## Likely files to change

- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/components/` shared state/table/dialog/button-related components
- `frontend/src/features/stock/pages/IssueStockPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderFormPage.tsx`
- `frontend/src/features/products/pages/ProductFormPage.tsx`
- Shared forms and dialogs that need touch and accessibility fixes
- Relevant `*.test.tsx` files

## Implementation requirements

### Responsive layout

- At widths below `md`, show the drawer; at `md` and above keep the desktop sidebar.
- The tablet layout must not require horizontal page overflow.
- Receive and stock forms must remain readable and directly usable with touch at 768 px.
- Keep form actions reachable; use wrapping/flex layouts instead of fixed-width rows.
- Dialogs must fit short viewports and scroll within the dialog when needed.

### Drawer keyboard behavior

- Opening the drawer moves focus into it.
- Tab and Shift+Tab remain inside the open drawer.
- Escape closes the drawer.
- Closing restores focus to the Menu button.
- Clicking a navigation item closes the drawer.
- The drawer is `role="dialog"`/`aria-modal="true"` with an accessible name.
- Mark the overlay non-interactive or non-focusable; do not make it a second tab stop.
- Lock or otherwise prevent background interaction while the drawer is open.

### Touch targets

- Primary and secondary buttons, drawer links, pagination controls, and dialog actions should be at least 44 px high.
- Form inputs and selects should be at least 44 px high.
- Sort controls should have a usable vertical target.

### Loading, empty, and error states

- Every page uses the same visual hierarchy and accessible roles:
  - loading: `role="status"` and `aria-busy="true"` where appropriate
  - error: `role="alert"` and a clear action label such as “Try again” when a refetch is available
  - empty: a short title and supporting text
- `DataTable` must display a clear loading state, clear empty state, and error state with retry support.
- Detail-page loading and errors must not flash plain unstructured text.
- Do not treat stale data or background refetching as an initial loading or empty state.
- Preserve existing empty messages and add recovery text only when useful.

### Toasts

- Success toasts start with a clear past-tense object/action, for example “Stock issued.” or “Purchase order created.”
- Error toasts state what failed and include the API message only when it is safe and actionable.
- Unmapped API errors become one clear toast; field validation stays beside the field.
- Avoid duplicate toast notifications for the same mutation error.
- Success toasts are limited to completed mutations and must not fire on validation failures.

### Stock forms and keyboard behavior

- Stock issue:
  - visible Reason label remains associated with the select
  - product and quantity controls remain individually reachable by keyboard
  - visible product label is associated with the picker combobox
  - line quantity errors have `aria-describedby`
  - submit is disabled while pending and exposes an in-progress label
- Purchase order receiving:
  - each quantity input has a row-specific accessible name based on PO line/product
  - quantity fields and validation errors are associated
  - at tablet width, use touch-friendly cards or a usable table instead of required horizontal scrolling
  - submit is disabled while pending and exposes an in-progress label
- Submit by keyboard remains possible; Enter in a quantity field submits the form.
- Validation focuses or announces the first relevant error when practical.
- Request-key behavior and duplicate-submit prevention remain unchanged.

## Business rules

- Storekeeper remains read-only on catalog mutations.
- Admin-only purchase order and adjustment actions remain backend-enforced.
- Receiving remains available only to approved roles and statuses.
- No sales functionality or sales assumptions.
- Do not alter stock quantities, PO statuses, ledger behavior, or API payloads.

## Security requirements

- No role or auth behavior changes.
- No credentials or tokens enter UI test fixtures or new logs.
- Do not weaken route guards or backend permissions.
- Keep backend/API validation as the source of truth.

## Acceptance criteria

- The app remains usable at 768 px and 1024 px without page-level horizontal overflow.
- The sidebar drawer opens and closes correctly by button, Escape, and navigation.
- Focus enters, remains in, and restores from the drawer.
- Table and form controls remain touch-sized and readable.
- Loading, empty, and error states use consistent components/roles across list and detail pages.
- Query errors provide recovery or make the lack of retry explicit.
- Toast copy clearly identifies success or failure.
- Stock issue and receive forms pass keyboard-only operation: Tab, Enter, Escape where applicable, and visible focus.
- Visible labels are associated with controls and error text is announced.
- Existing role restrictions and stock request-key behavior remain unchanged.

## Checks to run

Backend no code change:

- `python manage.py check` only if prompted changes are cross-layer; otherwise report not applicable

Frontend:

- `npm run typecheck`
- `npm run lint`
- `npm run test -- --run`
- `npm run build`

Add or update focused tests for:

- drawer open, Escape close, focus restoration
- line-item labels and row-specific quantity errors
- receive form labels and pending state
- shared loading/error/empty states
- DataTable retry behavior if added

## Manual test steps

1. Start `frontend` and `backend` dev servers.
2. Log in as admin and open the app at 768 px viewport width.
3. Verify the Menu button opens the drawer, Tab stays inside, Escape closes it, and focus returns to Menu.
4. Navigate to Issue stock; Tab through reason, product, quantity, add/remove, and submit.
5. Submit an invalid issue and verify the first error is visible and announced.
6. Submit a valid issue and verify pending text plus the success toast.
7. Open a receivable purchase order and verify the line quantities are readable and touch-usable at 768 px.
8. Tab through each receive quantity and submit by keyboard; verify repeated quantities have distinct accessible names.
9. Test loading, empty, and error states on Dashboard, Products, Stock history, Reports, and receive/detail pages.
10. Repeat at 1024 px and verify the sidebar is visible and no page overflow occurs.
11. Log in as storekeeper and verify role restrictions are unchanged.
