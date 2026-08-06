# Phase 36 Implementation Report

## Runtime diagnostics and circuit

`DevelopmentWebhookHttpClient.diagnostics()` returns the versioned
`collab/development-webhook-diagnostics/v1` projection. It contains only a safe
origin/path, circuit state, bounded counters, last error code, and latency. It
does not contain the HMAC secret, signature, request/response payload, URL query,
or provider credential.

Three consecutive transient logical failures open the default circuit. Calls
fail explicitly with `circuit-open` until the bounded reset interval permits a
half-open probe. A successful probe closes the circuit; a failed probe reopens
it. There is no production/mock/fixture fallback.

## Fixture contract

`collab/development-webhook-fixture/v1` binds an exact service and operation,
safe trace identifiers, allowlisted payload/result fields, recorded time, and a
canonical SHA-256 integrity digest. Unknown fields, credential-shaped fields,
unregistered operations, mismatched targets, and tampering fail closed. Replay
is an explicit utility call only.

## Production isolation

Central governance now runs `GOV-ENV-003`. The check rejects development webhook
enablement, transport selection, endpoint, or secret ownership in production
deploy descriptors, production CI env files, and Vercel configuration. The
existing local-smoke target remains unaffected.
