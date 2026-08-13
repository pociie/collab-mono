# Phase 3: Shadow Operation And Recovery Drill

- Phase ID: `phase-3-shadow-operation-and-recovery-drill`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/six-mode-engineering-operation/six-mode-engineering-operation-roadmap.md`
- Phase revision: `2`
- Owner: `six-mode-shadow-coordinator`
- Predecessor phase: `phase-2-mode-and-agent-architecture-validation`
- Successor phase: `phase-4-acceptance-integration-and-settlement`
- Canonical state ref: `.collab/memory/six-mode-engineering-operation/phase-3/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Exercise six-mode routing, agent-pattern evidence, material-instruction impact,
checkpoint recovery, and resource settlement on bounded non-authoritative
scenarios and decide whether project adoption remains report-only, needs
revision, or is safe to propose for later promotion.

## Entry Gate

- Phase 2 completed with an accepted exact candidate and transition.
- All Phase 2 workers/resources are settled and the Phase 3 scenario set,
  participant consent, execution surface, caps, and non-mutation boundary are
  accepted.
- Worker completion capability is freshly smoked for the exact adapter or the
  scenario selects coordinator-only before activation.
- Each scenario has an immutable input, expected mode/missing-context outcome,
  selected architecture, injected-change point if any, output schema, stop
  condition, and cleanup owner.
- Shadow observation and bounded disposable-resource capabilities are approved;
  production mutation, enforcement, integration, and external delivery are
  denied.

## Inputs And Evidence

- Accepted Phase 2 candidate, validation aggregation, architecture evidence,
  transition, and settlement.
- Sanitized mode-routing fixtures and consented immutable runtime snapshots.
- Work-objective change, active-work change impact, work-history checkpoint/
  recovery, orchestration supervision, and post-completion reconciliation
  contracts.
- Exact tool profiles/help and disposable worktree/session/resource policy.

## Owned Scope

- `.collab/memory/six-mode-engineering-operation/phase-3/**`.
- Sanitized, report-only or disposable scenario execution that cannot alter
  production source, active external work, or accepted predecessor branches.
- Scenario result, mismatch, change-impact, checkpoint, recovery, aggregation,
  and settlement evidence.

## Non-Scope

- Hard-gate or runtime enforcement promotion.
- Production Run takeover, active worker interruption without owner consent,
  source integration, shared branch writing, push, PR mutation, or release.
- Using private session content as a fixture.
- Treating synthetic success as proof of every runtime/provider configuration.

## Allowed Task Kinds

- Bounded `mode_shadow_observation` for all six modes.
- `architecture_activation_smoke` for selected pattern evidence.
- One `material_instruction_change_drill` with revision-bound delivery and
  acknowledgement.
- One `instruction_execution_admission_incident_replay` using sanitized input
  where placement/input acceptance exists but completion and settlement do not.
- One `checkpoint_recovery_drill` using an approved disposable target.
- One coordinator-owned `shadow_aggregation` and one `transition_only` task.

No production implementation, unbounded supervisor, duplicate blocked wave,
destructive rollback, integration, or external-effect Task is allowed.

## Execution Contract

Select `orchestration` because independent routing, architecture, and recovery
scenario outputs require one aggregation. Use a static `fan_out_fan_in` with a
maximum of three concurrent lanes and nested bounded loops for the change and
recovery drills. `supervisor` and `hierarchical_delegation` are evaluated from
fixtures unless a separately approved scenario provides their full activation
evidence; they are not inferred from coordinator/worker labels.

For the instruction-change drill, inject one material change at a declared
checkpoint, freeze affected lanes, compute dependency impact, publish one
successor objective/plan revision, deliver revision-bound envelopes, capture
acknowledgements, fence dependent fan-in, invalidate scoped checks, and resume
only after settlement/preflight. Each scenario carries phase/objective/plan
revisions, immutable input digest, fingerprint, stop condition, and resource
cap.

## Observation

Capture expected and observed mode, missing context, context/plan decisions,
capability decisions, pattern five-state evidence, assignment/DAG revisions,
change impact classes, checkpoint digests, delivery/acknowledgement, validation
invalidation/rerun, output aggregation, errors, fallback timing, no-production-
mutation proof, and per-resource Task/Dispatch/worker/worktree/session state.

