# G3 Positive Workspace Authority Decision B Readiness Audit

## Verdict

**PASS-STOP — the strict-unavailable implementation is sound and the separate
Decision B boundary is now understood, but positive workspace authority is not
ready for implementation or activation.**

The current source contains useful `prepare -> bind_run -> consume` vocabulary,
but no positive issuer, verifier, canonical-root authority, settlement
attestation, run-binding integration, or final write-edge consumer. Production
composition remains fixed to false/unavailable. Decision A remains independent
and cannot supply any of these missing facts.

This is not `RETURN`: the active strict behavior is intentionally fail-closed,
the focused current-state checks pass, and no positive-authority bypass was
found. It is not `PASS` for implementation: a separately reviewed and recorded
Decision B packet must select the exact owner, provenance mechanism, lifecycle,
private carrier, final edge, tests, and rollback first.

## Execution provenance and scope

- Review date: `2026-08-05`
- Repository revision: `6e86d98054b9519833d67aa66eeb4f639274bfb1`
- Active plan:
  `docs/plan/harness-gate-policy-rebootstrap/harness-gate-policy-rebootstrap-implementation-plan.md`
- Active plan SHA-256:
  `46f7ae2d508c79e52e2775a057a00123adfd3e4e3a03cbcc64eed6d3a727e279`
- G3 readiness audit `125` SHA-256:
  `cc7e6212a2b9549473a7ab2ff33cf6f1963e1eaa57a94d2eac8fda69bba4cda0`
- Method: read-only source, test, composition, approval-lifecycle, Conversation,
  and Agent Runtime boundary inspection plus focused existing tests.
- Product, plan, Decision A, test, package, public surface, configuration, and
  prior report edits: none.
- Sole written artifact: this report.

The worktree is shared and already contains the earlier G0-G2 campaign changes.
This audit does not reattribute or approve them. G2 stays `passed`, G3 stays
`not_started`, formal G0B stays `conditional`, Track B/P1-P4 stay
`not_selected`, Agent Runtime's development relaxation allowlist stays empty,
and production workspace authority stays false/unavailable.

## Current authority path

```text
candidate workspace path + teamId/userId
  -> requestRefId creation
  -> WorkspaceWriteAccessReadiness.resolve()
  -> source.prepare() exactly once
  -> source result discarded
  -> frozen { hasWriteAccess:false, source:"unavailable", evidenceRefs:[] }
  -> deterministic Conversation route
  -> same evidence used for structured routing
  -> only workspacePath proceeds to execution handoff
  -> approval resolution
  -> WorkspaceApprovalWorkflowService.accept(pending)
  -> WorkspaceEditApplier.applyPlan(root, plan)
```

The domain vocabulary already names:

- principal input (`teamId`, `userId`), request, operation, candidate root, and
  observation time;
- canonical-root verification, issue/expiry times, revisions, revocation,
  cancellation, and consumption state;
- authorization and request/run binding references;
- orchestrator/sub-agent binding and `settledApprovalRef`; and
- a terminal consumed result.

Those names are future contract material, not current authority. The source port
exposes all three phases, but the production adapter returns unavailable for all
three. `WorkspaceWriteAccessReadiness` calls only `prepare`, ignores its result,
never calls `bindRun` or `consume`, and returns frozen false/unavailable even for
an `authorized` or `verified_read_only` source result
(`workspace-write-access-readiness.ts:117-153`). Production composition binds
only `UnavailableWorkspaceWriteAuthoritySourceService`
(`workspace.providers.ts:32-40`).

## Requirement-by-requirement audit

