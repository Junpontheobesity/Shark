# Global Top Bar and Dashboard Header Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve the global top bar and Dashboard header hierarchy, search access, alert visibility, action grouping, and responsive wrapping without changing business logic or data fetching.

**Architecture:** Keep `AppLayout` responsible for the shared top bar and `DashboardPage` responsible for its own actions and period selector. Derive context and alert display from existing configuration and query results; use existing popover primitives, theme tokens, routes, and permissions.

**Tech Stack:** React 19, TypeScript, React Router 7, Tailwind CSS 4, Lucide icons, Radix Popover, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-20-global-dashboard-header-design.md`

## Global Constraints

- Keep the 64px global bar and its existing surface, border, typography, and semantic theme tokens.
- Keep global search products-by-name/SKU and preserve its `/products?search=...` destination; do not add PO search.
- Do not add, activate, or change stock workflows, API calls, permissions, or business rules.
- Do not add a generic shared `PageHeader` abstraction, dependencies, backend changes, or visual effects.
- Keep `New purchase order` as the sole solid CTA; `Add product` remains an outlined admin-only secondary action.
- Keep `Adjust stock` admin-only and disabled, with a clear explanation.
- Preserve the existing 7/30/90 selected period and data hooks.
- Preserve current uncommitted changes; inspect target-file diffs before editing and do not revert unrelated work.
- Do not create commits unless requested.

## Review Focus

- Unknown and nested URLs must produce a sensible breadcrumb or no breadcrumb, never a false route label. Test in `navigationConfig.test.ts`.
- Ctrl+K / Cmd+K must focus global search without hijacking typing in another editable control or an IME composition. Test in `AppLayout.test.tsx`.
- Loading, error, and zero alert states must not display a misleading active count. Test in `AppLayout.test.tsx`.
- Storekeeper must not gain admin-only actions, and disabled adjustment must not become actionable. Test both roles in `DashboardPage.test.tsx`.
- Long labels and constrained viewport widths must not create collision or horizontal overflow. Test action structure and perform the specified manual viewport review.

---

### Task 1: Derive route context from existing navigation

**Files:**
- Modify: `frontend/src/layouts/navigationConfig.ts`
- Test: `frontend/src/layouts/navigationConfig.test.ts`

**Interfaces:**
- Produces: `getNavigationContext(pathname: string): { groupLabel: string; itemLabel: string } | null`
- The helper matches exact and nested paths to the existing navigation item and its group's display label. Unknown/unmapped paths return `null`.

- [x] **Step 1: Add failing route-context tests**

Add a test for `/dashboard` returning `{ groupLabel: 'Overview', itemLabel: 'Dashboard' }`, a nested test for `/purchase-orders/new` returning `{ groupLabel: 'Purchasing', itemLabel: 'Purchase orders' }`, and a test for an unmapped path returning `null`.

- [x] **Step 2: Run the focused test and confirm it fails**

Run: `Set-Location frontend; npm test -- --run src/layouts/navigationConfig.test.ts`

Expected: the new tests fail because `getNavigationContext` does not yet exist.

- [x] **Step 3: Implement the helper**

Use the existing `navigationGroups`, `navigationItems`, and path grouping logic. Match nested routes on a segment boundary so `/products/12` matches Products but `/products-extra` does not.

- [x] **Step 4: Run the focused test and confirm it passes**

Run: `Set-Location frontend; npm test -- --run src/layouts/navigationConfig.test.ts`

Expected: all navigation configuration tests pass.

### Task 2: Refine global top bar

**Files:**
- Modify: `frontend/src/layouts/AppLayout.tsx`
- Test: `frontend/src/layouts/AppLayout.test.tsx`
- Consumes: `getNavigationContext(pathname)` from Task 1

**Interfaces:**
- The global search form continues to submit to `/products?search=<encoded query>`.
- The notification trigger keeps its existing popover and derives its visible count from out-of-stock + low-stock + overdue-PO values already returned by `useDashboardSummary(30)`.

- [x] **Step 1: Add failing tests for context and keyboard search**

Assert Dashboard context `Overview / Dashboard`; assert Ctrl+K and Cmd+K focus the search box; assert a shortcut event originating in a different editable target is not intercepted. Keep the existing search submission test and assert its route/query remain unchanged.

- [x] **Step 2: Run the focused tests and confirm they fail**

Run: `Set-Location frontend; npm test -- --run src/layouts/AppLayout.test.tsx`

Expected: new context/shortcut assertions fail; existing search submission remains passing.

- [x] **Step 3: Add context, centered search, and shortcut behavior**

Use `useLocation()` and Task 1's helper. Add a document keydown listener for Ctrl+K / Cmd+K, ignore editable targets and composition, prevent the browser default when handled, focus the existing input, and remove the listener on cleanup. Keep the mobile visibility behavior and current submit handler.

- [x] **Step 4: Add failing notification and account-trigger tests**

Assert a summary with 2 out-of-stock, 10 low-stock, and 1 overdue PO displays accessible count `13`; assert zero/loading/error states have no active-count badge. Assert the account trigger displays initials `SA` for `SHARK Admin` and a chevron, while its existing menu and logout still work.

- [x] **Step 5: Run the focused tests and confirm the new assertions fail**

Run: `Set-Location frontend; npm test -- --run src/layouts/AppLayout.test.tsx`

Expected: badge and account-trigger assertions fail; previously added context and shortcut tests pass.

- [x] **Step 6: Implement notification badge and account affordance**

Derive the total from the existing summary fields without duplicate counting or new requests. Preserve loading/error/popover behavior. Use text-derived initials and an existing Lucide chevron; preserve the accessible trigger label and logout flow.

- [x] **Step 7: Run AppLayout tests**

Run: `Set-Location frontend; npm test -- --run src/layouts/AppLayout.test.tsx`

Expected: all AppLayout tests pass, including existing sidebar, search, alerts, profile, and logout coverage.

### Task 3: Refactor Dashboard actions and period row

**Files:**
- Modify: `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- Test: `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`

