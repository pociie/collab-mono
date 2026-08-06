# Phase 7 Chat Gateway Authorization Implementation

## Outcome

The frozen Chat Gateway-local authorization contract is implemented without
changing Admin, Board, Web, E2E, root configuration, or cross-package public
contracts. The gateway now authenticates an exact-origin Socket.IO handshake
from the `collab_session` Cookie only, re-resolves Admin session authority
before every event, binds actor/team inputs to that authority, and carries
protected Admin/Board reads through an `AsyncLocalStorage` OBO context.

Where current process-global models do not prove principal/team ownership, the
handler intentionally fails closed with `resource.not-found`. This includes
status and inspection replay, cancellation, approval, routing settlement,
coordination, negotiation, session search, and Dapr-backed adjustment
submission. Authentication is not treated as proof of tenant ownership.

## Changed Boundaries

### Files changed

- WebSocket admission/authorization and tests:
  `adapters/inbound/websocket/chat.gateway.ts`, its focused test, the existing
  socket-evidence characterization test, and
  `adapters/inbound/websocket/security/**`.
- Request authority and protected clients:
  `adapters/security/**`, `adapters/outbound/security/**`, the Team settings
  client, and the Workspace document client.
- Runtime composition/configuration: `composition/security/**`, the gateway,
  runtime-adapter, and workspace provider lists, plus `main.ts`.
- Explicit CLI classification: `cli.ts`, `socket-evidence-cli.ts`,
  `paired-evidence-cli.ts`, and `adapters/inbound/cli/cli-obo-authority-policy*`.
- Durable module/report documentation: `README.md` and this file.

### Handshake and lifetime

- `COLLAB_TRUSTED_ORIGINS` is parsed as exact HTTP(S) origins. Development
  defaults to `http://localhost:5173`; production without configuration fails
  startup. Wildcards, paths, credentials, duplicates, and suffix/prefix
  matching are rejected.
- Originless clients have no approved classification in this slice and are
  rejected. This is narrower than allowing an implicit CLI/non-browser bypass.
- Namespace middleware admits a socket only after `/auth/session` returns a
  current, strictly validated authenticated projection. It uses
  `cache: no-store` and forwards only the opaque Cookie server-to-server.
- Duplicate, malformed, short, expired, unavailable, and unauthenticated
  sessions fail closed. Socket.IO `auth`, query, forwarded identity, URL
  values, and payload authority fields are ignored.
- The opaque token is held in a socket-keyed `WeakMap` and in the active
  adapter request context only. It is never emitted, logged, copied into a
  domain object, or returned to browser code.
- Every event performs a fresh `/auth/session` resolution. Revocation or a
  changed principal disconnects the socket before capability invocation.

### Event decisions

| Event                                                                                             | Decision                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `open_session`                                                                                    | Allowed after revalidation; `participantIds` becomes the verified principal and the channel is bound to it in the same in-memory lifetime as the conversation repositories.                                                                                                                                            |
| `publish_message`                                                                                 | Allowed only for a channel bound to the principal; `authorId` is replaced.                                                                                                                                                                                                                                             |
| `receive_instruction`                                                                             | Allowed only for a bound channel; `authorId` is replaced and the returned execution is bound to the principal.                                                                                                                                                                                                         |
| `halt_execution`                                                                                  | Allowed only for a bound execution; `requestedBy` is replaced.                                                                                                                                                                                                                                                         |
| `confirm_plan`                                                                                    | Allowed only for a bound execution; `confirmingUserId` is replaced.                                                                                                                                                                                                                                                    |
| `close_discussion`                                                                                | Allowed only for a bound channel.                                                                                                                                                                                                                                                                                      |
| `parse_workflow_modification`                                                                     | Allowed only for a current non-observer team membership; `userId` is replaced.                                                                                                                                                                                                                                         |
| `send_chat_prompt`                                                                                | Allowed only for a current non-observer team membership; `userId` is replaced and protected reads use the active OBO context. Caller-selected workspace paths, file attachments, global run refs, git refs, and workspace refs fail closed; chat-message and Team-authorized mission-document context remain accepted. |
| `submit_adjustment`                                                                               | Rejected because the current composition publishes to Dapr without an independently proven caller identity/audience.                                                                                                                                                                                                   |
| `request_run_status`, `inspect_runtime`, `cancel_run`                                             | Rejected because run snapshots/records have no principal/team owner.                                                                                                                                                                                                                                                   |
| `resolve_approval`, `resolve_negotiation`, `resolve_coordination`, `submit_coordination_response` | Rejected because the singleton records have no verifiable owner.                                                                                                                                                                                                                                                       |
| `settle_routing_recommendation`, `search_session`                                                 | Rejected because the recommendation/session/workspace projections have no verifiable owner binding.                                                                                                                                                                                                                    |

Unknown, malformed, and cross-team resources converge on
`resource.not-found`; an authenticated observer receives `auth.forbidden` for
write events. Browser-visible messages equal the stable safe code and contain
no upstream body, stack, token, membership list, filesystem path, or provider
credential.

