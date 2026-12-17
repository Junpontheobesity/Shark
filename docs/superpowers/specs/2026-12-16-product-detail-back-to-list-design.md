# Product Detail Return Navigation Design

## Intent

After creating a product, keep its detail page visible and give the user a clear way to return to the product list.

## Goals and Constraints

- Add a visible “Back to products” link from the product detail page to `/products`.
- Show the link to both Admin and Storekeeper, since both roles can read the product list.
- Keep the existing Admin-only “Edit product” action.
- Do not change the post-save redirect from the create form.
- Do not add product deletion or alter catalog permissions.

## Approaches

- **Add a list link to the detail page (selected):** Retains the saved product detail and provides reliable navigation to the product menu.
- **Redirect to the list after save:** Rejected because it no longer shows the product just created.
- **Use browser history/back:** Rejected because the detail page may be opened directly and browser history may not lead to the list.

## Visual and Interaction Contract

Keep the existing compact slate styling. Place a secondary “Back to products” text link above the product title; keep the existing Admin-only “Edit product” button aligned with the title. Use a standard router link for keyboard accessibility and reliable navigation. Do not redesign the detail view.

## Verification

Add a page test that confirms the link targets `/products` for Admin and Storekeeper, and preserves the Admin-only edit action. Run the focused product detail tests and required frontend checks.
