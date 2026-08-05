# EM4-P2 Revised Lifetime Owner Decision Independent Review

## Verdict

`PASS-BOUNDED` — the revised owner decision resolves the terminal-edge blocker recorded in
`05-lifetime-baseline.md` and `10-terminal-proof-return.md`. The accepted design no longer
equates submission Promise settlement with logical run termination. It gives the existing
Runtime route session and the shadow continuation binding separate owners, introduces a
pre-terminal one-shot reservation for the completed-but-resumable exception, and keeps D1
closed through both implementation slices and final EM4 validation.

No product source or plan was edited by this review, and no commit was created. This pass
accepts only the internal owner contract and ordered P2-A/P2-B implementation boundary. It
does not accept either implementation in advance and does not authorize effective mode
routing, a public mode carrier, positive workspace authority, legacy routing deletion, or
D3-D5.

## Reviewed Inputs

- base product revision: `9a9275a`
- `05-lifetime-baseline.md`
- `10-terminal-proof-return.md`
- `15-terminal-lifetime-alternative-design.md`
- `20-lifetime-owner-decision.md`
- modified EM4 binding-and-lifetime addendum and stop conditions in
  `docs/plan/harness-execution-mode-routing/harness-execution-mode-routing-implementation-plan.md`
- current Gateway submission, prepared execution, route answering, continuation,
  negotiation/coordination, approval, cancellation, run-transition recording, composition,
  and Runtime transition binding source/tests.

## Finding Disposition

### F1 — PASS: the two lifetimes are now explicit and non-overlapping

The current source proves that `PromptRunSubmissionWorkflow.send()` settles the opaque
Runtime route session after the selected awaited handler returns. The production
workspace-approval handler can return after publishing a pending approval, and
pre-execution paths can remain resumable. The revised contract correctly preserves the
existing Runtime close point instead of lengthening it across a user wait.

The shadow binding is now a separate logical resource. Submission owns only an unattached
candidate; the private registry owns an attached binding; terminal/cancel/expiry closes it;
and a validated reservation can move the same logical binding to a successor. The Runtime
session is forbidden from binding storage and is never reopened by approval or
continuation. This directly resolves the original RETURN without changing effective
execution lifetime.

### F2 — PASS: the current run-transition seam can be the single terminal delivery point

Production orchestrator state changes flow through `RunRegistryService` to
`PromptRunTransitionRecording.updateOrchestrator()`. Direct production store saves outside
that transition seam are limited to opening/binding and reasoning recording; terminal
patches use the transition recorder. The seam therefore covers normal response completion,
failure, approval conclusion, coordination cancellation/completion, and user cancellation
without adding a broad event bus.

The implementation ordering is mandatory:

```text
derive next terminal orchestrator
  -> saveOrchestratorRun(next) succeeds
  -> attempt existing persistence / quality / publisher work
  -> finally invoke private terminal lifetime notification
  -> swallow notification failure
```

No terminal notification may run when the store save fails. Once the save succeeds, a
later persistence, quality, or publisher throw must not skip notification; notification
failure must not replace the existing return/throw/public behavior. Only
`completed | failed | cancelled` is delivered. `waiting_approval` remains a hold.

### F3 — PASS: reservation-before-terminal closes the completed-but-resumable race

The current `NegotiationResolutionWorkflowService.apply()` constructs the complete
`CoordinationExecutionConclusion` before `settleCoordinationResolution()` applies run
transitions. This is a valid narrow reservation hook. When and only when the conclusion
contains a materialized `ContextEvidenceContinuationCommand`, P2-B can reserve the old
binding before the old orchestrator completion is saved. The central terminal hook then
observes `reserved_for_continuation` and does not close it.

The normative ordering for implementation is:

```text
materialize command
  -> exact-correlate eligible attached/retained old binding
  -> atomically reserve with old record revision
  -> apply old run transitions
  -> prepare existing continuation snapshot
  -> re-derive/re-evaluate Runtime transition material
  -> atomically consume the same reservation and carry one opaque lease
  -> attach the same logical binding after successor orchestrator creation
```

The alternative report's optional reserve-time transition check does not replace the
modified plan's consume-time Runtime re-evaluation. The transition must succeed before
the reservation changes to consumed/successor ownership. A two-phase token or record
revision is required so terminal, expiry, cancellation, and consume races have one winner.
No continuation command means no reservation.

If continuation snapshot recovery or transition validation fails, the existing
continuation result remains effective and only shadow binding reuse fails closed. The
reservation is explicitly closed or left to bounded deterministic expiry; it cannot be
replayed.

### F4 — PASS: `claimedPrincipal` is exact correlation, not authority

The current boundary supplies `client.id` as the only server-observed connection identity;
`teamId` and `userId` come from the public prompt request. Naming the tuple
`claimedPrincipal` is accurate:

```text
client.id + claimed team id + claimed user id + optional original task id
```

P2 must copy, validate as non-blank, and freeze all present values. A blank component
produces no reusable seed. Reservation additionally exact-matches server request,
orchestrator, sub-agent, and coordination refs from the materialized command. Consumption
matches the copied original snapshot and policy version, active/reserved state, expiry,
and Runtime transition result. Task correlation is by stable task ID, not mutable task
status.

Request-ref-only, team/user-only, reconnect, mismatch, malformed material, expiry,
cancel/close, transition rejection/throw, or replay cannot supply a bound mode. The
ordinary existing continuation snapshot behavior remains effective; only private shadow
reuse is denied. Cross-connection reuse stays out of scope until a stable authenticated
principal port is separately approved.

### F5 — PASS: Runtime ownership remains intact

