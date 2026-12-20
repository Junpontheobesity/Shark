# Global UI Scale 75% Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reduce SHARK's global rem-based UI scale from 80% to 75% while preserving behavior and layout alignment.

**Architecture:** Keep the existing root-font-size scaling mechanism in `index.css`. Keep sidebar and content widths sourced from the existing shared `DESKTOP_SIDEBAR_WIDTHS` constants; adjust only the test root and expected rendered dimensions.

**Tech Stack:** React, TypeScript, Tailwind CSS, Vitest, Django.

**Spec:** [2026-12-20-global-ui-scale-75-design.md](../specs/2026-12-20-global-ui-scale-75-design.md)

## Global Constraints

- The root is 75%; no zoom or transform-based page scaling is introduced.
- Keep `DESKTOP_SIDEBAR_WIDTHS` (`14rem` expanded, `5rem` collapsed) unchanged.
- Expanded/collapsed sidebar widths and matching content offsets resolve to 168px/60px at a 12px root.
- Convert only fixed-pixel values that are clearly layout or typography mismatches.
- Report every text size below 12px; do not make a blanket typography conversion.
- Preserve unrelated uncommitted changes.

## Review Focus

- **Expanded/collapsed shell alignment:** update and run `DesktopSidebar.test.tsx` and `AppLayout.test.tsx` with a 12px test root and 168px/60px expected dimensions and margins.
- **Responsive overflow at 320px and 375px:** manually verify the mobile drawer, close control, and page-level horizontal overflow after the root change.
- **Breakpoint behavior at 768px:** manually confirm the existing desktop/mobile transition remains unchanged.
- **Fixed-pixel exceptions:** audit `frontend/src` for fixed dimensions that no longer align with scaled rem-based UI; preserve intentional values and record any justified conversion.
- **Small text readability:** enumerate text below 12px at a 12px root and inspect representative dashboard and shell text without blanket upsizing.

---

### Task 1: Apply the global 75% scale and verify shell sizing

**Files:**
- Modify: `frontend/src/index.css`
- Modify: `frontend/src/layouts/DesktopSidebar.test.tsx`
- Modify: `frontend/src/layouts/AppLayout.test.tsx`
- Inspect: `frontend/src/layouts/sidebarSizing.ts`
- Inspect: `frontend/src/layouts/DesktopSidebar.tsx`
- Inspect: `frontend/src/layouts/AppLayout.tsx`

**Interfaces:**
- Consumes: `DESKTOP_SIDEBAR_WIDTHS.expanded = '14rem'` and `DESKTOP_SIDEBAR_WIDTHS.collapsed = '5rem'`.
- Produces: the existing 14rem/5rem shell widths resolving to 168px/60px at a 12px root, with the content margin continuing to use the same constants.

- [x] **Step 1: Update test root fixtures and width expectations**

  In both layout test files, change the explicitly assigned document root font size from `12.8px` to `12px`. In `DesktopSidebar.test.tsx`, expect the expanded width to be `168px` and collapsed width to be `60px`. In `AppLayout.test.tsx`, expect expanded sidebar width and content `marginLeft` to be `168px`, and collapsed width and margin to be `60px`.

- [x] **Step 2: Change the root font size**

  In `frontend/src/index.css`, change only `:root` `font-size: 80%` to `font-size: 75%`. Keep all other root declarations unchanged.

- [x] **Step 3: Run focused layout tests**

  Run from `frontend`:

  ```powershell
  npm test -- --run src/layouts/DesktopSidebar.test.tsx src/layouts/AppLayout.test.tsx
  ```

  Expected: both test files pass, including existing role, active route, collapse, and layout alignment assertions.

- [x] **Step 4: Verify the fixed-pixel and typography audit**

  Search `frontend/src` CSS, TS, and TSX for fixed `px` dimensions and explicit font sizes. Record which values remain intentionally fixed. Convert only a demonstrated layout/typography mismatch, add or update the closest focused test when behavior changes, and report the exact conversion and reason. List every text size that renders below 12px at a 12px root; do not blanket-convert utilities.

- [x] **Step 5: Run frontend and backend checks**

  From `frontend`, run:

  ```powershell
  npm run typecheck
  npm run lint
  npm run build
  ```

  From `backend`, run:

  ```powershell
  python manage.py check
  ```

  Expected: commands pass, with existing warnings reported rather than suppressed.

- [x] **Step 6: Manually review the responsive shell and representative screens**

  Run the app and watch both Django and frontend terminals. Check 320px, 375px, 768px, 1024px, and 1440px widths. Verify expanded/collapsed sidebar-to-content alignment, dashboard/chart and table layout, dialog fit, readable text, and mobile drawer open/close behavior. Record any unauthenticated route limitation instead of claiming unverified results. Current browser verification confirmed a 12px computed root and no horizontal overflow on the login page at all five widths; the protected dashboard and live drawer could not be visually reviewed because the shared browser was unauthenticated.
