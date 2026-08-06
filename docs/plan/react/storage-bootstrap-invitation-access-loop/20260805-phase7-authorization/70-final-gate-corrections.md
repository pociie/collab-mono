# Phase 7 Final Gate Corrections

## Outcome

The three blocking findings in `50-final-security-audit.md` are corrected and
ready for independent re-audit. This report records coordinator-owned changes
for FINAL-F-01 and FINAL-F-02 and accepts the separately written transport
matrix evidence in `60-e2e-transport-correction.md` for FINAL-F-03.

## FINAL-F-01 — Chat Trusted Origin

`resolveChatGatewayTrustedOrigins` now rejects trusted-Origin hostnames that
contain `*`, `?`, `[`, `]`, `{`, or `}` before a Socket.IO listener can start.
The configuration regression matrix includes both `https://*` and
`https://*.example.com`, in addition to the existing bare wildcard, path,
credential, exact-Origin, suffix-lookalike, and originless cases.

Validation on the corrected source:

- focused Chat authority checks: 3 files, 26 tests passed;
- Chat full package tests: 260 files, 682 tests passed;
- Chat package typecheck and lint: passed;
- targeted Prettier check: passed.

## FINAL-F-02 — Deployment Identity Example

`.env.example` now contains blank placeholders for:

- `COLLAB_ADMIN_SERVICE_IDENTITIES_JSON`;
- `COLLAB_BOARD_SERVICE_IDENTITIES_JSON`;
- `COLLAB_CHAT_SERVICE_IDENTITIES_JSON`.

The adjacent guidance states the Admin/Board record shape, Chat's exact two
audience/capability records, and the requirement that Chat IDs and tokens match
the corresponding target service entries. It contains no credential value and
does not add a development or loopback bypass. Reporting placeholders remain
documented in the same fail-closed section.

## FINAL-F-03 — Direct Transport Matrix

The coordinator accepted the worker-owned correction report and its two new
E2E files. The final authorization directory contains 26 tests: the original
six pure decision cases plus 20 direct HTTP, RSC, WebSocket, gRPC, Dapr, and
Provenance transport cases. The tests call current controllers and adapters
with deterministic fakes, compare complete safe response shapes, and keep the
uncredentialed Dapr/Provenance paths denied.

## Coordinator Validation

Passed on the combined final correction state:

- `npm --prefix e2e run typecheck`;
- `npm --prefix e2e run test:p0p1` — 49 passed, 17 explicitly opt-in/live
  tests skipped;
- root `npm run typecheck`;
- root `npm run fitness` with a task-local Python bytecode cache;
- targeted Prettier and `git diff --check`.

The Chat full suite and the combined root/E2E gates were run after the Origin
and environment corrections. No live external storage, Dapr callback, or
Provenance report-read capability is claimed.

## Re-Audit Boundary

The prior `REJECT` report remains immutable historical evidence. A different
worker must now re-read the current sources and issue a new final decision.
Phase 8 remains blocked until that decision is `ACCEPT`.
