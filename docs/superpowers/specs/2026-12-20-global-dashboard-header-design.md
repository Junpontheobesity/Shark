# Global Top Bar and Dashboard Header Design

## Intent

Improve the global top bar and Dashboard header so location, search, alerts, account access, primary actions, and the period filter have a clear hierarchy and remain usable at common desktop widths. Keep SHARK's clean, flat, high-density style.

## Goals

- Add a concise location context to the global bar, including `Overview / Dashboard` on the Dashboard.
- Make the existing product search easier to find and focusable with Ctrl+K / Cmd+K.
- Surface the current dashboard alert total on the existing notifications control.
- Clarify the account menu trigger.
- Give the Dashboard one clear primary action, consolidate stock actions, and separate the period filter visually.
- Preserve existing routes, roles, handlers, alert data, and data fetching.

## Non-goals

- Do not add PO search: the existing global search only searches products by name or SKU.
- Do not add, activate, or change stock workflows, API calls, permissions, or business rules.
- Do not add a generic shared `PageHeader` abstraction; the earlier Phase 2D decision found insufficient reuse.
- Do not add dependencies, new visual effects, or backend changes.

## Approaches

1. **Keep the two headers focused (selected).** Refine the shared app bar in `AppLayout` and the Dashboard-only action/filter row in `DashboardPage`. Keep one solid `New purchase order` CTA, an outlined `Add product` secondary action for admins, and a `Stock actions` menu for receive/issue/adjust. Give the period selector its own row. This follows the requested hierarchy while preserving one-click product creation.
2. **Compress all secondary actions into one menu.** Put product creation and every stock action in one menu beside the primary CTA. This saves horizontal space but adds a click to a common admin action and is unnecessary at the requested desktop widths.

The user selected approach 1. Keep the existing components separate; do not create a reusable page-header component.

## Design and behavior

- Keep the 64px global bar and its existing surface, border, typography, and semantic theme tokens. Align the sidebar toggle and breadcrumb/context at the left, a flexible search field near the center, and notifications/account controls at the right.
- Derive the context from existing navigation configuration. Show the group and matching navigation item (for example, `Overview / Dashboard`); nested routes may use their parent navigation item. Do not invent route behavior.
- Expand the desktop search field and show a subtle Ctrl+K / Cmd+K hint. The shortcut focuses the existing controlled input and does not change its submit behavior or destination (`/products?search=...`). Use accurate copy such as `Search products or SKUs...`.
- Derive the notification badge from the existing summary's out-of-stock, low-stock, and overdue-PO counts. Do not add a request or count the same alert twice. Keep the existing popover contents and links.
- Add a compact text-derived initials chip and chevron to the account trigger. Preserve its menu and logout behavior.
- Keep `New purchase order` as the sole solid CTA for admins. Keep `Add product` as an outlined admin-only secondary button. Put `Receive stock` and `Issue stock` in a `Stock actions` popover for both current roles. Keep `Adjust stock` admin-only and disabled, with a clear explanation that the action is not available in this interface; do not activate or route it.
- Render the 7/30/90-day selector on a separate row as a light segmented control using current theme tokens. Preserve `aria-pressed` and the existing period state/data hooks.
- Use sentence case for actions. Allow the title, action group, and filter to wrap without overlap or horizontal overflow. Preserve the existing visual density and avoid heavy shadows.
- Use existing UI primitives and icons. Preserve semantic button/link behavior, visible focus, expanded state, and keyboard access. Do not claim PO search or alter fetching.

## Constraints and review gate

- The frontend progress tracker currently names Phase 4A Products as next. This request is proposed as a narrow follow-up checkpoint, **3F — Global top bar and Dashboard action hierarchy**, before 4A. Add it and mark it active only after execution is approved. Do not start unrelated Phase 4 work.
- The worktree already contains uncommitted changes in relevant frontend files. Inspect and integrate them; do not discard or overwrite unrelated work.
- The SHARK functional and business rules remain unchanged. Backend authorization remains authoritative.

## Success criteria

- The global bar has clear left/center/right hierarchy, useful route context, a centered expandable product search, a correct shortcut, a countable alert trigger, and an understandable account trigger.
- The Dashboard presents one solid action, one outlined secondary product action for admins, a grouped stock-action menu, and a visually independent period selector.
- Admin and storekeeper see only their existing allowed actions; disabled adjustment is clearly explained and remains unavailable.
- Existing routes, request counts, search semantics, alerts, period behavior, and logout behavior are unchanged.
- No collisions or clipping at 1280x800, 1366x768, and 1440x900; narrower layouts degrade without horizontal overflow.
- Focused frontend tests, typecheck, lint, build, and the backend system check pass.
