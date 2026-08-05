# EM4 P2-B Semantic Lifetime Integration Independent Acceptance

## Preflight Verdict

`PASS-PREFLIGHT-SPLIT-REQUIRED`

P2-B is implementable from base `7c57ff3`, which contains the independently accepted P2-A
dormant kernel. It must not be dispatched as one undifferentiated activation. The accepted
implementation sequence is three bounded checkpoints, each with a different-agent review:

1. **P2-B0 — dormant owner-fact hardening**;
2. **P2-B1 — attachment, attempt cleanup, central terminal, and hold ownership**;
3. **P2-B2 — pre-terminal reservation and one-shot continuation transfer**.

P2-B0 must remain dormant. P2-B1 may activate the private binding only after P2-B0 PASS.
P2-B2 may activate continuation transfer only after P2-B1 PASS. Final P2-B acceptance
requires all three checkpoints and the complete parity/race matrix in this document.

Approval and handoff retain belong in P2-B1, not P2-B2. Once ordinary attachment is live,
those wait paths are already production lifetime edges; leaving them as unnamed generic
`attached` state until continuation work would violate the accepted owner contract.

This document is preflight evidence only. It changes no product source, creates no commit,
does not activate the dormant registry/authorizer, and does not reopen D1 or D3-D5.

## Controlling Inputs

- base product revision: `7c57ff3`
- `docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md`,
  especially the EM4 binding-and-lifetime addendum
- `../20260805-em4-p2-binding-lifetime/20-lifetime-owner-decision.md`
- `../20260805-em4-p2-binding-lifetime/30-independent-owner-decision-review.md`
- `../20260805-em4-p2a-binding-kernel/25-remediation-api-design.md`
- `../20260805-em4-p2a-binding-kernel/35-security-race-audit.md`
- `../20260805-em4-p2a-binding-kernel/40-independent-remediation-review.md`
- current Gateway opening, submission, cancellation-session, run-transition, approval,
  negotiation, context-continuation, registry, and composition paths

The implementer and reviewer must compare each checkpoint to its immediate accepted base
and also inspect the cumulative P2-B diff against `7c57ff3`. Passing new tests without this
diff review is not acceptance.

## Immutable Resource And Owner Model

The following distinction is normative:

| Resource                 | Open/claim owner                                                 | Normal attempt settlement                               | Logical close or transfer                                     |
| ------------------------ | ---------------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------- |
| Runtime route session    | existing Runtime collaboration and cancellation-session registry | existing claim aborts/closes it exactly once            | never stored in or reopened by the shadow binding             |
| shadow candidate         | P1 seed issuer plus submission-local candidate owner             | discarded if attachment never commits                   | attached only after persisted successor orchestrator creation |
| attached attempt         | singleton binding registry plus cancellation-session record      | attempt capability is released; logical binding remains | terminal, cancel, expiry, or validated transfer               |
| retained binding         | explicit approval or handoff hold owner                          | Runtime attempt is already settled                      | terminal/cancel/expiry or context reservation                 |
| continuation reservation | negotiation resolution owner before old terminal save            | terminal notification preserves this exact reservation  | one Runtime-authorized consume or final close/expiry          |

The Runtime session and shadow binding may share an attempt cancellation capability, but
they never share normal lifetime. Submission `finally` continues to settle the Runtime
session. It must not close a successfully attached logical binding.

## Checkpoint P2-B0 — Dormant Owner-Fact Hardening

### Intent

Close the remaining activation hazard before any production caller can invoke
`PromptRunShadowModeTransitionAuthorizer`. The current dormant API accepts `reason`,
`sessionState`, `workspace`, `checks`, and transition evidence as caller material. P2-B must
not activate that API by constructing a successful checks object with five literal `true`
values.

### Required design

Introduce a composition-private transition-fact assembler or equivalent opaque proof
boundary. Every successful fact must be emitted by a named owner after the corresponding
work succeeds:

- `contextReevaluated` — the continuation preparation/recovery owner, after exact command
  correlation and successor context construction complete;
- `capabilityReevaluated` — the fresh successor Runtime profile derivation that produced
  the one-shot successor seed;
