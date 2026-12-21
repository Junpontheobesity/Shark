# Inventory Alert Category Filters

## Intent

Help Admin and Storekeeper users focus the existing top-bar inventory alerts by type, without inventing notification data or expanding SHARK into a persistent notification center.

## Goals and non-goals

- Add filters for All, Out of stock, Low stock, and Overdue POs to the existing inventory-alert popover.
- Keep the dashboard summary as the only source of alert counts, and preserve the current links and overdue-PO detail.
- Preserve loading, error, and all-clear states.
- Do not add mock notifications, read/dismiss state, notification APIs, routes, dependencies, or backend behavior.

## Approaches

1. **Adapt the existing `AppLayout` popover (selected):** Add local filter state and buttons over its existing three dashboard-backed alert rows. This preserves the global-shell placement, current data, destinations, and current alert behavior.
2. **Add the supplied generic `components/ui` component unchanged:** Rejected because its default entries (security alerts, meetings, and system updates) are fictional for SHARK, and a second notification control would duplicate the existing popover.
3. **Create a full notification center:** Rejected because persistent notification state, routes, and new data are outside the approved SHARK scope.

## Design and constraints

- Keep the current bell trigger, popover placement, heading, alert total, alert rows, destinations, and `useDashboardSummary(30)` / `useDashboardOpenPurchaseOrders()` hooks.
- Default the filter to **All**. The four filter controls are native buttons with stable labels and `aria-pressed`; do not use tab roles or introduce a keyboard interaction model that the existing UI does not need.
- Show filters only after a successful summary with active alerts. Keep loading, error, and all-clear panels unchanged.
- Selecting an alert category shows its existing row when it has a positive count; otherwise show a category-specific empty message. All continues to show the existing three rows and overall alert total.
- Let filter controls wrap on narrow popovers. Use existing warm-paper/navy tokens and the project's `Button` component; its supported variants differ from the supplied example.
- Keep this inventory-specific behavior in the existing layout rather than placing data-aware logic in a generic UI component. No `Card` component or image assets are needed.
- Keep filter selection in memory only; default to All after a full page reload.

## Research and prior art

- SHARK's current implementation and approved notification-panel design are the direct source of truth: [AppLayout.tsx](../../../frontend/src/layouts/AppLayout.tsx), [notification panel design](./2026-12-21-notification-panel-design.md).
- The [shadcn Popover documentation](https://ui.shadcn.com/docs/components/popover) and [Radix Popover documentation](https://www.radix-ui.com/primitives/docs/components/popover) support retaining the existing popover primitive and its managed focus/positioning.
- The [WAI-ARIA Button Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) describes `aria-pressed` for two-state toggle buttons; category controls remain buttons rather than tabs.
- [Linear Inbox documentation](https://linear.app/docs/inbox) describes priority filtering for a persistent notification center. Its durable actions and keyboard-driven inbox are not needed for SHARK's three live alert groups.
- [GitHub notification documentation](https://docs.github.com/en/subscriptions-and-notifications/get-started/configuring-notifications) describes custom filters and grouping. SHARK adopts only the simple category focus, not saved filters or triage actions.
- The focused UI UX Pro Max search recommends wrapping filter chip collections instead of clipping labels. Apply that to the existing constrained popover.
- Could not verify an operating-system notification-filter pattern; system-level notification controls do not map directly to this small inventory-alert popover.

## Files and acceptance

- Likely changes: `frontend/src/layouts/AppLayout.tsx` and `frontend/src/layouts/AppLayout.test.tsx`.
- Selecting each filter shows only the intended real alert category; the selected state is exposed to assistive technology.
- Existing counts, links, PO context, global total, role-independent behavior, and loading/error/all-clear states remain intact.
- At 320px, filter labels remain visible and controls wrap without horizontal overflow.
- Focused tests, frontend typecheck/lint/build, backend `check`, and `git diff --check` pass.