### Request-scoped service authority

- `AsyncLocalStorage` creates one immutable authority context per authorized
  event. The context includes the current opaque session and verified subject;
  concurrent event promises remain isolated.
- Admin settings calls send exactly `x-collab-service-id`,
  `x-collab-service-audience: admin`, `x-collab-service-token`, and
  `x-collab-on-behalf-of-session`, and the local fixed capability is
  `team:read`.
- Board document calls send the same header vocabulary with audience `board`
  and fixed capability `workspace:read`.
- Both clients use `cache: no-store`, re-check that the requested team belongs
  to the active context, and Admin additionally requires the requested user to
  equal the verified principal.
- Calls without an active event context throw only `internal.unavailable`
  before `fetch`. A completed socket event does not leave authority behind.
- `cli.ts`, `socket-evidence-cli.ts`, and `paired-evidence-cli.ts` now exit with
  code `3` and stable `auth.unauthenticated` text unless help was requested.
  They do not instantiate the application or inherit a previous socket.

## Service Configuration Contract

`COLLAB_CHAT_SERVICE_IDENTITIES_JSON` must contain exactly two records:

```json
[
  {
    "serviceId": "chat-gateway-admin",
    "audience": "admin",
    "token": "<32-to-512-byte-secret>",
    "capabilities": ["team:read"]
  },
  {
    "serviceId": "chat-gateway-board",
    "audience": "board",
    "token": "<different-32-to-512-byte-secret>",
    "capabilities": ["workspace:read"]
  }
]
```

The Admin record must exactly match an entry installed in
`COLLAB_ADMIN_SERVICE_IDENTITIES_JSON`; the Board record must exactly match an
entry in `COLLAB_BOARD_SERVICE_IDENTITIES_JSON`. Missing JSON, missing
audience, duplicate ID/token/audience, malformed ID, short/oversized token,
extra capability, or wrong capability prevents gateway startup. No source or
root environment file was edited because this writer does not own those files.

## Focused Adversarial Evidence

- Exact versus missing/wildcard/suffix origin and invalid origin configuration.
- Cookie-only handshake authority despite attacker-controlled Socket.IO auth
  and query values; registration occurs only after session resolution.
- Non-2xx/unavailable/malformed/expired/duplicate session evidence and
  duplicate/malformed Cookie handling.
- Revalidation before allowed and rejected events, including revocation on the
  next event.
- Participant, `authorId`, `requestedBy`, `confirmingUserId`, and `userId`
  replacement; channel/execution ownership; observer/cross-team safe failure.
- Fail-closed global state, caller filesystem context, global run context, and
  synthetic socket-evidence paths.
- Exact Admin/Board headers, least-privilege identity parsing, concurrent OBO
  isolation, target principal/team checks, and direct/CLI fetch prevention.

The first full package test exposed the legacy synthetic socket-evidence test
calling `ChatGateway.handleSendChatPrompt` without a handshake. It was not
given a test-only bypass; the test and real CLI entrypoints were reclassified
to the explicit unauthenticated behavior required by the frozen contract.

## Validation

Final validation commands and results:

- `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`
  — passed.
- `npm --prefix apps/components/generic-sub-domain/chat-gateway run lint` —
  passed.
- `npm --prefix apps/components/generic-sub-domain/chat-gateway run test` —
  passed, 260 files and 680 tests.
- Focused authority/origin/context/outbound test run — passed, 33 tests before
  the CLI-policy and observer regressions were added; the final full suite
  includes both regressions.
- Targeted Prettier check for every changed source/report file — passed.
- Package-wide `format:check` — not a usable gate in this worktree because it
  reports 1,743 pre-existing unformatted files throughout the package. Those
  unrelated files were not rewritten; all files owned by this slice pass the
  targeted check.

Root typecheck/fitness and E2E authorization were not run by this writer: the
task forbids root/E2E ownership and the implementation introduces no public
cross-package contract. The coordinator owns the wider fan-in gates.

## Remaining Risks and Blockers

1. Process-global run, approval, coordination, negotiation, recommendation,
   and session-search records still lack principal/team ownership. Their
   WebSocket functions are unavailable rather than weakly authenticated.
2. Caller-selected workspace roots/files and global run/git context cannot be
   mapped to a membership with the current projection, so those prompt inputs
   are unavailable. A future owner must add a durable team/project-to-workspace
   binding before reopening them.
3. Dapr workflow publication/subscription has no independent service identity
   or audience. `submit_adjustment` remains unavailable; this WebSocket token
   is intentionally not reused for Dapr.
4. Reporting HTTP/gRPC actor fields remain outside this package and are not
   authorized by the socket or its service identities.
5. Deployment configuration must install the new Chat Gateway credential
   records and matching target-service records. Until then startup fails
   closed by design.
6. No originless non-browser client classification exists. Adding one requires
   a separate authenticated transport contract, not a User-Agent, query, or
   arbitrary header heuristic.