The existing Gateway inbound token and composition binding already expose
`EvaluateRuntimeModeTransition`; no Agent Runtime deep import, second Gateway policy
catalog, package export, or module-boundary change is needed. A binding seed may retain
only the immutable, value-free Runtime-owned material required for re-derivation and
transition validation: mode, policy version, capability requests/decision, canonical
workstreams, workspace state enum, budget, safety markers, and evidence refs.

It must not retain prompt content, workspace path, authority, provider/model selection,
tool payload, Runtime route session, AbortSignal, or a mutable owner envelope. Fresh
transition checks must reflect work actually performed; Gateway cannot set reevaluation
booleans to true without re-deriving/validating the corresponding material.

### F6 — PASS: P2-A and P2-B are coherent independent gates

P2-A is a dormant kernel slice. It can add private contracts, the bounded atomic adapter,
immutable seed generation, lazy expiry/eviction, state-machine tests, and one composition
singleton. It must not attach a candidate, consult it from continuation, change
cancellation, or install terminal/approval/coordination consumers. The disabled P1
observer yields no candidate.

P2-B is the only activation of private lifecycle consumers. It attaches after the
orchestrator exists, adds hold/terminal/cancel/reserve/consume hooks, and proves public and
effective parity. P2-A's independent PASS and checkpoint commit are prerequisites for
P2-B. P2-B must RETURN if any production path lacks one named owner or if cleanup becomes
scattered rather than coordinated through the singleton registry and terminal seam.

This split allows the state machine and security boundary to be reviewed without changing
current request behavior, then limits integration review to ownership and parity.

### F7 — PASS: D1 and later decisions remain closed

The plan and owner decision both state that P2-A and P2-B require different-agent reviews,
then a final P2/EM4 compatibility fan-in. D1 can only be reconsidered after all of that
evidence passes. D3 positive workspace authority, D4 public input, and D5 workflow
observation/UI remain separate and are not implied by this owner pass.

## Mandatory P2-A Evidence

- exact plain-object input validation, copied/deep-frozen seed and record material;
- non-blank claimed-principal tuple and stable task-ID correlation;
- closed state transitions and illegal-transition rejection;
- deterministic injected clock, lazy expiry on every registry operation, and bounded
  oldest-record eviction;
- atomic reserve/consume/terminal/cancel/expiry race winners and idempotent cleanup lease;
- one-shot reservation with record revision/CAS semantics;
- Runtime transition material is owner-derived and value-free;
- no registry call from production request, cancellation, approval, coordination, or
  terminal paths;
- no public carrier/export/read model and no effective/provider/tool/workspace calls.

## Mandatory P2-B Evidence

- unattached candidate discard on route absence, opening/preparation/register failure, and
  cancellation-registration throw;
- attachment only after server orchestrator creation;
- unchanged Runtime session identity, close counts, and ordering for normal, pending,
  failed, cancelled, duplicate, and close-throw cases;
- approval/handoff wait retains the binding while current Runtime attempt closes;
- approval accept/reject/apply-failure/cancel closes once through terminal delivery;
- reservation occurs before the old completed save, and terminal delivery preserves only
  that exact reservation;
- successor transition re-evaluation precedes atomic consume/attach; old correlation cannot
  replay;
- request-only, reconnect, principal/task/ref mismatch, expiry, malformed/rejected/thrown
  transition all fail closed without suppressing the existing continuation;
- terminal-versus-consume, expiry-versus-consume, active-cancel-versus-settle, and retained-
  cancel-versus-terminal races have exactly one binding winner;
- Runtime close throw still attempts binding cancel; binding cleanup throw does not change
  Runtime count or suppress the cancellation reply;
- P1 shadow on/off and P2 binding present/absent produce identical public payloads and
  effective route/profile/topology/provider/tool/workspace/authority calls;
- source-negative scans find no binding material in public events, traces, status,
  inspection, errors, logs, fixtures, React, package exports, or Runtime route-session
  storage.

## Return Conditions

Return P2 immediately if implementation:

- treats Promise return or generic `completed` status alone as binding terminal;
- consumes a reservation before a successful Runtime transition re-evaluation;
- permits request-ref-only, claimed-team/user-only, reconnect, or blank-principal reuse;
- copies rather than atomically moves a binding during successor transfer;
- notifies terminal before store save or can skip notification after a successful terminal
  save because later work throws;
- changes current Runtime attempt lifetime or reuses its opaque session for binding state;
- requires public DTO/event/trace/status/inspection/React changes, a broad event bus,
  package exports, Agent Runtime/Conversation edits, provider/model/tool calls, or positive
  workspace authority;
- allows cleanup failure to alter persistence, public replies, cancellation response, or
  effective legacy execution;
- combines P2-A and P2-B before dormant-kernel independent acceptance;
- reopens D1 before complete P2 and EM4 compatibility fan-in PASS.

## Validation

Focused baseline suite:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/prompt-run/recording/prompt-run-transition-recording.test.ts \
  application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.test.ts \
  application/use-cases/negotiation/workflow/coordination-workflow.service.test.ts \
  application/use-cases/chat-prompt/prompt-run/context/context-evidence-continuation.test.ts \
  adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.test.ts \
  application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts \
  composition/prompt-run-terminal-lifetime.integration.test.ts \
  application/use-cases/chat-prompt/run/run-cancellation-workflow.service.test.ts
```

Result: `PASS` — 8 files / 36 tests.

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
```

Result: `PASS`.

```sh
env PYTHONPYCACHEPREFIX=/tmp/orca-harness-p2-owner-review-pycache \
  node governance/governance-fitness.mjs
```

Result: `PASS`.

Formatting and `git diff --check` are run after this report is materialized.

## Handoff

The owner decision is sound and may advance to P2-A only. P2-A must remain dormant and
receive its own independent review and checkpoint commit before P2-B is dispatched. This
review does not advance D1.
