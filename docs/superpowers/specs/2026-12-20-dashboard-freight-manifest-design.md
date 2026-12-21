# SHARK Dashboard — Freight Manifest Redesign

## Intent

Make the dashboard easier for a first-time SHARK user to scan, less oversized, and more visually distinctive. The redesign uses the Freight Manifest direction selected by the user from the existing visual-world chooser. It is limited to `/dashboard`; the application shell and other routes stay unchanged.

The page should communicate what needs attention and where to go next through hierarchy, grouping, and existing links—not a large tutorial or extra explanatory paragraphs.

## Goals

- Make urgent stock and purchase-order signals easy to identify.
- Reduce excess dashboard padding and whitespace while keeping text and controls readable.
- Replace the uniform all-white-card appearance with a cohesive navy, warm-paper, and semantic-status palette.
- Keep the dashboard approachable to users unfamiliar with inventory terminology through clear labels and a visible route from attention to affected rows and actions.
- Preserve the current dashboard behavior and all approved data and role rules.

## Non-goals

- Redesigning the global header, sidebar, login, or other routes.
- Adding a tutorial, blocking onboarding flow, or persistent first-visit state.
- Changing APIs, query behavior, business logic, metrics, routes, permissions, or database schema.
- Adding sales, revenue, profit, or other unsupported metrics.
- Adding dependencies or changing global design tokens.
- Turning the Freight Manifest motif into literal paper textures, stamps, cargo imagery, or a simulated logistics application.

## Approaches considered

### A. Keep the current visual identity and tighten it

Retain the navy-and-neutral cards, reduce excess padding, and strengthen the existing hierarchy and status colors.

- Lowest risk and smallest visual change.
- May not address the request for a more distinctive color and theme.
- Not selected.

### B. Use Freight Manifest

Keep the existing navy shell and introduce a warm dashboard work surface, compact operational grouping, restrained stock-state colors, and a subtle route line connecting attention to next steps.

- Adds visual character while retaining a familiar application structure.
- The route gives first-time users a legible path without a tutorial.
- Selected by the user.

### C. Use Dockboard Ledger

Use a dark rail, warm panels, bright exception accents, and a denser exception-first sequence.

- Strongest visual departure and compact operational feel.
- Risks making the dashboard feel over-themed; its existing proposal is unapproved and is superseded by this selected direction.
- Not selected.

## Selected direction

The Freight Manifest motif is a restrained design language, not a literal theme. The global navy shell remains intact. Dashboard content uses warm paper and warm-white surfaces, with compact alignment, quiet rule lines, and a subtle route from the attention summary through operational lists to existing actions.

```text
Dashboard title + existing actions
Attention summary
        └── route / visual cue ──→ compact KPI row
                                  └── Needs reorder | Open purchase orders
                                      └── Charts → Recent activity → Quick actions
```

### Visual system

- Use the visual-world chooser's deep navy and warm-paper colors as the palette basis; use a warm-white panel and quiet warm border for dashboard surfaces.
- Use semantic status colors consistently: coral/red for critical out-of-stock or overdue states, amber for low-stock/watch states, and green for healthy/completed states.
- Final foreground/background pairs must meet WCAG AA contrast. Prefer semantic text and pale tints; do not put small text directly on a saturated status color unless contrast is verified.
- Keep Inter and the existing icon family. Use tabular numerals for quantities and values where useful; do not add a font dependency.
- Use crisp borders and restrained rule lines. Avoid gradients, glass, heavy shadows, decorative icon tiles, and literal paper or warehouse props.
- Status is never communicated by color alone; retain visible text and existing accessible names.

### Density and layout

- Tighten dashboard-local card padding, vertical gaps, and header spacing to make more operational information visible without shrinking the global root font or reducing readable text sizes.
- Keep a clear title/action row, then attention summary, KPIs, the existing Needs reorder/Open purchase orders row, charts, recent activity, and quick actions.
- Preserve the desktop 2/3 + 1/3 operational layout. Wrap KPI units to two columns on tablet and one column on narrow screens.
- Keep table overflow inside its table region; prevent page-level horizontal overflow at 320px and wider.
- Preserve visible keyboard focus, responsive controls, and usable touch targets.

## Behavior and constraints

- Keep all existing dashboard hooks, API response mappings, query keys, values, links, and widget order.
- Keep each widget's independent loading, error/retry, and empty states.
- Preserve the existing 7/30/90-day behavior; do not imply periodless widgets are filtered.
- Admin and Storekeeper continue to receive the same dashboard data. Preserve existing role-aware quick actions and backend permission enforcement.
- Make no backend, database, API, route, or authentication changes.
- Preserve user changes already present in the shared worktree. Only dashboard-owned presentation and directly related tests may be changed.
- The current Phase 3D checkpoint is awaiting review. This redesign proposal does not mark that checkpoint complete; reconcile its scope/status only after the user approves the design and the resulting work is reviewed.

## Files likely to change

- `frontend/src/features/dashboard/pages/DashboardPage.tsx`
- `frontend/src/features/dashboard/pages/DashboardPage.test.tsx`
- `frontend/src/features/dashboard/components/KpiCard.tsx` and its tests
- `frontend/src/features/dashboard/components/DashboardWidget.tsx` and its tests
- Dashboard-local tables and charts, with their tests, only where needed for consistent presentation
- `docs/IMPLEMENTATION-PROGRESS.md` only after review and approval

Do not change `frontend/src/index.css`, the application shell, backend files, API contracts, or dependency manifests for this dashboard-only proposal.

## Decisions left to implementation

- Exact component spacing and responsive breakpoints within existing Tailwind conventions.
- The precise, minimal route-line treatment.
- Final color shades after contrast verification.
- Which dashboard-local component class changes are necessary to carry the visual system consistently without broad refactoring.

## Acceptance criteria

- A first-time user can scan the page and identify the next relevant stock or PO area without a large tutorial panel.
- Dashboard content is visibly denser than the current spacious presentation without making body text or controls difficult to read.
- Dashboard surfaces, borders, and semantic states read as one Freight Manifest-inspired system and remain distinct from the unchanged shell.
- Existing metrics, values, API calls, period behavior, widget order, routes, role behavior, and query states are unchanged.
- Color is not the sole indicator of any status; contrast, keyboard focus, and responsive behavior remain usable.
- No page-level horizontal overflow occurs at 320px, 375px, tablet, or desktop widths.
- No backend/API/database change, new dependency, global theme change, or unsupported metric is introduced.

## Validation and manual review

Run focused dashboard tests, frontend typecheck, lint, build, and `git diff --check`. Review the dashboard as Admin and Storekeeper at desktop, tablet, 375px, and 320px; verify links and period selection, focus visibility, semantic status labels, and independent loading/error/empty states. Watch both Django and frontend terminals during manual checks.

## Related implementation prompt

The [Freight Manifest implementation prompt](../../../prompts/dashboard-freight-manifest-redesign.md) contains the detailed implementation requirements and manual test steps. The existing [dashboard visual redesign proposal](../../../prompts/dashboard-visual-redesign.md) is pre-existing work and remains unchanged.
