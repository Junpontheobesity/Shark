## Goal

Integrate the existing Xevrion loader components across the SHARK frontend wherever they improve feedback for real asynchronous operations.

Use loaders only for existing operations or missing feedback that can be added without changing business behavior. Do not add artificial delays, demo routes, or loader usage to workflows that are already clear and proportionate.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Product context: `PRODUCT.md`
- Approved frontend architecture: `docs/DESIGN.md`, Section 6
- Existing loader implementation: `frontend/src/components/ui/xevrion-loader-set.tsx`
- Existing loading implementation: `frontend/src/components/QueryState.tsx`
- Existing table loading implementation: `frontend/src/components/DataTable.tsx`
- Existing dashboard loading implementation: `frontend/src/features/dashboard/components/KpiCard.tsx`
- Existing login implementation: `frontend/src/features/auth/pages/LoginPage.tsx`
- Skills: `using-superpowers`, `brainstorming`, `frontend-ui-engineering`

Relevant approved design guidance:

- React, TypeScript, Tailwind CSS, shadcn-style components, React Router, TanStack Query
- Minimal, restrained, responsive UI
- Section-level feedback is preferred over blocking the application
- Backend remains authoritative for validation and permissions
- Preserve existing error, empty, retry, validation, navigation, and toast behavior

## Application-Wide Loading Audit

### Pages and components inspected

- App and auth layouts
- Login page
- Dashboard and KPI cards
- Products list/detail/form
- Categories list/dialog
- Suppliers list/dialog
- Purchase orders list/detail/form/receive
- Issue stock form
- Stock history and stock document detail
- Reports
- Users placeholder page
- Shared `DataTable`, `QueryState`, `ConfirmDialog`, `ProductPicker`, `LineItemsEditor`, and `CatalogImage`

### Existing implementations found

- React Query loading, error, empty, and retry states
- `DataTable` text-only loading rows and pulse placeholders
- Dashboard summary text and KPI pulse placeholders
- Text-only submit labels in login, receive, issue, and mutation forms
- Text-only ProductPicker search feedback
- CatalogImage placeholder and image load/error handling

## Decisions and Assumptions

- Preserve the existing SHARK white/slate surfaces and navy/slate primary actions.
- Use the Xevrion component API already added in `frontend/src/components/ui/xevrion-loader-set.tsx`.
- Use `text-slate-950` or the existing foreground semantics for loader strokes and dots inside light SHARK surfaces.
- Do not alter login glass, authentication layout, or the existing animated GIF implementation.
- Do not alter route guards or backend permission behavior.
- Do not add global route-transition loading unless React Router already has a matching state.
- Do not add artificial loading delays.
- Keep success, failure, retry, empty, and validation behavior exactly where it exists.
- Add reusable wrapper components only when they reduce duplicated layout and keep existing loading behavior consistent.

## Loader Mapping

### Spinner

Use for short button and confirmation operations:

- Login submit
- Category and supplier create/update dialogs
- Product create/update submit
- Purchase-order create/update submit
- Receive stock submit
- Issue stock submit
- Purchase-order mark ordered and cancel confirmation actions
- AppLayout logout
- Stock adjustments if an adjustment form exists and is implemented

Spinner usage must preserve button dimensions, disable the action while pending, and remain visually separate from success navigation or toast feedback.

### PulseDots

Use for small inline refresh/search operations:

- ProductPicker search result loading
- Compact inline refresh feedback where no full-section loader is appropriate

Do not use PulseDots for initial page, table, card, or detail loading.

### IndeterminateBar

Use for longer processing operations:

- Receive purchase order processing
- Issue stock processing
- Purchase-order action processing
- App-wide logout only if the operation visibly delays navigation, but Spinner is the preferred default

Place the bar above or inside the form/action area without blocking inputs or the whole page. Do not add an indeterminate bar when an operation is represented by a button spinner.

### SkeletonLines

Use for initial content loading and stable content placeholders:

- Detail page loading where a content block is being replaced
- Dashboard KPI values
- Shared `DataTable` loading
- Stock history, reports, product detail history, purchase-order receipts, and any existing full-section loading block when fixed layout height can be preserved

Do not use the interactive `LoaderSet` tile demo in application states.

Prefer `SkeletonLines` directly or through a small layout wrapper. The wrapper may supply the title/detail text or line geometry but must not introduce a separate loading concept.

## Files Likely to Change

Potential implementation files:

- `frontend/src/components/ui/xevrion-loader-set.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/components/DataTable.tsx`
- `frontend/src/components/ConfirmDialog.tsx`
- `frontend/src/components/ProductPicker.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/features/auth/pages/LoginPage.tsx`
- `frontend/src/features/categories/components/CategoryDialog.tsx`
- `frontend/src/features/suppliers/components/SupplierDialog.tsx`
- `frontend/src/features/products/pages/ProductFormPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderFormPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.tsx`
- `frontend/src/features/stock/pages/IssueStockPage.tsx`
- `frontend/src/features/stock/pages/StockDocumentDetailPage.tsx`
- `frontend/src/features/products/pages/ProductDetailPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderDetailPage.tsx`
- `frontend/src/features/reports/pages/ReportsPage.tsx`

No backend, database, router guard, API contract, JWT storage, auth layout, or login glass implementation should change.

## Implementation Requirements

### Shared Loading Components

1. Update shared loading primitives before page-level replacements.
2. Add small reusable wrappers only if they keep duplicated markup out of multiple screens.
3. Keep existing `role="status"`, `role="alert"`, `aria-busy`, retry, and error semantics.
4. Use the existing `cn` helper for conditional classes.
5. Preserve reduced-motion behavior from `xevrion-loader-set.tsx`.

### Tables and Initial Content

