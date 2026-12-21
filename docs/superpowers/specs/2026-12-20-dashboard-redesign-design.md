# SHARK Dashboard Redesign — Dockboard Ledger

## Intent and why

Redesign `/dashboard` as a high-contrast, exception-first inventory operations screen. The selected visual world is **Dockboard Ledger**, derived from dispatch boards and warehouse dock ledgers. It should make the next stock decision obvious within one viewport while preserving SHARK's real inventory data, routes, permissions, and backend contracts.

This is a visual-world replacement for the dashboard only. It is not a new dashboard feature and not a change to the application shell.

## Goals

- Replace the current navy/slate dashboard presentation with a committed Dockboard Ledger world.
- Make stock exceptions and the next required action the first thing a user sees.
- Preserve the existing dashboard composition: KPI summary, needs-reorder/open-PO operations, movement/category charts, recent activity, and role-aware quick actions.
- Keep every value derived from the existing authenticated dashboard APIs.
- Preserve keyboard, responsive, loading, error, retry, and empty behavior.
- Keep Admin and Storekeeper dashboard data identical; only quick actions differ.

## Non-goals and anti-goals

- No backend endpoints, database changes, migrations, or new dashboard metrics.
- No sales, revenue, profit, historical comparison, or fabricated data.
- No redesign of the global header, sidebar, application layout, or other routes.
- No new dashboard route or stock-writing action.
- No use of the old navy/slate visual world as a compromise.
- No literal chalkboard or safety-sign costume: the world contributes palette, type character, density, and one signature move only.

## Constraints

- The current dashboard is a React/TypeScript route using TanStack Query and existing dashboard API hooks.
- Existing dashboard contracts and role rules are approved in `docs/DESIGN.md` and `docs/FRONTEND-IMPLEMENTATION-PLAN.md`.
- The dashboard is already implemented and tested. The redesign must preserve existing behavior and test coverage.
- The worktree contains unrelated current edits. Only dashboard-owned files and directly related dashboard documentation may be changed.
- The existing application shell remains in place.
- The dashboard uses the existing frontend stack; no dependency changes are needed.

## Approaches considered

### A. Preserve the current navy/slate identity

Keep the existing visual system and change only hierarchy and density.

- Trade-off: lower risk and faster execution, but it does not satisfy the request for a visual-world replacement.
- Not selected.

### B. Replace the dashboard world with Freight Manifest

Use a cream work surface, navy shell, carbon-copy rule lines, and a route line from attention to action.

- Trade-off: strong shipment identity and a clear path through the page.
- Not selected because the chosen visual decision was Dockboard Ledger.

### C. Replace the dashboard world with Dockboard Ledger

Use a dark rail, warm work surface, safety-yellow selection, red exception color, stencil-like numerals, and a single exception-first dockboard sequence.

- Trade-off: the strongest visual departure and most memorable first viewport, while remaining a standard operations screen.
- Selected by the user.

## Selected visual direction

### THESIS

A high-contrast dockboard makes today's stock exceptions the page's primary operating surface.

### OWN-WORLD

- Dark near-black rail and warm paper work surface.
- Safety-yellow is reserved for the current/primary operating call.
- Red is reserved for critical exceptions.
- Green remains a positive/completed state.
- Stencil-like numerals and compact fixed-width values create the dockboard character.
- Hairline borders and hard-edged panels replace soft enterprise card styling.
- No gradients, glass, decorative icon tiles, or literal warehouse props.

### STORY

The user arrives at the dashboard and immediately sees:

1. the current operating call,
2. the exception counts,
3. the affected products or POs,
4. the next action.

The dashboard still exposes all existing information, but the visual order is exception-first rather than equal-weight card-first.

When multiple exceptions are present, the primary dockboard call uses this fixed priority:

1. out-of-stock products,
2. overdue purchase orders,
3. low-stock products.

The safety-yellow emphasis and named next action follow the first nonzero exception in that order. This is the builder's call because the user delegated the choice.

### FIRST VIEWPORT

- Preserve the existing application shell and sidebar.
- Replace the dashboard page header with a compact dockboard title block.
- Put a single primary callout at the top: `N out of stock`, `N low stock`, and `N overdue POs`, with the next action named plainly.
- Render four KPI units as a dockboard row: out of stock, low stock, open POs, inventory value.
- Make the out-of-stock/low-stock callout use safety-yellow only when it is the current operating priority.
- Keep the needs-reorder table and open-PO table directly below the KPI row.
- Place movement and category charts beneath the operational row.
- Keep recent activity and quick actions after the chart row.

### SIGNATURE MOVE

The dashboard uses a **dock call sequence**: a numbered, hard-edged operating sequence connects the attention call to the affected rows and the next action. The sequence is visual structure, not a new navigation model.

### RESPONSIVE BEHAVIOR

- Desktop: dark rail and warm work surface remain distinct; operational panels use the existing 2/3 + 1/3 structure.
- Tablet: KPI units wrap to a two-column dockboard; operational panels stack.
- Mobile: the primary callout remains first, KPI units become a one-column sequence, and tables remain horizontally contained.
- No page-level horizontal overflow.

## Parts of the how

### Dashboard page

- Update the dashboard page composition and presentation only.
- Preserve existing query hooks and response mapping.
- Preserve existing period behavior: the 7/30/90 selector changes only movement and its existing summary behavior.
- Preserve independent widget loading, error/retry, and empty states.
- Preserve role-aware quick actions.

### Dashboard components

- Update the dashboard-local KPI, widget, table, chart, and page presentation as needed.
- Keep existing component responsibilities and test seams.
- Preserve data formatting and links.
- Use existing Tailwind and shadcn/ui primitives.
- No new frontend dependency.

### Documentation

- Create this design document.
- After the design is approved and implementation is planned, create the required `prompts/dashboard-dockboard-ledger.md` prompt.
- Update the dashboard implementation progress only when a review gate explicitly approves the checkpoint.

## Decisions left to the builder

- Exact spacing, type scale, and component-level class composition within the chosen world.
- The precise numbered dock-call treatment, provided it remains clear, accessible, and non-decorative.
- Whether a small dashboard-local helper component is needed to avoid repeated callout markup.
- Exact responsive breakpoints within existing Tailwind conventions.

## Explicitly unresolved

- None. The visual world, page-level intent, exception priority, scope, and existing behavior are decided.

## Validation

- Focused dashboard tests.
- Full frontend test suite.
- Frontend typecheck and lint.
- Frontend build.
- Django `manage.py check` only if dashboard backend files change; none are expected.
- Browser review at desktop, tablet, and mobile widths.
- Keyboard/focus, loading/error/retry/empty, and role-action checks.

## Approval

This design doc is not approved until the user confirms it.