- `budgetReevaluated` — that same fresh Runtime derivation and copied successor budget,
  not the predecessor seed or a reserve-time value;
- `cancellationChecked` — the named run/cancellation owner after it checks the exact old
  orchestrator, required sub-agent, and successor run have not been cancelled;
- `freshWorkerCostBudget` — a distinct fresh-budget proof from the same derivation cycle;
  it may be false when the owner did not perform that work and must never be inferred from
  positive numeric values alone;
- transition `reason` — a closed decision from a named trusted transition-intent owner,
  never inferred from prompt text, route kind, legacy `design/develop/front/back` aliases,
  or requested mode alone;
- `sessionState` — the current binding/cancellation lifecycle owner, not a caller literal;
- workspace carrier/status — the fresh successor opening projection; positive authority is
  never retained, and status/root drift fails before Runtime evaluation;
- evidence refs — value-free references emitted by those owners, not explanatory text or
  copied request content.

Opaque proofs must be process-local, one-shot or revision-bound, non-enumerable/non-
serializable, and unusable with another request, binding, reservation, derivation epoch, or
successor. The authorizer may construct Runtime's boolean snapshot only by successfully
claiming these proofs. Its public application input must not expose raw successful booleans.

Unit tests must spy on each named owner and prove exact call order. A test fixture that
passes `{ contextReevaluated: true, ... }` directly to the activated consumer is a test
failure, not evidence. False/missing/foreign/replayed/stale proof, owner throw, Runtime
block/inactive/stop, and receipt mint failure must leave the reservation unconsumed and
must not suppress the existing continuation path.

### B0 dormancy gate

- no opening, submission, cancellation, terminal, approval, negotiation, coordination, or
  continuation provider injects the hardened authorizer/fact assembler;
- no registry operation is newly called by production;
- public/effective behavior remains exactly the `7c57ff3` baseline;
- B0 receives its own `PASS-DORMANT-OWNER-FACTS` before B1.

## Checkpoint P2-B1 — Attach, Attempt Cleanup, Terminal, And Holds

### Opening and attachment ordering

The ordinary opening path must preserve the existing opening snapshot and route behavior.
Private seed/candidate material may travel only in a separate application-private,
non-serializable carrier; it must not be added to `PromptRunOpeningSnapshot`,
`SubmitPromptRequest`, request snapshots, traces, errors, or events.

Required order:

```text
existing opening/route shadow derivation
  -> obtain private one-shot seed receipt
  -> exact claimedPrincipal from client.id + request.teamId + request.userId
  -> create private candidate with request/task correlation and bounded expiry
  -> existing route-collaboration decision
  -> existing route-execution preparation persists/returns orchestrator
  -> attach candidate to that exact orchestrator
  -> register existing Runtime session plus returned attempt cancellation capability
  -> start existing prepared execution
```

Candidate creation or attachment cannot change whether route collaboration/preparation or
execution proceeds. Route absence, missing/blank connection or claims, opening throw,
shadow-disabled/no-seed, route-collaboration absence/throw, trace throw, preparation throw,
or orchestrator creation/save failure must discard or drop the unattached candidate and
continue with the exact existing effective outcome. Attach is forbidden before the exact
server orchestrator exists.

If attach succeeds and cancellation registration throws, the new attempt capability must
cancel the attached binding before the existing failure path completes. If any private
binding operation throws, the error is contained and legacy execution/public behavior
continues. No second Runtime session may be opened to recover private binding state.

### Runtime attempt settlement and cancellation

The cancellation-session record may retain one opaque attempt capability. Existing Runtime
session identity, `AbortSignal`, claim owner, close position, and close count are immutable
baseline behavior.

- normal `settle`: claim record exactly once, abort/close Runtime exactly as today, then
  `releaseAttempt()` in a `finally`; it never closes the logical binding;
- user/runtime cancel: claim record exactly once, abort/close Runtime exactly as today,
  then `cancelAttempt()` in a `finally`, even when Runtime close throws;
