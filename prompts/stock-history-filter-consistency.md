# Stock History Filter Consistency

## Goal

Make the Stock History filter section visually match the Products filter section without changing Stock History behavior, URL synchronization, API contracts, or backend code.

Use Products as the visual reference. Keep the fix focused on the Stock History page and do not redesign the rest of the page.

## Skills and design docs read

- `AGENTS.md`
- `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- `docs/IMPLEMENTATION-PROGRESS.md`
- `prompts/frontend-phase-2b-filterbar.md`
- `prompts/frontend-stock-section-4e.md`
- User-requested workflow skills:
  - `using-superpowers`
  - `brainstorming`
  - `frontend-ui-engineering`
  - `planning-and-task-breakdown`
  - `writing-plans`

## Existing code inspected

- `frontend/src/components/FilterBar.tsx`
- `frontend/src/components/ui/input.tsx`
- `frontend/src/components/ui/select.tsx`
- `frontend/src/components/ui/label.tsx`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- `frontend/src/features/stock/pages/StockHistoryPage.tsx`
- `frontend/src/features/stock/pages/StockHistoryPage.test.tsx`
- `frontend/src/components/FilterBar.test.tsx`
- `frontend/package.json`

## Exact cause of mismatch

Products uses the shared `FilterBar` implementation:

- Container: `flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end`
- Labels: shared `Label`, whose line height is `leading-none`
- Label-to-control spacing: `mt-1`
- Controls: shared `Input` and `SelectTrigger`
- Both shared controls use `h-11`

Stock History manually recreates the filter section:

- Container: `flex flex-wrap gap-2`
- Wrappers: `space-y-1`
- Labels: plain `<label>` with normal text line height
- Controls: native `<select>` and `<input>` with `h-11`
- The container does not use `items-end`

The source-level control height is nominally `h-11` on both pages, but Stock History uses native form controls and a separate layout path. The visible mismatch comes from the manual recreation:

- 8px Stock History gap versus 12px Products gap
- `space-y-1` versus the Products label/`mt-1` rhythm
- no bottom alignment versus Products `sm:items-end`
- native control rendering versus the shared shadcn control rendering

The mismatch belongs in the Stock History page styling, not in the shared `FilterBar`.

The shared `FilterBar` currently always provides a search input and only select filters. Extending it for date inputs and optional search would broaden the shared component API and risk changing Products behavior. The Stock History page can use the same shared UI primitives and layout pattern without changing `FilterBar`.

## Decisions and assumptions

- Keep the existing Stock History filters:
  - Product
  - Type
  - From date
  - To date
- Keep existing URL parameters and behavior:
  - `product`
  - `type`
  - `date_from`
  - `date_to`
  - `page`
- Preserve `replace: true` URL updates.
- Preserve filter changes that delete `page`.
- Preserve unrelated URL parameters.
- Preserve the shared filter state across Ledger/Documents tab switches.
- Keep the existing product options and option labels.
- Do not change search behavior in `FilterBar` or Products.
- Do not add dependencies.
- Do not change backend code, API contracts, routes, permissions, or stored data.
- Do not alter unrelated pages.
- Do not update `docs/IMPLEMENTATION-PROGRESS.md` as part of this visual-only fix unless the user explicitly approves checkpoint status changes.

## Files likely to change

- `frontend/src/features/stock/pages/StockHistoryPage.tsx`
- `frontend/src/features/stock/pages/StockHistoryPage.test.tsx`

No change is expected in:

- `frontend/src/components/FilterBar.tsx`
- `frontend/src/features/products/pages/ProductsListPage.tsx`
- backend files

## Proposed visual changes

In `StockHistoryPage.tsx`:

1. Replace the manual filter container with the Products filter layout:

   ```tsx
   <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
   ```

2. Use the shared `Label` component for every filter label.

3. Use `min-w-44` wrappers for Product, Type, From, and To. Keep the controls full width.

4. Use `mt-1` between labels and controls, matching `FilterBar`.

5. Replace native Product and Type selects with the shared Radix `Select` primitives:
   - `Select`
   - `SelectTrigger`
   - `SelectValue`
   - `SelectContent`
   - `SelectItem`

   Keep controlled values and existing `setFilter` callbacks.

6. Replace native date inputs with the shared `Input` component:

   ```tsx
   <Input type="date" className="mt-1" ... />
   ```

7. Keep the shared control height at `h-11`, matching Products.

8. Keep the mobile layout stacked with 12px vertical gaps. At `sm` and above, keep controls on a wrapped row with 12px gaps and bottom alignment.

The expected visual contract is:

- Filter controls match Products' control height and border/radius treatment.
- Label-to-control spacing is 4px (`mt-1`).
- Horizontal and vertical gaps are 12px (`gap-3`).
- Desktop controls align on the same baseline/bottom edge (`items-end`).
- Mobile controls stack without overflow.
- No control or label is redesigned beyond matching Products.

## Implementation requirements

1. Preserve all current Stock History filter values and option labels.
2. Preserve URL parsing and controlled values exactly:
   - Keep the existing digits-only Product parsing.
   - Keep the existing Type allowlist for `RECEIPT`, `ISSUE`, or `ADJUSTMENT`.
   - Keep the existing date string handling.
3. Preserve `setFilter` behavior:
   - Set or delete only the changed parameter.
   - Delete `page`.
   - Preserve unrelated parameters.
   - Use `replace: true`.
4. Preserve the existing Product options loaded by `useProducts`.
5. Preserve the existing `tab` state and shared URL filters across Ledger/Documents.
6. Keep all existing loading, error, empty, pagination, and table behavior unchanged.
7. Do not change `FilterBar`, Products, APIs, or backend code.
8. Do not add a search control to Stock History.

## Business rules and security

- Stock History remains read-only.
- Admin and storekeeper access remains unchanged.
- No role, permission, stock calculation, or ledger behavior is added or changed.
- The frontend continues to display API-returned values.
- No backend authorization or API contract change is involved.

## Acceptance criteria

- Stock History controls visually match the Products filter controls:
  - Same control height
  - Same border/radius treatment
  - Same label-to-control spacing
  - Same row gap
  - Same desktop bottom alignment
- Product, Type, From, and To remain labeled and accessible.
- Product and Type remain keyboard-operable Radix Select controls.
- Date controls remain native date inputs through the shared `Input`.
- Changing any filter writes the correct URL parameter and removes `page`.
- Changing a filter preserves unrelated URL parameters.
- Reloading the page restores all filter values from the URL.
- Switching between Ledger and Documents preserves filters.
- Mobile layout stacks controls with no horizontal overflow.
- Desktop layout wraps controls consistently and keeps all control bottoms aligned.
- Products and `FilterBar` behavior remain unchanged.
- No API, backend, dependency, route, or role behavior changes.

## TDD tasks

### Task 1: Protect Stock History URL behavior

Modify `frontend/src/features/stock/pages/StockHistoryPage.test.tsx`.

Add focused tests that prove:

- Initial URL values preselect Product, Type, From, and To.
- Changing Product writes `product`, deletes `page`, and preserves an unrelated parameter.
- Changing Type writes `type`, deletes `page`, and preserves unrelated parameters.
- Changing From/To writes the date parameter and deletes `page`.
- Switching to Documents preserves the active URL filters.

Run the focused test and confirm it fails only if the existing behavior is not already covered; this visual-only change should preserve existing behavior.

### Task 2: Apply the visual alignment

Modify `frontend/src/features/stock/pages/StockHistoryPage.tsx`.

Replace the native filter markup and manual layout with the shared UI primitives and Products filter layout described above.

Run the focused Stock History test and confirm URL behavior remains green.

### Task 3: Regression and visual review

Run:

```powershell
cd D:\Project\Shark\frontend
npm test -- --run src/features/stock/pages/StockHistoryPage.test.tsx
npm run typecheck
npm run lint
npm run build
```

From the backend root, run:

```powershell
cd D:\Project\Shark\backend
python manage.py check
```

Before completion, confirm:

- The focused test passes.
- Typecheck, lint, build, and Django check pass.
- `git diff --check` is clean.
- The diff touches only the two Stock History files.
- The shared `FilterBar` and Products page have no diff.

## Exact manual test steps

1. Start the frontend dev server:

   ```powershell
   cd D:\Project\Shark\frontend
   npm run dev
   ```

2. Log in as an admin and open `/products`.
3. Observe the Products filter section:
   - Control height
   - Label-to-control spacing
   - Horizontal gap
   - Bottom alignment
4. Open `/stock/history?product=12&type=ISSUE&date_from=2026-12-01&date_to=2026-12-31&page=2&keep=original`.
5. Compare the Stock History filter section with Products:
   - Product, Type, From, and To controls should have the same height and border/radius treatment.
   - Labels should be 4px above the controls.
   - Filter gaps should be 12px.
   - Desktop controls should share a bottom edge.
6. Change Product, Type, From, and To one at a time.
7. Confirm each URL update:
   - The changed parameter is set or cleared.
   - `page` is removed.
   - `keep=original` remains.
8. Reload `/stock/history` with the filters in the URL.
9. Confirm the controls restore their URL values.
10. Switch from Ledger to Documents and back.
11. Confirm the filters remain selected.
12. Repeat at 320px, 768px, 1024px, and 1440px:
    - At narrow widths, controls stack with 12px vertical gaps.
    - At wider widths, controls wrap naturally and align on the same bottom edge.
    - No control or label overflows the viewport.
13. Repeat as a storekeeper and confirm read-only history access remains unchanged.
14. Watch both the frontend dev server terminal and Django dev server terminal for errors.

## Stop condition

Do not implement this plan until the user approves it.