| Required property         | Exact current state                                                                                                                                                                                                                                                                                               | Decision B gap                                                                                                                                                                                                                                                                                                             |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Issuer                    | No positive issuer exists. Any injected source can structurally return `authorized`, but production binds only the unavailable adapter and the resolver discards the result.                                                                                                                                      | Select one owner-controlled issuer and exact issuance ingress. A source object or string shape alone is not issuer provenance.                                                                                                                                                                                             |
| Verifier                  | No positive verifier or owner-private registry/key exists.                                                                                                                                                                                                                                                        | The same authority scope that issues must verify a non-forgeable carrier at prepare, bind, settlement, and consume. Foreign/copy/restart material must fail closed.                                                                                                                                                        |
| Principal/subject         | Preparation input has `teamId`/`userId`; positive output does not echo or otherwise expose a verifiable subject binding.                                                                                                                                                                                          | Bind issuer record to exact team/user and prove mismatch before routing and again before final mutation. Team membership by itself is not workspace-write authority.                                                                                                                                                       |
| Canonical root            | Contract names `canonicalRoot`, `rootVerificationRef`, and `rootRevision`; no implementation produces or verifies them. The earlier root resolver returns a path string. The applier uses lexical `resolve`/`relative`, not an authority-grade canonical-root or symlink-safe proof.                              | Define canonicalization, allowed-root ownership, root revision/freshness, candidate-to-canonical comparison, and final-edge recheck including symlink/ancestor escape behavior.                                                                                                                                            |
| Request binding           | `requestRefId` is created before the single resolver call and passed to deterministic routing.                                                                                                                                                                                                                    | Positive private authority must bind that exact request and cannot be reconstructed from public strings.                                                                                                                                                                                                                   |
| Run binding               | Contract has `requestRunBindingRef`, `bindRun`, and `orchestratorRunId`, but no caller invokes `bindRun`.                                                                                                                                                                                                         | Carry the private authority past routing and bind exactly once after the real orchestrator run exists; reject missing, copied, foreign, already-bound, or mismatched runs.                                                                                                                                                 |
| Approval settlement       | Current approval resolution creates a structurally copyable Conversation decision and an approved request, but the later write workflow receives only the old `PendingWorkspaceEditApproval`. It does not receive the accepted approval or coordination decision. `settledApprovalRef` has no issuer or verifier. | Issue an owner-verifiable settlement attestation only for the matching accepted approval, request, principal, root, orchestrator run, and sub-agent run. Rejected, pending, cancelled, copied, stale, or mismatched settlement must not consume authority.                                                                 |
| Issue/expiry              | The contract has timestamps, but no owner clock or positive lifecycle store exists.                                                                                                                                                                                                                               | Select authoritative clock, maximum TTL, boundary semantics (`issuedAt <= observedAt < expiresAt`), recheck points, and expiry behavior before routing, bind, settlement, and mutation.                                                                                                                                    |
| Revocation/cancellation   | Contract names revisions/states, but no positive state machine or cancellation hook exists. Approval cancellation only removes pending approval state.                                                                                                                                                            | Define monotonic revisions and terminal transitions; connect run/approval cancellation to authority revocation before any write; restart invalidates all process-private authority.                                                                                                                                        |
| One-time consumption      | Contract names consumption, but `consume` is never called.                                                                                                                                                                                                                                                        | Atomically consume once immediately before the first filesystem mutation. A second call, concurrent call, replay, or retry after consume must fail. Define fail-closed recovery when consume succeeds but write fails.                                                                                                     |
| Final-edge enforcement    | `WorkspaceEditApplier.applyPlan(root, plan)` accepts only a string root and plan. `WorkspaceApprovalWorkflowService.accept` performs run-presence/cancellation checks, then calls it directly.                                                                                                                    | The exact verified authority, bound run, settled approval, canonical root, and plan target set must be checked at the final write edge before `mkdir`/`writeFile`; a pre-routing boolean is insufficient.                                                                                                                  |
| Hostile material          | Current strict resolver safely snapshots hostile input and does not inspect hostile source output; therefore it remains false.                                                                                                                                                                                    | Any positive path must snapshot exact own data without getters/proxy execution, reject mutable/extra/inherited material, use value-free stable errors, and prevent private/path/principal/approval values from error or trace leakage.                                                                                     |
| Public/private projection | Current authority evidence is application-private. Only path/false enter Conversation; `PromptRouteCollaborationSnapshot` intentionally omits `workspaceWriteAccess`, so no private authority reaches execution or public transport. Existing public socket/CLI/reply/status shapes have no authority field.      | Add an application-private carrier to execution without adding public socket, CLI, reply, status, trace, prompt, package export, or model material. Public evidence may retain existing route/approval fields only; issuer refs, subject, root revision, binding refs, settlement refs, and consumption refs stay private. |
| Rollback                  | Current production binding is already unavailable; there is no positive state to roll back.                                                                                                                                                                                                                       | Define positive-composition teardown/restart, authority-registry invalidation, pending/bound record cleanup, and proof that production/default plus clean rollback are byte-identical false/unavailable.                                                                                                                   |

