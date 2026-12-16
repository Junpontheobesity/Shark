# Catalog Role Casing Fix Design

## Intent

Restore admin-only product controls and route guards when the backend returns uppercase role values.

## Goals

- Translate `ADMIN` and `STOREKEEPER` API role values to the frontend's existing lowercase `AuthRole` values.
- Preserve backend authorization and read-only Storekeeper behavior.
- Add a regression test for the `/auth/me/` response.

## Non-goals

- No backend role change.
- No change to product create/edit/deactivate behavior.
- No hard-delete endpoint or UI.

## Approaches

- **Normalize at the frontend auth API boundary (selected):** Convert the role in `getCurrentUser()` before it reaches auth context and UI checks.
- **Change every UI/backend role comparison:** Rejected because it would duplicate normalization across routes and components.
- **Change backend roles to lowercase:** Rejected because existing Oracle data and API contracts use uppercase values.

## Implementation

`getCurrentUser()` will copy the API response and set `role` to lowercase only for the known backend values. Unknown values will be rejected through a typed guard rather than silently treating the user as Storekeeper or Admin.
