# Notification Panel Design

## Intent

Make the shared inventory-alert popover faster to scan for admins and storekeepers while keeping its current dashboard data and alert destinations.

## Goals and non-goals

- Give out-of-stock, low-stock, and overdue-PO alerts distinct, readable rows with counts and concise context.
- Present loading, error, and all-clear states clearly and accessibly.
- Keep keyboard access, visible focus, and responsive fit.
- Do not add read/dismiss state, notification APIs, routes, or business behavior.

## Approaches

1. **Refine the existing popover (selected):** Retain `AppLayout`, its Radix popover, existing query results, and links; improve hierarchy and row treatments in place. This is the smallest change and keeps alerts in the shared top bar.
2. **Create a full notification center:** Add a page or drawer with persistent notification state. This adds routes and data behavior that SHARK does not define, so it is out of scope.
3. **Add dismiss/read actions to the popover:** These controls imply stored user state and could hide active inventory alerts. No such state exists, so this is not appropriate.

## Design and constraints

Use the existing warm-paper/navy tokens and Lucide icon family. Keep the 64px top bar, current alert calculation, routes, and existing overdue-PO detail. Show the trigger badge only when the summary is in a successful loaded state, so stale data cannot make loading/errors look current. Inside the popover, use a compact heading with the active-alert total, three linked rows with a semantic icon, label, count badge, and one-line description, plus an explicit no-alerts state. Loading and error states remain visible without presenting stale or success-shaped data. Constrain the popover to the available viewport width and preserve clear focus indication.

## Acceptance criteria

- Existing alert links, count calculation, API hooks, and role behavior are unchanged.
- Each alert category is distinguishable by visible text and count, not color alone.
- The overdue-PO identifier and age remain part of the link's accessible name when shown.
- Zero, loading, and error states are understandable to sighted and keyboard/screen-reader users; loading/error states do not surface stale counts or rows.
- The popover fits a 320px viewport without horizontal scrolling or clipped content.
- Focused tests, frontend typecheck/lint/build, backend check, and diff check pass.

## Builder decisions

Keep the existing popover and text-only API data; use concise helper descriptions. Do not add any persisted state, new actions, or new API calls.