## Critical integration gaps

### The routing carrier stops before run creation

Opening correctly resolves one immutable evidence object after `requestRefId`
creation and before deterministic routing
(`prompt-run-opening-readiness.ts:45-78`). The same object reaches structured
routing. However, `PromptRouteCollaborationSnapshot` omits it
(`prompt-run-route-collaboration-readiness.ts:40-56,132-147`), and the execution
handoff carries only `workspacePath`
(`prompt-run-route-execution-readiness-context.ts:57-80`). A positive string
reference could therefore neither bind the actual orchestrator run nor reach a
final verifier safely.

Decision B must add a separate private carrier. It must not put private
authority material into Conversation input, route contracts, Runtime public
contracts, model prompts, or transport events.

### Existing approval does not produce settlement authority

`WorkspaceEditApprovalRequest` carries ids/status/timestamps but no canonical
root, authority revision, expiry, revocation, or consumption state. The pending
record carries the root and plan (`workspace-edit-approval-request-types.ts:52-102`).
On resolution, the registry stores the approved request and deletes the pending
entry (`approval-registry.service.ts:36-55`). The returned transient resolution
contains both, but `WorkspaceApprovalResolutionWorkflowService` ultimately calls
`accept` with only `resolution.pending`.

At the mutation edge, `WorkspaceApprovalWorkflowService.accept` derives run ids
from that pending approval, checks run existence/cancellation, and calls
`applyPlan(pending.workspacePath, pending.plan)` directly
(`workspace-approval-workflow.service.ts:54-105`). It receives neither the
accepted approval nor the Conversation coordination decision. Consequently an
approval id or `resolvedAt` string cannot truthfully serve as
`settledApprovalRef` without a new owner-issued settlement attestation and
private carrier.

### Current filesystem containment is not authority-grade root verification

`WorkspaceEditApplier` has no authority parameter
(`workspace-edit-applier.ts:7-11`). The local adapter lexically resolves root and
file paths and rejects lexical escape/protected names, then calls `mkdir` and
`writeFile` (`local-workspace-edit-applier.service.ts:23-44,58-75`). This is a
useful path safety floor, but it does not prove who authorized the root, bind it
to the request/run/approval, recheck root revision, or guarantee containment in
the presence of filesystem links and races. Decision B must preserve this floor
and add authority-grade verification; it may not relabel lexical containment as
authorization.

### Agent Runtime A4 is adjacent, not a substitute

Agent Runtime's A4 route session and compatibility authority protect runtime
driver/grant-backed final edges. They are composition-private and currently
zero-grant. They do not issue workspace-write authority, canonicalize workspace
roots, settle Chat Gateway workspace approvals, or authorize
`LocalWorkspaceEditApplierService`. Decision B may correlate the real route
session/run lifetime, but it must not reinterpret A4 session presence,
zero-grant compatibility, runtime posture, sandbox roots, or tool policy as
workspace authority. Agent Runtime's relaxation allowlist remains empty.

## Bounded test-only issuer/verifier option

A future Decision B packet **may select a test-only in-memory issuer/verifier**
without changing the production unavailable composition, under all of these
conditions:

1. `WORKSPACE_PROVIDERS` keeps its production/default binding byte-identical to
   `UnavailableWorkspaceWriteAuthoritySourceService`.
