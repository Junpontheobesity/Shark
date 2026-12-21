# Inventory Alert Category Filters Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add category filters to the existing inventory-alert popover while preserving SHARK's current dashboard-backed alert data and destinations.

**Architecture:** Keep filter state and rendering in the existing `AppLayout` popover. Add focused tests in its existing test file; use the current summary hooks, alert-link component, Radix popover, and SHARK button/theme patterns.

**Tech Stack:** React, TypeScript, Tailwind CSS, Radix Popover, Lucide, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-21-notifications-category-filter-design.md`

## Global Constraints

- “Keep the current bell trigger, popover placement, heading, alert total, alert rows, destinations, and `useDashboardSummary(30)` / `useDashboardOpenPurchaseOrders()` hooks.”
- “Default the filter to **All**. The four filter controls are native buttons with stable labels and `aria-pressed`; do not use tab roles or introduce a keyboard interaction model that the existing UI does not need.”
- “Show filters only after a successful summary with active alerts. Keep loading, error, and all-clear panels unchanged.”
- “Selecting an alert category shows its existing row when it has a positive count; otherwise show a category-specific empty message. All continues to show the existing three rows and overall alert total.”
- “Let filter controls wrap on narrow popovers. Use existing warm-paper/navy tokens and the project's `Button` component; its supported variants differ from the supplied example.”
- “Keep filter selection in memory only; default to All after a full page reload.”
- Do not add mock notifications, read/dismiss state, notification APIs, routes, dependencies, or backend behavior.
- Preserve unrelated worktree edits. Only modify the notification-specific portions of `frontend/src/layouts/AppLayout.tsx` and `frontend/src/layouts/AppLayout.test.tsx`.

## Review Focus

- Successful summary with a nonzero count in only one category: All still shows all three category rows; each filter isolates its matching row. Test filters against existing active alert fixture counts.
- Selected category with zero alerts while other categories remain active: show its category-specific empty message, not an empty panel or unrelated row. Test a zero-count category.
- Loading/error with stale summary data: preserve the current loading/error state and show no filter controls or alert rows. Retain and extend existing stale-data tests.
- All-zero successful summary: preserve the existing all-clear message and do not show filters. Retain and extend existing zero-state test.
- Narrow popover and keyboard operation: filter labels wrap without clipping; buttons expose pressed state and remain keyboard-operable. Assert button semantics and state in unit tests; inspect viewport and focus manually if an authenticated browser session is available.

---

### Task 1: Add filters to the existing inventory alert popover

**Files:**
- Modify: `frontend/src/layouts/AppLayout.tsx`
- Test: `frontend/src/layouts/AppLayout.test.tsx`

**Interfaces:**
- Consumes: Existing `summary`, `alertCount`, `overduePurchaseOrder`, `overdueDays`, and `NotificationAlertLink`.
- Produces: In-memory selected filter state in `AppLayout`; no exported API, hook, or backend contract.

- [x] **Step 1: Add a focused test for filter availability, pressed state, and row selection**

Extend the notification popover tests to verify that a successful summary with active alerts renders buttons named `All`, `Out of stock`, `Low stock`, and `Overdue POs`; All initially has `aria-pressed="true"`. Clicking each category button sets its `aria-pressed` state and shows only the existing matching alert link, preserving that link's route and count. Clicking All again restores all three alert links and the unchanged `13 active` total.

- [x] **Step 2: Run the focused test and verify the new assertions fail**

Run from `frontend/`: `npm test -- --run src/layouts/AppLayout.test.tsx`

Expected: the new filter-control/selection assertions fail because category buttons are not present; existing notification tests continue to run.

- [x] **Step 3: Add a focused test for an empty selected category and unavailable filter states**

Verify that when at least one alert category is active but the selected category's count is zero, its button remains operable and the panel shows a category-specific empty message with no alert links. Verify the category controls are absent in the existing zero-alert, loading, and error states, including when stale active summary data exists in loading/error tests.

- [x] **Step 4: Run the focused tests and verify the new assertions fail**

Run from `frontend/`: `npm test -- --run src/layouts/AppLayout.test.tsx`

Expected: the new zero-category and unavailable-state assertions fail before implementation.

- [x] **Step 5: Implement local filter state and category-specific rendering**

In `frontend/src/layouts/AppLayout.tsx`, define the four category keys and labels locally, with the selected key initialized to `all`. Render the filter buttons only inside the successful active-alert branch. Use the existing `Button` component with supported variants/sizes, `aria-pressed`, and a wrapping flex row. Keep the existing alert rows and total in All; for a category filter render its existing `NotificationAlertLink` only when that category count is positive, otherwise render a concise status message naming the category. Keep counts, descriptions, icons, routes, optional overdue detail, loading/error/all-clear branches, and hooks unchanged.

- [x] **Step 6: Run the focused tests**

Run from `frontend/`: `npm test -- --run src/layouts/AppLayout.test.tsx`

Expected: all `AppLayout` tests pass, including the new filter and empty-category coverage and the existing alert, search, account, and logout tests.

- [x] **Step 7: Run project checks**

Run from `frontend/`: `npm run typecheck`, `npm run lint`, and `npm run build`.

Run from `backend/`: `python manage.py check`.

Run from the repository root: `git diff --check`.

Expected: commands exit successfully; report pre-existing warnings without attributing them to this change.

- [x] **Step 8: Inspect the responsive and keyboard states**

If an authenticated local browser session is available, open the notification popover at 320px and desktop width, verify all filter labels remain visible with no horizontal overflow, then use Tab and Enter/Space to select a filter and follow its alert link while confirming visible focus. If the browser redirects to login, report that limitation rather than assuming authenticated rendering was observed.

## Execution results

- Focused `AppLayout` tests: 26 passed.
- Frontend typecheck passed. Lint exited successfully with 13 warnings in existing dashboard and Receive Stock files. Production build passed with the existing >500 kB chunk warning.
- Backend `python manage.py check`: no issues. `git diff --check`: passed.
- Full frontend suite: latest run had 378 passed and 1 timeout in the unrelated `PurchaseOrderFormPage` error-summary focus test. An earlier run reported 8 failures in unrelated router, StatusBadge, and ProductsList tests; failures varied across untouched areas of this already-dirty worktree.
- Shared browser tabs remained at `/login`; authenticated viewport and keyboard review could not be observed.
- Scoped code-review agent reported no significant issues in the notification filter changes. No commit was created to preserve the existing uncommitted worktree.
