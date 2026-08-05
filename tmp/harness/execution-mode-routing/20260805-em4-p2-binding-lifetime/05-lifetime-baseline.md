# EM4-P2 Binding And Lifetime Baseline

## Verdict

`RETURN-LIFETIME-CONTRACT` — base `9a9275a` does not prove that
`PromptRunPreparedRouteExecution.start()` completes at a semantic terminal edge. It proves
only that the current Runtime route-session attempt no longer has awaited work. Production
approval and negotiation paths can return while the run remains resumable, so a shadow
continuation binding must not be closed from the existing submission `finally` without an
additional explicit retain/terminal/transfer contract.

This baseline changes no product source and creates no commit. The existing Runtime route
session, cancellation behavior, P1 private observer, and all public/effective behavior stay
unchanged.

## Scope And Inputs

- base revision: `9a9275a`
- accepted boundary:
  `../20260805-em4-shadow-boundary/80-em4-shadow-boundary-fan-in.md`
- Gateway design review:
  `../20260805-em4-shadow-boundary/20-gateway-shadow-integration-review.md`
- accepted P1 review:
  `../20260805-em4-p1-gateway-shadow/40-independent-re-review.md`
- inspected owners:
  - `ContinuablePromptRequests` and `ChatPromptWorkflowService`;
  - submission, prepared execution, route answering, approval, pre-execution, and
    coordination paths;
  - cancellation-session port, in-memory registry, cancellation workflow, and composition;
  - Agent Runtime route-session open/close and transition composition contracts;
  - terminal-lifetime, submission, continuation, approval, cancellation, and coordination
    tests.

## Current Lifetime Facts

### Runtime route-session lifetime is bounded and close-once

`PromptRunSubmissionWorkflow.send()` captures the opaque Runtime route session before any
later throwable work, registers it after an orchestrator run exists, awaits the selected
answerer, and settles or directly closes it in `finally`
(`prompt-run-submission-workflow.ts:52-125`).

`InMemoryPromptRunCancellationSessionRegistry` uses one synchronous `claim()` boundary.
The winner deletes the record before abort/close, so cancel/settle and duplicate calls
cannot close the same Runtime session twice. Its current nested `finally` also removes the
record when Runtime close throws.

This is valid for the current opaque execution attempt and must not be lengthened or used
as mode storage.

### Prepared-execution Promise completion is not a universal terminal edge

The await chain is:

```text
submission.send()
  -> preparedRouteExecution.start()
  -> routeAnswering.answer()
  -> selected model/status/workspace handler
```

`PromptRunPreparedRouteExecution.start()` returns `Promise<void>` and discards semantic
outcome (`prompt-run-prepared-route-execution.ts:29-40`). Route answering also returns
`Promise<void>` for every branch (`prompt-run-route-answering.ts:25-80`).

The production workspace-edit branch publishes a pending approval and then returns
(`workspace-edit-approval-review.ts:141-155`). A later approval workflow can accept,
reject, fail, or cancel that pending run. Pre-execution `request_approval` and
`handoff_review` similarly project `waiting_approval`, while other interruption kinds use
the same `completed` status even though context/coordination continuation can still be
created (`pre-execution-interruption.ts:49-82`). Therefore neither Promise settlement nor
`OrchestratorRun.status === 'completed'` is sufficient binding-terminal evidence.

The existing terminal integration test uses a synthetic deferred answerer for all route
kinds. It correctly proves that the Runtime session stays open until that answerer returns;
it does not exercise the production pending-approval handoff and does not prove a shadow
continuation binding should close at the same point.

### Continuation currently correlates by request ref only

`ContinuablePromptRequests` keeps mutable-map entries for request refs, task refs, and
copied request snapshots. `prepareContinuation()` accepts a continuation whenever the
server request ref resolves (`context-evidence-continuation.ts:17-70`). It does not check a
mode binding, expiry, lifecycle state, connection identity, task equality, coordination
correlation, or Runtime transition.

