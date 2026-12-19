---
goal: Improve the shared QueryState and FormField components for consistent SHARK visual states and accessible field relationships.
skills_and_design_docs_read:
  - AGENTS.md
  - docs/DESIGN.md
  - UI/UX Pro Max loading, empty, error, form label, and validation guidance
  - Phase 3.2 approved audit
existing_code_inspected:
  - frontend/src/components/QueryState.tsx
  - frontend/src/components/QueryState.test.tsx
  - frontend/src/components/FormField.tsx
  - frontend/src/components/FormField.test.tsx
  - frontend/src/index.css
  - frontend/src/components/ui/input.tsx
  - frontend/src/components/ui/select.tsx
  - frontend/src/components/ui/textarea.tsx
implementation_requirements:
  - Preserve existing QueryState and FormField public APIs except for the optional required field property.
  - Use semantic SHARK tokens for surfaces, borders, text, and destructive states.
  - Preserve loading status and aria-busy behavior, error alert behavior, and retry callbacks.
  - Keep empty-state text and optional actions.
  - Associate field description and error text with input, number, select, and textarea controls.
  - Add optional required indicator and semantics to Field wrappers.
  - Do not change React Hook Form names, Zod validation, mutation submission, or API behavior.
  - Do not modify DataTable or FilterBar.
files_likely_to_change:
  - frontend/src/components/QueryState.tsx
  - frontend/src/components/QueryState.test.tsx
  - frontend/src/components/FormField.tsx
  - frontend/src/components/FormField.test.tsx
checks_to_run:
  - cd frontend && npm test -- --run src/components/QueryState.test.tsx src/components/FormField.test.tsx
  - cd frontend && npm test -- --run src/components
  - cd frontend && npm run typecheck
  - cd frontend && npm run lint
  - cd frontend && npm run build