- registration failure after attachment: cancel the capability exactly once;
- duplicate settle/cancel or settle-versus-cancel: one cancellation-session claim, one
  Runtime close, and at most one effective binding cleanup;
- a binding cleanup throw cannot alter Runtime close count/order or suppress the existing
  cancellation reply/failure behavior;
- central semantic cancelled delivery is an idempotent second binding close. Existing run
  persistence/publication order must not be reordered merely to make it win first.

### Central terminal seam

`PromptRunTransitionRecording.updateOrchestrator()` is the only accepted central delivery
seam. For `completed | failed | cancelled`, the required ordering is:

```text
derive next orchestrator
  -> saveOrchestratorRun(next) succeeds
  -> try existing persistence / assistant-message / quality / publisher chain unchanged
  -> finally attempt private terminal notification
  -> swallow only the private notification failure
```

No notification occurs if the store save fails. After a successful terminal save, a later
existing persistence, quality, or publisher throw cannot skip notification. The original
return value or thrown error must be preserved; a notification error cannot replace it.
Nonterminal states do not close. A generic `completed` notification closes only when there
is no exact current continuation reservation; the P2-A registry preserves an established
reservation.

### Approval and handoff holds

The exact application owner that creates a waiting state must issue one explicit private
retain before or atomically with that waiting transition:

- workspace approval wait uses retain reason `approval`;
- pre-execution/handoff review wait uses `handoff_review`.

Do not infer the reason later from route kind, prompt content, trace text, or generic
`waiting_approval`. Retain failure is private and cannot suppress the existing wait event,
reply, persistence, or Runtime settlement. Approval accept, reject, missing resume target,
apply success/failure, or cancellation reaches the normal central terminal seam and closes
once. Pending approval must still settle the current Runtime attempt exactly at the
baseline point while retaining the logical binding.

P2-B1 receives `PASS-LIFETIME-HOOKS` before continuation transfer is enabled.

## Checkpoint P2-B2 — Reservation And Continuation Transfer

### Reservation-before-terminal

Only `request_context` with a fully materialized
`ContextEvidenceContinuationCommand` is reservable. The reservation hook belongs after
`CoordinationResolution.concludeForExecution()` creates the command and before
`settleCoordinationResolution()` applies the old orchestrator terminal patch:

```text
materialize complete command
  -> exact correlate old request/task/principal/orchestrator/sub-agent/coordination
  -> reserve old attached/retained binding with current revision and bounded expiry
  -> apply existing old-run transitions
  -> publish existing replies/state unchanged
```

No command means no reservation. The continuation command, negotiation result, trace, and
public event schemas remain unchanged; reservation identity/revision/lease must not be
inserted into them. A private registry/coordinator resolves the later consume from exact
process-local identity plus the existing command correlations. Reservation failure is
contained: existing settlement and continuation still proceed, but private binding reuse
is denied. It may explicitly close or expire, but cannot replay.

### Successor transfer

The continuation path must distinguish an ordinary send from a private reserved successor
without changing `SubmitPromptRequest` or public command shapes. Required order:

```text
prepare existing continuation snapshot and context
  -> perform successor opening and fresh Runtime profile derivation
  -> obtain fresh one-shot successor seed/owner proofs
  -> create and persist successor orchestrator through the existing path
  -> check exact old/new cancellation and lifecycle owners
  -> invoke hardened Runtime transition authorizer
  -> receive opaque receipt only for direct allow + active + no-stop result
  -> atomically consume old reservation, install successor seed/correlation, advance epoch
  -> register successor Runtime session with successor attempt capability
  -> execute existing successor path
```

The transition evaluation must occur immediately before consume and after the named fresh
owners. A reserve-time evaluation cannot substitute. Consume must not precede successful
Runtime evaluation, and transfer must move the same logical binding rather than copy it to
a second record. The predecessor attempt capability becomes stale; the successor receives
the only active epoch capability.

Missing original snapshot, reconnect, claimed-principal/task/request/orchestrator/sub-agent/
coordination mismatch, expiry, cancellation, malformed or stale proof, Runtime rejection,
Runtime throw, receipt mint/consume failure, duplicate/replay, or successor registration
throw must fail closed for private reuse without suppressing or rewriting the existing
continuation result. No fallback may consume by request ref, claimed team/user, or command
payload alone.

