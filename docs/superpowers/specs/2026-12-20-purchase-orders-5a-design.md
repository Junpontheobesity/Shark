# Purchase Order List (Phase 5A) Design

## Intent

Finish the existing purchase-order list checkpoint with a small visual consistency pass and durable tests for its current URL-driven filters and server paging.

## Goals

- Keep the existing status and supplier-ID filters, server paging, table columns, and Admin-only creation link.
- Align the create link and filter labels with the shared warm-paper/navy theme.
- Pin the existing query mapping and URL-preservation behavior with focused tests.
- Keep the work frontend-only and preserve the existing API contract.

## Non-goals

- Do not add a new API field, endpoint, or backend change.
- Do not compute outstanding quantity/value in the frontend.
- Do not resolve supplier names from unrelated or incomplete list data; continue displaying the supplier ID returned by the PO API.
- Do not redesign the list into cards or change its table columns/actions.

## Constraints

- Follow Phase 5A and its approved frontend-only scope in `docs/FRONTEND-IMPLEMENTATION-PLAN.md`.
- The existing `/purchase-orders/` response has supplier ID and line data, but no supplier name or precomputed outstanding quantity/value.
- The frontend displays server-returned values and must not duplicate business calculations.
- Keep Admin-only creation and authenticated read behavior unchanged.

## Approaches

- **Verification only:** Treat the current list as complete and make no application-code changes. This leaves the slate-colored create link and the current filter/paging behavior without page-level regression coverage.
- **Focused polish (selected):** Keep the existing layout and API, use semantic theme tokens for the create link and filter labels, and add tests for the existing query behavior. This completes the frontend-only checkpoint without expanding scope.
- **Expanded data/API redesign:** Add supplier names and server-computed outstanding summaries. This exceeds the approved frontend-only scope and requires a separately approved API contract change.

The user selected a frontend-only scope, and delegated the choice between verification-only and focused polish. Focused polish was selected because it addresses visible theme inconsistency and protects current list behavior without adding data or business logic.

## Implementation decisions

- Keep `New purchase order` linked to `/purchase-orders/new`, visible only to Admin.
- Keep current status and numeric supplier-ID controls, all existing table columns, and `DataTable` server paging.
- Use theme tokens on the create link and filter labels; do not alter layout, values, or responsive table behavior.
- Preserve `page`, `page_size: 20`, status, and supplier query mapping.
- When a filter changes, update only that filter, preserve other URL parameters, and reset `page`.
- When paging, preserve existing filters and unrelated URL parameters.
- Defer supplier names and outstanding quantity/value until a separate API contract change is approved.

## Acceptance

- Existing PO list fields remain unchanged: PO number, supplier ID, status, order date, expected date, and line count.
- Admin can still navigate to create a PO; Storekeeper sees no create link.
- Status and supplier-ID filters continue to reach `usePurchaseOrders`; filter changes preserve unrelated parameters and reset the page.
- Server paging continues to preserve active filters and unrelated parameters.
- Focused PO list tests, frontend typecheck/lint/build, backend check, and `git diff --check` pass.
