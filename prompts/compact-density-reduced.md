goal:
  Apply a narrow compact-density update to the SHARK frontend without changing
  the dashboard, shared controls, shell/navigation, or existing uncommitted
  dashboard work.

skills_and_design_docs_read:
  - AGENTS.md
  - frontend-ui-engineering skill
  - docs/FRONTEND-IMPLEMENTATION-PLAN.md
  - docs/IMPLEMENTATION-PROGRESS.md
  - docs/DESIGN.md

existing_code_inspected:
  - frontend/src/index.css
    - The root font size is already 80%.
    - The existing global scale is not changed.
  - frontend/src/components/ui/table.tsx
    - TableHeader uses a 40px fixed height.
    - TableRow uses a 48px fixed height.
    - TableCell uses text-sm, which resolves to 11.2px at the current root.
  - frontend/src/components/DataTable.tsx
    - Sortable headers use min-h-[40px], so they must align with the shared
      table header contract.
  - frontend/src/components/ui/table.test.tsx
    - Assertions currently expect h-[40px] and h-[48px].
  - frontend/src/components/DataTable.test.tsx
    - Has focused loading/pagination coverage but no sortable-header height
      assertion.
  - frontend/src/features/**/*
    - Non-dashboard routed pages mostly already use text-2xl for page titles
      and space-y-5 for page containers.
    - UsersPage uses text-xl and no shared page container gap.
    - PurchaseOrderReceivePage has a space-y-4 loading-state container.
    - DashboardPage and dashboard components are intentionally out of scope.

decisions_or_assumptions:
  - This is a reduced scope. Do not change Button, Input, Select, Textarea,
    Label, Dialog, Popover, Command, ConfirmDialog, FormField, AppLayout,
    DesktopSidebar, or any dashboard file.
  - The existing shared contract is text-2xl for page titles and space-y-5 for
    page containers. Existing compliant pages remain unchanged.
  - Tables use a 36px header and a 40px minimum row height. The row height is
    min-h-[40px], not h-[40px], so wrapped content can grow.
  - Table text remains at least 12px. Use text-sm only if it resolves to at
    least 12px in the actual app; otherwise use an explicit Tailwind text
    utility that does.
  - Keep sticky desktop headers and horizontal overflow behavior unchanged.
  - Do not add CSS tokens, dependencies, CSS transforms, CSS zoom, or browser
    zoom.
  - Preserve all existing uncommitted dashboard edits. They are not staged,
    modified, or reverted.

files_likely_to_change:
  - frontend/src/components/ui/table.tsx
  - frontend/src/components/ui/table.test.tsx
  - frontend/src/components/DataTable.tsx
  - frontend/src/components/DataTable.test.tsx
  - frontend/src/features/users/pages/UsersPage.tsx
  - frontend/src/features/purchase-orders/pages/PurchaseOrderReceivePage.tsx

files_not_to_change:
  - frontend/src/features/dashboard/**/*
  - frontend/src/layouts/**/*
  - frontend/src/components/ui/button.tsx
  - frontend/src/components/ui/input.tsx
  - frontend/src/components/ui/select.tsx
  - frontend/src/components/ui/textarea.tsx
  - frontend/src/components/ui/label.tsx
  - frontend/src/components/ui/dialog.tsx
  - frontend/src/components/ui/popover.tsx
  - frontend/src/components/ui/command.tsx
  - frontend/src/components/FormField.tsx
  - frontend/src/components/ConfirmDialog.tsx

implementation_requirements:
  1. Table shared primitives
     - Change TableHead height from 40px to 36px.
     - Change TableRow from a fixed 48px height to a 40px minimum height.
     - Keep the row's border and hover behavior.
     - Do not force a fixed row height; wrapped content must expand naturally.
     - Keep TableCell vertical alignment and horizontal padding.
     - Ensure table body text renders at least 12px. If text-sm is no longer
       sufficient at the current root, use the smallest existing Tailwind
       text utility that reaches 12px.
     - Keep header text readable and at least 12px.

  2. DataTable alignment
     - Change sortable-header min-height from 40px to 36px.
     - Keep the existing sort icon, sort labels, focus outline, alignment,
       aria-sort, and click behavior.
     - Do not change sticky header behavior or horizontal scrolling.

  3. Page title and container consistency
     - Normalize UsersPage to the existing shared contract:
       text-2xl for the page title and space-y-5 for the page container.
     - Normalize the PurchaseOrderReceivePage loading-state container from
       space-y-4 to space-y-5.
     - Do not edit other non-dashboard pages that already use text-2xl and
       space-y-5.
     - Do not change dashboard page title or container spacing.

  4. Tests
     - Update table.test.tsx expectations to assert h-[36px] and
       min-h-[40px].
     - Assert table body text is at least 12px using the actual utility class
       selected by the implementation.
     - Add focused DataTable coverage for sortable-header height if the shared
       table test cannot prove that DataTable's custom button height matches.

business_rules_that_apply:
  - No stock, purchasing, catalog, dashboard, API, auth, or permission behavior
    changes.
  - Table data, sorting, pagination, role filtering, and URL behavior remain
    unchanged.

security_requirements:
  - No auth tokens, credentials, routes, API calls, or permission checks
    change.

acceptance_criteria:
  - Table headers render at 36px.
  - Table rows have a 40px minimum height and can grow for wrapped content.
  - Table body text is at least 12px.
  - Sticky desktop headers and horizontal scrolling remain intact.
  - Sortable DataTable headers match the 36px shared header contract.
  - Non-dashboard page titles use the existing text-2xl contract.
  - Non-dashboard page containers use the existing space-y-5 contract.
  - Dashboard files remain untouched.
  - Existing uncommitted dashboard edits remain untouched.
  - No CSS zoom, transform scaling, dependencies, or new tokens are added.

checks_to_run:
  - cd frontend
  - npm test -- --run src/components/ui/table.test.tsx src/components/DataTable.test.tsx
  - npm run typecheck
  - npm run lint
  - npm run build
  - cd ../backend
  - python manage.py check

exact_manual_test_steps:
  1. Start the Django dev server and frontend dev server.
  2. Watch both terminals for errors.
  3. Log in as admin.
  4. Open /products and verify table headers are visibly 36px and rows have
     at least 40px of height.
  5. Verify table body text remains readable at 12px or larger.
  6. Resize to 320px and verify horizontal table scrolling works without
     clipping or breaking the header.
  7. Verify a wrapped table cell expands its row instead of clipping.
  8. Open /stock/history and verify sticky headers remain usable during
     desktop vertical scrolling.
  9. Open /users and verify the title uses the same text-2xl hierarchy as
     other non-dashboard pages.
  10. Open /purchase-orders/<id>/receive and verify the loading state uses the
      same 16px section spacing as other routed pages.
  11. Confirm the dashboard is visually unchanged.

final_report_required:
  - Exact files changed.
  - Exact class/value changes.
  - Confirmation that dashboard files and existing uncommitted work were not
    touched.
  - Exact command output for tests, typecheck, lint, build, and Django check.
  - Manual test results and any remaining issue.
