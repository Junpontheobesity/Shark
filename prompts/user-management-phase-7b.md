# SHARK Phase 7B: User Management

## Goal

Replace the `/users` placeholder with the approved frontend user-management UI
using the existing admin-only Django REST API.

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
- Frontend implementation plan: `docs/FRONTEND-IMPLEMENTATION-PLAN.md`
- Implementation progress: `docs/IMPLEMENTATION-PROGRESS.md`
- Existing backend user implementation: `backend/apps/accounts/`

## Existing Code Inspected

- `/users` placeholder and route guard
- Admin-only navigation filtering
- Frontend API client, Axios error mapping, and `ApiError`
- TanStack Query hooks
- Zod and React Hook Form patterns
- DataTable, dialog, confirmation, form, badge, and toast components
- Existing user serializers, viewset, service, permissions, and tests

## Decisions and Assumptions

- Use the existing backend API without backend or contract changes.
- Keep uppercase API role values and lowercase frontend auth role values separate.
- Use 20 rows per page and keep `page` in the URL.
- Do not add password reset, delete, or frontend last-admin calculations.
- Backend errors remain authoritative for password rules and account safeguards.

## Files Likely to Change

- `frontend/src/features/users/pages/UsersPage.tsx`
- `frontend/src/features/users/types.ts`
- `frontend/src/features/users/api.ts`
- `frontend/src/features/users/hooks.ts`
- `frontend/src/features/users/schemas.ts`
- `frontend/src/features/users/components/UserDialog.tsx`
- `frontend/src/features/users/components/UserRowActions.tsx`
- Focused tests under `frontend/src/features/users/`
- `docs/IMPLEMENTATION-PROGRESS.md`

## Implementation Requirements

### User List

- Paginated `DataTable`
- Columns for username, full name, email, role, status, and actions
- Loading, empty, error, retry, and no-results behavior
- Server page size 20
- URL-backed page number

### Create

- Username, full name, email, password, confirm password, role, active status
- Password minimum 10 characters
- Common-password validation remains backend-authoritative
- Never send confirmation password
- Prevent duplicate submissions
- Map backend field errors and show generic/backend detail errors

### Edit

- Read-only username
- Editable full name, email, and role
- No existing password fields or password-reset action

### Activate/Deactivate

- Use confirmation dialog
- Deactivation is destructive
- Pending confirmation is disabled
- Show backend errors, especially `details.detail`
- Do not guess last-admin eligibility

## Security

- Preserve `AdminRoute`
- Preserve storekeeper route denial and navigation filtering
- Preserve backend `IsAdmin` enforcement
- No delete endpoint or frontend delete action

## Acceptance Criteria

- Admin can list and page through users
- Admin can create and edit supported fields
- Admin can activate or deactivate another user
- Backend validation and permission errors are visible
- Storekeeper cannot access or navigate to `/users`
- Existing route guards remain unchanged

## Checks

- Focused frontend user tests
- Existing router and navigation tests
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- Backend user and permission tests with `--keepdb`
- `python manage.py check`
- `git diff --check`
