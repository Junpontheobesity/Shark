# SHARK Section 1E: Users CRUD

## Goal

Implement the approved Section 1E user management API:

- Admin-only CRUD under `/api/v1/users/`
- Role assignment
- User deactivation without deletion
- Protection against self-deactivation, self-demotion, and removal of the last active admin
- Storekeeper denial on every users endpoint
- A reusable permission-matrix test file for later sections

## Skills and Design Docs Read

- Repository instructions: `AGENTS.md`
- Approved design: `docs/DESIGN.md`
- Relevant design sections:
  - Section 4: users table
  - Section 5: views, services, permissions, endpoint, validation, and error rules
  - Section 8: self-demotion, last-admin protection, permission-matrix testing
- Existing project prompt: `prompts/auth-section-1d.md`
- Superpowers skills: `using-superpowers`, `brainstorming`, `writing-plans`

## Existing Code Inspected

- Custom `User` model and `UserManager` in `backend/apps/accounts/models.py` and `backend/apps/accounts/managers.py`
- Existing authentication serializers, views, and URLs
- Existing `IsActiveUser` and `IsAdmin` permission classes
- Consistent `{code, message, details}` exception handler
- Existing authentication and core permission tests
- Current root URL configuration

## Decisions and Assumptions

- This section adds no database columns or migrations.
- Use a DRF `ModelViewSet` with list, retrieve, create, and partial update only.
- Do not register a destroy action or any delete endpoint. Deactivation is a PATCH changing `is_active` to `false`.
- `GET /api/v1/users/` is list, `GET /api/v1/users/{id}/` is detail.
- `POST /api/v1/users/` creates a user.
- `PATCH /api/v1/users/{id}/` assigns a role or changes `is_active`.
- Admin-only endpoints use `IsAdmin`; storekeepers receive `403`; unauthenticated requests receive `401`.
- Business-rule writes belong in `apps/accounts/services.py`, not in views or models.
- The last-admin check counts only active users whose role is `ADMIN`.
- `400` with code `validation_error` is used for self-deactivation, self-demotion, and last-admin violations.
- No password reset or password assignment on updates; password changes remain `/api/v1/auth/change-password/`.

## Files Likely to Change

- `backend/apps/accounts/serializers.py`
- `backend/apps/accounts/views.py`
- `backend/apps/accounts/urls.py`
- `backend/apps/accounts/services.py` (new)
- `backend/apps/accounts/tests/test_permission_matrix.py` (new)
- `backend/apps/accounts/tests/test_users.py` (new)
- `backend/config/settings/base.py` (pagination only if not already defined)

No model or migration file should change.

## Implementation Requirements

### API Routes

Mount the users router under `/api/v1/`:

| method | path | permission | purpose |
|---|---|---|---|
| GET | `/api/v1/users/` | `IsAdmin` | list active and inactive users |
| POST | `/api/v1/users/` | `IsAdmin` | create a user |
| GET | `/api/v1/users/{id}/` | `IsAdmin` | retrieve a user |
| PATCH | `/api/v1/users/{id}/` | `IsAdmin` | update role or active state |

Do not add `PUT`, `DELETE`, or bulk actions.

### User Response Shape

Never return `password` or password hash:

```json
{
  "id": 1,
  "username": "keeper",
  "full_name": "Warehouse Keeper",
  "email": null,
  "role": "STOREKEEPER",
  "is_active": true
}
```

List responses must use the project's pagination shape. Configure the users view or global REST pagination with page size `20` and max page size `100`.

### Create Serializer

Fields:

- `username`: required, unique, max 150
- `full_name`: required, max 150
- `email`: optional, max 254
- `role`: required, `ADMIN` or `STOREKEEPER`
- `password`: required, write-only
- `is_active`: optional, default `true`

Trim username and full name. Username uniqueness must return `validation_error`.
Password must pass the configured minimum-length 10 and common-password validators.
Create through `User.objects.create_user(...)` so password hashing remains centralized.

### Update Serializer

Allow only:

- `full_name`
- `email`
- `role`
- `is_active`

Do not allow username or password updates. A partial update containing no recognized fields must be rejected by the serializer.

### Service

Create `apps/accounts/services.py` with a function that applies a partial user update inside `transaction.atomic()`.

- Lock the target user and active admin rows in ascending `id` order.
- Reject `is_active=false` when the target is the currently authenticated actor.
- Reject demotion from `ADMIN` to `STOREKEEPER` when the target is the currently authenticated actor.
- Reject deactivation or demotion if the target is the only active admin.
- Save only validated fields.
- Never set `is_active=false` through deletion.

Use DRF `ValidationError` or a custom validation exception with one consistent validation detail for the two self rules and last-admin rule.

### CRUD View

The viewset must:

- Set `permission_classes = (IsAdmin,)` explicitly
- Use a create serializer and an update serializer
- Delegate validated updates to the service
- Delegate create to the create serializer
- Set `serializer_class=UserSerializer` for schema/read responses
- Return `404` for unknown user ids
- Never expose a destroy action

### Security

- Every user route requires authentication.
- Storekeepers receive `403` from `IsAdmin`.
- Unauthenticated requests receive `401`, not `403`.
- Inactive users receive `401`.
- Admin access is required for list, retrieve, create, and update.
- Password hashes and refresh tokens are never exposed.
- `GET` and `PATCH` must not mutate.
- `PATCH` must not allow username changes or password changes.
- Self-protection and last-admin protection are enforced again by the service, not only by serializers or UI.

