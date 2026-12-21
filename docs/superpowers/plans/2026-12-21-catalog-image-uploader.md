# Catalog Image Uploader Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adapt the shared catalog image field with accessible drag-and-drop and preview controls.

**Architecture:** Keep the existing controlled React component contract and object URL lifecycle. Add local drag state and native file-input interaction, then cover behavior with focused Vitest tests before running frontend checks.

**Tech Stack:** React 19, TypeScript, Tailwind CSS, Lucide React, Vitest, React Testing Library.

**Spec:** `prompts/catalog-image-uploader.md`

## Global Constraints
- Reuse SHARK's existing components and semantic theme tokens.
- Preserve the existing API payload contract and 5 MB/JPEG/PNG/WebP validation.
- Add no external image assets or upload dependencies.
- Storekeeper catalog writes remain backend- and route-protected.

## Review Focus
- Drag-and-drop must remain optional, not the only way to choose a file.
- Unsupported types and oversized files must not mutate form state.
- A preview must describe the selected or existing image meaningfully.
- The native file input and icon controls must be keyboard accessible.
- Object URLs must be revoked when previews change or the component unmounts.

---

### Task 1: Add upload behavior tests

**Files:**
- Modify: `frontend/src/components/CatalogImageField.test.tsx`
- Existing implementation: `frontend/src/components/CatalogImageField.tsx`

- [ ] **Step 1: Add test cases for drag-and-drop, file size, replace/remove, and disabled interaction.**

- [ ] **Step 2: Run `npm run test -- --run src/components/CatalogImageField.test.tsx` and confirm the new behavior fails before implementation.**

- [ ] **Step 3: Implement the minimal shared component changes in `CatalogImageField.tsx`.**

- [ ] **Step 4: Run `npm run test -- --run src/components/CatalogImageField.test.tsx` and confirm the focused suite passes.**

- [ ] **Step 5: Run `npm run typecheck` and `npm run lint`, then run `git diff --check`.**

- [ ] **Step 6: Commit the focused catalog uploader change.
