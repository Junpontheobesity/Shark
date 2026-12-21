# Phase 3B: Dashboard Summary & Alerts — Verification Plan

> **Status:** Planning only. This plan does not authorize code changes.

## Objective

Verify that the existing Phase 3B dashboard summary and alerts implementation already satisfies the requested behavior, without duplicating or overwriting current work.

The repository's progress tracker records Phase 3B as completed, and the current dashboard code already contains the requested four KPI cards and inventory attention strip. The proposed plan is therefore verification-first:

1. Confirm the existing implementation against the request.
2. Run the focused frontend checks.
3. Report any discrepancy separately.
4. Make no code changes unless a real gap is found and the user approves a targeted remediation.

## Current implementation analysis

### Project state

- Branch: `compact-density`
- Worktree: dirty with unrelated and in-progress changes.
- `docs/IMPLEMENTATION-PROGRESS.md` records Phase 3B — Summary and alerts as **COMPLETED**.
- The current active checkpoint is Phase 3C — Operational widgets.
- Existing Phase 3B plan: `docs/superpowers/plans/2026-12-20-dashboard-kpi-cards-step-2.md`.
- The current worktree contains uncommitted dashboard changes in `DashboardPage.tsx`, `DashboardPage.test.tsx`, `KpiCard.tsx`, and `KpiCard.test.tsx`. Those edits must not be overwritten.

### Existing Phase 3A data integration

The dashboard feature already has:

- Typed `DashboardSummary` response data.
- `getDashboardSummary(period)` in `frontend/src/features/dashboard/api.ts`.
- `useDashboardSummary(period)` and a dedicated summary query key in `frontend/src/features/dashboard/hooks.ts`.
- Hook/API tests for the summary request and independent widget query behavior.

The summary request uses the existing `GET /api/v1/dashboard/summary` endpoint and existing fields only.

### Existing Phase 3B UI

`frontend/src/features/dashboard/pages/DashboardPage.tsx` already renders:

- Out of stock KPI.
- Low stock KPI.
- Open purchase orders KPI.
- Inventory value KPI.
- An inventory attention strip for out-of-stock, low-stock, and overdue purchase-order alerts.
- Exact product and purchase-order links.
- Loading skeletons through `KpiCard`.
- Summary error presentation with retry.
- A calm all-clear state when there are no alerts.
- A responsive one/two/four-column KPI grid.

`frontend/src/features/dashboard/components/KpiCard.tsx` already provides:

- Semantic neutral, destructive, warning, and success tones.
- Whole-card links only when data is available.
- Loading and unavailable states.
- Optional icon, badge, and footer content.
- Keyboard focus styles and subtle hover transitions.

### Existing test coverage

`DashboardPage.test.tsx` already covers:

- Four KPI cards and exact order.
- Exact links and API-field formatting.
- Positive and zero stock states.
- Out-of-stock, low-stock, and overdue alert links.
- All-clear state.
- Summary loading and error/retry.
- One/two/four-column responsive classes.
- Independent widget failure behavior.

`KpiCard.test.tsx` already covers:

- Whole-card link behavior.
- Icon, tone, badge, value, and sub-value rendering.
- Loading with no link.
- Error/unavailable with no link.

## Requirement-to-implementation mapping

| Requested behavior | Existing implementation | Status |
|---|---|---|
| Total products | No actual API field exists; not invented | Not in scope |
| Total inventory value | `stock_value.cost` with `stock_value.retail` sub-value | Present |
| Low-stock products | `low_stock_count` | Present |
| Out-of-stock products | `out_of_stock_count` | Present |
| Low-stock alert details | Alert strip and low-stock KPI link | Present |
| Out-of-stock alert details | Alert strip and out-of-stock KPI link | Present |
| Relevant stock quantities | Existing summary counts and product-filter links | Present |
| Warning vs critical distinction | Amber low stock; red out of stock | Present |
| Loading | KPI skeletons and accessible loading labels | Present |
| Empty/all-clear | Calm all-clear banner and success tones | Present |
| API error | Summary error state and retry | Present |
| Successful rendering | Existing summary data mapping | Present |
| Responsive | 1 column mobile, 2 tablet, 4 desktop | Present |
| Accessibility | Group labels, focus styles, status labels, semantic links | Present |
| No backend changes | Uses existing endpoint and fields | Present |

