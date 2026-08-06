# Phase 7 Authorization Implementation Log

- Locked the common `RequestAuthority`, capability, safe-error, Origin, and
  session-revocation contract serially before parallel writes.
- Ran three disjoint Admin, Board, and Web writer lanes under Orca run
  `run_dd6c81c2b873`.
- Accepted Admin session/service/OBO resolution and protected Team, storage,
  local-tools, invitation, auth, and Team RSC adapters.
- Accepted Board exact-origin CORS, resource-scope authorization, observer
  read-only behavior, storage/diagnostic separation, scoped revisions, and RSC
  guards.
- Accepted Web server-capability projection, protected menu/query suppression,
  observer mutation gating, 401 recovery, bounded RSC states, and compatible
  actor-ID removal.
- Added `e2e/tests/authorization/authorization-matrix.test.ts` as the
  coordinator-owned cross-module decision contract.
- Added a session-bound Chat Gateway handshake, per-event session
  revalidation, server-canonical actors, exact Admin/Board service identity,
  request-local OBO, and bounded failure messages.
- Added durable Reporting Team ownership, session-derived HTTP/RSC/gRPC
  authority, exact service/OBO metadata, observer read-only behavior, and the
  corrected React deployment caller.
- Preserved the first final audit's `REJECT`, corrected wildcard-host Origin
  parsing, documented blank matching service-identity placeholders, and added
  20 direct transport authorization cases.
- Accepted the corrected state through the independent
  `75-final-security-acceptance.md` audit while keeping uncredentialed Dapr and
  Provenance paths fail-closed.

No writer edited another lane's source root, root configuration, E2E, or the
active plan. The coordinator owned every shared artifact and recovery action.