2. A focused test composition explicitly injects a separate issuer/verifier
   instance. It is not selected merely because `NODE_ENV=test`,
   `CHAT_GATEWAY_TEST_RUNTIME=1`, a path exists, the host is writable, a campaign
   is open, or a synthetic approval is present.
3. The test explicitly calls a private issuance operation with the exact
   principal, canonical root, operation, request binding, TTL, and owner reason
   before submission. The production application exposes no issuance endpoint.
4. The same instance verifies a non-forgeable opaque carrier, binds the real
   run, verifies an owner-issued approval settlement, and consumes exactly once
   immediately before the real local write adapter.
5. Closing the test composition or restarting the process invalidates every
   issued/bound/settled record. Tests prove foreign-instance, copied,
   reserialized, expired, revoked, cancelled, mismatched, and replayed material
   cannot write.
6. No test-only authority enters package exports, socket/CLI DTOs, public
   events, model input, gate posture, or production provider selection.

This option can prove a bounded internal Gateway integration scenario. A
launched CLI/Socket smoke cannot use it until the decision packet names an
explicit private bootstrap/override: no current public ingress can seed or
carry such authority. Adding an implicit test-flag bootstrap would violate this
audit; adding a public authority field would require a separate public-contract
decision.

## Exact next Decision B packet requirements

The next artifact must be a **decision request**, followed by an independent
review and a hash-bound decision record. It must not be combined with Decision
A. The packet must contain all of the following exact selections.

### 1. Decision and owner identity

- stable Decision B id, policy version, project owner, implementation owner,
  independent reviewer, and expiration of the decision itself;
- explicit statement that the decision authorizes only positive workspace
  authority provenance and its strict final edge;
- exact issuer owner, verifier owner, canonical-root verifier owner,
  settlement owner, final-edge owner, lifecycle store owner, and clock owner;
- explicit statement that no existing team membership, path, host permission,
  campaign, test flag, route posture, Runtime sandbox/tool policy, A4 session,
  or synthetic approval is authority.

If no actual owner can issue the positive fact, the packet must select
`strict_unavailable` and stop. It may not invent an automatically granted test
flag to obtain a passing scenario.

### 2. Exact private contract and state machine

- exact preparation, private carrier, run-binding, settlement, revocation,
  cancellation, consumption, and close result types;
- one non-forgeable provenance mechanism: authority-instance identity plus
  private registry/`WeakMap`, or an equally exact verifier design;
- exact principal `{teamId,userId}`, operation `workspace_edit_plan`, canonical
  root, request id, orchestrator id, sub-agent id, approval id, and plan-target
  bindings;
- authoritative issue/observe/expiry rules and maximum TTL;
- monotonic authority, root, revocation, cancellation, settlement, and
  consumption revisions;
- allowed transitions and terminal states, including process restart;
- exact stable, value-free reason codes for malformed, issuer mismatch,
  subject mismatch, root mismatch, request/run mismatch, unsettled/rejected
  approval, stale/expired/revoked/cancelled/consumed, and final-edge mismatch;
- exact atomic rule: consume succeeds once immediately before first mutation;
  write failure after consume requires a fresh authority and approval and does
  not reopen the consumed record.

Diagnostic `evidenceRefs` may be projected privately, but strings are never the
proof of issuance. The verifier must validate owner-private state.

### 3. Exact flow and final edge

The packet must name one ordered flow and every carrier boundary:

```text
explicit owner issuance
  -> requestRef-bound prepare and positive private carrier
  -> deterministic + structured route share one public boolean/path projection
  -> real orchestrator run bind exactly once
  -> plan/sub-agent/approval creation retains the same private carrier
  -> accepted approval creates owner-verifiable settlement attestation
  -> cancellation/expiry/revocation recheck
  -> atomic consume
  -> canonical-root/plan-target recheck
  -> LocalWorkspaceEditApplierService first mkdir/writeFile
  -> terminal close/cleanup
```

The final verifier must run after approval settlement and immediately before
the first filesystem mutation. No earlier boolean, route contract, pending
approval, or captured string may substitute for that check.

### 4. Exact source and test scope

