# EM4-P2 Terminal Proof Return

## Verdict

`RETURN-TERMINAL-EDGE` — EM4-P2 product implementation must not start from base commit
`9a9275a`. `PromptRunPreparedRouteExecution.start()` is not a universal prompt-run
terminal edge. In the production workspace-edit branch it returns after creating and
publishing a pending approval, while a later approval workflow can resume the run and
apply the edit.

The existing Runtime route-session lifetime remains unchanged. A shadow continuation
binding must not be attached to the current submission `finally` or cancellation-session
record because those resources settle before the resumable approval/continuation lifetime
ends.

No product source, public contract, Agent Runtime source, or Conversation source was
changed. No commit was created.

## Controlling Inputs

- base commit: `9a9275a`
- `../20260805-em4-shadow-boundary/20-gateway-shadow-integration-review.md`
- `../20260805-em4-shadow-boundary/30-policy-security-compatibility-review.md`
- `../20260805-em4-shadow-boundary/80-em4-shadow-boundary-fan-in.md`
- `../20260805-em4-p1-gateway-shadow/40-independent-re-review.md`

The Gateway integration review explicitly requires RETURN when the prepared execution
Promise can finish while the run remains resumable. This report applies that stop
condition before creating a binding registry, lease, provider, or lifecycle integration.

## Terminal-Edge Evidence

### The await chain ends at the selected answer handler

`PromptRunSubmissionWorkflow.send()` awaits `preparedRouteExecution.start()` and then
settles the current cancellation record in `finally`
(`prompt-run-submission-workflow.ts:98-124`). `PromptRunPreparedRouteExecution.start()`
only awaits `routeAnswering.answer()` (`prompt-run-prepared-route-execution.ts:29-40`).

`PromptRunRouteAnswering.answer()` in turn awaits the workspace approval preparer and
returns immediately after that call (`prompt-run-route-answering.ts:44-58`). This proves
handler completion, not semantic run completion.

### Production workspace approval remains resumable after return

`WorkspaceEditApprovalReadiness.prepare()` awaits planning and approval review, then
returns (`workspace-edit-approval-readiness.ts:86-111`). The waiting response performs the
important non-terminal action: it updates the run, stores a pending approval, publishes
`approval_requested`, and returns (`workspace-edit-approval-waiting-response.ts:67-97`).

The later `WorkspaceApprovalWorkflowService.accept()` retrieves that pending state,
transitions the sub-agent back to running, applies the workspace plan, and only then emits
a completed or failed conclusion (`workspace-approval-workflow.service.ts:54-128`). Reject
also settles through the later approval workflow. Therefore the earlier submission
Promise cannot own a continuation binding's terminal close.

### Run status alone is also not a safe terminal hook

`PreExecutionWaitingState` maps `request_context`, `guardrail`, and `stop` to the same
`completed` run status; only approval/handoff review use `waiting_approval`
(`pre-execution-interruption.ts:68-83`). Context evidence continuation is nevertheless an
existing supported follow-up path through `ContinuablePromptRequests` and
`ChatPromptWorkflowService.resumeWithContextEvidence()`.

Consequently, a generic `OrchestratorRun.status === completed` observer would prematurely
close a binding needed for a valid context continuation. Terminal ownership needs an
explicit semantic disposition, not inference from Promise settlement or status alone.

### Existing terminal test does not establish production approval lifetime

`prompt-run-terminal-lifetime.integration.test.ts:261-315` replaces all three answerers,
including `prepareWorkspaceEditApproval`, with one synthetic deferred Promise. It proves
the Runtime route session is retained until the supplied answerer returns, but it does not
exercise the production pending-approval handoff. The separate real-interruption case
correctly proves the existing Runtime session closes after its response; it does not prove
that a future continuation binding should close at the same point.

## Required Distinct Lifetimes

### Existing Runtime route session

Keep the current behavior:

1. opened by effective route collaboration;
2. registered after the orchestrator run exists;
3. atomically claimed by cancel or submission settlement;
4. aborted and closed exactly once by the existing cancellation registry.

