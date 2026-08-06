# Phase 7 Final Authorization Security Audit

## Decision

**REJECT**

Chat Gateway finding F-07 and Reporting finding F-08 are closed in the latest
implementation, and the package, E2E, root typecheck, and architecture gates
are reproducible. Final Phase 7 acceptance is nevertheless blocked because the
Chat Gateway trusted-Origin parser still accepts wildcard-host configuration
that the frozen contract expressly forbids, while its writer report claims
that configuration is rejected. The deployment example also omits the Chat,
Admin, and Board service-identity variables needed to start the accepted OBO
path, and the coordinator E2E matrix remains a six-test pure-decision suite
rather than the route/status/body matrix frozen in its own contract.

No production, test, configuration, plan, or writer-owned report was changed
by this audit. This file is the only audit output.

## Authority And Evidence Reviewed

- the active roadmap's Phase 7 section and current checkpoint;
- the locked common authorization contract and
  `20260805-phase7-authorization/00-shared-evidence.md`;
- the Admin, Board, and Web implementation reports, coordinator authorization
  matrix, fan-in, implementation log, and validation report;
- Chat Gateway `00`, `20`, `30`, and `40` reports plus current handshake,
  session, event, request-context, protected-client, CLI, safe-error, and test
  sources;
- Reporting `00`, `20`, and `30` reports plus current domain authorization,
  replay, HTTP, RSC, gRPC, client, composition, React caller, and test sources;
- Admin `GET /auth/session`, Board Dapr subscription, Provenance Dapr report
  reader, the coordinator E2E source, and `.env.example`.

The latest uncommitted writer/coordinator diff and untracked security files
were re-read after the focused and root validations. Reporting's pure policy is
at `domain/report/report-authorization.ts`; no stale
`application/security` policy or import remains.

## Blocking Findings

### FINAL-F-01 — Chat wildcard-host Origin configuration is accepted

Severity: **High / acceptance blocking**

The frozen Chat contract says wildcard Origins are forbidden and configuration
must fail closed. `resolveChatGatewayTrustedOrigins` delegates to
`exactOrigin`, but `exactOrigin` checks protocol, credentials, path, query,
fragment, and `parsed.origin === value` without rejecting hostname
metacharacters. Node accepts both `https://*` and
`https://*.example.com` as URLs whose normalized origin equals the input, so
both pass the current predicate.

The existing configuration test rejects bare `*` but does not exercise either
wildcard-host form. This contradicts `20-implementation.md`, which says
wildcards are rejected. Runtime comparison is exact rather than suffix-based,
so this does not turn the value into a browser wildcard; however, it still
accepts prohibited configuration and a non-browser Socket.IO client can send
that exact Origin string. Phase 7's explicit configuration invariant therefore
is not satisfied.

Required correction:

- reject `*`, `?`, `[`, `]`, `{`, and `}` (or an equivalently closed hostname
  grammar) in Chat trusted-Origin hostnames;
- add regressions for `https://*`, `https://*.example.com`, exact allowed
  origin, suffix lookalike, path, credentials, and originless input; and
- rerun the Chat focused/full suite and final root gates.

### FINAL-F-02 — The deployment example cannot configure the Chat OBO path

Severity: **Medium / release-fan-in blocking**

`.env.example` documents Reporting identities but contains none of:

- `COLLAB_CHAT_SERVICE_IDENTITIES_JSON`;
- `COLLAB_ADMIN_SERVICE_IDENTITIES_JSON`;
- `COLLAB_BOARD_SERVICE_IDENTITIES_JSON`.

Chat startup always parses `COLLAB_CHAT_SERVICE_IDENTITIES_JSON` and fails
without exactly one `admin/team:read` and one `board/workspace:read` identity.
Those records must also match identities accepted by the target Admin and
Board services. The omission is fail-closed, not a bypass, but it makes the
newly accepted service/OBO caller contract non-reproducible from the repository
deployment example. Add blank/documented placeholders and matching shape
guidance only; do not add credentials or a development bypass.

### FINAL-F-03 — The coordinator E2E artifact does not materialize its frozen matrix

Severity: **Medium / validation-evidence blocking**

`10-e2e-authorization-matrix.md` requires actor/route coverage, exact full
status/body comparisons for missing versus out-of-scope resources, Origin,
session, RSC, service/OBO, and cache/revocation cases. The current
`e2e/tests/authorization/authorization-matrix.test.ts` has six pure-policy and
safe-error-constructor tests. It does not invoke HTTP, RSC, WebSocket, or gRPC
adapters and does not compare missing/out-of-scope transport responses.

The package suites provide strong focused evidence and all pass, but they do
not make the coordinator artifact an E2E route matrix. Either materialize the
frozen direct-route cases under `e2e/tests/authorization/` or narrow the
contract/report claims and provide an accepted replacement cross-boundary
gate before final acceptance.

