# Notification Panel Refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve the shared inventory-alert popover's visual hierarchy and responsive behavior without changing its data or actions.

**Architecture:** Refine the existing notification markup in `AppLayout` using its current dashboard hooks, Radix popover, Lucide icons, and semantic theme tokens. Add focused component tests for alert rows and panel states.

**Tech Stack:** React, TypeScript, React Router, Tailwind CSS, Radix Popover, Lucide, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-21-notification-panel-design.md`

## Global Constraints

- Preserve the current alert count formula, API hooks, routes, overdue-PO detail, and authenticated role-independent visibility; surface the badge count only for successfully loaded summary data.
- Do not add read/dismiss state, endpoints, routes, dependencies, or backend behavior.
- Use existing warm-paper/navy tokens and Lucide icon family; do not change app-wide styles.
- Keep keyboard focus visible, labels understandable without color, and popover width within a 320px viewport.
- Preserve unrelated worktree changes.

## Review Focus

- Zero counts must produce an explicit all-clear panel and no false active badge; test the zero state.
- Loading and errors must remain distinct and must not imply a successful response, even if stale data exists; test both with stale counts present.
- Each alert category must retain its exact existing destination and count; test the three links and active total.
- Optional overdue-PO detail must remain in the link's accessible name; test the PO identifier and age in the name.
- Long overdue-PO detail must wrap without forcing panel overflow; test a long PO identifier and inspect at narrow viewport width.
- Keyboard users must retain a visible focus path through all linked rows; test focusable links and manually inspect the focus ring.

---

### Task 1: Refine the notification panel

**Files:**
- Modify: `frontend/src/layouts/AppLayout.tsx`
- Test: `frontend/src/layouts/AppLayout.test.tsx`

**Interfaces:**
- Consumes: Existing `summary`, `openPurchaseOrders`, `alertCount`, `overduePurchaseOrder`, and `overdueDays` values in `AppLayout`.
- Produces: An improved notification popover; no exported API or data contract changes.

- [x] **Step 1: Add focused panel-state tests**

Add assertions that the panel exposes three alert links with their existing counts and destinations, an explicit all-clear message when all counts are zero, distinct loading and error messages, and the existing overdue-PO detail in both visible text and accessible name when available. Set stale counts/data during loading and error states and assert neither the badge nor panel exposes them.

- [x] **Step 2: Run the focused test and confirm the new assertions fail**

Run from `frontend/`: `npm test -- --run src/layouts/AppLayout.test.tsx`

Expected: new all-clear and row-structure assertions fail against the current plain-link panel; existing alert badge tests continue to pass.

- [x] **Step 3: Implement the panel refinement**

In `AppLayout.tsx`, retain the current heading, summary hook, count formula, routes, and overdue detail. Surface the existing badge total only when summary data is successfully loaded. Add a total-aware heading, compact linked rows with a Lucide icon, visible category label/count and one-line helper copy, an explicit all-clear state, and viewport-constrained width. Keep loading and error messages explicit. Use theme tokens, semantic links, visible focus, and wrapping for overdue-PO detail; do not add actions or data state.

- [x] **Step 4: Run focused tests**

Run from `frontend/`: `npm test -- --run src/layouts/AppLayout.test.tsx`

Expected: all `AppLayout` tests pass, including the existing badge, route, search, account, and logout coverage.

- [x] **Step 5: Run frontend and backend checks**

Run from `frontend/`: `npm run typecheck`, `npm run lint`, and `npm run build`.

Run from `backend/`: `python manage.py check`.

Expected: typecheck, lint, build, and Django checks pass; report any existing warnings accurately. The full frontend suite has three unrelated failures in router and purchase-order-form tests; see the task report.

- [x] **Step 6: Check the diff and responsive interaction**

Run `git diff --check`. Attempt to inspect the open popover at 320px and desktop width; confirm no horizontal overflow, clipped labels, or missing keyboard focus.

Expected: no whitespace errors and existing notification behavior remains unchanged. Browser review was attempted, but the shared route redirected to `/login`; actual viewport and focus-ring appearance remain for an authenticated manual review. The panel uses a viewport-constrained width and wrapping details.
