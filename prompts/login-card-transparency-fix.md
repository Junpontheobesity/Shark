# SHARK Login Card Transparency Fix

## Goal

Fix the login card so it appears as a readable semi-transparent glass surface with the animated GIF visibly visible behind it.

The change must not alter the GIF asset, authentication logic, login copy, or unrelated pages.

## Root Cause Investigated

- The live card computed `backgroundColor: oklab(... / 0.85)` and `backdropFilter: blur(24px)`.
- The card has a semi-transparent white surface, but the auth layout also applies a fixed `bg-slate-950/35` overlay across the GIF.
- That dark overlay plus the 85% white card leaves too little of the animated scene visible and produces a grey appearance.

## Implementation Requirements

1. Use an explicit semi-transparent white card at 45% opacity.
2. Apply `backdrop-filter: blur()` to the card.
3. Remove the full-screen solid/dark overlay if it is the cause of the muted grey appearance.
4. Keep the card border soft and text/control surfaces readable.
5. Preserve the existing GIF and reduced-motion behavior.
6. Do not alter login logic or validation.

## Acceptance Criteria

- The card background is visibly translucent.
- The animated GIF remains visible through and around the card.
- The card does not appear as solid grey or solid white.
- Text and form controls remain readable.
- Desktop and mobile screenshots show the GIF through the card.

## Checks

- AuthLayout focused Vitest test
- Login page/auth layout tests
- Frontend typecheck
- Frontend lint
- Frontend build
- Desktop and mobile browser screenshots
