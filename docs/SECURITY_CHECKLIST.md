# SHARK Security Checklist

- [x] Production `DEBUG=False`; there is no environment override.
- [x] `ALLOWED_HOSTS` is explicit in production and rejects empty or wildcard values.
- [x] HTTPS redirect, secure cookies, HSTS, nosniff, frame denial, and referrer policy are configured.
- [x] CORS uses an explicit origin allow-list and never `CORS_ALLOW_ALL_ORIGINS=True`.
- [x] Django secret key and Oracle credentials come from environment variables only.
- [x] `.env` is gitignored; `.env.example` contains variable names with no real values.
- [x] No `.env` file is tracked in Git.
- [x] Login success, failure, and throttling log safe events without passwords or tokens.
- [x] Permission denials log user, role, method, and path without authorization headers or tokens.
- [x] Stock errors log operation codes and safe identifiers without passwords or tokens.
- [ ] A production proxy is configured to terminate HTTPS and forward the trusted SSL header, if needed.
- [ ] Oracle Data Pump/nightly backup and restore procedure is operated in the deployment environment.
