# Session Checkpoint Hook

## Purpose

Use this hook to bind an accepted execution slice to a durable work session and
to keep multi-session, multi-agent execution recoverable and ownership-safe.

The hook operates against the contract in
[Runtime Work Session Governance](../core/runtime-work-session-governance.md).

## Activation Checkpoint

After readiness acceptance and before dispatch:

1. Create or explicitly resume one work session under `.collab/memory`.
2. Record the session id, plan ref, accepted readiness ref, active slice,
   workspace or worktree ref, schema version, and coordinator.
3. Record the worktree's full HEAD, tree, selected base and target refs,
   staged/unstaged/conflicted/untracked manifest digest, workspace-manager
   lineage, and actual Git ancestry. Verify that at most one chat-session
   writer is active in the checkout.
4. Record the resolved composition ref, each assignment's binding and profile
   source chain, coordinator mode, authority envelope, user selection, narrowed
   fields, integration owner and unresolved human gates.
5. Confirm the workspace session index may contain multiple active sessions and
   that the client selected the intended session explicitly.
6. Freeze agent assignments with input refs, output contracts, write and
   mutable-resource claims, validation, budgets, and stop conditions.
7. For each model-backed assignment, record the workload, role-bound,
   provider-catalog, pricing-snapshot, cost-envelope, selected model/effort,
   usage-observation, and escalation-policy refs from the
   [Model Cost Selection Hook](model-cost-selection.md).
8. Check ownership claims across all active sessions in the workspace.
9. Reject overlapping writes; overlapping reads may continue.
10. Record the canonical ledger and generated projection refs.
11. Verify that worker output roots are isolated and peer roots are read-only.
12. Freeze each context-capsule requirement, communication-policy,
    handoff-policy, and checkpoint-policy ref before assignment activation.
13. For shared tracked documents, freeze the private draft root, publication
    intent, expected base digest, exact target claim, publication owner, and
    recovery policy from
    [Shared Document Publication Governance](../core/shared-document-publication-governance.md).
14. For each material non-communication assignment, freeze the current
    `context-tool-memory-binding/v1` ref/digest, Projection and execution-context
    digests, selected tool-policy refs, memory class destinations, canonical
    event cursor, and invalidation triggers. A binding grants no authority.
15. When current-task personalization is active, freeze the
    `mode-user-support-projection/v1` ref/digest, exact mode-state revision,
    selected recipient item refs, omissions, claim ceiling, expiry, correction
    cursor, and invalidation triggers. Never checkpoint a whole persona, raw
    preference text, or identity.
16. Start dispatch only after Worktree Settlement, the activation event, and
    ownership audit agree.

## Running Checkpoints

Checkpoint after meaningful output or validation, before and after fan-in,
before context reset, and when review backpressure changes dispatch capacity.

Record:

- last canonical event offset and projection revision;
- assignment state, worker ref, heartbeat, output, and validation refs;
- supervision state, last meaningful progress, last liveness, declared wait,
  and worker disposition refs;
- active, stale, transferred, and conflicting ownership claims;
- review queue and pending human decisions;
- exact, estimated, and inferred metric classifications;
- model selection, returned-model, pricing, usage, actual-cost, validation,
  budget-remaining, and escalation refs;
- current context/tool/memory binding and loop-step receipt refs, before/after
  context digests, claim omissions, tool-effect settlement, memory-candidate
  dispositions, and event cursor;
- current user-support projection ref/digest when active, recipient item refs,
  omissions, expiry, correction cursor, invalidated item refs, and persona
  claim ceiling;
- accepted decisions, blockers, next actions, and stop conditions.

Every checkpoint projection uses one structured shape:

- `checkpointRef`, `checkpointKind`, `sessionRef`, `sliceRef`, and `runRef`;
- `correlationId`, `causationId`, `canonicalEventOffset`,
  `projectionRevision`, and `projectionGeneratedAt`;
- `assignmentStateRefs`, `ownershipClaimRefs`, `handoffPublicationRefs`,
  `handoffAcceptanceRefs`, and `ownershipTransferRefs`;
- `outputRefs`, `validationRefs`, `decisionRefs`, `blockerRefs`,
  `pendingHumanDecisionRefs`, `nextAction`, and `stopConditions`;
- `reviewQueueDepth` and `oldestUnreviewedAgeMinutes` for backpressure.
- `modelDecisionRefs`, `modelUsageObservationRefs`, `costEnvelopeRefs`,
  `pricingSnapshotRefs`, and `modelCostOutcomeRefs` for model-backed work.
