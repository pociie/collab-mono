# Phase 7 Chat Gateway Authorization — Independent Security Audit

## Audit State

- Auditor scope: read-only inspection of production/test/config sources; this
  report is the only file owned by the auditor.
- Frozen authority: `00-shared-evidence.md` plus the preceding Phase 7 fan-in.
- Initial observation: the writer report `20-implementation.md` was not present
  when this audit began. The checklist below is therefore the acceptance
  baseline; the final decision will be refreshed from the latest writer files.
- Latest refresh: the complete writer report `20-implementation.md`, formatted
  source, focused tests, README, and CLI classification were re-read after the
  writer's final shared-worktree update. Claims were checked against source;
  the safe-error claim is not accepted for the prompt failure path.
- Decision: **REJECT Phase 7 fan-in**. The socket/session/OBO hardening is useful
  partial work, but prompt failure replies can still expose raw upstream error
  text and Reporting remains an explicit unauthenticated residual outside the
  writer scope. The writer's final denial of `submit_adjustment` correctly
  prevents the socket from crossing the unresolved Dapr boundary.

## Frozen Acceptance Checklist

| Boundary                 | Acceptance requirement                                                                                                                          | Final status                                                                                 |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Handshake origin         | Exact `COLLAB_TRUSTED_ORIGINS`; dev default only; missing Origin restricted to explicitly classified non-browser clients                        | Pass: exact origins; originless is conservatively rejected                                   |
| Handshake credential     | Read only `collab_session` from the Cookie header; reject Socket.IO auth/query/forwarded identity                                               | Pass                                                                                         |
| Socket admission         | Resolve `/auth/session` with `cache: no-store`; register only after authenticated projection; fail closed on all authority errors               | Pass                                                                                         |
| Session lifetime         | Keep opaque token socket-local and server-only; re-resolve before every inbound event; revocation takes effect without reconnect                | Pass                                                                                         |
| Actor binding            | Replace `userId`, `authorId`, and `responderId` with verified `principalId`; canonicalize browser `participantIds` to that principal            | Pass for allowed handlers                                                                    |
| Team binding             | Every `teamId` must be a current membership; unknown and cross-team targets converge on safe not-found                                          | Pass; observer writes are forbidden                                                          |
| Run/approval ownership   | Replay, inspection, cancellation, approval, coordination, negotiation, and search must prove principal/team ownership or fail closed            | Pass by explicit fail-closed denial                                                          |
| OBO isolation            | Opaque session lives only in request-scoped adapter context; concurrent sockets and non-socket entrypoints cannot inherit one another's context | Pass                                                                                         |
| Admin call               | Exact service identity, `admin` audience, `team:read`, and current OBO session headers                                                          | Pass                                                                                         |
| Board call               | Exact service identity, `board` audience, `workspace:read`, and current OBO session headers                                                     | Pass                                                                                         |
| Config                   | Missing/duplicate/malformed/short/ambiguous service identities fail closed; no browser, Origin, loopback, Dapr, or prefix bypass                | Pass for service/OBO calls                                                                   |
| CLI                      | Every entrypoint without browser OBO has explicit classified behavior and cannot inherit the last socket identity                               | Pass: exit 3 / `auth.unauthenticated`                                                        |
| Safe failures            | Stable bounded codes/messages; no secrets, membership, path, upstream body, or stack; auth distinct from non-enumerating scope denial           | **Fail: raw prompt error text remains browser-visible**                                      |
| Process-global snapshots | Tenant-safe owner metadata and filtering exist, or access fails closed                                                                          | Pass by explicit fail-closed denial                                                          |
| Dapr boundary            | Explicit caller identity/audience proof exists independently of WebSocket service authority, or route remains rejected/residual                 | Pass for this packet: `submit_adjustment` is explicitly rejected; transport remains residual |
| Report-service boundary  | Actor identity is session-derived under an explicit compatibility contract, or route remains rejected/residual                                  | **Fail/residual: HTTP and gRPC still trust caller actor fields**                             |

## Event-by-Event Trust Inventory

The baseline gateway exposes the following 18 inbound events. "Target" names
the state that must be owned by the verified socket subject; an opaque ID is
not ownership evidence by itself.