`ChatPromptWorkflowService.resumeWithContextEvidence()` does receive the server-side
`client`, but currently calls `prepareContinuation(command)` without `client.id`
(`chat-prompt-workflow.service.ts:40-59`). The only server-created connection identity in
the port is `ChatPromptClientConnectionPort.id`. `teamId` and `userId` are public submit
fields and cannot independently be described as an authenticated principal. Reconnectable
principal continuity requires a separate authentication contract and is outside P2.

### P1 has no binding carrier yet

The P1 observer deliberately returns `void`; it records a sanitized private observation
but does not expose selected mode/profile material to submission or continuation. P2 must
not re-run or duplicate the Runtime policy in a second Gateway owner. A binding seed must
come from the existing P1 selection/derivation path through a composition-private return
contract, while the public opening snapshot remains unchanged.

## Required Owner Decision Before Product Work

The accepted P2 wording requires both of these properties:

1. a binding lease closes behind the existing cancellation registry atomic claim; and
2. implementation stops if prepared-execution Promise completion leaves a resumable run.

The current source triggers property 2. Product implementation must remain stopped until
Gateway accepts an explicit semantic lifetime contract. The recommended contract separates
the two resources while preserving one close-once owner per resource:

| Resource                           | Open owner                                   | Retain edge                                             | Terminal owner                                      | Required close behavior                              |
| ---------------------------------- | -------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------- | ---------------------------------------------------- |
| Runtime route session              | effective route collaboration                | only while the current awaited route attempt executes   | existing cancellation registry claim                | abort/close exactly once on attempt settle or cancel |
| shadow binding candidate           | P1 shadow readiness, returned privately      | submission stack until orchestrator registration        | submission before registration                      | discard only; no registry leak                       |
| active shadow continuation binding | binding registry after orchestrator creation | approval, handoff-review, context, or coordination hold | explicit semantic settlement/expiry/cancel/transfer | close/supersede old lease exactly once               |
| transferred continuation binding   | atomic validated continuation claim          | successor prompt attempt                                | successor settlement/expiry/cancel/transfer         | old binding cannot be reused                         |

The lifecycle vocabulary should be closed and immutable, for example
`selected | retained | claimed | cancelled | expired | closed`. A current-attempt cleanup
lease may be handed to the cancellation registry only if its normal-settle operation can
distinguish `terminal` from `continuable`. Calling one unconditional `close()` from the
current submission `finally` is rejected.

The terminal decision must be an explicit private value such as:

```ts
type PromptRunAttemptDisposition =
  | { readonly kind: 'terminal'; readonly outcome: 'completed' | 'failed' | 'rejected' }
  | { readonly kind: 'continuable'; readonly hold: 'approval' | 'context' | 'coordination' };
```

Do not infer this value from public event names, prompt text, route kind alone, or generic
run status. The production handler that creates the hold owns the disposition.

## Exact Contract And File Slice After The Decision

The following is the bounded implementation touch set. If a correct implementation needs
public DTOs, package exports, React, Agent Runtime source, Conversation source, provider or
tool calls, workspace authority, or a second Runtime policy catalog, return again.

### New private contracts and adapter

- `application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.ts`
  - immutable binding seed/record types;
  - `register`, `resolveForContinuation`, `transfer`, `settle`, `cancel`, and `expire`;
  - opaque, idempotent cleanup/transfer lease;
  - exact server request, `client.id`, original team/user snapshot, optional task,
    orchestrator/coordination, policy version, mode, capability/workstream, evidence-ref,
    state, and expiry correlation.
- `adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.ts`
  - copied/deep-frozen records;
  - one atomic claim per terminal or transfer race;
  - bounded capacity and deterministic expiry;
  - no request content, path, provider/model value, authority ref, secret, or Runtime route
    session storage.
- matching adapter unit test.

### Existing P1 carrier and opening path

- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.ts`
  returns a sanitized private binding seed in addition to recording P1 observation; it
  still cannot affect effective routing.
- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness-collaborators.ts`
  changes the private observer return type only.
- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-opening-readiness.ts`
  carries the seed only through a private/internal opening result; public publishers and
  submit contracts remain unchanged.
- corresponding P1 readiness/opening differential tests prove fail-safe fallback and
  unchanged legacy output.

### Continuation validation and transition

- `application/use-cases/chat-prompt/prompt-run/context/context-evidence-continuation.ts`
  consults the companion binding registry before reusing mode material. Resolution must
  match server request ref, `client.id`, original team/user snapshot, optional task,
  expected orchestration/coordination correlation, active state, and expiry, then invoke
  the already-bound `EvaluateRuntimeModeTransition` port and atomically transfer on allow.
- `application/use-cases/chat-prompt/chat-prompt-workflow.service.ts`
  supplies `client.id`; it must preserve the existing request snapshot behavior.
- their focused tests cover request-ref-only rejection, connection/principal/task mismatch,
  expiry, cancelled/closed state, Runtime block/throw, and successful one-time transfer.

No public continuation command field is added.

### Attempt disposition and cleanup ownership

- `application/use-cases/chat-prompt/prompt-run/prepared/prompt-run-prepared-execution-flow.ts`
  preserves its existing prepared/interruption result instead of letting upper layers erase
  semantic outcome.
- `model-reply/model-reply-response.ts`, `status-report/status-report-response.ts`, and
  `workspace-edit/workspace-edit-approval-readiness.ts` return a private attempt
  disposition.
- `prompt-run/route/prompt-run-route-answering.ts` and its collaborator types propagate it.
- `prompt-run/prepared/prompt-run-prepared-route-execution.ts` and its collaborator types
  propagate it.
- `prompt-run/submission/prompt-run-submission-workflow.ts` registers the binding after an
  orchestrator exists, transfers ownership only after cancellation registration succeeds,
  and settles Runtime session plus binding according to the explicit disposition.
- `application/ports/outbound/run/prompt-run-cancellation-session-registry.ts` and
  `adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.ts` accept
  the optional private lease and preserve the existing synchronous atomic claim. Cleanup
  order is abort, Runtime close, binding cleanup in nested `finally` blocks.
- approval, coordination, failure, and cancellation owners that create or settle a retain
  disposition must call the binding registry explicitly. Likely bounded hook sites are
  `workspace-edit-approval-review.ts`,
  `approvals/workflow/workspace-approval-decision-workflow.service.ts`,
  `negotiation/workflow/coordination-workflow.service.ts`,
  `prompt-run/failure/prompt-run-failure-response.ts`, and
  `run/run-cancellation-workflow.service.ts`. If these hooks cannot share one atomic
  registry owner, stop instead of scattering close logic.

### Composition only

- `composition/chat-gateway.tokens.ts` adds one private registry token.
- `composition/prompt-run-shadow.providers.ts`,
  `composition/prompt-run-workflow.providers.ts`, and
  `composition/prompt-run-submission.providers.ts` bind the one singleton registry and the
  existing Runtime transition port.
- provider tests prove the singleton is shared by submit, continuation, approval,
  coordination, failure, and cancellation owners.

Do not edit `package.json`, package/root entrypoints, Socket/CLI/RSC request types, public
events, status/inspection/trace projections, React, Agent Runtime, Conversation, gate
authority, provider/model/tool execution, or workspace mutation paths.

## Cleanup Ownership Matrix

| Scenario                                                | Submission owns before registration | Cancellation registry owns Runtime session | Binding registry action                                     | Expected proof                                 |
| ------------------------------------------------------- | ----------------------------------: | -----------------------------------------: | ----------------------------------------------------------- | ---------------------------------------------- |
| opening throws                                          |                          no binding |                          no session record | none                                                        | no leak/calls                                  |
| route unavailable                                       |                      candidate only |                          no session record | discard candidate                                           | public result unchanged                        |
| preparation throws before binding register              |                      candidate only |                       direct Runtime close | discard candidate                                           | Runtime close once                             |
| binding register succeeds, cancellation register throws |                                 yes |                      no ownership transfer | close binding then direct Runtime close in nested `finally` | both attempted once under either throw         |
| normal model/status completion with no hold             |                         transferred |                                        yes | terminal settle                                             | both close once                                |
| pre-execution approval/handoff hold                     |                         transferred |             closes current Runtime attempt | retain binding                                              | later continuation/settlement can claim        |
| workspace approval pending                              |                         transferred |             closes current Runtime attempt | retain binding                                              | approve/reject/fail/cancel owns later settle   |
| context/coordination continuation                       |                                  no |         old Runtime attempt already closed | validate and atomically transfer/supersede                  | old request cannot reuse binding               |
| cancel while active                                     |                                  no |                   cancel wins atomic claim | cancel binding in nested finally                            | abort/Runtime/binding once                     |
| cancel after retain                                     |                                  no |                     Runtime already closed | binding cancel wins its claim                               | binding once, no Runtime re-close              |
| settle versus cancel race                               |                                  no |                                 one winner | same winner or coordinated binding claim                    | no leak/double close                           |
| transfer versus terminal/expiry race                    |                                  no |                  independent prior attempt | one binding claim winner                                    | either successor or terminal, never both       |
| Runtime close throws                                    |                                  no |                     record already claimed | binding cleanup still runs                                  | both attempts observed                         |
| binding cleanup throws                                  |                                  no |                     record already claimed | error contained privately                                   | Runtime close count and public reply unchanged |

## Required Tests

### Lifetime and race tests

- normal completion, route unavailable, opening failure, preparation failure, and binding
  registration failure;
- production approval waiting retains binding after submission returns;
- approval accept, reject, apply failure, and cancellation close once;
- completed-but-context-resumable flow retains then transfers once;
- active cancel versus settle, retained cancel versus transfer, terminal versus transfer,
  expiry versus transfer, duplicate cancel, and duplicate settle;
- Runtime close throw still invokes binding cleanup; binding cleanup throw does not skip
  Runtime close or suppress the user's cancellation reply;
- no active/retained record remains after terminal settlement or expiry.

### Binding security tests

- request ref alone cannot resolve;
- `client.id`, original team/user snapshot, optional task, orchestration/coordination refs,
  active state, and expiry all match;
- missing, malformed, expired, cancelled, closed, principal/connection-mismatched, or
  task-mismatched inputs fail closed to normal precedence;
- Runtime transition block, throw, malformed decision, policy-version mismatch, or missing
  safety marker cannot elevate mode;
- successful transfer is one-time and old mode material cannot be replayed;
- stored arrays/objects are copied and deeply frozen; caller mutation has no effect.

### Effective/public parity and source-negative tests

- shadow on/off, binding present/absent, transition allow/block, and cleanup throw produce
  identical legacy route/profile/topology/model/tool/workspace decisions and provider/tool/
  authority call counts;
- public SubmitPrompt, Socket, CLI, RSC, event, trace, status, inspection, and React payload
  key sets remain identical;
- binding records never reach publishers, logs, errors, inspection, or JSON fixtures;
- source scans reject Agent Runtime deep imports, a second Gateway Runtime catalog,
  `runtimeRouteSession` inside binding storage, and binding/mode fields in public carriers;
- package export map, root facade, feature composition allowlist, and module boundary map
  remain unchanged.

## Validation Performed

Focused current-behavior suite:

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  application/use-cases/chat-prompt/prompt-run/context/context-evidence-continuation.test.ts \
  adapters/outbound/memory/in-memory-prompt-run-cancellation-session-registry.test.ts \
  application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts \
  composition/prompt-run-terminal-lifetime.integration.test.ts \
  application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-readiness.test.ts \
  application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-review.test.ts \
  application/use-cases/negotiation/workflow/coordination-workflow.service.test.ts
```

Result: `PASS` — 7 files / 29 tests.

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
```

Result: `PASS`.

The first governance run reached the known host Python bytecode-cache write restriction
outside the workspace. Re-running with a workspace-safe cache prefix passed:

```sh
env PYTHONPYCACHEPREFIX=/tmp/orca-harness-p2-pycache \
  node governance/governance-fitness.mjs
```

Result: `PASS`.

These checks validate the baseline only. They do not satisfy the missing semantic terminal
contract.

## Handoff

Do not dispatch a P2 product implementer against the unconditional current-finally design.
First accept the explicit attempt-disposition and continuation-lifetime owner contract,
then implement the bounded file slice above, run the full race/parity/source-negative
matrix, and require an independent review before D1 remains eligible.
