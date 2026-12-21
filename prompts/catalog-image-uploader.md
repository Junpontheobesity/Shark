# Catalog Image Uploader

## Goal
Adapt the shared SHARK catalog image field to provide a polished, accessible drag-and-drop image uploader while preserving existing product, category, and supplier form behavior.

## Skills and design docs read
- ui-ux-pro-max
- frontend-ui-engineering
- incremental-implementation
- brainstorming
- writing-plans
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`

## Existing code inspected
- `frontend/src/components/CatalogImageField.tsx`
- `frontend/src/components/CatalogImageField.test.tsx`
- `frontend/src/components/ui/button.tsx`
- `frontend/src/components/ui/input.tsx`
- `frontend/src/features/products/pages/ProductFormPage.tsx`
- `frontend/src/features/categories/components/CategoryDialog.tsx`
- `frontend/src/features/suppliers/components/SupplierDialog.tsx`

## Decisions and assumptions
- Reuse `CatalogImageField`; do not create a duplicate demo uploader.
- The component will remain form-controlled by `value`, `clearImage`, `onChange`, and `onClear`.
- The supplied component's dependencies are unnecessary because SHARK already provides Lucide, Button, Input, and theme tokens.
- Product, supplier, and category create/edit flows all use the shared field and will receive the enhancement.
- Existing image loading from authenticated API endpoints remains unchanged.

## Files likely to change
- `frontend/src/components/CatalogImageField.tsx`
- `frontend/src/components/CatalogImageField.test.tsx`

## Implementation requirements
- Add drag-and-drop file selection for JPEG, PNG, and WebP files.
- Preserve keyboard and click access through a native file input.
- Keep the 5 MB size limit and unsupported-type validation.
- Show a preview for a newly selected file and retain existing-image preview behavior.
- Add clear replacement and remove controls with accessible names.
- Disable all interaction while a form mutation is pending.
- Use existing SHARK semantic color, border, radius, and spacing tokens.
- Do not add image assets or external UI dependencies.
- Preserve object URL cleanup and existing API payload behavior.

## Visual interpretation
- Use a compact, bordered dashed upload surface consistent with SHARK's warm-paper/navy theme.
- Empty state: a single clear upload affordance with supported formats and a 5 MB limit.
- Preview state: restrained image preview with accessible replace/remove actions.
- No oversized card, gradients, stock imagery, or unrelated decorative motion.
- Desktop and mobile layouts must retain usable targets and avoid horizontal overflow.

## Business rules
- Backend catalog image rules and 5 MB limit remain unchanged.
- Frontend validation remains supplemental; backend remains authoritative.
- Product, category, and supplier permissions remain unchanged.

## Security requirements
- Admin may manage catalog images.
- Storekeeper remains read-only on catalog create/edit actions.
- The component must not assume permissions or expose a writable UI to unauthorized users; route and API guards remain authoritative.

## Acceptance criteria
- Selected files populate the controlled form value and clear existing-image state.
- Unsupported file types and files larger than 5 MB show clear inline errors and do not call `onChange`.
- Drag-and-drop rejects unsupported types and accepts supported types.
- Keyboard users can open the native file picker.
- Remove and replace actions have accessible names.
- Existing and selected previews remain correct and object URLs are released.
- The shared field works in product, supplier, and category dialogs/pages.

## Checks to run
- `npm run test -- --run src/components/CatalogImageField.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- `git diff --check`

## Manual test steps
1. Start the frontend and Django servers.
2. Sign in as an Admin.
3. Open Add Product, Create Category, and Create Supplier.
4. Confirm each form shows the same accessible upload surface.
5. Use the file picker and drag-and-drop with JPEG, PNG, and WebP files under 5 MB.
6. Confirm previews appear, replace works, remove works, and submit payloads preserve existing behavior.
7. Try a text file and a file over 5 MB; confirm inline errors and no form value change.
8. Repeat create/edit flows at 320px, 768px, 1024px, and 1440px.
9. Sign in as Storekeeper and confirm catalog create/edit actions remain unavailable.
10. Watch both dev-server terminals for errors.