| Event                           | Caller-controlled authority/target in the frozen baseline             | Required authorization decision                                                                                                                               |
| ------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `open_session`                  | `participantIds`; caller-selected channel `id`                        | Canonicalize participants to `principalId`; bind the new channel to that principal (and team when available)                                                  |
| `publish_message`               | `authorId`, `channelId`, optional anchor/thread                       | Replace `authorId`; require ownership of the channel/thread                                                                                                   |
| `receive_instruction`           | `authorId`, `channelId`, execution/exchange/child-channel IDs         | Replace `authorId`; require ownership of the channel and all referenced continuation state                                                                    |
| `halt_execution`                | `requestedBy`, `executionId`                                          | Replace `requestedBy`; require ownership of execution/run                                                                                                     |
| `confirm_plan`                  | `confirmingUserId`, `executionId`                                     | Replace `confirmingUserId`; require ownership of execution and its author relationship                                                                        |
| `submit_adjustment`             | `responderId`, execution/adjustment IDs                               | Replace `responderId`; require ownership of execution and adjustment                                                                                          |
| `close_discussion`              | channel and anchor target, no actor field                             | Require ownership of channel/thread; authentication alone is insufficient                                                                                     |
| `request_run_status`            | no selector; replays the global snapshot                              | Filter by socket principal/team ownership or fail closed                                                                                                      |
| `settle_routing_recommendation` | recommendation ID/status                                              | Require ownership of the recommendation and its run or fail closed                                                                                            |
| `inspect_runtime`               | no selector; replays the global runtime projection                    | Filter by socket principal/team ownership or fail closed                                                                                                      |
| `search_session`                | query ID, query, arbitrary `workspacePath`                            | Prove the workspace belongs to a current membership or fail closed; never trust the path                                                                      |
| `resolve_approval`              | approval ID and decision                                              | Require owner/team/run binding before mutation                                                                                                                |
| `resolve_negotiation`           | negotiation session ID and decision                                   | Require owner/team/run binding before mutation                                                                                                                |
| `resolve_coordination`          | coordination/session ID and decision                                  | Require owner/team/run binding before mutation                                                                                                                |
| `submit_coordination_response`  | `responderId`, session ID, arbitrary response                         | Replace `responderId`; require owner/team/run binding                                                                                                         |
| `cancel_run`                    | run ID                                                                | Require owner/team binding before cancellation                                                                                                                |
| `parse_workflow_modification`   | `teamId`, `userId`, text/context                                      | Replace `userId`; require current membership in `teamId`; Admin lookup must use the current event's OBO context                                               |
| `send_chat_prompt`              | `teamId`, `userId`, attachments/context and arbitrary `workspacePath` | Replace `userId`; require current membership in `teamId`; bind every created run/approval/coordination artifact to that subject/team; constrain the workspace |

Baseline result before the writer: every row is reachable without a verified
session and no row performs an ownership check. Multiple handlers directly
accept identity-bearing fields; the remaining opaque IDs reference
process-global repositories with no principal/team owner. The final refresh
must therefore show either a complete owner chain or an intentional stable
rejection for every row.

### Latest implementation disposition

| Event                           | Latest ownership behavior                                                                                                              | Result                          |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `open_session`                  | Re-resolves session, canonicalizes participants, and records channel → principal ownership                                             | Accept                          |
| `publish_message`               | Requires channel owner and replaces `authorId`                                                                                         | Accept                          |
| `receive_instruction`           | Requires channel owner, replaces `authorId`, and records execution → principal ownership                                               | Accept                          |
| `halt_execution`                | Requires execution owner and replaces `requestedBy`                                                                                    | Accept                          |
| `confirm_plan`                  | Requires execution owner and replaces `confirmingUserId`                                                                               | Accept                          |
| `submit_adjustment`             | Re-resolves session, then returns `resource.not-found` before the Dapr-backed capability                                               | Accept (explicit denial)        |
| `close_discussion`              | Requires channel owner                                                                                                                 | Accept                          |
| `request_run_status`            | Re-resolves session, then returns `resource.not-found` without touching the global projection                                          | Accept (explicit denial)        |
| `settle_routing_recommendation` | Same explicit denial                                                                                                                   | Accept (explicit denial)        |
| `inspect_runtime`               | Same explicit denial                                                                                                                   | Accept (explicit denial)        |
| `search_session`                | Same explicit denial; caller path is not used                                                                                          | Accept (explicit denial)        |
| `resolve_approval`              | Same explicit denial                                                                                                                   | Accept (explicit denial)        |
| `resolve_negotiation`           | Same explicit denial                                                                                                                   | Accept (explicit denial)        |
| `resolve_coordination`          | Same explicit denial                                                                                                                   | Accept (explicit denial)        |
| `submit_coordination_response`  | Same explicit denial; caller `responderId` is never consumed                                                                           | Accept (explicit denial)        |
| `cancel_run`                    | Same explicit denial                                                                                                                   | Accept (explicit denial)        |
| `parse_workflow_modification`   | Requires writable team membership and replaces `userId`; Admin read uses the event's OBO context                                       | Accept                          |
| `send_chat_prompt`              | Requires writable membership, replaces `userId`, rejects caller filesystem/attachment/global-run context, and scopes Admin/Board reads | **Reject until F-07 is closed** |

