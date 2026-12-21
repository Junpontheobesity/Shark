# SHARK Dashboard — Chart-Led Analytics Redesign

## Intent

Replace the current dashboard composition with a visibly chart-led SaaS analytics workspace. The earlier Freight Manifest pass changed the surface styling and spacing, but retained the same operational layout. This redesign changes the information hierarchy and adds visual analysis of existing low-stock and open-purchase-order data.

The audience remains the Admin and Storekeeper, who need to understand stock movement, category value, reorder gaps, and incoming purchase orders at a glance, then reach exact records to act.

## Goals

- Make the dashboard look and scan differently from the current KPI-and-tables-first page.
- Show four useful charts before the detailed operational tables.
- Keep high-priority attention counts and familiar actions easy to find.
- Use only fields already returned by approved dashboard endpoints.
- Retain exact tables as the accessible, actionable detail for charted stock and PO data.
- Keep one shared dashboard for both roles; only existing role-aware actions differ.

## Non-goals

- Redesigning the global header, sidebar, login, or non-dashboard routes.
- Adding backend endpoints, API response fields, database changes, migrations, or dependencies.
- Adding revenue, profit, sales, top-mover, slow-stock, or integrity-check data.
- Turning a period total into a time-series trend when the API does not provide buckets.
- Replacing or hiding the existing low-stock and open-PO detail tables.
- Reintroducing a tutorial or first-visit state.

## Approaches considered

### A. Chart-led analytics

Keep the attention strip and KPI summary, then move the chart zone ahead of the detail tables. Display stock movement, category value, low-stock gaps, and outstanding PO value as four chart panels. Keep the existing tables and recent activity below for record-level follow-up.

- Makes a substantial structural change and gives charts the visual priority requested.
- Uses the same API data and keeps action-oriented details available.
- **Selected by the user.**

### B. Operations control tower

Put low-stock and overdue PO exceptions immediately below the header, then show movement and category charts.

- Best when urgent exceptions matter more than trend analysis.
- Less chart-led and less aligned with the user's request for an analytics dashboard.
- Not selected.

### C. SaaS bento analytics

Use an equal-weight 2×2 chart grid immediately after the KPI strip.

- Creates a strong dashboard/analytics feel and clear chart variety.
- Gives all charts equal emphasis, even though movement and stock risk are more important than the secondary PO comparison.
- Not selected.

## Selected design

Use a light SaaS analytics visual language within the existing SHARK application shell. Make the structural change through chart placement, chart type, chart area, and action grouping—not by relying on color changes. Preserve existing readable typography and the dashboard-local palette where it remains useful.

```text
Dashboard title + period selector + existing actions
Attention strip
Compact KPI strip
[Stock movement trend — wide] [Category inventory value — ranked bars]
[Low-stock vs reorder — ranked bars] [Open PO commitment — ranked bars]
[Needs reorder table] [Open purchase orders table]
[Recent activity]
```

### Chart content and data boundaries

1. **Stock movement trend:** retain the existing 7/30/90-day movement response and received/issued series. Use a time-series chart with direct series labels, dates, units, and a concise text summary. Only the movement widget responds to the period selector.
2. **Inventory value by category:** replace the segmented display with a descending horizontal bar chart of the existing category values. Keep a text/list fallback with exact formatted amounts.
3. **Low-stock gap:** show on-hand quantity against reorder level for a small leading set of rows in the existing API's order. Use the returned `quantity_on_hand`, `reorder_level`, and `shortfall` values; do not calculate or redefine stock rules in the frontend. The complete existing low-stock table remains below.
4. **Open PO commitment:** show outstanding value by PO, ordered according to the existing endpoint response. Label the amount as outstanding purchase cost, and show supplier/PO and expected-date or overdue text. The complete existing PO table remains below. Do not imply that this is revenue or profit.

The summary endpoint's loss amount is a single total for its requested period, not a bucketed series; do not present it as a trend. Do not add a fifth KPI or change the current summary request as part of this layout redesign.

### Layout and responsive behavior

- Header: dashboard title and existing period selector/actions grouped together without duplicating actions.
- Attention strip: remains directly below the header and links to the existing filtered product and PO pages.
- KPI strip: preserve the current four summary cards and their role-independent data.
- Analytics area: use a 12-column desktop grid; the movement chart receives the widest panel, category value a narrower panel, followed by two balanced comparison charts.
- Detail area: retain the complete Needs reorder and Open purchase orders tables and the recent activity list after the charts.
- At tablet widths, use two columns where labels remain readable; at narrow widths, stack panels in reading order. Keep horizontal overflow contained within tables, with no page-level horizontal scroll.
- Keep keyboard focus visible, chart labels and units explicit, and status meaning available as text rather than color alone.

## Constraints and compatibility

- The new composition supersedes the earlier Phase 3D Freight Manifest page order and its tables-before-charts hierarchy. It retains the user's approved dashboard-only scope and unchanged application shell.
- Preserve existing hooks, query keys, API mappings, status rules, loading/error/empty states, routes, role-aware actions, and backend permissions.
- Reuse existing React, Tailwind, shadcn/ui, and Recharts patterns. Add no package.
- Keep each data source's failure isolated. If a chart and its detail table use the same endpoint, they may share one resource widget/query state; unrelated widgets remain independently usable.
- Keep the dashboard equal for Admin and Storekeeper apart from existing quick actions.
- Respect approved rules: no sales recording, revenue/profit chart, top movers, slow stock, new endpoint, or unapproved data metric.

## UI/UX research

- The local UI/UX Pro Max design-system search matched the **Data-Dense Dashboard** style to this operational analytics use case. Its unrelated Enterprise Gateway pattern was rejected.
- The chart-domain search recommends time-series line charts for trend-over-time data and horizontal bars for category ranking. These fit the existing movement buckets and category values.
- A React stack search found no dashboard-specific match on the first attempt; its retry returned general advice against speculative memoization. No optimization or new rendering abstraction is required by this visual redesign.

## Acceptance criteria

- At a glance, the page is visibly a chart-led analytics dashboard rather than the current table-first operational layout with a different palette.
- Four chart panels are present: movement, category value, low-stock gap, and open PO commitment.
- Each chart uses only the corresponding existing dashboard response and labels its quantity/value/date meaning clearly.
- The low-stock and open-PO tables remain available for complete record-level action.
- The movement period selector affects only period-aware content; periodless category, low-stock, PO, and activity data are not presented as filtered.
- Existing loading, error/retry, empty, links, actions, and role behavior remain intact.
- Charts remain understandable without color alone and have accessible labels plus visible textual values or detail tables.
- The layout works at 320px, 375px, 768px, 1024px, and 1440px without page-level horizontal overflow.
- No backend, API, schema, global theme, authentication, business-rule, or dependency changes are introduced.

## Validation and review

- Run focused dashboard tests, the full frontend suite, typecheck, lint, build, backend `manage.py check`, and `git diff --check`.
- Review the dashboard as Admin and Storekeeper at 320px, 375px, 768px, 1024px, and 1440px.
- Verify the four chart data mappings, text values, period behavior, contained table scrolling, keyboard focus, and contrast.
- Watch the Django and frontend terminals for errors.
- Keep Phase 3D active until the user reviews and approves the resulting dashboard.