P2 must not lengthen this effective execution session, reopen it for approval resolution,
or use it as shadow mode storage.

### Shadow continuation binding

The binding has a longer semantic lifetime and must remain active through a legitimate
pending approval, context request, or coordination handoff. It closes only on one of these
explicit outcomes:

- terminal success, failure, rejection, or cancellation with no continuation hold;
- expiry;
- explicit close; or
- atomic supersession/transfer to a validated continuation binding.

Attaching this lease as `terminalCleanup` to the current cancellation registry would close
it from submission `finally` as soon as the approval request handler returns. That violates
principal/correlation-bound continuation reuse and is therefore rejected for the current
architecture.

## Minimal Additional Owner Decision

Before P2 can resume, Chat Gateway needs one explicit internal lifecycle-owner checkpoint.
The recommended minimal contract is a composition-private
`PromptRunContinuationBindingLifetime` port backed by one atomic registry. It must own:

```text
register(run/request correlation, binding lease)
retain(reason: approval | context | coordination)
settle(outcome: completed | failed | rejected | cancelled)
transfer(validated old correlation -> new server request correlation)
expire/close
```

The checkpoint must decide and test the exact semantic hook sites and ordering:

1. submission owns lease cleanup until registration with an orchestrator succeeds;
2. production approval/context/coordination opening records an explicit retain disposition;
3. approval resolution, non-resumable response completion, failure, and cancellation emit
   explicit terminal dispositions;
4. `prepareContinuation()` validates principal, request, optional task, active state,
   expiry, and Runtime transition before an atomic transfer/supersession;
5. each terminal/transfer race claims and closes the old lease exactly once;
6. observer/lease failure never changes effective run state, public replies, events, or
   the existing Runtime-session close count.

This is preferable to a bare `RunRegistryService.updateOrchestratorRun()` hook because the
same `completed` status currently represents both non-resumable completion and resumable
context interruption. The new owner contract may use run updates as a delivery mechanism
only after it carries an explicit continuation disposition or consults an authoritative
hold owned by the approval/coordination workflow.

The checkpoint remains Gateway-internal. It must not add a SubmitPrompt, Socket, CLI, RSC,
event, trace, status, inspection, React, provider, model, tool, workspace, or authority
field.

## Required Evidence Before Resuming P2

- a production workspace-approval test proving submission return retains the binding;
- approve, reject, apply-failure, and cancel tests closing it exactly once;
- a completed-but-context-resumable test proving the binding remains active;
- valid principal/task/expiry/Runtime-transition continuation transfer coverage;
- invalid, expired, cancelled, closed, and principal-mismatched continuation rejection;
- terminal-versus-transfer and cancel-versus-settle race coverage;
- unchanged Runtime route-session close counts for no-route, preparation failure, normal,
  approval waiting, cancellation, duplicate cancellation, and close-throw paths;
- unchanged effective/public DTOs, events, provider/tool/workspace behavior, and P1
  report-only selection.

## Validation Performed

```sh
npm --prefix apps/components/generic-sub-domain/chat-gateway run test -- \
  composition/prompt-run-terminal-lifetime.integration.test.ts \
  application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.test.ts \
  application/use-cases/chat-prompt/workspace-edit/workspace-edit-approval-readiness.test.ts \
  domain/prompt-run/pre-execution/pre-execution-interruption.test.ts \
  application/use-cases/chat-prompt/prompt-run/context/context-evidence-continuation.test.ts
npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck
```

Result: `PASS` — 5 files / 20 tests and Gateway typecheck. These results confirm current
behavior; they do not convert the prepared execution Promise into a terminal edge.

## Handoff

Record and approve the Gateway continuation-lifetime owner contract before dispatching a
new P2 implementation slice. Until that decision identifies explicit retain, terminal,
and transfer hooks, keep P2 at RETURN and do not add the binding registry or attach a
shadow lease to current submission/cancellation cleanup.
