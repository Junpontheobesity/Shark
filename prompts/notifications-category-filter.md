# Implementation Prompt: Inventory Alert Category Filters

## Goal

Add simple category filters to SHARK's existing top-bar inventory-alert popover so Admin and Storekeeper users can focus on Out of stock, Low stock, or Overdue POs. Keep the existing dashboard data and links; do not copy the supplied component's fictional example notifications or add another bell.

## Skills and design docs read

- Skills: `ui-ux-pro-max`, `ui-research`, and `brainstorming`.
- Project instructions: `AGENTS.md`.
- Design docs: `docs/DESIGN.md`, `docs/FRONTEND-IMPLEMENTATION-PLAN.md`, `docs/IMPLEMENTATION-PROGRESS.md`, and `docs/superpowers/specs/2026-12-21-notification-panel-design.md`.
- New short design: `docs/superpowers/specs/2026-12-21-notifications-category-filter-design.md`.
- UI guidance: focused UI UX Pro Max search for filter chip wrapping; shadcn/Radix Popover docs; WAI-ARIA Button Pattern.

## Existing code inspected

- `frontend/src/layouts/AppLayout.tsx` — existing Radix popover, summary hooks, alert total, alert links, and loading/error/all-clear states.
- `frontend/src/layouts/AppLayout.test.tsx` — existing notification behavior and alert state tests.
- `frontend/src/components/ui/popover.tsx`, `button.tsx`, `badge.tsx`, `frontend/src/index.css`, and `frontend/components.json`.
- `frontend/package.json` — React, TypeScript, Tailwind, Radix Popover, and `lucide-react` are already installed.
- The worktree already contains extensive unrelated edits, including `AppLayout` and its tests. Preserve them; inspect the exact current diff before editing and make only the approved filter change.

## Decisions and assumptions

- Use the existing inventory-alert popover in `AppLayout`; do not add `NotificationsFilter` as a second standalone control.
- Add four filters: All, Out of stock, Low stock, Overdue POs.
- Default to All. Keep the chosen filter in component state only; it is not persisted.
- Display category filters only after a successful summary contains active alerts. Preserve existing loading, error, and all-clear presentation.
- In All, preserve the current three rows, including their existing counts. For a selected category with count zero, show a concise category-specific empty state.
- Keep the overall active total and original route destinations unchanged.
- Adapt the supplied styles to SHARK's warm-paper/navy theme and existing `Button` API. Do not use the unsupported `secondary` variant or import the absent `Card` component.
- `lucide-react` is already available; do not install dependencies or add image assets.
- The existing global layout is the correct placement because the alert data and navigation links already live there. Do not create a generic UI component that owns SHARK-specific data or routes.

## Files likely to change

- `frontend/src/layouts/AppLayout.tsx`
- `frontend/src/layouts/AppLayout.test.tsx`

Do not change backend code, API contracts, auth, role permissions, shared theme tokens, or the implementation progress tracker for this focused addition.

## Implementation requirements

- Use the existing summary and open-PO hooks only; add no requests or calculations beyond existing alert counts.
- Filter only the visible alert rows. Keep alert counts, descriptions, icons, routes, and optional overdue-PO detail identical.
- Use native buttons with stable accessible labels, `aria-pressed`, and visible focus styles. Keep logical tab order and do not implement a tablist.
- Use a wrapping filter row so the controls do not clip at narrow viewport widths.
- Keep loading, error, and all-clear states distinguishable and free of stale counts/rows.
- Preserve identical read-only alert visibility for Admin and Storekeeper; no role-specific actions are added.

## Business rules

No stock or purchasing workflow changes. This UI only filters existing dashboard alert groups. Do not add read/dismiss, acknowledgement, sales, or stock adjustment behavior.

## Security and roles

- Keep the existing authenticated, role-independent alert data and routes.
- Do not change backend authorization or treat hidden UI as an authorization control.
- Do not add browser storage or any persisted notification data.

## Acceptance criteria

- All four filters are shown for a successful summary with one or more active alerts; All is pressed by default.
- Each category filter shows only its matching alert row, or a category-specific empty message when its count is zero.
- The All filter shows the existing three rows and preserves the total active-alert count.
- Existing alert links, overdue-PO accessible detail, loading/error/all-clear behavior, and role behavior remain unchanged.
- Filter state is exposed with `aria-pressed`, keyboard users can activate controls and links, and focus remains visible.
- At 320px and desktop widths, labels are not clipped and the popover causes no horizontal overflow.
- No new dependencies, endpoints, routes, storage, backend changes, or fictional notification entries.

## Checks

From `frontend/`:

- `npm test -- --run src/layouts/AppLayout.test.tsx`
- `npm run typecheck`
- `npm run lint`
- `npm run build`

From `backend/`:

- `python manage.py check`

From the repository root:

- `git diff --check`

## Manual test steps

1. Start the Django and frontend dev servers; log in as Admin and open the notification bell.
2. Confirm All is selected and the same three alert categories, counts, links, and PO detail are shown.
3. Select Out of stock, Low stock, and Overdue POs in turn; confirm only the matching real alert row appears.
4. With a category count at zero, select it and confirm the category-specific empty message appears; select All and confirm the original three rows and total return.
5. Repeat as Storekeeper; confirm the same read-only alerts and destinations are available.
6. At 320px and desktop width, verify all filter labels remain visible without horizontal overflow. Use only Tab and Enter/Space to operate the filters and links, and confirm visible focus.
7. Confirm the existing zero-alert, loading, and error states remain correct. Watch both server terminals for errors.