## Business Rules That Apply

- First admin is created only by the existing management command.
- Products, suppliers, and users are deactivated, never deleted once referenced.
- The stock ledger and sales rules are unchanged.
- Storekeepers may use `auth/change-password/` only for their own password.
- Storekeepers have no user CRUD access.
- No sales or serial implementation in this section.

## Acceptance Criteria

- Admin can list, retrieve, create, partially update, demote another admin, and deactivate another user.
- Storekeeper receives `403` on list, detail, create, and update.
- Unauthenticated requests receive `401` on every users route.
- Inactive authenticated users receive `401`.
- Admin cannot deactivate themselves.
- Admin cannot demote themselves.
- The last active admin cannot be deactivated.
- The last active admin cannot be demoted.
- Last-admin protection still permits demoting or deactivating a target if another active admin exists.
- No delete route or delete behavior exists.
- A deactivated user cannot authenticate or call protected endpoints.
- All errors use `{code, message, details}`.
- A created/updated response never exposes password data.
- A list response is paginated.

## Tests

Add a permission-matrix test file, `backend/apps/accounts/tests/test_permission_matrix.py`, that later sections can extend.

Start the matrix with `/api/v1/users/` endpoints and verify:

- storekeeper `GET list`, `GET detail`, `POST create`, and `PATCH update` return `403`
- unauthenticated `GET list`, `GET detail`, `POST create`, and `PATCH update` return `401`
- active admin can access the users endpoint matrix
- every denial uses the standard error shape

Add focused CRUD tests, `backend/apps/accounts/tests/test_users.py`, for:

- admin creates a user with a hashed password
- admin creates an admin
- admin retrieves and lists users
- admin updates full_name and email
- admin assigns role
- admin deactivates another user
- self-deactivation is rejected
- self-demotion is rejected
- last active admin deactivation is rejected
- last active admin demotion is rejected
- last-admin protection allows a change when two active admins exist
- storekeeper gets `403`
- unauthenticated gets `401`
- unknown user id returns `404`
- no delete endpoint exists

Keep one test for "last remaining admin" and one test for "self-demotion" as named regression cases.

## Checks to Run

After implementation:

1. `python manage.py check`
2. `python manage.py makemigrations --check --dry-run`
3. `python manage.py test`
4. `python -m pytest apps/accounts/tests/test_users.py apps/accounts/tests/test_permission_matrix.py -v`
5. Verify no migration file was created.
6. Verify no secret values were added to tracked files.

## Exact Manual Test Steps

Use an existing active admin access token.

### 1. List users

Postman:

- Method: `GET`
- URL: `http://localhost:8000/api/v1/users/`
- Headers: `Authorization: Bearer <admin access token>`
- Expected: `200`, paginated list, no password fields

### 2. Create a storekeeper

- Method: `POST`
- URL: `http://localhost:8000/api/v1/users/`
- Headers:
  - `Authorization: Bearer <admin access token>`
  - `Content-Type: application/json`
- Body:

```json
{
  "username": "keeper2",
  "full_name": "Second Keeper",
  "email": "keeper2@example.com",
  "password": "Strong-keeper-password-73",
  "role": "STOREKEEPER",
  "is_active": true
}
```

- Expected: `201`, created user fields, no password

### 3. Assign role and deactivate

Assign `ADMIN`:

- Method: `PATCH`
- URL: `http://localhost:8000/api/v1/users/<keeper id>/`
- Headers:
  - `Authorization: Bearer <admin access token>`
  - `Content-Type: application/json`
- Body: `{"role":"ADMIN"}`
- Expected: `200`, role `ADMIN`

Deactivate:

- Method: `PATCH`
- URL: `http://localhost:8000/api/v1/users/<keeper id>/`
- Body: `{"is_active":false}`
- Expected: `200`, `is_active:false`

Try to login as the deactivated user:

- Method: `POST`
- URL: `http://localhost:8000/api/v1/auth/login/`
- Body: `{"username":"keeper2","password":"Strong-keeper-password-73"}`
- Expected: `401`, code `not_authenticated`

### 4. Last-admin and self-protection

Self-demotion:

- `PATCH /api/v1/users/<admin id>/`
- Body: `{"role":"STOREKEEPER"}`
- Expected: `400`, code `validation_error`

Self-deactivation:

- `PATCH /api/v1/users/<admin id>/`
- Body: `{"is_active":false}`
- Expected: `400`, code `validation_error`

Last admin:

- Ensure only one active admin remains
- Attempt to PATCH that admin's role or active state
- Expected: `400`, code `validation_error`

### 5. Storekeeper matrix

Log in as an active storekeeper and call:

- `GET /api/v1/users/`
- `GET /api/v1/users/<id>/`
- `POST /api/v1/users/`
- `PATCH /api/v1/users/<id>/`

Expected for every call: `403`, code `permission_denied`.

The storekeeper should still be able to change their own password:

- `POST /api/v1/auth/change-password/`
- Expected: `200`, code `ok`

### 6. Unauthenticated matrix

Call all four users endpoints with no `Authorization` header.

Expected: `401`, code `not_authenticated`.

### 7. SQL Developer Verification

After creating and updating users, run:

```sql
SELECT id, username, full_name, email, role, is_active
FROM accounts_user
ORDER BY id;
```

Confirm:

- no password is stored as plain text
- the deactivated test user has `is_active = 0`
- active admin count matches the protection tests
