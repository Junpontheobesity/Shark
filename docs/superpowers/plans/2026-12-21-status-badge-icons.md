# Status Badge Icons Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add compact Lucide icons to SHARK's existing shared status badges without changing status labels, colors, or behavior.

**Architecture:** Keep `StatusBadge` as the single mapping layer from status strings to the existing semantic `Badge` primitive. Add a typed icon map alongside the current variant and label maps, and keep unmapped values on the current text/default path.

**Tech Stack:** React, TypeScript, Tailwind CSS, Lucide React, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-21-status-badge-icons-design.md`

## Global Constraints

- Adapt the existing `StatusBadge`; do not add a duplicate component or standalone showcase.
- Use installed `lucide-react` and existing `Badge` variants and theme tokens.
- Keep each backend-provided status label as the primary, readable indicator.
- Keep icons decorative to assistive technology because the visible label already conveys the status.
- Preserve existing badge labels, variants, unknown-status fallback, and optional `showDot` behavior.
- Do not change status values, API behavior, roles, stock rules, or status transitions.
- Do not add a dependency or alter the shared `Badge` primitive.

## Review Focus

- Known statuses with different casing or whitespace still map consistently; test normalized `partially_received` output.
- An unknown status retains the current title-cased label and default variant without an icon; test an unknown value.
- Decorative SVGs are not announced separately; assert `aria-hidden="true"` for the mapped icon.
- `showDot` remains present only when requested; assert both with and without it.
- Long labels remain one-line and readable at narrow widths; assert the badge has `whitespace-nowrap`.

---

### Task 1: Add semantic icons to the shared status badge

**Files:**
- Modify: `frontend/src/components/StatusBadge.tsx`
- Test: `frontend/src/components/StatusBadge.test.tsx`

**Interfaces:**
- Consumes: `Badge` and `BadgeVariant` from `@/components/ui/badge`; Lucide icon components from the installed `lucide-react`.
- Produces: unchanged `StatusBadge({ status: string, showDot?: boolean })` component API.

- [x] **Step 1: Add failing tests**

Extend `StatusBadge.test.tsx` to assert:
- `RECEIVED` renders the existing “Received” label, success variant, and a decorative icon.
- `PARTIALLY_RECEIVED` renders “Partially Received” with a warning variant and decorative icon after whitespace/case normalization.
- `CANCELLED` renders “Cancelled” with a destructive variant and decorative icon.
- An unknown status such as `awaiting_audit` keeps the existing “Awaiting Audit” label and default variant without an icon.
- The icon is marked `aria-hidden="true"`.
- The existing `showDot` test continues to find the dot only when requested.
- The badge label is kept on one line without a fixed width.

- [x] **Step 2: Run the focused test and confirm it fails**

Run from `frontend`: `npm test -- --run src/components/StatusBadge.test.tsx`

Expected: new icon and nowrap assertions fail before implementation; existing assertions continue to pass.

- [x] **Step 3: Implement typed icon mapping**

In `StatusBadge.tsx`, import only the Lucide icons needed for SHARK's current states and define a typed map alongside `statusVariants` and `statusLabels`. Use `CircleCheck` for positive states (`ACTIVE`, `RECEIVED`, `IN_STOCK`), `CircleDashed` for in-progress states (`PARTIALLY_RECEIVED`, `DRAFT`), `TriangleAlert` for `LOW_STOCK`, `CircleX` for stopped/unavailable states (`CANCELLED`, `INACTIVE`, `OUT_OF_STOCK`), and `Clock5` for `ORDERED`. Leave other statuses unmapped. Render mapped icons at a consistent compact size with `aria-hidden="true"`, preserve the optional dot, and set `whitespace-nowrap` on the badge.

- [x] **Step 4: Run the focused test and confirm it passes**

Run from `frontend`: `npm test -- --run src/components/StatusBadge.test.tsx`

Expected: all `StatusBadge` tests pass, including the original label and dot checks.

- [x] **Step 5: Run project checks**

Run from `frontend`: `npm run typecheck`, `npm run lint`, and `npm run build`.

Run from `backend`: `python manage.py check`.

Run from the repository root: `git diff --check`.

Expected: all checks pass. Do not edit unrelated files or commit changes as part of this task.