1. Replace text-only initial `DataTable` loading rows with stable skeleton rows or centered `SkeletonLines`.
2. Preserve table column count, pagination position, row height, and disabled paging while loading.
3. Do not replace table loading with `LoaderSet` or a full-page overlay.
4. Use skeleton loading only when the query is initially loading; preserve existing error and retry rendering after loading ends.

### KPI and Dashboard

1. Replace KPI pulse placeholders with a compact `SkeletonLines` variant that preserves card height.
2. Keep the dashboard summary banner behavior.
3. Remove duplicate dashboard loading indicators if the shared KPI skeleton already communicates the initial state, unless a summary-level refresh indicator is necessary and compact.

### Search and Pickers

1. Replace ProductPicker text search feedback with `PulseDots` plus accessible text.
2. Preserve the search popover dimensions and existing empty/error states.

### Button and Form Actions

1. Replace text-only pending feedback with `Spinner` where the action is a short, in-place mutation.
2. Keep action button width and height stable while pending.
3. Preserve disabled fields and cancel behavior.
4. Add `aria-busy` at the form or action container when appropriate.
5. Do not display multiple loaders for the same operation.

### Confirmation and Dialogs

1. Add pending feedback to `ConfirmDialog` when `confirmDisabled` or a mutation pending state is true.
2. Keep cancel behavior available unless the existing mutation intentionally closes or disables it.
3. Use Spinner inside the confirm button; do not add a second section-level loader.

### Navigation and Logout

1. Add a local pending state to AppLayout logout only if it improves feedback.
2. Disable logout and show a Spinner while the logout operation is pending.
3. Preserve navigation to `/login` after logout.

### No Artificial States

1. Do not add fake delays or timers.
2. Do not change request keys or retry behavior.
3. Do not replace a no-loading operation if its operation is local and instantaneous.

## Missing Loading States

Add only when a real async operation is present:

- Logout pending state
- ConfirmDialog pending content
- Dialog mutation pending feedback
- Form submit pending states
- Compact search feedback

Keep catalog image loading as the existing image placeholder if it remains visually proportionate.

## Existing States That Stay Unchanged

- React Query error and retry handling
- Empty states and table empty messages
- Field and form validation
- Success toasts and navigation
- Password reveal and login validation
- Product, category, supplier, PO, stock, and report business rules
- Existing unrelated login glass and auth layout work
- Existing catalog image failure fallback

## Security Requirements

- No secrets, credentials, tokens, or passwords in loader markup or test output
- No browser storage changes
- No API contract changes
- No permission changes
- Loading states remain cosmetic to backend enforcement

## Acceptance Criteria

- Xevrion loaders replace appropriate existing loading feedback without unrelated UI changes
- Initial content uses section-appropriate skeleton or text status only where a skeleton would worsen the layout
- Short mutations use Spinner inside their action controls
- Inline search/refetch feedback uses PulseDots where appropriate
- Longer processing actions use IndeterminateBar or a clear Spinner, never multiple loaders for one operation
- React Query loading, error, empty, and retry behavior remains intact
- Button dimensions stay stable and controls are disabled while pending
- Loader states are accessible and preserve `role=status`, `aria-busy`, labels, and keyboard behavior
- Reduced-motion behavior remains intact
- Mobile and desktop layouts preserve spacing and avoid overflow
- No auth, route guard, backend, database, API, or unrelated login-layout source is changed
- Focused tests pass and full frontend checks pass

## Testing Strategy

Add or update focused component/page tests for:

- `LoadingState` and shared skeleton behavior
- `DataTable` loading, error, retry, empty, and pagination states
- `KpiCard` loading accessibility and fixed layout
- `ProductPicker` search loading
- `ConfirmDialog` pending button state
- Login submit pending state
- Category and supplier dialog pending states
- Product and purchase-order form pending states
- Purchase-order receive and issue-stock pending states
- AppLayout logout pending state
- Reduced-motion behavior only where the test environment can represent it

Use state-based assertions:

- Accessible status labels
- Pending controls disabled
- Existing success/error/empty text preserved
- Existing navigation and callback behavior preserved
- No duplicate loading status for the same operation

## Files Expected to Change

Likely files are listed in “Files Likely to Change.” Final files will be limited to directly related shared components and the workflows that actually improve with the selected loader.

## Checks to Run

From `frontend/`:

1. `npm run test -- --run` for the complete frontend suite
2. `npm run typecheck`
3. `npm run lint`
4. `npm run build`

## Exact Manual Test Steps

1. Start Django and Vite.
2. Open `/login` and submit valid credentials.
3. Confirm short submit feedback uses the selected Spinner without changing layout or navigation.
4. Open dashboard and confirm KPI and summary loading states are section-level and stable.
5. Open products, categories, suppliers, purchase orders, stock history, and reports while data loads.
6. Confirm initial loading uses SkeletonLines or existing section content rather than full-page blocking.
7. Search for products in receive, issue, or purchase-order forms and confirm PulseDots feedback is compact and accessible.
8. Submit receive and issue operations and confirm a Spinner or IndeterminateBar communicates processing once.
9. Open category/supplier/dialog actions and confirmation dialogs and confirm pending controls disable and preserve dimensions.
10. For purchase-order admin actions, test mark ordered and cancel as admin and confirm pending feedback.
11. Test storekeeper permissions and confirm no admin action appears or succeeds where prohibited.
12. Log out and confirm pending feedback and navigation return to `/login`.
13. Test loading, error, retry, empty, validation, and success states at 320px, 375px, 768px, 1024px, and 1440px widths.
14. Enable reduced-motion mode and confirm loaders do not travel or rotate.
15. Watch Django and Vite terminals and browser console for errors.