- `contextToolMemoryBindingRef`, `contextToolMemoryBindingDigest`,
  `lastLoopStepReceiptRef`, and `lastLoopStepReceiptDigest` for material
  non-communication work.
- `modeUserSupportProjectionRef`, `modeUserSupportProjectionDigest`,
  `modeUserSupportItemRefs`, `modeUserSupportOmissionRefs`,
  `personaClaimCeiling`, and `personaCorrectionCursor` when personalization is
  active.

The event offset and projection revision must reconcile before resume or close.
The loop-step receipt cursor and bound context/session identity must reconcile
with the same canonical event offset; otherwise invalidate context and pause.
Non-root checkpoint events retain the workflow correlation id and immediate
causation id. A projection mismatch pauses dispatch; it is not repaired by
editing the projection.

If an external task, worker, terminal, or commit reports completion while the
canonical ledger lacks required lifecycle facts, apply the
[Lifecycle Ledger Reconciliation Hook](./lifecycle-ledger-reconciliation.md).
Append a structured gap event, fence dependent dispatch, require a closed human
recovery decision, and rebuild the projection only after canonical append. Do
not infer or fabricate historical claims from external completion.

A worker completion signal does not release ownership or prove the output
contract. Materialize and validate the output, accept the handoff, then release
or transfer the claim.

After dispatch and at every rolling wait or worker-completion boundary, apply
the [Session Execution Supervision Hook](./session-execution-supervision.md).
Do not use terminal duration, recent spinner output, or workspace-card state to
infer progress. Before waiting again, record whether a completed worker is
reused, explicitly retained, or released.

For shared-document publication, checkpoint draft validation, handoff
acceptance, target-claim acquisition, base revalidation, sibling
materialization, atomic replacement, post-publication validation, commit, and
release as separate causal events. A private draft or A2A message never becomes
the shared target by implication.

## Peer Reference And Transfer Checkpoint

When an assignment needs another assignment's work:

1. Reference only a published output or accepted handoff.
2. Verify freshness and the current resource digest.
3. Keep the reference read-only unless a transfer is approved.
4. For a modification request, record the request, current-owner handoff,
   exact output digest, target acceptance, transfer-owner decision, old lease
   release, and new lease acquisition against the accepted digest.
5. Stop if the expected digest changed before the new owner writes.
6. Treat publication, acceptance, transfer, release, and acquisition as
   separate causal events; no message or validator verdict implies another.

## Pause, Recovery, And Close Checkpoint

On pause, block, cancellation, crash recovery, session close, or archive:

1. Preserve the original status and terminal or pause reason.
2. Record a structured continuation with decisions, attempts, validation,
   changed resources, blockers, next actions, and freshness.
3. Mark expired claims stale; do not steal or reassign them automatically.
4. Require a coordinator decision to resume, transfer, cancel, rescope, or stop.
5. On resume, recheck readiness-sensitive assumptions, heartbeats, base digests,
   and workspace-wide ownership.
6. Settle or explicitly block publication and integration work; phase
   acceptance alone does not close delivery.
7. Give every supervised worker an explicit release, retention, or transfer
   disposition and settle every task outcome axis.
8. Release or transfer all assignments and claims.
9. Reconcile canonical and projection event offsets plus immutable decision
   digests; never repair a mismatch by editing a projection.
10. Record the final report and close checkpoint refs.
11. Close the canonical session before marking the worktree completed.
12. Produce a
    [runtime operation convergence](../package/runtime-operation-convergence-contract.md)
    snapshot from public read APIs and run the report-only checker. Findings
    keep close unresolved until the coordinator records recovery or an accepted
    waiver.

## Report

The checkpoint report should contain:

- work session and active-slice refs;
- composition ref, coordinator mode, resolved bindings and integration owner;
- assignment and ownership matrix;
- projection freshness;
- review and validation state;
- pause, recovery, or close decision when applicable;
- worktree, Run, task, worker, gate, canonical-session, and projection
  convergence summary;
- warnings, blockers, and next action.
- context/tool/memory binding currency, loop-step receipt lineage, context
  transition, tool-effect settlement, and memory-candidate disposition.

The report-only binding and receipt shapes are owned by the
[AI Execution Envelope Contract](../package/ai-execution-envelope-contract.md#context-tool-and-memory-join).
