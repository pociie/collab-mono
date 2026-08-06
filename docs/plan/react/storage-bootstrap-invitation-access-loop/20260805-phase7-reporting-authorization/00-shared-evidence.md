# Phase 7 Reporting Authorization Shared Evidence

## Slice

- Phase: 7 authorization follow-up
- Owner: Root Coordinator
- Execution mode: `orca_orchestration`
- Purpose: close Reporting HTTP, RSC, and gRPC caller-controlled actor and
  cross-team resource access identified as `F-08`
- Writer scope: `apps/components/generic-sub-domain/reporting/**`
- Auditor scope: read-only repository inspection plus `30-security-audit.md`
- Coordinator scope: this frozen contract, Web caller integration, shared E2E,
  active roadmap, fan-in, and root validation

The contract below is coordinator-owned and frozen before parallel work. The
writer may change Reporting-local domain/application language, adapters,
composition, proto/client surfaces, tests, README, and `20-implementation.md`.
It must stop before changing Web, Admin, Provenance, infrastructure profiles,
root configuration, shared E2E, or this contract. The auditor must not edit
production or writer-owned files.

## Current Evidence

1. `POST /report/deploy` accepts `userId` and converts it directly into a user
   actor. It has no session, membership, or trusted-origin check.
2. `GET /report/:reportId` returns an arbitrary report by opaque ID without
   authentication or team filtering.
3. every gRPC mutation accepts an `actor` object, and `RecordFeedback` also
   accepts `authorId`; the adapter treats both as authoritative.
4. `ReadReport` accepts only an opaque report ID. gRPC metadata is not checked.
5. the report aggregate does not carry `teamId`, so an adapter cannot prove
   tenant ownership from the restored record.
6. `/report.rsc` trusts query `teamId` and `reportId`, then calls the unprotected
   gRPC read through a process-global client.
7. Reporting enables wildcard HTTP CORS. The React Vite proxy forwards
   `/report-api` to port 3004.
8. the Provenance Dapr reader invokes `ReadReport` without an authenticated
   service/OBO contract. Dapr routing alone is not caller identity.
9. Reporting persistence is currently in-memory, but authorization ownership
   still belongs in the report domain/event stream rather than a separate
   process-local access map.

## Frozen Resource And Actor Contract

### Report tenancy

- `teamId` becomes required report domain language at initialization and is
  persisted by the initialization event so replay restores the same owner.
- A report is a team resource. A current member or owner may read and mutate it;
  an observer may read but may not mutate it.
- Initialization requires a `teamId` for which the verified subject has a
  current membership. Subsequent commands authorize against the restored
  report's `teamId`, not a caller-selected team value.
- Missing, unknown, and cross-team report targets converge on the same safe
  `resource.not-found` result after authentication. No report title, revision,
  team ID, membership list, or existence distinction may leak.
- A public contract or fixture that initializes a report must now supply its
  owning `teamId`. The writer updates Reporting-owned callers and fixtures;
  the coordinator owns external caller fan-in.

### Browser HTTP

- Read only `collab_session` from the Cookie header. Ignore no alternate user,
  actor, session, role, capability, or team claim from body, query, forwarded
  headers, or URL shape.
- Resolve the opaque session through Admin `GET /auth/session` using
  `cache: no-store`. Invalid, expired, malformed, or unavailable authority
  fails closed.
- `POST /report/deploy` requires `teamId`; it rejects or ignores legacy
  actor-like `userId` and derives the command actor from the verified
  `principalId`. The coordinator removes `userId` from the React request.
- `GET /report/:reportId` derives access from the current session and the
  restored report team. The health endpoint is the only public HTTP route.
- Every state-changing browser request requires an exact origin from
  `COLLAB_TRUSTED_ORIGINS`. Wildcards, suffixes, originless browser mutation,
  loopback assumptions, and URL-prefix bypasses are forbidden.
