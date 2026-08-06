# Phase 32 Run Context

- Scope: close the production service-auth gap for Design Editor launch lease
  redemption and credential-revision session revocation.
- Owner modules: Tool Runtime contract, Admin inbound/outbound adapters, and
  Design Editor server adapters.
- Paid provider calls: none.
- Source apply: none.
- Stop conditions: authenticate before consuming a one-time grant; bind the
  exact request target into the signature; keep the shared secret out of React,
  URLs, artifacts, and response payloads; preserve loopback-only development.