The packet must enumerate every allowed file before a writer starts. At minimum
it must decide the exact paths in these families:

- workspace authority domain and source/resolver ports;
- positive in-memory issuer/verifier adapter and explicit test-only composition;
- opening/private carrier/run-binding handoff;
- workspace approval request, registry, resolution, conclusion, and workflow;
- run/approval cancellation and terminal cleanup;
- final write-edge port/decorator/applier integration;
- private evidence recorder, if selected; and
- focused source, hostile, lifecycle, carrier-identity, final-edge,
  public-non-leakage, production-unavailable, rollback, and end-to-end tests.

No root workspace, dependency, package export, public Socket.IO/CLI DTO, Agent
Runtime grant/provider/MCP/tool surface, Track B/P1-P4, or unrelated refactor
may be included.

### 5. Required proof matrix

The packet must require at least these independently reviewed rows:

- explicit issue succeeds only for the exact selected test owner action;
- missing issuer, default/production composition, and all forbidden inference
  sources stay false/unavailable;
- principal, request, canonical root, operation, run, sub-agent, approval, and
  plan-target mismatch each fail before write;
- not-yet-valid, boundary-expired, stale revision, revoked, cancelled,
  consumed, foreign-instance, copy, reconstruction, serialization, and restart
  each fail before write;
- pending/rejected/cancelled/synthetic/structural approval cannot produce a
  settlement attestation;
- accepted matching approval produces one settlement and one consumption;
- concurrent/replayed consumption allows at most one mutation attempt;
- hostile getters, proxies, inherited/extra/mutable material, throwing source,
  and value-bearing exceptions yield fixed value-free denial with zero write;
- canonical-root, target ancestry, protected paths, symlink/race rows preserve
  or strengthen the existing path safety floor;
- strict Conversation behavior is not called G3 relaxation; Decision A absent
  means no development-open interpretation;
- Agent Runtime A1-A4 remain unchanged and zero-grant;
- public socket, CLI, reply, status, trace, prompt, model, package, and route
  payloads contain no private authority material;
- closing the test composition/restart removes positive authority, and
  production plus clean rollback remain exact unavailable.

### 6. Activation and rollback boundary

The packet, its review, and its decision record still do not activate G3. After
Decision A and Decision B separately pass, a combined readiness fan-in must
prove their hashes, non-overlapping meanings, exact integration scenario,
A1-A4 hard floors, production misuse rejection, and rollback before any source
writer starts.

For the bounded test-only option, rollback is:

1. stop accepting new private issuance;
2. revoke/close all issued, bound, and settled records;
3. close the test composition and restart;
4. remove the explicit test provider override; and
5. prove the unchanged production/default provider returns frozen
   false/unavailable with zero bind, consume, and writes.

## Validation performed

Focused current-state validation passed:

| Matrix                                                                                                      | Result                        |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------- |
| authority domain, unavailable adapter, strict resolver, opening, carrier stop, approval resolution/workflow | **PASS — 7 files / 52 tests** |
| production provider, routing carrier/non-leak, submission and structured/runtime material                   | **PASS — 6 files / 19 tests** |

Source scans additionally confirmed:

- production composition has exactly one workspace authority source binding,
  the unavailable adapter;
- the only non-test `bindRun` and `consume` implementations are the unavailable
  adapter methods; no production caller invokes them;
- `WorkspaceEditApplier.applyPlan` has no authority input; and
- `workspaceWriteAccess` is intentionally absent from the route collaboration
  output and execution handoff.

No broad aggregate, typecheck, build, lint, fitness, listener smoke, or network
check was run because this task changed no product code and the focused audit
does not authorize implementation. Earlier aggregate/smoke environment limits
remain unchanged and are not restated as green.

## Disposition

Keep **PASS-STOP** and materialize a separate Decision B request with the exact
requirements above. Do not use the standing conditional `yes` from Decision A
for Decision B. Do not dispatch a positive-authority writer, alter production
composition, activate `development_open`, or claim G3/G0B completion until the
Decision B packet, independent review, decision record, and combined readiness
fan-in all pass.