- CORS uses the same exact allowlist with credentials; `app.enableCors()` with
  wildcard defaults is forbidden.

### gRPC service/OBO

- Every existing gRPC method, including `ReadReport`, requires exact Reporting
  service identity plus a current opaque OBO normal session in gRPC metadata.
  There is no service-only or anonymous compatibility mode in this slice.
- Metadata names are `x-collab-service-id`,
  `x-collab-service-audience: reporting`, `x-collab-service-token`, and
  `x-collab-on-behalf-of-session`.
- Identities come only from bounded server configuration. Required capabilities
  are `report:read` or `report:write`; write does not arise from a request
  field. Missing, duplicate, malformed, short, ambiguous, multi-valued, or
  wrong-audience credentials fail closed.
- The OBO session is resolved through Admin for every RPC. The verified
  principal and membership projection replace request `actor`; verified
  principal also replaces `authorId` for feedback.
- The gRPC client surface must attach exact service metadata and a per-call OBO
  session without retaining one user's session in process-global mutable state.
- Uncredentialed Dapr/Provenance calls remain denied. Updating the Provenance
  caller or treating a Dapr app ID as identity is outside this slice.

### RSC

- `/report.rsc` reads only the HttpOnly `collab_session` cookie from the incoming
  `Request`; query `teamId` and `reportId` are resource selectors, never proof.
- It uses a configured Reporting client identity and the request-local OBO
  session. The client and server both authorize the restored report team.
- It returns stable safe 401/403/404/503 responses and never renders an
  unauthorized report or reflects an upstream body, token, path, or stack.
- Missing RSC service configuration fails startup or construction closed; it
  must not fall back to an anonymous gRPC read.

### Configuration and safe failures

- Trusted origins, the exact Admin HTTP origin, and Reporting service
  identities are parsed from bounded server-side configuration. Invalid
  configuration fails startup before either listener accepts traffic.
- HTTP failures use stable safe DTO codes and correlation IDs. gRPC failures use
  stable status/code details only. Raw Admin, repository, JSON, provider,
  filesystem, token, or stack text is never client-visible.
- The opaque session and service token stay in transport/composition adapters;
  they may not enter report domain objects, events, returned records, logs, or
  browser JavaScript.

## Parallel Wave

After this lock, two tasks may run concurrently in the current shared worktree:

| Task | Writes | Deliverable | Stop condition |
| --- | --- | --- | --- |
| Reporting writer | Reporting module and `20-implementation.md` | team-owned aggregate, HTTP/RSC/gRPC authority, request-derived actors, exact origin/service/OBO policy, adversarial tests, explicit residual list | authority requires an Admin change, external caller edit, broad bypass, non-durable ownership side map, or service-only tenant access |
| Independent security auditor | `30-security-audit.md` only | route/RPC inventory, actor and ownership audit, config/error review, adversarial recommendations, accept/reject decision | any production edit or duplicate writer ownership |

The auditor may reject passing code. The coordinator integrates the React
caller only after the writer's public contract materializes, then performs full
fan-in. Writer and auditor must not create nested workers.

## Validation Ladder

1. focused domain replay, HTTP session/origin, gRPC metadata/OBO, actor
   canonicalization, RSC, cross-team, observer, and redaction tests;
2. `npm --prefix apps/components/generic-sub-domain/reporting run typecheck`;
3. Reporting package lint and full tests;
4. coordinator-owned React caller typecheck and authorization E2E matrix;
5. root `npm run typecheck` and `npm run fitness` after public-contract fan-in.

## Rollback / Stop

Stop and return a model decision rather than weakening the boundary when:

- report team ownership cannot survive event replay;
- any browser or gRPC actor field remains authoritative;
- a report can be read or mutated using an opaque ID without current team
  membership;
- a service can cross teams without a current OBO subject;
- Dapr, loopback, Origin, route prefix, or development mode is proposed as
  authentication;
- configuration failure would silently reopen an anonymous route.
