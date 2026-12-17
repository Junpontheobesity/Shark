# SHARK API exports

## OpenAPI

`openapi.yml` is the exported OpenAPI 3.0 schema for the current Django API.

Regenerate it from the repository root:

```powershell
.\.venv\Scripts\python.exe backend\manage.py spectacular --file docs\api\openapi.yml
Copy-Item docs\api\openapi.yml backend\schema.yml -Force
```

Swagger UI is available from the running backend at `http://127.0.0.1:8000/api/docs/`.

## Postman

Import `postman_collection.json` into Postman.

Set these collection variables locally:

- `baseUrl`: `http://127.0.0.1:8000`
- `accessToken`: empty until Login succeeds
- `refreshToken`: empty until Login succeeds
- `username`: local test username
- `password`: local test password

Run Login first. The collection test script stores the returned access and refresh tokens in collection variables.

Protected requests use:

```text
Authorization: Bearer {{accessToken}}
```

Regenerate the collection from the current OpenAPI export:

```powershell
.\.venv\Scripts\python.exe backend\scripts\export_postman.py
```

The generated collection contains no real passwords, Oracle credentials, JWT secrets, or access tokens.
