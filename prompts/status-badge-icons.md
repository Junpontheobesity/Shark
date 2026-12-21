# Implementation prompt: SHARK status badge icons

## Goal

Adapt SHARK's existing shared status badge to display compact, semantic Lucide icons for actual inventory, purchase-order, and active/inactive states. Do not add the supplied static task-status showcase.

## Skills and design docs read

- `ui-ux-pro-max`: targeted UX search for badge wrapping and shadcn implementation guidance.
- `.agents/skills/pick-ui-library/SKILL.md`.
- `AGENTS.md`.
- `docs/DESIGN.md`.
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`.
- `docs/IMPLEMENTATION-PROGRESS.md`.

## Existing code inspected

- `frontend/components.json` — aliases `@/components/ui` to `src/components/ui`.
- `frontend/package.json` — React, TypeScript, Tailwind, shadcn-style primitives, and `lucide-react` are already installed.
- `frontend/src/components/StatusBadge.tsx` and `StatusBadge.test.tsx`.
- `frontend/src/components/ui/badge.tsx`.
- `frontend/src/features/dashboard/components/DashboardTables.tsx`.
- Product and purchase-order status types and all `StatusBadge` call sites under `frontend/src`.
- `frontend/src/index.css` — Inter typography and the current semantic theme palette.

## Decisions and assumptions

- Reuse `frontend/src/components/StatusBadge.tsx`; do not create a duplicate in `frontend/src/components/ui`.
- Map icons only to SHARK states already represented by current app data. Do not add “In review,” “Expired,” or “Submitted.”
- Retain semantic `Badge` variants, visible labels, unknown-status fallback, and the optional `showDot` behavior.
- Use small decorative icons with `aria-hidden="true"`; do not rely on color or icon alone to communicate a state.
- Do not install dependencies. `lucide-react` is already present.
- The current implementation progress marks Phase 8B as active. Do not modify its tracker or claim that this separate change advances or completes that checkpoint.

## Likely files to change

- `frontend/src/components/StatusBadge.tsx`
- `frontend/src/components/StatusBadge.test.tsx`

Avoid changing `frontend/src/components/ui/badge.tsx` or feature call sites unless implementation proves it necessary.

## Requirements

- Keep the current compact badge shape, typography, semantic theme colors, and responsive table layouts.
- Add a consistent small Lucide icon for recognized SHARK statuses, while keeping the text label as the primary status cue.
- Keep the icon decorative to assistive technology.
- Keep labels on one line without fixed widths or clipping.
- Preserve `showDot` and existing status formatting, labels, and variants.
- Unknown status values must continue to render using the existing default behavior.
- Add focused tests for representative positive, warning, and destructive states; unknown statuses; decorative icon semantics; and `showDot`.

## Business rules

This is presentation-only. Do not change backend-owned status values, purchase-order lifecycle, stock logic, API contracts, or status transitions.

## Security and roles

No endpoints, data access, or permissions change. Preserve existing role-specific page behavior. Badge output is presentational and must not imply that a user can perform an action.

## Visual interpretation

Use the existing compact SHARK badge, not the sample's fixed-width `w-40` demo cards. Preserve Inter typography and the current warm-paper/navy theme with semantic success, warning, and destructive tokens. Use a consistent small icon size and spacing that does not cause table rows or badges to wrap. Do not add motion.

## Acceptance criteria

- Actual SHARK statuses show a fitting icon and the existing readable text.
- Icons are consistently sized, aligned, and hidden from assistive technology when the same meaning is already visible as text.
- Existing variants, labels, unknown-status fallback, and dot behavior remain intact.
- No extra dependency, demo page, backend change, or API/business-rule change is introduced.
- Relevant tests, frontend typecheck/lint/build, backend `check`, and `git diff --check` pass.

## Checks

- `npm test -- StatusBadge.test.tsx` from `frontend`.
- `npm run typecheck` from `frontend`.
- `npm run lint` from `frontend`.
- `npm run build` from `frontend`.
- `python manage.py check` from `backend`.
- `git diff --check`.

## Manual test steps

1. Log in as either Admin or Storekeeper and open Products.
2. Confirm stock-state and active/inactive badges keep their text and colors and now include the corresponding icons.
3. Open Purchase Orders and a purchase-order detail page; verify draft, ordered, partially received, received, and cancelled labels remain readable and display appropriate icons.
4. Open Suppliers and Users; verify active/inactive badges remain legible and aligned.
5. Repeat at 320px, 375px, and desktop width; confirm no badge text wraps or clips and table layouts remain usable.
6. Confirm there is no difference in available actions between roles. Watch both Django and frontend terminals for errors.