P2-B2 and cumulative P2-B receive `PASS-CONTINUATION-TRANSFER` only after the full matrix
below passes.

## Allowed File Boundary

Only the following Gateway-private slices may change. Test files adjacent to each listed
source and new focused integration tests under `composition/` are allowed.

### P2-B0 allowed

- P2-A private port/adapter/authorizer and their tests:
  - `application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.ts`
  - `adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.ts`
  - `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-transition-authorizer.ts`
- new private owner-fact contracts/use cases under
  `application/use-cases/chat-prompt/prompt-run/lifetime/`
- private shadow tokens/providers and tests:
  `composition/chat-gateway.tokens.ts`, `composition/prompt-run-shadow.providers.ts`

P2-A validation, opacity, one-shot provenance, bounded storage, and race behavior may only
be strengthened, never weakened.

### P2-B1 allowed

- opening/submission private collaboration:
  `prompt-run-opening-readiness*.ts`, `prompt-run-shadow-mode-readiness*.ts`,
  `prompt-run-submission-workflow*.ts`, `prompt-run-submission-collaborators*.ts`, and
  `prompt-run-submission-workflows.service.ts`
- cancellation ownership:
  `application/ports/outbound/run/prompt-run-cancellation-session-registry.ts`, its
  in-memory adapter, `run-cancellation-workflow.service.ts`, and tests
- central run lifetime:
  `prompt-run-transition-recording.ts`, `run-registry-recorders.ts`,
  `run-registry.service.ts`, and tests
- explicit wait owners only:
  `workspace-edit-approval-waiting-response*.ts` and the pre-execution interruption/
  negotiation-opening files that actually create the handoff wait
- necessary composition wiring/tests only in
  `prompt-run-shadow.providers.ts`, `prompt-run-submission.providers.ts`,
  `prompt-run-workflow.providers.ts`, `prompt-run-registry.providers.ts`, and existing
  approval/coordination provider files
- `composition/prompt-run-terminal-lifetime.integration.test.ts` and new private lifetime
  integration tests

### P2-B2 allowed

- `negotiation-resolution-workflow.service.ts` and its test
- `coordination-resolution-settlement.ts` only if needed to expose a pre-transition private
  hook without changing its result/public projection, plus its focused test
- `coordination-workflow.service.ts` and its test
- `context-evidence-continuation.ts`, `chat-prompt-workflow.service.ts`, and focused tests
- the private submission/lifetime/P2-A registry-authorizer files already allowed above,
  only for reserved-successor orchestration
- necessary `coordination.providers.ts`, `prompt-run-workflow.providers.ts`,
  `prompt-run-submission.providers.ts`, and private integration tests

### Explicitly outside every P2-B slice

- Agent Runtime and Conversation source;
- Gateway domain, public inbound DTO/ports, Socket/CLI/RSC adapters, client/React source,
  public publishers/read models/status/inspection contracts, fixtures, package exports,
  root `package.json`/`tsconfig`, and module-boundary allowlists;
- legacy route selection, route contract, model/provider/tool/workspace authority logic;
- Runtime route-session implementation or public API;
- a new event bus, timer, filesystem/network/MCP/tool call, positive workspace authority,
  or stable-authentication claim.

Any need to edit an excluded path is `RETURN-SCOPE` and requires a new owner decision before
implementation continues. Do not widen this list opportunistically.

## Exact Public And Effective Parity Contract

For the same inputs and deterministic collaborators, shadow disabled, shadow enabled with
no seed, candidate failure, successful attachment, retained hold, failed transfer, and
successful private transfer must preserve the `7c57ff3` effective baseline except for
private binding calls.

Required equality evidence:

- Socket, CLI, RSC, public event, reply, approval, negotiation, coordination, run update,
  trace, status, inspection, error, log, and React payload key sets and values are deep-
  equal; no binding/seed/receipt/lease/revision/epoch/mode value appears;
- `PromptRunOpeningSnapshot`, `SubmitPromptRequest`, remembered request snapshot,
  continuation command/result, Runtime manifest, and run records have no new field;
