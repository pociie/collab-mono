# Phase 7 Chat Gateway Authorization Shared Evidence

## Slice

- Phase: 7 authorization follow-up
- Owner: Root Coordinator
- Execution mode: `orca_orchestration`
- Purpose: close the authenticated WebSocket and Team/Board OBO caller gap
  found by the Phase 7 fan-in
- Worktree: current shared integration worktree
- Writer scope: `apps/components/generic-sub-domain/chat-gateway/**`
- Auditor scope: read-only source inspection plus this packet's dedicated audit
  report
- Coordinator scope: contract, orchestration, integration tests, validation,
  fan-in, and the active roadmap

The contract is coordinator-owned and frozen before parallel work begins. The
writer may add Chat Gateway-local domain/application language, adapters,
composition, tests, and documentation. It must stop rather than change Admin,
Board, Web, root configuration, public cross-package contracts, or E2E files.
The auditor must not edit production source.

## Current Evidence

1. `ChatGateway` accepts every socket, registers it immediately, trusts actor
   fields supplied in event bodies, and uses wildcard WebSocket CORS.
2. `main.ts` enables wildcard HTTP CORS.
3. the browser opens `/chat` through Socket.IO and sends `userId` only after
   connection; the authoritative `collab_session` cookie is HttpOnly.
4. `fetchTeamModelSettings` calls protected Admin routes without service or OBO
   headers.
5. `WorkspaceDocumentClient` calls a protected Board route without service or
   OBO headers.
6. Admin and Board accept only exact server-configured service identity,
   audience, capability, and a current opaque OBO normal session.
7. runtime status snapshots are process-global and do not currently carry a
   team/principal owner. Authentication alone cannot prove their tenant-safe
   replay.

## Frozen Boundary Contract

### Socket handshake and lifetime

- Allow only exact origins from `COLLAB_TRUSTED_ORIGINS`; development defaults
  to `http://localhost:5173`. Missing Origin is allowed only for explicitly
  classified non-browser clients, not as a browser bypass. Wildcard and suffix
  matching are forbidden.
- Read only `collab_session` from `client.handshake.headers.cookie`; never read
  a session token, user identity, role, capability, or team membership from
  Socket.IO `auth`, query parameters, event bodies, forwarded headers, or URL
  shape.
- Resolve `/auth/session` server-to-server with `cache: no-store`. Register the
  socket only after an authenticated projection is returned. Invalid,
  expired, malformed, or unavailable authority fails closed and disconnects.
- Keep the opaque token server-side on socket-local state. Never emit it, log
  it, put it in a domain object, or return it to browser JavaScript.
- Re-resolve the current session before every inbound event. A revoked session
  must stop being useful without waiting for reconnect.

### Actor and team binding

- Server-authoritative `principalId` replaces caller-provided `userId`,
  `authorId`, and `responderId` before application capability invocation.
- `open_session.participantIds` may not establish another human actor; for the
  current browser contract it is canonicalized to the verified principal.
- Requests carrying a `teamId` are accepted only when the current projection
  has that membership. Unknown and cross-team targets converge on the same
  safe not-found decision.
- Requests without enough ownership metadata may be authenticated but are not
  automatically tenant-safe. In particular, global run-status replay,
  runtime inspection, cancellation, approval, coordination, negotiation, and
  session-search access must either prove socket/principal/team ownership or
  fail closed. The writer must not claim Phase 7 completion by merely placing
  an authentication check in front of a process-global read model.

### Request-scoped outbound authority

- The verified opaque session is carried only in a Chat Gateway adapter/runtime
  request context that spans the authorized event's async work. Domain code
  and browser payloads must not receive it.
- Admin calls use exact headers
  `x-collab-service-id`, `x-collab-service-audience: admin`,
  `x-collab-service-token`, and
  `x-collab-on-behalf-of-session`.
- Board calls use the same vocabulary with audience `board`.
- Identities are parsed from bounded server-side configuration. The required
  capabilities are `team:read` for Admin settings and `workspace:read` for
  Board document reads. Missing, duplicate, malformed, short, or ambiguous
  identities fail closed; no shared browser cookie, Origin, loopback, Dapr, or
  path-prefix bypass is allowed.
- The outbound client must not make an authenticated protected call when there
  is no active verified request context. Existing CLI/runtime entrypoints that
  do not have OBO authority must receive an explicit classified behavior; they
  may not silently inherit the last socket's identity.

### Safe failures

- Browser-visible failures expose stable safe codes and bounded messages only;
  no token, provider credential, membership list, filesystem path, upstream
  body, or stack trace is returned.
- Authentication failure is distinct from non-enumerating out-of-scope
  resource failure, while both remain stable across handlers.

## Parallel Wave

After this lock, two independent tasks may run concurrently:

| Task | Writes | Deliverable | Stop condition |
| --- | --- | --- | --- |
| Chat Gateway writer | Chat Gateway module plus `20-implementation.md` | session resolver, request scope, exact service/OBO calls, origin policy, focused tests, explicit residual list | required change escapes the module, actor/team ownership cannot be proven without a public model change, or existing CLI behavior would become an implicit bypass |
| Independent security auditor | `30-security-audit.md` only | event-by-event trust inventory, service/OBO configuration audit, global state/Dapr/report classification, adversarial test recommendations | any production edit or duplicate writer ownership |

The coordinator performs fan-in only after both tasks settle. Auditor findings
can reject an otherwise passing implementation. Dapr and report-service routes
are not covered by a WebSocket service token unless their own caller identity
and audience are explicitly proven.

## Validation Ladder

1. focused Chat Gateway authority, origin, request-context, and outbound-client
   tests;
2. `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`;
3. package lint and test;
4. coordinator E2E authorization matrix;
5. root `npm run typecheck` and `npm run fitness` when the accepted change
   crosses module boundaries.

## Rollback / Stop

Stop and report instead of weakening the boundary when any of these occurs:

- service identity must be accepted without exact server configuration;
- a browser-provided actor or session value remains authoritative;
- OBO context can leak between concurrent sockets or non-socket entrypoints;
- a process-global replay or mutation cannot be scoped to its creator/team;
- Admin or Board must add an internal bypass to make Chat Gateway pass.