## Files that need modification or creation

### Production files

No production files are currently proposed for modification.

### Test files

No test files are currently proposed for modification.

### Planning file

- Add: `docs/superpowers/plans/2026-12-20-dashboard-summary-alerts.md`

### Conditional remediation files

Only if verification discovers a real Phase 3B gap:

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx`
- `frontend/src/features/dashboard/components/KpiCard.test.tsx`

No backend files or API contracts should change.

## Proposed component structure

No component structure change is proposed because the existing structure already follows project conventions:

- `DashboardPage` composes the summary query and presentation.
- `KpiCard` owns reusable KPI presentation and state rendering.
- `dashboard/hooks.ts` owns TanStack Query hooks.
- `dashboard/api.ts` owns typed API calls.
- `dashboard/types.ts` owns response types.
- Existing shared query/error components remain reused.

## Detailed verification steps

### 1. Confirm current Phase 3B code

- Compare `DashboardPage.tsx` against the actual summary response fields.
- Confirm the KPI order is Out of stock, Low stock, Open purchase orders, Inventory value.
- Confirm the alert strip uses existing summary and open-PO data.
- Confirm no frontend calculation invents a total-products metric or another unsupported metric.
- Confirm the current dirty worktree is not altered.

### 2. Run focused Phase 3B tests

From `frontend/`:

```powershell
npm run test -- --run src/features/dashboard/components/KpiCard.test.tsx src/features/dashboard/pages/DashboardPage.test.tsx
```

Expected:

- KPI rendering tests pass.
- Alert and all-clear tests pass.
- Loading/error tests pass.
- Responsive class assertions pass.

### 3. Run frontend static checks

From `frontend/`:

```powershell
npm run typecheck
npm run lint
npm run build
```

Expected:

- Typecheck succeeds.
- Lint succeeds.
- Build succeeds.

If any warning appears, classify it as existing or newly introduced. The existing >500 kB bundle-size warning is documented as pre-existing in `IMPLEMENTATION-PROGRESS.md`.

### 4. Decide the result

- If all checks pass and no requirement gap is found, record Phase 3B as already complete and make no code changes.
- If a real gap is found, stop and present the exact discrepancy before editing.
- Do not use this plan to modify the active Phase 3C work.

## Testing strategy

The existing focused tests provide the requested coverage:

- KPI rendering and exact data mapping.
- Low-stock and out-of-stock alert rendering.
- Loading state.
- All-clear/empty state.
- Error state and retry.
- Responsive grid behavior.
- Whole-card keyboard focus and link behavior.

No new test file is needed unless verification identifies a missing behavior.

## Potential risks and assumptions

| Risk / assumption | Impact | Mitigation |
|---|---|---|
| Worktree contains unrelated dirty changes | Could overwrite current work | Read-only verification only; do not edit or revert files |
| Phase 3C is the active checkpoint | A Phase 3B edit could conflict with current work | Keep Phase 3B verification isolated; do not touch active Phase 3C files |
| Existing Phase 3B plan is unchecked | It may appear incomplete despite implementation | Use current code and progress tracker as source of truth |
| Summary endpoint period behavior | A period selector could imply that periodless counts changed | Keep summary fixed at existing 30-day request; do not add period controls to summary |
| No total-products field exists | A requested metric could be impossible | Do not invent a metric or backend endpoint |
| Existing build warning | Could be mistaken for a new issue | Compare warning against the documented existing >500 kB warning |

## Estimated scope

- **Scope:** XS / verification-only.
- **Production files changed:** 0.
- **Test files changed:** 0.
- **Backend files changed:** 0.
- **New dependencies:** 0.

## Approval gate

This plan is ready for review. Approval should mean:

- Confirm the repository is already at the requested Phase 3B state.
- Authorize the focused verification commands.
- Keep code unchanged unless verification finds a real gap.

No implementation should begin from this plan without explicit approval.