## Completion Contract

Completion requires an aggregated scenario matrix that covers:

- one accepted and one incomplete/missing-context decision for each mode;
- every registered architecture pattern's activation or explicit
  unsupported/not-activated evidence;
- one material new instruction whose dependency impact produces a single
  consistent successor revision and revised active-loop plan;
- one safe checkpoint recovery with preserved causal history and scoped
  revalidation;
- completion-capability failure/fallback behavior without equivalent retry
  waves;
- source-plan/canonical-state/transition cross-checks and the missing-
  `worker_done` incident classified as incomplete/not admitted;
- compatible settlement and proof of no production mutation.

An independent lifecycle reviewer must decide `retain_report_only`,
`revise_candidate`, `reject`, or `propose_future_promotion`.

## Stop Conditions

Stop on missing consent, production target ambiguity, source mutation,
capability-smoke failure after activation, unknown resource state, uncontrolled
fan-out, unacknowledged revision change, dependent fan-in escape, destructive
recovery need, private-content exposure, repeated fingerprint, governing digest
drift, exhausted limits, or any unauthorized external effect.

## HITL Conditions

Require HITL for conflicting runtime owners, production resource impact,
destructive recovery, inability to settle a disposable resource, contradictory
mode/architecture outcomes with no governing resolution, three phase
rejections, or any enforcement/promotion proposal.

## Worker Settlement

Project exact current-phase resources by scenario and phase revision. Every
Task, Dispatch, worker, terminal, worktree, session, contribution, and external
resource must be terminal, explicitly retained with owner/wake condition, or
classified external and untouched. Terminal presence and release are required
facts. Do not use Run-wide totals or raw retained-worker counts. Failed smoke
resources are fenced and never replaced by an equivalent wave.

## Validation

Replay deterministic routing and lifecycle fixtures against the exact
candidate; compare expected/observed results; verify change-impact and
checkpoint schemas; rerun only invalidated checks after the drill; then run the
full candidate validation ladder. Verify Git/worktree no-mutation and inspect
Orca resource settlement. An independent lifecycle reviewer binds its decision
to the candidate commit/tree and scenario-evidence digest.

## Retry And Replan

Scenario fingerprints bind candidate tree, input, expected decision, adapter,
capability profile, change point, and output schema. Retry only changed
transient failures and only affected scenarios. Two identical failures close
the scenario. A candidate-semantic mismatch routes to a new Phase 1 revision;
an architecture-validation defect routes through Phase 2. Three rejected Phase
3 decisions require HITL.

## Blocked External Policy

Record the runtime/resource owner, blocker digest, missing fact, non-mutation
boundary, and wake event. Do not switch to an unconsented production target or
create equivalent Tasks. A pre-activation coordinator-only fallback is allowed
only when it preserves the scenario contract and independence; otherwise hold.

## Transition And Successor

Transition to `phase-4-acceptance-integration-and-settlement` only from an
accepted shadow aggregation, independent lifecycle decision, exact candidate
validation, and compatible resource settlement. The transition binds the
decision (`retain_report_only` or separately approved future-promotion
proposal), mismatch inventory, recovery evidence, residual limits, and Phase 4
integration candidate. Revision/rejection routes back through the named phase;
it cannot be relabeled as completion.

## Rollback

Stop affected scenarios, capture a safety checkpoint, preserve every
contribution and acknowledgement, then use only `resume`,
`restore_owned_paths`, or `fork_from_checkpoint` on explicitly disposable
owned state. Never rewrite production history or clean external resources.
Supersede bad observations and rerun invalidated validation before resuming.

## Evidence

Evidence includes consented immutable inputs, candidate commit/tree, tool and
completion smoke, lane contracts, architecture five-state records, change-
impact packet, successor revision/envelope/acknowledgements, checkpoints,
recovery disposition, scenario outputs, no-mutation proof, aggregation,
independent lifecycle review, settlement, and transition.

## Outputs

- Sanitized six-mode decision and missing-context matrix.
- Architecture activation/fallback evidence matrix.
- Material-instruction impact and revised-loop execution record.
- Checkpoint/rollback recovery record and scoped revalidation.
- Shadow lifecycle decision, settlement, and one transition or typed block.