## Outbound and Runtime Boundary Audit

### Frozen baseline observations

- `ChatSocketEmitterService`, `RunStoreService`, `ApprovalRegistryService`, and
  `NegotiationRegistryService` are module-singleton in-memory maps. Run status
  and inspection aggregate all entries; none stores a principal/team owner.
- `fetchTeamModelSettings` calls Admin agent and personal settings endpoints
  without any service/OBO header. `WorkspaceDocumentClient` likewise calls
  Board dashboard overview without service/OBO headers. Admin requires exact
  `admin`/`team:read` plus OBO, and Board requires exact
  `board`/`workspace:read` plus OBO for these resources.
- The CLI calls `SUBMIT_PROMPT` directly. Socket/paired-evidence CLIs call
  `ChatGateway.handleSendChatPrompt` with synthetic clients that have no
  handshake cookie. Their behavior must be explicitly classified and cannot
  obtain authority from a previous socket's ambient state.
- Conversation composition instantiates a Dapr client and publishes
  `workflow-events` fire-and-forget. Neither the publication adapter nor
  Board's `/workflow-events` subscriber proves caller identity or audience;
  WebSocket authentication does not authorize that transport boundary.
- Reporting HTTP and gRPC inbound adapters trust body/request `userId`,
  `actor`, and `authorId`; HTTP uses wildcard CORS and reads reports by opaque
  ID. This is outside the Chat Gateway writer scope and remains outside the
  accepted session-derived compatibility contract.

### Latest implementation observations

- Socket.IO namespace middleware now verifies exact Origin and the single
  bounded `collab_session` Cookie through Admin before registration. Every
  handler goes back to Admin and disconnects on revocation, expiry, authority
  unavailability, or a changed principal.
- The opaque token is held in a socket-keyed `WeakMap` and then copied into a
  frozen AsyncLocalStorage request context for only the authorized async call
  chain. Tests demonstrate different concurrent sessions and no later/direct
  caller inheritance.
- Protected Admin/Board fetches build exactly the four frozen headers, use
  `cache: no-store`, check principal/team against the active context, and do
  not start transport when that context is absent or mismatched.
- Configuration requires exactly one unique least-privilege identity for each
  audience. Missing production origins, wildcard/lookalike origins, duplicate
  service IDs/tokens, short tokens, wrong audiences/capabilities, and unsafe
  service origins fail closed.
- All three production CLI entrypoints keep help available but otherwise stop
  before Nest/application composition with stable exit code 3 and
  `auth.unauthenticated`; synthetic socket evidence is likewise denied.
- Global run/approval/negotiation stores remain unowned, but every inbound
  replay or mutation that would reach them is now rejected. This is an
  acceptable security stop, not feature completion.
- The final writer refresh rejects `submit_adjustment` before the injected core
  capability, so a browser socket can no longer reach Dapr. The underlying
  publisher/envelope and Board `/workflow-events` callback still lack team,
  caller identity, and audience verification; they remain a separate residual
  and must not be reopened under this WebSocket authority.
- Prompt execution still converts arbitrary caught errors with
  `friendlyAIErrorMessage`, whose default is the stripped raw `Error.message`,
  and emits it as `chat_reply_error`. The existing domain and failure-response
  tests explicitly preserve an arbitrary `boom` message, confirming that a
  provider body, filesystem path, or token-shaped substring can follow the
  failure-response/publisher chain to browser JavaScript. This violates the
  frozen bounded safe-error contract even though the new auth errors and
  malformed Admin responses themselves are normalized. The gateway regression
  covers only a rejected `SubmitPrompt.send` promise; the real prompt workflow
  catches provider/runtime failures internally, emits the raw reply, and
  resolves before the gateway catch can sanitize it.

### Adversarial acceptance tests

1. Reject wildcard, prefix/suffix-lookalike, path-bearing, multi-valued, and
   unconfigured browser origins; test the originless-client classification
   separately from browser admission.
2. Prove that Socket.IO `auth`, query, forwarded headers, URL values, duplicate
   cookies, and every payload actor cannot override the sole
   `collab_session` Cookie authority.
