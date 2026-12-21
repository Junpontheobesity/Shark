# Phase 5C — Purchase Order Form

## Goal

Refine the existing Admin-only purchase-order create/edit form so field and line-item validation is visible, accessible, and recoverable, while preserving the existing form fields, Zod rules, API payloads, error handling, navigation, and draft-only edit restrictions.

## Skills and approved design docs read

- `AGENTS.md`: repository workflow, frontend architecture, security, and business rules.
- `docs/DESIGN.md`: PO lifecycle, permissions, PO line constraints, and route access.
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`: Phase 5C scope and checkpoint review gate.
- `docs/IMPLEMENTATION-PROGRESS.md`: Phase 5B completion and Phase 5C pending status.
- `ui-ux-pro-max`: searched UX for error-summary validation and shadcn form field errors. The verified UX results recommend an accessible focusable error summary, associated inline field errors, and announced error messages. The shadcn results recommend field-associated error rendering for React Hook Form. Reuse project components and patterns; do not add dependencies or migrate unrelated forms.

## Existing code inspected

- `frontend/src/features/purchase-orders/pages/PurchaseOrderFormPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderFormPage.test.tsx`
- `frontend/src/features/purchase-orders/schemas.ts`
- `frontend/src/features/purchase-orders/schemas.test.ts`
- `frontend/src/features/purchase-orders/types.ts`
- `frontend/src/features/purchase-orders/api.ts`
- `frontend/src/features/purchase-orders/hooks.ts`
- `frontend/src/components/LineItemsEditor.tsx`
- `frontend/src/components/LineItemsEditor.test.tsx`
- `frontend/src/components/ProductPicker.tsx`
- `frontend/src/components/FormField.tsx`
- `frontend/src/app/router.tsx`
- `docs/api/openapi.yml`

The worktree already contains theme-token edits in the form and shared line-item/product-picker components. Preserve and integrate those edits; do not revert unrelated work.

## Findings and decisions

- Create uses the existing POST endpoint; draft edit uses PATCH. Both route guards are Admin-only, and edit is limited to `DRAFT`.
- The existing fields are supplier, optional order/expected dates, optional notes, and line items. The existing Zod rules require a supplier and at least one line, require a selected product, positive integer quantities, nonnegative unit cost, unique products, and an expected date no earlier than the order date.
- The backend PO request contract supports only supplier, dates, notes, and nested product/quantity/unit-cost lines. Keep the payload mapping and server authority unchanged; do not add fields or endpoints.
- Supplier and expected-date errors are rendered, but are not associated with their inputs. Nested product/quantity/unit-cost errors are not passed to `LineItemsEditor`; the parent only renders `errors.lines.message`, which does not expose each nested field error. There is no error summary or explicit focus target after invalid submission.
- The supplier query disables the select while loading but its error state is not rendered. Product search already displays loading, empty, and error states through `ProductPicker`.
- Submit pending state disables supplier/date/notes/footer actions, but does not disable line-item controls.
- The draft edit response supplies product IDs, not product names. Keep the existing ID-based fallback and do not invent product metadata or add per-line fetches in this checkpoint.
- Keep current Zod constraints and payload transformations unless a mismatch is proven against the existing API schema. Do not silently relax validation.
- The user approved this prompt and execution on 2026-12-21; Phase 5C is **ACTIVE**. Keep it active until the user reviews and approves checkpoint completion.

## Proposed files

- `frontend/src/features/purchase-orders/pages/PurchaseOrderFormPage.tsx`
- `frontend/src/features/purchase-orders/pages/PurchaseOrderFormPage.test.tsx`
- `frontend/src/components/LineItemsEditor.tsx`
- `frontend/src/components/LineItemsEditor.test.tsx`
- `frontend/src/components/ProductPicker.tsx`
- `frontend/src/components/ProductPicker.test.tsx`
- `frontend/src/components/SerialInput.tsx`

No changes are expected in `schemas.ts`, `types.ts`, `api.ts`, hooks, router guards, backend code, OpenAPI documents, or dependencies.

## Implementation requirements

1. Preserve the current form fields and semantics:
   - Supplier uses active suppliers returned by the existing hook.
   - Order date and expected date remain optional.
   - Notes remain optional and are trimmed to `null` when empty.
   - Existing product, quantity, cost, uniqueness, and date-order validations remain authoritative.
   - Keep current create/update payload mapping and navigate to the saved PO detail route on success.
2. Keep the Admin-only create/edit routes and the existing read-only message for non-draft POs. Keep invalid-ID, loading, load-error/retry, and `navigate(-1)` cancel behavior.
3. Make supplier and expected-date errors programmatically associated with their controls using `aria-invalid` and `aria-describedby`; preserve visible inline error text and announce it.
4. Surface nested line-item errors next to the correct Product, Quantity, or Unit cost control. Extend `LineItemsEditor` with an optional, typed field-error prop if needed; preserve its existing `lineErrors` behavior and default behavior for stock workflows. Add optional `aria-invalid` and `aria-describedby` pass-through props to `ProductPicker` so the product error is associated with its actual control. Ensure error IDs and described-by relationships remain unique per line.
5. Add a form-level error summary after invalid submit. Focus it once on failed submission, include links to affected controls, and keep the inline errors in place. Do not move focus on every blur.
6. Preserve Zod rules while allowing errors to be corrected without resubmitting repeatedly; do not add constraints that are absent from the current schema/API.
7. Render supplier loading and error/retry feedback explicitly so a failed supplier request is not an unexplained empty selector. Keep product search feedback in `ProductPicker`.
8. Disable every editable control in the line-item editor while create/update is pending, including product picker/search, quantity, unit-cost, serial input, Add item, and Remove. Make this an optional shared-component capability with a default that preserves current stock workflow behavior.
9. Keep the existing Freight Manifest theme and semantic tokens. No shared form abstraction migration or unrelated styling changes.

## Visual interpretation and responsive expectations

- Keep the restrained warm-paper/navy application theme: semantic canvas/surface/border/ink tokens, navy primary submit action, and existing destructive/error tokens.
- Retain the current page title, `max-w-4xl` form measure, `space-y-5` section rhythm, 44px controls, two-column date layout at the existing `sm` breakpoint, and stacked line-item controls on narrow screens.
- Keep line items visually grouped as individual bordered cards; align product, quantity, and cost fields on wider screens without causing page-level horizontal overflow.
- Keep action buttons grouped at the form footer and allow them to wrap or stack cleanly on small screens. Preserve existing labels and button hierarchy.
- Avoid decorative additions, new typography, new colors, or a full form redesign. Match the current theme and spacing rather than introducing a new visual system.

## Business and security rules

- Only Admin may create or edit purchase orders. Storekeepers remain read-only on POs.
- Only `DRAFT` POs may be edited; PO status changes remain exclusively in the existing lifecycle actions and receive workflow.
- Do not add a save-as-ordered path, approval state, deletion, product variants, or sales data.
- Frontend validation is user feedback only. The backend remains authoritative for all payload validation and permissions.
- All requests continue through the authenticated existing API client.

## Regression risks and required tests

Add focused coverage for:

- Valid create and edit payload mapping, including empty optional fields and navigation to PO detail.
- Existing invalid ID, non-draft guard, load failure/retry, and Admin-only route behavior.
- Supplier, expected-date, duplicate-product, missing-product, quantity, unit-cost, and date-order errors rendering with correct associations.
- Error summary focus and links, without removing inline errors.
- Supplier loading/error/retry feedback and product-search loading/error/empty behavior.
- `ProductPicker` field-error attributes and disabled behavior; serial-input pending lock.
- Pending state disabling all fields and line-item controls; existing stock uses of `LineItemsEditor` remain enabled by default.
- Existing API field-error mapping and fallback toast behavior.

Do not modify or weaken the existing validation schema merely to make tests pass. Do not add tests for unrelated shared form behavior.

## Acceptance criteria

- Create and draft-edit flows preserve their existing API contracts, field values, payload mapping, success navigation, and error handling.
- Invalid forms identify the exact field or line, expose the error to assistive technology, and move focus to a linked error summary after submit.
- Users can recover from invalid fields without losing entered values.
- A supplier loading failure has an explicit recovery path.
- No line item or submit action can be changed or submitted again while the mutation is pending.
- Admin-only and draft-only restrictions remain intact; backend authorization remains authoritative.
- The page remains usable at 375px and desktop widths with no page-level horizontal overflow.
- No backend/API/dependency changes or unrelated refactors are introduced.

## Checks

- From `frontend/`: `npx vitest run src/features/purchase-orders/pages/PurchaseOrderFormPage.test.tsx src/features/purchase-orders/schemas.test.ts src/components/LineItemsEditor.test.tsx src/components/ProductPicker.test.tsx src/features/stock/pages/IssueStockPage.test.tsx`
- From `frontend/`: `npm run typecheck`
- From `frontend/`: `npm run lint`
- From `frontend/`: `npm run build`
- From `backend/`: `python manage.py check`
- From repository root: `git diff --check`

## Manual test steps after implementation

1. Log in as Admin and open **Purchase orders → New purchase order**. Submit blank and verify the focused error summary links to supplier and line-item errors while inline messages remain visible.
2. Correct the supplier/product; test zero and fractional quantity, missing/negative unit cost, duplicate products, and an expected date earlier than the order date. Verify each error appears beside the relevant control and clears after correction.
3. Enter valid values and create the PO. Verify it navigates to the detail page and the Django/frontend terminals show no errors.
4. Open a `DRAFT` PO and verify supplier, dates, notes, and line values are prefilled. Change and save; verify the updated values appear on the detail page.
5. Open an ordered or closed PO's edit route and verify the existing read-only message remains. Try the create/edit route as Storekeeper and verify the Admin route guard blocks access.
6. During a pending save, verify all form fields, line-item controls, and submit action are disabled; after failure, verify values remain and errors are recoverable.
