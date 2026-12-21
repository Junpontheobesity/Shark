# Clean Minimal Sign-in Component — Design

## Intent

Integrate the supplied sign-in component into SHARK's existing `/login` flow while preserving the approved SHARK identity, real authentication, and accessibility behavior.

## Goals and non-goals

- Add a reusable sign-in presentation component under `frontend/src/components/ui`.
- Use it on the existing login route with SHARK's username/password JWT flow.
- Preserve the current animated background, dark card, login copy, validation, password reveal, pending/error states, and navigation.
- Do not add email-based login, social authentication, password recovery, a demo route, backend changes, or new dependencies.

## Approaches considered

1. Replace `/login` with the supplied white design. This matches the sample more closely but discards the Phase 8A-approved SHARK login presentation.
2. Adapt the sample's form structure and icon treatment to the approved SHARK login design. This preserves current product behavior and visual identity while making the component part of the real login flow. **Recommended.**
3. Add an isolated demo component and leave `/login` unchanged. This avoids changing the flow but leaves a fake-auth demo in the product component library without an actual use.

## Constraints and design decisions

- The backend login contract accepts `username` and `password`, not email.
- The component must not show success unless the real login request succeeds.
- Unsupported forgot-password and social-provider controls are omitted.
- Keep the existing `AuthLayout`, GIF, dark translucent surface, SHARK identity, theme tokens, 44px controls, and responsive behavior.
- `frontend/src/components/ui` is the established shadcn UI path; `frontend/src/index.css` is the configured stylesheet. TypeScript, Tailwind, aliases, and `lucide-react` are already configured.
- The current Phase 8B checkpoint is active. This request is a separate login follow-up; do not change checkpoint status until implementation is approved and its review is complete.

## Implementation status

The user authorized implementation on 2026-12-21. Keep the new component presentational and wired to the existing `LoginPage` auth/form state; preserve unrelated worktree changes.