3. Cover malformed/expired/revoked sessions, non-2xx and malformed
   `/auth/session` responses, timeout/unavailable Admin, `cache: no-store`,
   registration-after-authentication, and re-resolution before each of all 18
   inbound events.
4. Use two delayed, interleaved sockets with different opaque sessions and
   assert Admin and Board calls receive only their event's OBO token. After
   both promises settle, assert a CLI/direct adapter call has no authority and
   makes no protected fetch.
5. For each actor-bearing event, inject a victim ID and prove the application
   port sees the verified principal (or is not invoked). For every team/run/
   approval/coordination/session identifier, exercise same-owner, cross-owner,
   unknown, and malformed targets; cross-owner and unknown must share the safe
   not-found result.
6. Seed two teams' runs, traces, manifests, approvals, recommendations, and
   negotiations into the singleton stores. Prove status/inspection replay is
   owner-filtered, or prove the handler always rejects before projection.
7. Reject empty, invalid JSON, non-array, duplicate ID, duplicate token,
   unknown capability, wrong audience, short/oversized secret, ambiguous URL,
   and missing required Admin/Board identity configuration before transport.
8. Assert browser-visible failures expose only the stable auth/scope codes and
   bounded messages; include upstream bodies, thrown paths, stack text, and
   token-shaped canaries and prove none appears.
9. Keep explicit regression tests that Dapr callbacks and reporting HTTP/gRPC
   actor fields are not authorized by a Chat Gateway socket or its service
   token. These boundaries require their own identity/audience slices.

## Read-only Evidence

- `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`
  — pass after the latest writer source.
- `npm --prefix apps/components/generic-sub-domain/chat-gateway run test`
  — pass, 260 files / 680 tests, after CLI classification landed. An earlier
  partial-source run exposed the synthetic socket client failure; the final
  run confirms that residual was closed.
- `npm --prefix apps/components/generic-sub-domain/chat-gateway run lint` —
  pass.
- Focused security run covering gateway, session resolver, protected outbound
  context, and configuration — pass, 4 files / 33 tests before the final CLI
  policy test was added; the full final run includes that test.
- `rg` inspection found 18 `@SubscribeMessage` handlers and verified every one
  against the table above. Separate `rg`/source tracing followed
  `submit_adjustment` through `DaprEventPublisher` into Board's unguarded
  subscription and followed `PromptRunFailureResponse.replyError` into the
  Socket.IO publisher.
- Existing read-only unit evidence confirms that the failure-message fallback
  and `PromptRunFailureResponse.replyError` preserve arbitrary `boom` text. No
  production or test file was changed by the auditor.

## Findings and Final Decision

### Baseline findings and resolution

| ID   | Baseline severity       | Finding                                                                  | Latest state                                                                 |
| ---- | ----------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| F-01 | Critical                | Wildcard origins and pre-auth registration                               | Resolved                                                                     |
| F-02 | Critical                | Caller-provided human actor fields                                       | Resolved for all allowed handlers; denied handlers never consume them        |
| F-03 | Critical                | Process-global replay/mutation without ownership                         | Resolved by explicit denial; feature remains unavailable                     |
| F-04 | High                    | Missing Admin/Board service + OBO headers                                | Resolved                                                                     |
| F-05 | High                    | Unclassified CLI/no-OBO behavior                                         | Resolved by stable disablement                                               |
| F-06 | Critical                | Dapr publish/subscribe has no team-scoped, authenticated caller/audience | Resolved for the socket by final explicit denial; transport remains residual |
| F-07 | High                    | Raw caught prompt errors are emitted to browser JavaScript               | **Open — rejecting**                                                         |
| F-08 | Critical (full Phase 7) | Reporting HTTP/gRPC trusts caller actor fields and opaque report IDs     | **Open residual outside writer scope**                                       |

### Required next action

Do not accept this packet as Phase 7 complete. Before re-audit:

1. map all browser-visible prompt failures to stable bounded safe codes/messages
   before `chat_reply_error`, run trace, or final run output publication; retain
   raw diagnostic detail only in an appropriately protected server sink; and
2. keep `submit_adjustment` denied until an independently authenticated,
   audience-checked, team-scoped Dapr envelope is verified at Board; and
3. keep reporting isolated until its HTTP and gRPC callers derive actor and
   report/team ownership from an accepted authority contract.

The handshake, per-event session refresh, actor canonicalization, global-state
denials, concurrent OBO isolation, protected Admin/Board headers, and explicit
CLI shutdown may be retained as partial hardening while those blockers are
closed.
