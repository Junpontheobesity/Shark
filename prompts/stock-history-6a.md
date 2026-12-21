# Phase 6A — Stock History

## Goal

Complete the approved frontend Phase 6A Stock History checkpoint using the existing stock APIs and business behavior. Improve the ledger/documents table presentation and focused coverage without changing application behavior outside the checkpoint.

## Skills and design documents read

- `using-superpowers` (user-provided workflow skill).
- No additional skill from `.agents/skills/` was applicable to this read-only investigation.
- `AGENTS.md`
- `docs/DESIGN.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `docs/api/openapi.yml`

## Existing code inspected

- `frontend/src/features/stock/pages/StockHistoryPage.tsx`
- `frontend/src/features/stock/pages/StockHistoryPage.test.tsx`
- `frontend/src/features/stock/hooks.ts`
- `frontend/src/features/stock/api.ts`
- `frontend/src/features/stock/api.test.ts`
- `frontend/src/features/stock/hooks.test.ts`
- `frontend/src/features/stock/types.ts`
- `frontend/src/features/stock/pages/StockDocumentDetailPage.tsx`
- `frontend/src/components/DataTable.tsx` and `DataTable.test.tsx`
- `frontend/src/components/FilterBar.tsx` and `FilterBar.test.tsx`
- `frontend/src/components/QueryState.tsx`
- `frontend/src/features/products/hooks.ts`
- `frontend/package.json`

## Current-state assumptions and decisions

- Phase 5C was approved per the user. The current dirty `docs/IMPLEMENTATION-PROGRESS.md` still says Phase 5C review is pending; do not silently rewrite that record. Reconcile the tracker only after inspecting its then-current diff and with the user's Phase 6A start approval.
- The worktree is already substantially dirty. Preserve all unrelated changes. `StockHistoryPage.tsx` currently has a pre-existing theme-token change (`border-slate-200` to `border-border`); retain it.
- Keep the implementation frontend-only. The existing document and transaction endpoints, permissions, filters, response types, hooks, and stock behavior remain authoritative.
- Product names are looked up using the existing product-list hook; retain the `Product #<id>` fallback when a name is unavailable. Do not change API response shapes to add names.
- Keep the current date formatter and timezone behavior in this checkpoint; the design calls for a configured business timezone, but no timezone decision is approved here.
- Expected application changes are limited to `StockHistoryPage.tsx` and `StockHistoryPage.test.tsx`. Do not change hooks, API functions, types, backend, database, or dependencies unless implementation uncovers a concrete contract defect; stop and report before broadening scope.

## Files likely to change

- `frontend/src/features/stock/pages/StockHistoryPage.tsx`
- `frontend/src/features/stock/pages/StockHistoryPage.test.tsx`
- `docs/IMPLEMENTATION-PROGRESS.md` only when Phase 6A implementation is approved to start and later approved complete; preserve all existing uncommitted content.

## Implementation requirements

- Preserve Ledger and Documents tabs and their existing local tab behavior.
- Preserve `product`, `type`, `date_from`, `date_to`, and `page` URL behavior, including preserving unrelated query parameters and resetting the page when a filter changes.
- Preserve both existing query hooks, their parameters, server pagination, and retry behavior.
- Ledger columns: Date, Document, Type, Product, and signed Quantity change as essential fields; Balance after and Unit cost remain secondary fields. Align numeric columns to the right.
- Documents columns: Document, Type, and Date as essential fields; PO, Reason / note, and Created by as secondary fields.
- Make positive ledger quantity changes visibly positive (for example `+4`) and retain negative signs (for example `-2`); do not infer movement or recalculate quantities.
- Keep document links pointing to `/stock/documents/:id`, use product names when the existing product data provides them, and retain the current fallback for unavailable names.
- Keep history read-only: do not add edit, delete, reverse, or other stock actions.
- Reuse the existing `DataTable` for columns, right alignment, pagination, loading, empty, error, and retry states. Do not extend `FilterBar`: it does not support date inputs or the page's product-backed dynamic options, and preserving the existing controls is the narrower change.
- Preserve current layout, theme tokens, filter wrapping, and responsive horizontal table scrolling. Put essential date/document/type/product-or-quantity fields first so they are available before secondary fields on narrow screens. Do not redesign the page or add a new shared component.
- Keep the current authenticated route and backend role enforcement unchanged; both Admin and Storekeeper retain read-only history access.

## Business and security rules

- `stock_transactions` remains the immutable stock ledger and sole audit trail.
- Posted documents and ledger rows must not gain update, delete, reversal, or void controls.
- Do not add or assume sales behavior, new stock rules, permissions, endpoints, models, or columns.
- All API routes and authentication behavior remain unchanged; history is read-only for both roles.

## Acceptance criteria

- Both tabs display the required fields in the planned essential/secondary order.
- Positive and negative ledger movements are clearly signed without frontend recalculation.
- Ledger document links navigate to the correct document detail route.
- Existing product names display when available, with the established ID fallback otherwise.
- Filter changes, pagination, tab switching, and unrelated query parameters preserve current behavior.
- Loading, empty, error, and retry states continue to come from the shared DataTable behavior for each tab.
- No edit/delete controls, backend/API changes, database changes, new dependencies, or unrelated worktree changes are introduced.
- Focused tests, frontend typecheck/lint/build, backend check, and `git diff --check` pass.

## Tests and verification commands

Run from `frontend/`:

- `npm test -- --run src/features/stock/pages/StockHistoryPage.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Run from `backend/`:

- `python manage.py check`

Run from the repository root:

- `git diff --check`

Focused page tests should cover the two tabs and required columns, positive/negative quantities, document links, name/fallback rendering, loading/empty/error/retry behavior, and preservation of filters/unrelated URL parameters and pagination.

## Manual test steps

1. Start Django and the frontend using the repository's documented run commands; watch both terminals for errors.
2. Log in as Admin, open **Stock history**, and verify the Ledger tab shows newest records with dates and document links; confirm receipt/adjustment quantities show a leading `+` and issues retain `-`.
3. Use Product, Type, From, and To filters. Confirm each updates the URL, resets pagination, and leaves unrelated query parameters intact.
4. Change pages and switch to Documents. Confirm the selected filters and current page remain represented in the URL and document links open the matching detail page.
5. Check the Documents fields and confirm there are no edit, delete, reverse, or void controls.
6. Repeat steps 2–5 as Storekeeper; history remains readable and read-only.
7. Verify a known product name and an unavailable product-name fallback, and check loading, empty, and recoverable error states where practical.

## Risks and open items

- The progress tracker has not yet recorded the user's stated Phase 5C approval. Do not infer or overwrite approval metadata from the existing dirty document.
- The stock-history datetime formatter uses the browser's local timezone, while the design specifies one configured business timezone. Leave this unchanged in Phase 6A unless the user separately approves resolving that policy.
- Product options are loaded from one `page_size: 100` product-list query. Do not add product-search/pagination behavior in this checkpoint; report separately if the current catalog makes this an actual blocker.
