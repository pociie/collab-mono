# EM4 P2-B2-B reserved-successor candidate-suppression preflight

## Decision

`PASS-B2B-SUPPRESSION-DESIGN`

Revision `60982ef` can support an exact, process-local reserved-successor lane without changing the
effective continuation contract or adding a public carrier. The safe design must suppress all
three ordinary B1 edges—opening-seed staging, candidate creation, and candidate attachment—for the
same exact ready request identity. Suppressing only `createCandidate()` is insufficient because it
leaves an ordinary opening seed staged; activating reserve without the suppression lane is the
forbidden old-reservation/new-binding overlap.

This decision approves the suppression design for B2-B implementation planning only. It does not
approve production activation by itself, the run-cancellation authority, transition authorization,
`consume()`, attempt transfer, or B2-C.

## Controlling state

- implementation base and current `HEAD`: `60982ef` (`feat(chat-gateway): add dormant continuation
reservation seam`);
- B2-A final decision: `PASS-DORMANT-RESERVATION-SEAM` in review 85;
- owner decision: `PASS-RESERVATION-OWNER` in review 86;
- controlling B2 synthesis: documents 72, 75, and 79.

At this base the negotiation seam can call `reserveForContinuation()` but production composition
does not inject it. The prepared-successor authority, fresh-continuation readiness, reservation
challenge, and transition-receipt issuer exist but have no active continuation consumer. There is
no production `consume()` or transition `authorize()` call.

## Current effective and B1 path

The current path is:

```text
Coordination resolution
  -> complete continuation command
  -> dormant optional reserve seam
  -> old-run settlement and terminal
  -> CoordinationWorkflowService publishes existing state
  -> void resumeWithContextEvidence(client, same command object)

ChatPromptWorkflowService.resumeWithContextEvidence
  -> ContinuablePromptRequests.prepareContinuation(command)
  -> missing: existing rejection + false
  -> ready: exact SubmittedPromptRequest object
  -> send(client, request)

PromptRunSubmissionWorkflow.send
  -> openingReadiness.prepare(request)
       -> workspace/root/write-access resolution
       -> deterministic route/workflow context
       -> remember request
       -> shadow observe
       -> lifetimeOwner.stageOpeningSeed                  [B1 edge 1]
  -> lifetimeOwner.createCandidate                       [B1 edge 2]
  -> route collaboration
  -> route execution preparation/persisted orchestrator
  -> lifetimeOwner.attach(candidate, persisted run id)   [B1 edge 3]
  -> cancellation-session registration
  -> existing prepared execution
```

Source anchors are:

- actual continuation materialization and send:
  `chat-prompt-workflow.service.ts:40-63`;
- ordinary observe/stage after the effective opening has been prepared:
  `prompt-run-opening-readiness.ts:45-123`;
- candidate creation immediately after opening:
  `prompt-run-submission-workflow.ts:55-79`;
- attachment only after the successor orchestrator is persisted:
  `prompt-run-submission-workflow.ts:109-133`.

The continuation request preserves the original request reference and task while adding context
evidence. Opening still performs a new workspace observation and routing pass. Therefore B2-B must
not bypass or replace opening readiness; it may change only which private shadow-binding opening
collaborator is selected.

## Selected private lane

### Single coordinator

Add one singleton, application-private
`PromptRunShadowModeContinuationTransferCoordinator`. It owns no public DTO and no registry
handle/revision/epoch. It collaborates with:

- the existing lifetime owner for exact live reservation identity and later bounded abandonment;
- the existing prepared-successor issuer/claimant pair;
- `PromptRunShadowModeContinuationReadiness` for fresh successor facts.

The coordinator exposes narrow internal roles from the same object:

1. the B2-A `NegotiationContinuationReservation.reserve()` role;
2. actual-ready command/request binding for `ChatPromptWorkflowService`;
3. exact submission-lane claim for `PromptRunSubmissionWorkflow`.

Using one singleton is important: the object that makes reserve production-reachable is also the
only object capable of identifying the request whose ordinary binding must be suppressed.

### Exact command identity

