# Collapsed Sidebar Layout Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the collapsed desktop sidebar overflow, viewport height, and logo spacing at an 80px compact width.

**Architecture:** Keep the existing DesktopSidebar and AppLayout components as the two layout responsibilities. DesktopSidebar owns the aside dimensions and collapsed navigation contents; AppLayout owns the workspace margin and persisted collapsed state.

**Tech Stack:** React, TypeScript, Motion, Tailwind CSS, Vitest, Testing Library

**Spec:** `prompts/collapsed-sidebar-layout-fix.md`

## Global Constraints

- Compact sidebar width: 80px.
- Expanded sidebar width: 240px.
- Preserve existing navy colors and lucide icons.
- Preserve routes, role filtering, logout, mobile drawer, tooltips, and persisted state.
- No backend or API changes.

## Review Focus

- An 80px collapsed aside must fill the viewport using fixed top/bottom anchors and pin the account control to the bottom.
- The active compact nav pill must stay within the aside with equal internal padding.
- The SHARK mark must remain fully visible in the compact header.
- The workspace margin must track 80px in compact mode and 240px in expanded mode.
- Storekeeper and mobile behavior must remain unchanged.

---

### Task 1: Add collapsed layout regression assertions

**Files:**
- Modify: `frontend/src/layouts/DesktopSidebar.test.tsx`
- Modify: `frontend/src/layouts/AppLayout.test.tsx`

- [x] **Step 1:** Update the collapsed DesktopSidebar assertion from 64px to 80px.
- [x] **Step 2:** Add assertions for viewport anchors, a stacked padded header, and the contained compact active pill.
- [x] **Step 3:** Update AppLayout assertions from 64px width/margin to 80px width/margin.
- [x] **Step 4:** Run the two focused test files and verify they fail only for the old 64px implementation.

### Task 2: Correct collapsed sidebar layout

**Files:**
- Modify: `frontend/src/layouts/DesktopSidebar.tsx`
- Modify: `frontend/src/layouts/AppLayout.tsx`

- [x] **Step 1:** Set compact sidebar width to 80px and workspace compact margin to 80px.
- [x] **Step 2:** Make the aside fill the viewport through its fixed top/bottom anchors.
- [x] **Step 3:** Stack the compact header and use symmetric nav padding; keep the compact active pill static and contained.
- [x] **Step 4:** Keep the account control at the bottom using the existing flex structure.
- [x] **Step 5:** Run the focused tests and verify they pass.

### Task 3: Run frontend checks

**Files:**
- No new files.

- [x] **Step 1:** Run the focused sidebar and AppLayout tests.
- [x] **Step 2:** Run `npm run typecheck`.
- [x] **Step 3:** Run `npm run lint`.
- [x] **Step 4:** Run `npm run build`.
- [x] **Step 5:** Inspect the final diff and report the exact changes.
