# Phase 7 Final Security Acceptance

## Decision

**ACCEPT**

FINAL-F-01, FINAL-F-02, and FINAL-F-03 from
`50-final-security-audit.md` are closed in the current shared-worktree state.
The Chat trusted-Origin configuration is fail-closed for wildcard hosts, the
deployment example describes the matched service identities without containing
credentials or a bypass, and the coordinator authorization suite now exercises
current transport adapters and controllers rather than only pure decisions.

No production, configuration, test, active-plan, or earlier report file was
changed by this audit. This file is the only audit output.

## Evidence Reviewed

- `00-shared-evidence.md`, `10-e2e-authorization-matrix.md`, the immutable
  `50-final-security-audit.md`, `60-e2e-transport-correction.md`, and
  `70-final-gate-corrections.md`;
- current Chat exact-Origin policy, security options, WebSocket gateway, OBO
  context and protected-service request code, plus their tests;
- `.env.example` and the Admin, Board, Chat, and Reporting identity parsers;
- both new E2E transport files and the existing pure authorization matrix;
- current Reporting HTTP, RSC, and gRPC authority paths;
- Chat's denied adjustment event, Board's Dapr subscription controller, and
  the actual Provenance Dapr report reader.

## Blocking Finding Closure

### FINAL-F-01 — Closed

`resolveChatGatewayTrustedOrigins` now rejects a configured hostname containing
`*`, `?`, `[`, `]`, `{`, or `}`. It still requires an exact HTTP(S) origin with
no credentials, path, query, or fragment, rejects duplicate normalized values,
and requires explicit configuration in production.

The configuration regression matrix covers bare `*`, `https://*`,
`https://*.example.com`, a path, a trailing slash, and credentials. The CORS
regression also proves that the exact configured origin is allowed while a
suffix lookalike and originless input are denied. The full Chat suite passed at
260 files and 682 tests.

### FINAL-F-02 — Closed

`.env.example` contains blank placeholders for
`COLLAB_ADMIN_SERVICE_IDENTITIES_JSON`,
`COLLAB_BOARD_SERVICE_IDENTITIES_JSON`, and
`COLLAB_CHAT_SERVICE_IDENTITIES_JSON`. Adjacent guidance accurately describes
the Admin/Board record shape, Chat's exact two audience/capability records, and
the requirement that Chat IDs and tokens match the corresponding target
entries.

No token value is present. Blank Chat configuration still fails startup because
the parser requires exactly one `admin`/`team:read` identity and one
`board`/`workspace:read` identity; the example adds no development, loopback,
environment, cookie, or URL-prefix authority fallback.

### FINAL-F-03 — Closed

The authorization directory now has six pure cross-module decision cases plus
20 direct transport cases. The two transport files load the current Admin,
Board, Chat, Reporting, and Provenance implementations and exercise HTTP, RSC,
WebSocket, gRPC, Dapr, and request-local OBO behavior with deterministic fakes.

The cases cover current-session re-resolution and revocation, actor isolation,
observer/member/owner/storage-administrator decisions, exact Origin, exact
service audience/capability/token, verified and out-of-scope OBO subjects,
server-filtered projections, bounded errors, actor-field replacement, and
complete normalized missing-versus-out-of-scope response comparisons. The
focused directory passed at 3 files and 26 tests, and E2E P0/P1 passed at 49
tests with only 17 explicitly opt-in/live tests skipped.

The E2E correction added no production export or compiler/runtime bypass. Chat
still has no public exports map, and there is no correction-state delta in the
Chat/Reporting package manifests or E2E package, TypeScript, or Vitest
configuration. Decorated source is loaded at test runtime through
`import.meta.url`; production package surfaces are not broadened.

## Dapr And Provenance Disposition

- Chat `submit_adjustment` still calls `rejectUnownedEvent` and never reaches
  its Dapr-backed capability. The E2E transport test verifies denial before the
  prompt/Dapr-facing port is invoked.
- Board `/workflow-events` and `/declaration-events` still lack an independent
  authenticated caller/audience envelope. This is the previously recorded
  transport residual, not an accepted authority path; Chat publication remains
  closed, and no Chat service token was extended to these callbacks.
- `createDaprReportTraceReader` still sends only `{ reportId }`. The actual
  Provenance reader therefore reaches Reporting without service identity or
  OBO metadata, and the Reporting resolver returns
  `UNAUTHENTICATED/auth.unauthenticated` before report lookup.

No Dapr or Provenance authority bypass was added. Their unavailable paths
remain fail-closed for Phase 7.

## Independent Validation

Passed on the audited shared-worktree state:

- Chat full tests: 260 files, 682 tests;
- Chat package typecheck and lint;
- focused E2E authorization directory: 3 files, 26 tests;
- E2E package typecheck;
- E2E P0/P1: 49 passed, 17 explicitly opt-in/live skipped;
- root `npm run typecheck`;
- root `npm run fitness` with a task-local Python bytecode cache: governance,
  module-documentation, and plugin-runtime checks passed; Turbo reported no
  package-owned fitness tasks to execute.

## Accepted Residuals

- Chat's process-global run, inspection, cancellation, approval,
  coordination, negotiation, routing-settlement, and search operations remain
  denied until durable principal/Team ownership exists.
- Board Dapr callbacks require a separately authenticated, audience-checked,
  Team-scoped envelope before Chat adjustment publication can reopen.
- Provenance requires an exact Reporting identity and request-local OBO
  contract before report reads can become available.
- Any future durable Reporting stream containing pre-contract records requires
  an explicit Team-ownership migration; the current journal remains in-memory.
- Web's plugin-invalidation helper still constructs the legacy ignored
  `userId` on a `report.rsc` URL without a `reportId`. It cannot select an actor
  or read a report and remains a functional compatibility cleanup.

These residuals preserve denial or concern unavailable functionality; none
reopens FINAL-F-01, FINAL-F-02, or FINAL-F-03. Phase 7 authorization is accepted
for final fan-in.