Extend the lifetime owner with a weak command-identity index installed only after successful
reservation. The weak entry points to the existing attached object and is not a second state owner.
Every lookup must revalidate:

- the old-orchestrator strong map still points to the same attached object;
- the current revision/state/expiry remains reservation-owned;
- the exact command object and the immutable snapshot stored at reserve still agree;
- current server-observed connection and copied principal agree for authority.

Stale weak entries after expiry or capacity eviction provide no authority. A command clone,
serialization, or reconstruction has no entry. Mutation or reconnect of the exact object is
recognized as `suppression_only`, never as transition authority.

### Actual ready owner

Refactor `PromptRunShadowModePreparedSuccessorOwner` so it is the only production owner that calls
`ContinuablePromptRequests.prepareContinuation()` for this path. Its private decision must carry:

- the exact ready `SubmittedPromptRequest` object; and
- an optional opaque prepared-successor receipt for a live exact reservation.

It must take `command` and the current server-observed `connectionId`, not a caller-authored claimed
principal. Team/user are copied from the actual ready request; connection comes from the current
client. Missing original request keeps the existing rejection/`false` behavior. Receipt issuance
failure still returns the exact ready request so effective continuation proceeds.

Before issuing any prepared proof, the coordinator asks the lifetime owner whether the exact
command is reservation-owned. If it is, the coordinator first installs a request-identity entry and
then attempts to mint the prepared receipt. Thus issuer failure leaves a suppression-only entry,
not an ordinary-candidate fallback.

### Exact request identity and one-shot claim

Use a `WeakMap<SubmitPromptRequest, PrivateLaneRecord>` keyed by the exact ready object. The value
contains an immutable request/principal snapshot, opaque owner capability, optional prepared
receipt, and one-shot state. It contains no serializable reservation id, handle, revision, seed, or
epoch.

`PromptRunSubmissionWorkflow.send()` claims this entry synchronously at its first line, before its
first `await` and before opening readiness. The outcomes are:

| Identity/state                                                        | Submission disposition                                                                   |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| no exact weak entry                                                   | ordinary path; normal B1 stage/create/attach                                             |
| first exact request + exact connection/request snapshot + live owner  | `reserved_authorized`; suppress B1 and retain opaque prepared/fresh material             |
| exact request with reconnect, mutation, mismatch, stale proof, replay | `suppression_only`; burn private authority, suppress B1, continue effective path unbound |
| already claimed exact request                                         | `suppression_only`; never recreate an ordinary candidate                                 |

The record remains weakly associated after first claim so replaying the same object can never fall
through to ordinary B1. A copied request has different identity and is deliberately ordinary; it
does not inherit reservation authority or suppression by value correlation.

Once claimed, the workflow keeps the opaque lane in a local strong variable. Expiry, cancellation,
or capacity changes during later `await`s may remove transfer authority, but they cannot switch the
already selected submission back to ordinary candidate creation.

## Suppressing stage, create, and attach together

The opening collaboration factory should provide two application-private variants over the same
effective readiness implementation:

- ordinary opening: current observer plus lifetime-owner seed stager;
- reserved-successor opening: the same observer and effective opening dependencies, but a no-op
  seed stager.

The reserved variant preserves workspace resolution, route calculation, request remembering,
workflow context, and shadow observation. It simply does not call the lifetime owner's
`stageOpeningSeed()`. An unused observer receipt is weakly held and becomes unreachable; it must not
be stored in the lane.

Submission chooses the variant from the already claimed opaque lane:

```text
claim exact request lane synchronously
  -> ordinary: current opening -> stage -> create -> later attach
  -> reserved/suppression-only:
       same effective opening with no-op B1 stager
       -> optional fresh derivation
       -> skip createCandidate unconditionally
       -> route/persist successor unchanged
       -> bindingCandidate remains undefined, therefore attach is unreachable
```

Fresh continuation derivation runs after opening and before route collaboration/candidate work, as
required by the accepted synthesis. Its private result may carry only the opaque fresh-derivation
receipt and matching prepared generation for the later cancellation owner. If preparation or fresh
derivation fails, the lane is downgraded to suppression-only and the lifetime owner best-effort
cancels/abandons the old reservation; authoritative cleanup failure remains bounded by reservation
expiry. It must never enable B1 stage/create/attach for that exact request.

