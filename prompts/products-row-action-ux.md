# Products Row Action Refinement

## Goal

Improve the Products table Actions cell shown in the supplied screenshot. Replace low-affordance plain-text links with a compact, visible pair of controls: neutral Edit and subtly destructive Deactivate/Reactivate. Preserve all existing destinations, permission visibility, confirmations, mutation behavior, and feedback.

## Skills and design docs read

- `ui-ux-pro-max`: focused UX and shadcn searches for row actions, touch spacing, and destructive confirmation
- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`

## Existing code inspected

- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`
- `frontend/src/components/ui/button.tsx`
- `frontend/src/components/ui/table.tsx`
- `frontend/src/components/ConfirmDialog.tsx`
- `frontend/src/index.css`

## Decisions and assumptions

- Keep the two actions visible; a “More” menu is not needed for a two-action row and would make them less discoverable.
- Edit remains a React Router link to the current edit route.
- Deactivate remains a destructive action with the existing confirmation dialog. Inactive products retain the current Reactivate behavior.
- Use semantic theme tokens, visible focus, and hit areas at least 44px high. Do not alter table data or unrelated catalog styling.
- Do not add a dependency, icon-only action, animation, backend/API change, or new bulk action.

## Visual interpretation

The current screenshot presents Edit and Deactivate as bare text on the same baseline. The cell has no control boundaries or generous hit areas, while color alone carries the destructive meaning.

The revised cell should read as one small, calm action group:

```text
Actions
[ Edit ]  [ Deactivate ]
```

Edit uses a neutral surface/border treatment. Deactivate uses a subtle destructive tint, destructive text, and a visible control boundary; do not make it a large filled red CTA. Both labels remain visible. At narrow widths controls may wrap rather than overflow.

## Files likely to change

- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/products/pages/ProductsListPage.test.tsx`

## Implementation requirements

- Group controls with a consistent 8px gap and allow wrapping in constrained cells.
- Use a minimum 44px control height, semantic colors, visible keyboard focus, and no layout-shifting hover/press effect.
- Keep accessible names tied to the product, such as “Edit <product name>” and “Deactivate <product name>”.
- Preserve the current Deactivate/Reactivate confirmation text, mutation payload, pending behavior, and success/error toast.
- Keep the action column Admin-only and preserve the Storekeeper read-only view.
- Preserve existing Product selection and its selection-only summary; do not add bulk actions.
- Do not edit unrelated pre-existing changes in the page or its tests.

## Business rules and security

- Admin-only catalog mutations remain enforced by the existing backend.
- Storekeepers remain read-only on products and do not see product mutation actions.
- Do not add, remove, or alter API calls or business behavior.
- Deactivate remains a confirmation-gated existing mutation; do not expose an unconfirmed mutation.

## Acceptance criteria

- Edit and Deactivate/Reactivate appear as distinct, visible controls, not bare text links.
- The neutral/destructive hierarchy is clear without relying on color alone.
- Both controls have at least 44px hit areas and visible focus.
- Controls remain readable and usable at 320px, 375px, 768px, 1024px, and 1440px.
- Edit navigation and Deactivate/Reactivate confirmation/mutation/toasts are unchanged.
- Only Admin sees the mutation controls; Storekeeper permissions remain unchanged.
- Existing Products list selection behavior remains unchanged.

## Checks to run

From `frontend/`:

- `npm test -- --run src/features/products/pages/ProductsListPage.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

## Exact manual test steps

1. Start the Django and frontend dev servers; log in as Admin.
2. Open Products and inspect the Actions column at desktop and narrow viewport widths.
3. Confirm Edit and Deactivate are distinct, labeled controls with comfortable hit areas; keyboard through both and check visible focus.
4. Open Edit and confirm it navigates to the existing product editor.
5. Activate Deactivate; cancel once and confirm no change, then confirm and verify the existing success feedback and inactive status.
6. For an inactive product, verify Reactivate retains its existing confirmation and behavior.
7. Log in as Storekeeper and verify the mutation actions are absent.
8. Verify selection checkboxes and Clear selection are unaffected.
9. Watch both terminals for errors.