## Chat Gateway Re-Audit

### Route inventory and disposition

The namespace is `/chat`; admission requires the exact trusted Origin and one
`collab_session` Cookie, followed by `GET /auth/session` with `cache:
no-store`. Registration happens only after authentication, and the current
session is re-resolved before every event.

| Socket event                    | Final disposition                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `open_session`                  | Allowed after revalidation; participants are canonicalized to the verified principal; channel ownership is recorded.                                    |
| `publish_message`               | Allowed only for the principal-owned channel; `authorId` is replaced.                                                                                   |
| `receive_instruction`           | Allowed only for the owned channel; `authorId` is replaced; execution ownership is recorded.                                                            |
| `halt_execution`                | Allowed only for the owned execution; `requestedBy` is replaced.                                                                                        |
| `confirm_plan`                  | Allowed only for the owned execution; `confirmingUserId` is replaced.                                                                                   |
| `close_discussion`              | Allowed only for the owned channel.                                                                                                                     |
| `parse_workflow_modification`   | Allowed only for a current non-observer Team membership; body `userId` is replaced.                                                                     |
| `send_chat_prompt`              | Allowed only for a current non-observer Team membership; body `userId` is replaced; caller workspace, attachments, and global run context are rejected. |
| `submit_adjustment`             | Always revalidates, then returns `resource.not-found`; the Dapr-backed use case is not invoked.                                                         |
| `request_run_status`            | Always revalidates, then returns `resource.not-found`.                                                                                                  |
| `settle_routing_recommendation` | Always revalidates, then returns `resource.not-found`.                                                                                                  |
| `inspect_runtime`               | Always revalidates, then returns `resource.not-found`.                                                                                                  |
| `search_session`                | Always revalidates, then returns `resource.not-found`; caller paths are not consumed.                                                                   |
| `resolve_approval`              | Always revalidates, then returns `resource.not-found`.                                                                                                  |
| `resolve_negotiation`           | Always revalidates, then returns `resource.not-found`.                                                                                                  |
| `resolve_coordination`          | Always revalidates, then returns `resource.not-found`.                                                                                                  |
| `submit_coordination_response`  | Always revalidates, then returns `resource.not-found`; `responderId` is not consumed.                                                                   |
| `cancel_run`                    | Always revalidates, then returns `resource.not-found`.                                                                                                  |

All 18 previously exposed events are therefore scoped or denied. Observer
writes return `auth.forbidden`; unknown, malformed, cross-Team, and unowned
targets converge on `resource.not-found`. Unexpected handler failures become
`internal.unavailable`, and only the gateway creates `WsException` instances
in this package.

### F-07 safe-error closure

**Closed.** `PromptRunFailureMessage.fromError` retains two fixed Ollama
guidance mappings and maps every other value to `응답 생성 실패`.
`PromptRunFailureResponse` uses that bounded value for run output, final answer,
run trace, socket reply, and its returned snapshot. The canary tests prove that
a provider body containing a token, filesystem path, and stack text is absent.
The gateway also maps rejected adapter promises to a stable code rather than
reflecting the exception.

### Session and service/OBO authority

- Socket.IO auth, query, forwarded actor values, URL shape, and event actor
  fields do not establish authority.
- The opaque session is socket-local and enters only a frozen
  `AsyncLocalStorage` context for the authorized async chain.
- Interleaved tests prove concurrent OBO sessions remain isolated, and direct
  calls after completion have no ambient authority.
- Admin requests attach exact service ID, `admin` audience, token, OBO session,
  and the fixed `team:read` capability installed in configuration.
- Board requests use the same vocabulary with `board` and `workspace:read`.
- Target principal/Team mismatches stop before `fetch`, and CLI entrypoints
  without OBO stop with `auth.unauthenticated`.

These controls pass; FINAL-F-01 concerns the trusted-Origin configuration
parser, not the OBO context.

## Reporting Re-Audit

### HTTP and RSC inventory