**Interfaces:**
- `New purchase order` and `Add product` retain their existing paths and admin-only visibility.
- `Receive stock` and `Issue stock` retain their existing paths and both-role visibility.
- `Adjust stock` remains disabled and admin-only; it gains an explicit explanation but no route or handler.

- [x] **Step 1: Add failing tests for title, action hierarchy, and role visibility**

Assert the existing `Dashboard` title and exact subtitle, one primary CTA, an outlined `Add product` link for admin, a `Stock actions` trigger, existing receive/issue routes when opened, and disabled/explained `Adjust stock`. Assert Storekeeper has receive/issue only and cannot see admin-only actions.

- [x] **Step 2: Run the focused Dashboard tests and confirm the new assertions fail**

Run: `Set-Location frontend; npm test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`

Expected: action-group and new label/state assertions fail; existing dashboard data and behavior tests remain meaningful.

- [x] **Step 3: Build the stock-actions popover with existing primitives**

Keep the current receive/issue links and roles. Preserve the admin-only disabled adjustment control and show a concise visible explanation that the action is unavailable in this interface. Ensure trigger `aria-expanded` is exposed and keyboard users can open and traverse the actions.

- [x] **Step 4: Set CTA hierarchy and period layout**

Keep New purchase order solid with a leading existing Lucide icon; make Add product outlined and sentence case. Move the 7/30/90 selector to its own row, use the existing light theme tokens for track/selected state, and preserve `aria-pressed` and the selected-period handler.

- [x] **Step 5: Run focused Dashboard tests**

Run: `Set-Location frontend; npm test -- --run src/features/dashboard/pages/DashboardPage.test.tsx`

Expected: all Dashboard tests pass, including existing KPI, alert, widget, period, and role behavior.

### Task 4: Verify responsive states and close checkpoint after review

**Files:**
- Review: `frontend/src/layouts/AppLayout.tsx`, `frontend/src/features/dashboard/pages/DashboardPage.tsx`, and their tests
- Update after user review: `docs/IMPLEMENTATION-PROGRESS.md`

- [x] **Step 1: Run combined focused frontend tests**

Run: `Set-Location frontend; npm test -- --run src/layouts/AppLayout.test.tsx src/layouts/navigationConfig.test.ts src/features/dashboard/pages/DashboardPage.test.tsx`

Expected: all selected tests pass.

- [x] **Step 2: Run frontend typecheck and lint**

Run: `Set-Location frontend; npm run typecheck; npm run lint`

Expected: both commands exit successfully; report any existing warnings accurately.

- [x] **Step 3: Build frontend and check backend**

Run: `Set-Location frontend; npm run build`

Expected: build succeeds; report any existing bundle-size warning.

Run: `Set-Location backend; python manage.py check`

Expected: `System check identified no issues (0 silenced).`

- [x] **Step 4: Check the final diff**

Run: `git diff --check`

Expected: no whitespace errors; confirm no API, route, permission, or business-logic changes.

- [ ] **Step 5: Manually review the responsive and interactive states**  
  Not verified in this agent session: the local browser redirected to `/login`, so authenticated Admin/Storekeeper viewport checks were unavailable. The user approved checkpoint completion with this limitation recorded in `docs/IMPLEMENTATION-PROGRESS.md`.

At 1280x800, 1366x768, and 1440x900, verify no header/action overlap, clipping, or horizontal overflow. Verify keyboard shortcuts and popover navigation, alerts, account/logout, 7/30/90 selection, and admin/storekeeper actions. Watch both dev-server terminals.

- [x] **Step 6: Request user review before completing checkpoint 3F**

Present the implementation and test results for user review. Only after review and approval, mark 3F COMPLETED and record the result in `docs/IMPLEMENTATION-PROGRESS.md`; leave Phase 4A pending and next.
