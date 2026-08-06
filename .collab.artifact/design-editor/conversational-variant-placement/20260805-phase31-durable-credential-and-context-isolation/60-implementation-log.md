# Phase 31 Implementation Log

- Added `ModelCredentialStore` with process-memory and encrypted-file adapters.
- Added AES-256-GCM authenticated encryption with per-record random IV, AAD,
  atomic rename, directory mode `0700`, and record mode `0600`.
- Added production fail-closed profile selection and canonical base64 key
  validation.
- Kept `ModelCredentialVault` as the write-only owner-scoped application facade
  and injected the selected store from Admin composition.
- Documented Admin-only durable credential configuration separately from React
  tool settings and Design Editor child configuration.
- Enforced a Design Editor origin distinct from React and an exact-origin
  provisioning endpoint.
- Rechecked the redeemed lease's original browser origin before session
  registration.
- Captured the non-secret cookie selector into tab-local `sessionStorage` and
  removed it from the shareable URL before authenticated bridge calls.
- Added exact launcher-origin checks to the remaining postMessage compatibility
  bridge; wildcard settings messages are no longer emitted or accepted.
- Added CSP `frame-ancestors 'none'`, X-Frame-Options `DENY`, COOP
  `same-origin`, no-referrer, nosniff, Permissions-Policy, and origin-agent
  cluster headers to the Design Editor origin.
- Added a deterministic Playwright smoke for separate-origin opener severing,
  URL scrubbing, tab-local binding retention, and response headers.
