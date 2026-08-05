# EM4 P2-B1 lifetime-hooks preflight

## Decision

`PASS-B1-IMPLEMENTATION-AUTHORIZED / B2-STOP`

Base `7aee561` has two independent `PASS-DORMANT-OWNER-FACTS` reviews. P2-B1 may now
activate only ordinary opening attachment, attempt cleanup, central terminal delivery,
and explicit approval/handoff retain ownership. Reservation, successor transfer, run-set
cancellation challenge issuance, transition authorizer composition, and consume remain
stopped for P2-B2.

## Required private flow

```text
opening shadow receipt
  -> bounded private stage keyed by exact request/task
  -> submission-local candidate from client.id + claimed team/user
  -> existing route collaboration and preparation
  -> exact persisted orchestrator returned
  -> attach candidate
  -> transfer attempt cancellation capability to existing cancellation-session owner
  -> start existing prepared execution
```

No seed, candidate, lease, handle, revision, or binding field may enter
`PromptRunOpeningSnapshot`, `SubmitPromptRequest`, remembered snapshots, trace/event/read
models, or React.

## Accepted seams

- Attachment belongs in `PromptRunSubmissionWorkflow.send()` after route execution
  preparation returns its persisted orchestrator and before cancellation-session
  registration. Missing seed, invalid principal, private stage/candidate/attach failure,
  route absence, and preparation failure preserve the existing effective outcome; an
  unattached candidate is discarded in submission-local cleanup.
- The existing in-memory cancellation-session record owns the returned opaque attempt
  capability. Normal settlement preserves the existing abort/Runtime close sequence and
  then releases the attempt. Active cancellation preserves the same sequence and then
  cancels the attempt. Private cleanup failure is swallowed without changing the existing
  close result or error. Registration failure after attachment is cleaned by the
  submission-local owner exactly once.
- `PromptRunTransitionRecording.updateOrchestrator()` is the only terminal delivery seam.
  A successful terminal save is followed by the unchanged persistence, assistant,
  quality, and publisher chain; a private `completed | failed | cancelled` notification
  runs in `finally`. Save failure sends no notification. Private notification failure
  cannot replace the existing return or throw.
- Workspace approval waiting explicitly retains `approval` before the first waiting run
  patch. A successfully opened handoff-review negotiation explicitly retains
  `handoff_review` before the first waiting patch. Retain failure never suppresses the
  existing wait, persistence, reply, trace, or Runtime attempt settlement.

## Parallel implementation ownership

- worker A: private staged/candidate/attached lifetime owner and focused state tests;
- worker B: cancellation-session attempt capability ownership and close-order races;
- worker C: central terminal notifier ordering and recorder propagation;
- coordinator: opening/submission integration, approval/handoff retain seams,
  composition wiring, parity tests, full validation, and independent review.

Workers have disjoint source ownership. The coordinator integrates only after each
focused contract passes.

## Stop conditions

Return if implementation needs a public carrier, attach-before-persist ordering, a second
Runtime route session, Promise settlement as logical terminal, scattered terminal calls,
generic waiting-status inference, an Agent Runtime or Conversation edit, legacy routing
or provider/model/tool/workspace behavior changes, or any B2 operation.

## Acceptance gate

P2-B1 requires focused failure/race/parity tests, full Gateway test/typecheck/lint/build,
governance fitness, public-surface negative scans, and an independent
`PASS-LIFETIME-HOOKS`. P2-B2 remains stopped until that decision.