## Effective-continuation parity

The following behavior must remain byte/deep-equal to the current path:

- missing-original rejection publication and `false` result;
- ready continuation `true` result and use of the same request object;
- workspace authority resolution, deterministic route, workflow context, request remembering,
  trace/publication order, route-session ownership, successor persistence, failure publication,
  cancellation-session registration, Runtime-session close, and prepared execution;
- all public request, command, run, trace, event, reply, read-model, inspection, and React shapes.

Private errors must be caught only around private lane operations. Existing opening, routing,
persistence, publication, registration, and execution throws retain their established behavior.
There is no alternate Runtime session and no alternate effective send implementation.

## Failure and unbound-execution contract

“Unbound” applies after a live reservation has produced an exact request lane. The conditions are:

- reserve missing/rejected/expired before exact request binding: no reserved lane exists; the
  unchanged ordinary B1 path is allowed;
- successful reserve, but prepared issuer failure: exact request is suppression-only and effective
  execution continues without a new binding;
- exact request reconnect/principal/request/task mutation or first-claim mismatch: authority is
  burned, the request remains suppressed on replay, and execution continues unbound;
- fresh derivation missing/throw/reject, prepared-proof eviction/replay, or later proof mismatch:
  best-effort abandon old reservation, no B1 fallback, effective execution continues unbound;
- reservation expires or is terminal/capacity-invalidated after lane claim: proof use fails closed,
  but the local lane still suppresses B1 for that submission;
- opening/route/persistence/registration/execution failure: preserve the current effective error,
  publication, and Runtime close behavior; private cleanup cannot replace it;
- no route collaboration or no persisted successor: preserve the existing return/cleanup path and
  let the old reservation expire/close without creating a successor candidate.

At no point may uncertainty about private cleanup authorize an ordinary candidate while the exact
reserved-successor lane is in scope.

## Atomic production activation

Implementation should proceed in two safety phases:

1. add and test the private owner/coordinator/optional collaborators while production B2-A reserve
   remains dormant;
2. make one final composition change that injects the same coordinator singleton into every
   required consumer at once.

The final composition graph is:

```text
PromptRunShadowModeContinuationTransferCoordinator singleton
  <- lifetime owner
  <- prepared-successor authority (issuer facade)
  <- continuation readiness

same coordinator instance
  -> NegotiationResolutionWorkflowService reservation role
  -> ChatPromptWorkflowService actual-ready/bind role
  -> PromptRunSubmissionWorkflows exact-claim/suppression role
```

The activation commit must update `PROMPT_RUN_SHADOW_PROVIDERS`, `COORDINATION_PROVIDERS`,
`PROMPT_RUN_WORKFLOW_PROVIDERS`, and `PROMPT_RUN_SUBMISSION_PROVIDERS` together. Do not add a
reserve-only feature flag or a provider alias that can be enabled separately. The existing shadow
environment selector may disable ordinary observation, but it must not create a graph in which
reserve is active and the coordinator is absent from submission.

A composition test must instantiate the factories and prove that:

- all three consumers receive the same coordinator object;
- negotiation reserve is unreachable when the coordinator provider is absent;
- when reserve is reachable, exact request claim and reserved opening are present in the same
  graph;
- transition authorizer, reservation challenge consumer, `consume()`, and attempt transfer remain
  absent in this suppression checkpoint.

No intermediate commit with only the coordination injection may be deployed or merged.

## Required focused and integration tests

### Identity and suppression

- successful exact reserve -> same command -> same ready request -> same connection calls no
  lifetime `stageOpeningSeed`, `createCandidate`, `attach`, or `discard`;
- ordinary initial submit and non-reserved continuation retain exact current stage/create/attach
  counts and order;
- command clone, request clone, serialization, and value-equal reconstruction gain no private
  authority; only the exact bound request is suppressed;
- exact request reconnect, principal/task/request/content mutation, replay, and re-entry are
  suppression-only and cannot recover authority;