- legacy route kind, route contract, topology, selected agents, workflow, model tier,
  provider/model selection, tool policy, workspace decision, and final answer are equal;
- effective provider/model/tool/MCP/shell/network/filesystem/workspace resolver and
  authority call counts, arguments, return values, and relative order are equal;
- the allowed extra calls are only private seed/registry/owner-fact and pure Runtime
  profile/transition evaluation calls required by this contract;
- Runtime route-session identity, opening count, abort count, close count, and close order
  are exact baseline, including pending approval, continuation, failure, duplicate settle/
  cancel, and close-throw paths;
- binding failure/absence never changes whether an effective request starts, waits,
  continues, completes, fails, cancels, publishes, or replies.

Snapshot fixtures may be used as test input, but no binding vocabulary may be added to a
committed public fixture. Private test-only in-memory objects stay in test source.

## Mandatory Lifecycle And Race Matrix

Each ordering uses a fresh record and the same exact correlation material. Tests must assert
both binding winner and unchanged effective/public effects.

### Candidate and attach failures

- shadow disabled/no seed -> no candidate/attach call;
- blank connection/team/user, invalid expiry, seed claim failure -> no reusable record;
- route absent, trace throw, collaboration throw/absence, preparation/orchestrator save
  throw -> candidate discarded once;
- attach throw -> candidate remains discardable and effective failure path unchanged;
- attach -> cancellation registration throw -> attached attempt cancelled once;
- late candidate discard after attach -> no-op.

### Attempt and terminal races

- normal settle -> terminal and terminal -> normal settle: one Runtime close; settle only
  releases, terminal closes binding;
- active cancel -> settle and settle -> active cancel: one cancellation-session claimant,
  one Runtime close, one binding winner;
- central cancelled -> attempt cancel and attempt cancel -> central cancelled: idempotent;
- store-save failure -> no terminal notification;
- terminal save -> persistence/quality/publisher throw: notification still attempted;
- terminal notification throw: original return/throw/reply remains unchanged;
- duplicate terminal/cancel/settle: deterministic no-op/rejection, no double cleanup;
- expiry before terminal and terminal before expiry: one final state.

### Holds

- approval wait -> submission settle: Runtime closes once, binding remains retained;
- handoff wait -> submission settle: same, with distinct retain reason;
- retain -> accept success/reject/apply failure/cancel: central terminal closes once;
- retain failure: wait/reply/public effects unchanged and binding later expires or terminal
  closes;
- retained cancel -> terminal and terminal -> retained cancel: one winner.

### Reservation and transfer

- reserve -> old completed save: terminal preserves reservation;
- old terminal -> reserve: reserve rejected;
- reservation failure -> old settlement and existing continuation still occur;
- Runtime allow -> consume and consume replay: first wins, replay fails;
- Runtime block/inactive/stop/throw -> no receipt/consume; existing continuation unchanged;
- terminal -> consume and consume -> stale predecessor terminal: one winner;
- predecessor cancel -> consume and consume -> predecessor cancel: one winner; predecessor
  cannot close successor;
- expiry -> consume and consume -> stale predecessor expiry: one winner;
- two reserves from one revision and two consumes of one reservation: exactly one success;
- reconnect, request/task/principal/orchestrator/sub-agent/coordination/policy/revision/receipt
  mismatch: fail closed without burning the rightful owner's receipt;
- successor cancellation registration throw after consume: successor attempt is cancelled
  once; no predecessor revival;
- owner-proof replay/cross-binding/derivation-epoch drift: no Runtime receipt or consume;
- repeated malformed operations still trigger bounded lazy expiry.

## Required Source-Negative Scans

Run these against each checkpoint diff and cumulatively against `7c57ff3`. Equivalent
commands may handle absent optional paths, but the report must record exit codes and
matches.