| Route                   | Final authority                                                                                                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /report/health`    | Public and coarse; the sole public Reporting HTTP route.                                                                                                                               |
| `POST /report/deploy`   | Cookie-only Admin session, exact mutation Origin, current writable membership for body `teamId`, and verified-principal actor.                                                         |
| `GET /report/:reportId` | Cookie-only Admin session; restored report `teamId` is authorized before return; missing and cross-Team records share safe 404.                                                        |
| `GET /report.rsc`       | Cookie-only request, configured Reporting read identity, request-local OBO, server-authorized restored owner, and independent query-Team match; safe private/no-store 401/403/404/503. |

The HTTP exception filter accepts an existing safe DTO only when status-derived
code, retryability, exact keys, and a `reporting_` UUID correlation ID match.
All other exceptions are regenerated. RSC maps only gRPC status and never
reflects upstream text.

### gRPC inventory

All twelve `collab.report.v1.ReportService` methods enter the same authority
resolver and require exactly one service ID, exact `reporting` audience,
bounded configured token, and bounded current OBO session.

| RPC                       | Capability and ownership decision                                                            |
| ------------------------- | -------------------------------------------------------------------------------------------- |
| `Initialize`              | `report:write`; requested Team membership; persists `teamId`; verified-principal actor.      |
| `CaptureOutline`          | `report:write`; restored report Team; verified-principal actor.                              |
| `CaptureWorkflowSnapshot` | `report:write`; restored report Team; verified-principal actor.                              |
| `SubmitWorkspaceResult`   | `report:write`; restored report Team; verified-principal actor.                              |
| `OpenReviewSession`       | `report:write`; restored report Team; verified-principal actor.                              |
| `RecordFeedback`          | `report:write`; restored Team; actor and feedback author both become the verified principal. |
| `ResolveFeedback`         | `report:write`; restored report Team; verified-principal actor.                              |
| `AcceptDecision`          | `report:write`; restored report Team; verified-principal actor.                              |
| `AttachEvidence`          | `report:write`; restored report Team; verified-principal actor.                              |
| `PreparePublication`      | `report:write`; restored report Team; verified-principal actor.                              |
| `CompletePublication`     | `report:write`; restored report Team; verified-principal actor.                              |
| `ReadReport`              | `report:read`; restored report Team before serialization.                                    |

### F-08 closure

**Closed.** `teamId` is required by `report.initialized`, replay restores it,
and authorization uses the aggregate owner rather than a side map. Protobuf
actor and feedback-author fields are removed with their field numbers
reserved. HTTP and gRPC derive actors from current Admin authority; observers
can read but cannot write; missing and cross-Team targets converge; and every
gRPC call requires request-local OBO.

The React deployment workflow now requires and sends `teamId`, serializes no
`userId`, and its sole current invocation supplies `activeTeamId`. Reporting's
authorization policy now has the required hexagonal placement in the report
domain.

## Dapr And Provenance Boundaries

- Chat `submit_adjustment` still rejects before its Dapr-backed capability, so
  the socket authority does not authorize Dapr publication.
- Board's `/workflow-events` and `/declaration-events` Dapr callbacks still
  have no independent caller/audience proof. They remain an explicit transport
  residual and must not be reopened through the Chat service token.
- Provenance `createDaprReportTraceReader` still invokes with only
  `{ reportId }`; it supplies no Reporting metadata or OBO. Every Reporting RPC
  therefore denies it before report access. Dapr app routing is not treated as
  identity.

No Dapr or Provenance bypass was reopened. The related functionality remains
unavailable, which is the frozen fail-closed choice.

## Independent Validation

Passed on the latest shared-worktree state:

- Chat focused authorization/redaction run: 7 files, 41 tests;
- Chat package typecheck, lint, and full tests: 260 files, 680 tests;
- Reporting package typecheck, RSC typecheck, lint, and full tests: 7 files,
  34 tests;
- React app TypeScript check;
- E2E package typecheck;
- focused coordinator authorization test: 1 file, 6 tests;
- `npm --prefix e2e run test:p0p1`: 29 passed, 17 opt-in/live skipped;
- root `npm run typecheck`;
- root fitness with
  `PYTHONPYCACHEPREFIX=/tmp/collab-phase7-final-security-audit-pycache`.

The green checks reproduce the coordinator's reported counts. They do not
override FINAL-F-01 or make the six pure-decision E2E cases equivalent to the
frozen direct-route matrix.

## Residuals After Required Corrections

- Process-global Chat run/approval/coordination/negotiation/search features
  need durable principal/Team ownership before their denied events can reopen.
- Board Dapr callbacks need a separately authenticated, audience-checked,
  Team-scoped envelope before Chat adjustment publication can reopen.
- Provenance needs an exact Reporting identity and request-local OBO contract
  before report reads can become available.
- Pre-contract durable Reporting streams, if introduced later, need an
  explicit Team-ownership migration; the current journal is in-memory.
- Web's plugin-invalidation helper still constructs a legacy `report.rsc` URL
  with an ignored `userId` and no `reportId`. It cannot select an actor or read
  a report, but it is a functional compatibility cleanup.
- The active roadmap and initial Phase 7 fan-in reports still describe Chat
  and Reporting as open residuals. Update them only after a subsequent final
  audit accepts the corrected state.

Until FINAL-F-01 through FINAL-F-03 are resolved or their contracts are
explicitly re-locked, Phase 8 must remain blocked.
