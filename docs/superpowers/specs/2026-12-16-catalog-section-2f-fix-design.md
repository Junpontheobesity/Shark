# Catalog Section 2F Fix Design

## Intent

Complete the requested admin catalog controls so an admin can manage products from the product list, while preserving the existing product form and category/supplier dialog implementations.

## Scope

- Add per-product Edit and Deactivate/Reactivate actions on `/products`.
- Require confirmation before toggling a product's active state.
- Keep all product mutation controls hidden from Storekeepers.
- Rename category and supplier create actions to “New” and preserve their existing create dialogs and per-row Edit actions.
- Add focused tests for the requested list controls and product backend field-error rendering.

## Constraints

- Product form routes, RHF/Zod schema, API hooks, dialog conventions, and `ConfirmDialog` remain the existing patterns.
- Deactivation is a PATCH to `is_active`; products are never deleted.
- Backend authorization remains authoritative; this change adds no backend endpoints or schema changes.
- Do not modify the purchase-order, stock, navigation, or unrelated catalog behavior.

## Approaches

- **Extend existing list pages (selected):** Add product row controls and rename the existing category/supplier create button labels. Reuse existing mutation hooks and `ConfirmDialog`. This is the smallest change and matches the current architecture.
- **Rebuild the catalog pages/forms:** Rejected because create/edit forms and category/supplier dialogs already exist and rebuilding expands risk without solving the missing row actions.
- **Add backend actions/endpoints:** Rejected because product updates already use PATCH and `is_active`; no new server capability is required.

## Verification

Add focused frontend tests, then run typecheck, lint, and the frontend test suite. No backend code or migrations are expected.