```sh
git diff --name-status 7c57ff3 -- \
  apps/components/generic-sub-domain/chat-gateway \
  apps/components/core-domain/agent-runtime \
  apps/components/core-domain/conversation \
  apps/web/react config/project-structure/module-boundary-map.mjs

git diff --exit-code 7c57ff3 -- \
  apps/components/core-domain/agent-runtime \
  apps/components/core-domain/conversation \
  apps/components/generic-sub-domain/chat-gateway/package.json \
  apps/components/generic-sub-domain/chat-gateway/adapters/inbound \
  apps/components/generic-sub-domain/chat-gateway/domain \
  apps/components/generic-sub-domain/chat-gateway/client \
  apps/components/generic-sub-domain/chat-gateway/rsc \
  apps/web/react config/project-structure/module-boundary-map.mjs

rg -n "PromptRunShadowModeBinding|ShadowModeTransition|seedReceipt|transitionReceipt|attemptCancellation|reserved_for_continuation|claimedPrincipal" \
  apps/components/generic-sub-domain/chat-gateway/adapters/inbound \
  apps/components/generic-sub-domain/chat-gateway/domain \
  apps/components/generic-sub-domain/chat-gateway/client \
  apps/components/generic-sub-domain/chat-gateway/rsc apps/web/react

rg -n "PromptRunShadowModeBinding|ShadowModeTransition|seedReceipt|transitionReceipt|attemptCancellation|reserved_for_continuation|claimedPrincipal" \
  apps/components/generic-sub-domain/chat-gateway/application/ports/inbound \
  apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/publisher \
  apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/status-report

rg -n "RuntimeRouteSession|AbortSignal|workspacePath|authorityRef|providerId|modelId|reasoning|prompt|content|excerpt" \
  apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.ts \
  apps/components/generic-sub-domain/chat-gateway/adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.ts \
  apps/components/generic-sub-domain/chat-gateway/application/use-cases/chat-prompt/prompt-run/lifetime

rg -n "prompt-run-shadow-mode-binding-registry|prompt-run/lifetime" \
  apps/components/generic-sub-domain/chat-gateway/package.json \
  apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/index.ts \
  apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/run/index.ts \
  config/project-structure/module-boundary-map.mjs

rg -n "@collab/feature-agent-runtime/(domain|application|composition)|RuntimeModePolicyCatalog" \
  apps/components/generic-sub-domain/chat-gateway

git diff -U0 7c57ff3 -- apps/components/generic-sub-domain/chat-gateway | \
  rg "^\+.*(contextReevaluated|capabilityReevaluated|budgetReevaluated|cancellationChecked|freshWorkerCostBudget).*true"

rg -n "\.(createCandidate|attach|retain|reserve|authorize|consume|terminal|cancelAttempt|releaseAttempt)\(" \
  apps/components/generic-sub-domain/chat-gateway --glob '!**/*.test.ts'
```

Expected results:

- changes stay inside the selected checkpoint allowlist;
- no binding vocabulary appears in public/inbound/domain/status/React surfaces;
- no forbidden value is retained by registry or owner-proof material; transient workspace
  input in the authorizer must be reviewed explicitly and never stored;
- no package/barrel/boundary export is added;
- no new Agent Runtime deep import or copied policy catalog appears;
- no added production literal successful checks appear;
- every production lifecycle call has exactly one named owner and corresponding integration
  test; there are no scattered opportunistic terminal/cancel calls.

Also scan serialized snapshots/events/errors/log arguments and inspect every match manually;
name-only scans cannot prove absence inside generic objects.

## Focused And Wide Validation

### P2-B0 focused gate

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-transition-authorizer.test.ts \
  application/use-cases/chat-prompt/prompt-run/lifetime/<owner-fact-tests>.test.ts \
  composition/prompt-run-shadow.providers.test.ts
```

### P2-B1 focused gate

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.test.ts \
  application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts \
  adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.test.ts \
  application/use-cases/chat-prompt/run/run-cancellation-workflow.service.test.ts \
  application/use-cases/chat-prompt/prompt-run/recording/prompt-run-transition-recording.test.ts \
  application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-waiting-response.test.ts \
  application/use-cases/chat-prompt/pre-execution/pre-execution-interruption-negotiation-opening.test.ts \
  application/use-cases/approvals/conclusion/workspace-approval-conclusion-application.test.ts \
  application/use-cases/approvals/workflow/workspace-approval-workflow.service.test.ts \
  composition/prompt-run-terminal-lifetime.integration.test.ts \
  composition/<p2b1-private-lifetime-integration>.test.ts
```