- two sends of the same exact request have at most one authorized claim and zero ordinary binding
  candidates;
- no staged seed remains claimable for a suppressed request.

### Race, expiry, and capacity

- reservation expires before request binding: no lane and ordinary behavior only after the
  authoritative reservation is gone;
- expiry/cancel/terminal/capacity eviction after bind but before claim: no authority and no
  duplicate candidate for the exact bound request;
- expiry or cancellation during asynchronous opening/fresh derivation: local lane stays suppressed
  and successor continues unbound;
- prepared/fresh authority capacity eviction invalidates proof but never suppression;
- re-entrant claim during prepared issuance and concurrent-looking double send have one claim
  winner and no stage/create/attach winner;
- real registry snapshot shows at most the original reserved record—never an old reservation plus
  a successor ordinary record.

### Failure and public parity

- prepared issue/claim, fresh derivation, owner lookup/abandon, and coordinator throw/contained/
  unavailable paths keep the effective continuation result and public effects equal while
  suppressing B1 after exact binding;
- missing original, opening rejection, no route collaboration, persistence failure, cancellation-
  session registration failure, and execution failure preserve existing behavior;
- trace/reply/event/run/status/inspection deep equality and source-negative scans prove no private
  lane, receipt, generation, reservation, revision, handle, principal, seed, or epoch leakage;
- static composition test proves atomic activation and continued absence of authorize/consume.

Run the focused owner, prepared-successor, continuation-readiness, opening-readiness, submission,
workflow, registry, terminal integration, negotiation, and composition suites, then the full Chat
Gateway test/typecheck/lint/build and governance fitness gates.

## Exact allowed file boundary for the suppression sub-slice

Allowed production edits are limited to:

- `application/use-cases/chat-prompt/chat-prompt-workflow.service.ts`;
- `application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-prepared-successor.ts`;
- one new adjacent private continuation-transfer coordinator file;
- `application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.ts`;
- `application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.ts`;
- `application/use-cases/chat-prompt/prompt-run/submission/prompt-run-opening-collaboration.ts`;
- `application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflow.ts`;
- `application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-collaborators.ts`;
- `composition/prompt-run-shadow.providers.ts`;
- `composition/prompt-run-submission.providers.ts`;
- `composition/prompt-run-workflow.providers.ts`;
- `composition/coordination.providers.ts`.

Adjacent focused tests and one private composition/integration test are allowed. Existing
application-private prepared/fresh interfaces may be reused, but this design requires no Gateway
domain edit, public inbound/outbound DTO change, package export, adapter change, token-file change,
root configuration, boundary-map, or governance allowlist change. If implementation proves one of
those additional edits necessary, stop and return for scope review instead of expanding the slice.

The cancellation-authority portion of B2-B requires its own explicit file allowlist and review; it
must not be smuggled into this suppression checkpoint. B2-C authorizer/consume/attempt-transfer
files are expressly excluded.

## Excluded surfaces and immediate return conditions

Do not change Agent Runtime, Conversation, Gateway domain, public inbound ports, Socket/CLI/RSC,
publishers/read models/status/inspection, React, fixtures, package exports, root workspaces,
boundary maps, or governance allowlists.

Return immediately if implementation requires or exhibits:

- production reserve reachable without the same singleton suppression lane;
- ordinary lifetime stage/create/attach for an exact reserved-successor request;
- a boolean/string/public field on `SubmitPromptRequest`, continuation command, run, trace, event,
  reply, or read model to identify reservation;
- value-correlation fallback for command/request identity;
- an exact claimed lane that can fall back to B1 after mismatch, failure, replay, or cleanup
  uncertainty;
- a second binding record, handle/revision/epoch owner, Runtime session, timer, event bus,
  filesystem/network carrier, or unbounded strong map;
- any route/provider/model/tool/MCP/workspace-policy or public failure-semantics change;
- production transition authorizer, reservation-challenge consumer, `consume()`, or attempt
  transfer entering this checkpoint.

Under these constraints the candidate-suppression lane is structurally implementable from
`60982ef` and may proceed to a focused B2-B suppression implementation and independent review.
