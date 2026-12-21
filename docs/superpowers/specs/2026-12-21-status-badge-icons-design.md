# Status badge icon integration

## Intent

Make SHARK's existing status badges easier to scan by adding small semantic icons to the real inventory and purchase-order states. The supplied code is a static task-status showcase; SHARK already has a shared status-mapping component used throughout the product.

## Goals

- Adapt the existing `StatusBadge` rather than introduce a second status component.
- Use the installed Lucide icon set and existing `Badge` variants and theme tokens.
- Keep each backend-provided status label as the primary, readable indicator.
- Keep icons decorative to assistive technology because the visible label already conveys the status.

## Non-goals

- Add a standalone showcase page or demo component.
- Add task-management states such as “In review,” “Expired,” or “Submitted.”
- Change status values, API behavior, roles, stock rules, or status transitions.
- Add a dependency or alter the shared `Badge` primitive.

## Constraints

- SHARK uses a React/TypeScript frontend with Tailwind and shadcn-style primitives.
- `frontend/src/components/StatusBadge.tsx` is the current shared status mapping; `frontend/src/components/ui/badge.tsx` provides its semantic color variants.
- `lucide-react` is already installed.
- The app uses compact Inter typography, warm-paper surfaces, and semantic colors. Avoid the supplied sample's hard-coded pastel colors and fixed-width cards.
- The implementation must preserve existing badge labels, variants, and optional `showDot` behavior unless an approved implementation prompt explicitly changes them.

## Approaches

1. **Adapt the existing shared `StatusBadge` (recommended).** Add an icon mapping for supported SHARK states and reuse it wherever the wrapper is already rendered. This keeps label, color, and icon semantics in one place and avoids migration of call sites.
2. **Add the supplied static showcase separately.** This preserves the sample nearly verbatim but adds unrelated task statuses and a component that does not consume SHARK data, so it does not solve a product need.

The recommended approach is the existing shared wrapper. The standalone demo is not appropriate for SHARK's inventory workflows.

## Visual and interaction design

Keep the current compact pill shape, sizing, font, semantic foreground/background colors, and table layout. Add a consistent small Lucide icon beside the visible label; mark the icon `aria-hidden="true"`. Keep labels on one line and do not clip or truncate known status labels. Badges remain non-interactive and require no hover, focus, or animation behavior.

## Implementation details left to the builder

Choose icons that accurately represent the existing product, purchase-order, and active/inactive states. Preserve existing behavior for unmapped status strings and the `showDot` prop. Add focused tests for mapped states, accessible decorative icons, unknown statuses, and the existing dot behavior.

## Approval status

Approved by the user on 2026-12-21; implement the recommended shared `StatusBadge` adaptation.