### P2-B2 focused gate

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.test.ts \
  application/use-cases/negotiation/workflow/coordination-workflow.service.test.ts \
  application/use-cases/chat-prompt/prompt-run/context/context-evidence-continuation.test.ts \
  application/use-cases/chat-prompt/chat-prompt-workflow.service.test.ts \
  application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts \
  application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-transition-authorizer.test.ts \
  adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.test.ts \
  composition/<p2b2-continuation-transfer-integration>.test.ts
```

Create the named missing focused tests; do not omit them because they do not exist at the
base revision.

### Wide gate after every checkpoint

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
npm --prefix apps/components/generic-sub-domain/chat-gateway run lint
npm --prefix apps/components/generic-sub-domain/chat-gateway run test
npm --prefix apps/components/generic-sub-domain/chat-gateway run build
PYTHONPYCACHEPREFIX=/tmp/orca-harness-em4-p2b-<slice>-pycache \
  node governance/governance-fitness.mjs
npx prettier --check <all touched files>
git diff --check
```

The cumulative final review reruns all B0/B1/B2 focused suites, the P2-A 61-test focused
suite, the wide gate, public/effective parity integration tests with shadow on/off, and all
source-negative scans. Record exact file/test counts and both orderings, not only PASS.

## Immediate RETURN Conditions

Return the active checkpoint without continuing if any of the following is true:

- a successful transition check, reason, active session, workspace fact, or evidence ref is
  hand-authored by the consumer rather than produced by a named owner;
- attachment occurs before the exact orchestrator exists, or any failure edge can leak an
  unattached/attached candidate beyond bounded expiry;
- normal submission settlement closes the logical binding or changes Runtime session
  identity/count/order;
- approval/handoff wait has no explicit retain owner, or retain reason is inferred from
  prompt/route/trace text;
- terminal notification occurs before a successful store save, is skipped after a
  successful terminal save because later existing work throws, or its error changes the
  existing result/public behavior;
- generic Promise settlement or `completed` status alone closes an exact reservation;
- reservation occurs after the old terminal transition, without a materialized command,
  or from request/team/user correlation alone;
- Runtime evaluation is reserve-time only, occurs after consume, uses stale predecessor
  seed/budget/context, or accepts caller literals as freshness proof;
- transfer copies a binding, leaves two active epochs, permits predecessor cleanup to close
  the successor, or permits replay/reconnect/mismatch reuse;
- a private failure suppresses or changes existing opening, wait, continuation,
  cancellation reply, persistence, event, trace, status, or final response;
- binding material appears in any DTO/event/trace/status/inspection/error/log/fixture/React
  value or in `PromptRunOpeningSnapshot`/continuation command/request snapshot;
- provider/model/tool/MCP/shell/network/filesystem/workspace-authority behavior changes;
- Agent Runtime, Conversation, Gateway domain/public surface, package exports, boundary
  maps, or legacy routing must change;
- storage becomes unbounded, expiry requires a timer/event bus, or cleanup has multiple
  scattered non-idempotent owners;
- a checkpoint is activated before its prerequisite independent PASS, or B0/B1/B2 are
  collapsed so owner facts, lifecycle hooks, and continuation transfer cannot be reviewed
  independently;
- D1 effective mode routing, D3 workspace authority, D4 public mode input, or D5 UI/event
  work is introduced.

## Acceptance Handoff

The next authorized task is P2-B0 only. Its implementation report must name every fact
owner and show that no production consumer exists. After independent
`PASS-DORMANT-OWNER-FACTS`, P2-B1 may activate attachment/cancellation/terminal/hold. After
independent `PASS-LIFETIME-HOOKS`, P2-B2 may activate reservation and successor transfer.
Only the cumulative independent `PASS-CONTINUATION-TRANSFER` may close P2-B and return EM4
to compatibility fan-in consideration.
