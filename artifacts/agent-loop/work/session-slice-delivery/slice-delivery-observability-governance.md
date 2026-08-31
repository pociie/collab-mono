# Slice Delivery And Observability Governance

## Purpose

This document defines pattern-neutral governance for turning a completed
execution slice into reviewable commits, a durable session checkpoint, and a
final observability report.

It applies to coordinator-only work and to every workflow architecture declared
by common loop architecture: `pipeline`, `fan_out_fan_in`, `expert_pool`,
`generator_validator`, `supervisor`, and `hierarchical_delegation`. It also
defines an extension contract for nested, composite, quorum-based, monitored,
or newly inferred architectures discovered in context packages.

## Core Rule

Do not equate worker completion, pattern aggregation, slice completion, commit
creation, and session completion.

```text
worker contribution
  -> pattern-local acceptance or aggregation
  -> slice completion candidate
  -> validation and ownership audit
  -> commit set
  -> slice summary and session checkpoint
  -> next slice or final session report
```

Each transition is a separate fact with its own owner and evidence refs.

## Normalized Delivery Contract

Every selected or inferred architecture must project into one normalized
delivery contract before source-writing execution starts.

```ts
interface DeliveryArchitectureAdapter {
  readonly adapterId: string;
  readonly patternId: string;
  readonly extendsPatternId?: string;
  readonly dependencyShape:
    | 'ordered'
    | 'independent'
    | 'routed'
    | 'iterative'
    | 'dynamic'
    | 'hierarchical';
  readonly contributionKinds: readonly (
    | 'source_change'
    | 'finding'
    | 'validation'
    | 'route_decision'
    | 'approval'
    | 'monitoring'
  )[];
  readonly completionUnit: 'stage' | 'branch' | 'revision' | 'task' | 'subtree' | 'slice' | 'phase';
  readonly aggregationRule:
    | 'ordered_terminal'
    | 'all_required'
    | 'selected_route'
    | 'validator_accepts'
    | 'supervisor_accepts'
    | 'subtree_then_parent'
    | 'quorum'
    | 'veto_or_quorum'
    | 'owner_decision';
  readonly decisionAuthority: string;
  readonly commitAuthority: string;
  readonly partialCompletionPolicy: string;
  readonly disagreementPolicy: string;
  readonly interruptionPolicy: string;
  readonly resumePolicy: string;
  readonly provenanceRetention: string;
  readonly recoveryScope: 'stage' | 'branch' | 'revision' | 'task' | 'subtree' | 'slice';
  readonly metricAggregation: readonly string[];
  readonly requiredEvidenceKinds: readonly string[];
}
```

The adapter describes how evidence reaches the delivery gate. It does not
select an agent provider, grant tools, or mutate source control.

Every contribution reaching an adapter must retain its composition and binding
refs, responsibility class, local validator and acceptance refs. The outer
delivery gate names one integration-owner binding. In `coordination_only` mode,
the orchestrator may verify the manifest and cross-boundary invariants but must
not rewrite accepted contributions or create the integration commit.

## Common Pattern Compatibility

| Pattern                   | Completion and aggregation                                                                                  | Commit boundary                                                                                                                   | Recovery and reporting                                                                                |
| ------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `pipeline`                | Each required stage completes in dependency order; the terminal output must retain upstream refs.           | Commit after the selected pipeline slice and its validation complete, not after every stage by default.                           | Resume from the earliest invalidated stage and preserve completed upstream evidence.                  |
| `fan_out_fan_in`          | Distinct contributions are synthesized by `all_required`, quorum, veto, or owner policy.                    | Workers do not commit the shared slice by default; the fan-in owner creates the accepted commit set.                              | Retry or defer only invalid branches, then rerun synthesis against the revised input set.             |
| `expert_pool`             | Router evidence selects one or more specialist routes; non-selected routes remain routing evidence.         | Only accepted selected-route source contributions enter the commit set.                                                           | Recover routing separately from specialist execution and observe route misses.                        |
| `generator_validator`     | A revision becomes deliverable only when the named validator accepts it within the revision budget.         | Commit the accepted revision; failed drafts and feedback remain session evidence.                                                 | Resume from the latest accepted base plus bounded validator feedback, not the full draft history.     |
| `supervisor`              | Dynamically discovered tasks count only after assignment, output materialization, and supervisor synthesis. | Supervisor or named delivery owner creates the commit set after the task set is frozen for the gate.                              | Preserve failed, cancelled, and undispatched tasks; do not hide them when the supervisor synthesizes. |
| `hierarchical_delegation` | Each lead synthesizes a bounded subtree, then the parent synthesizes lead outputs without losing leaf refs. | A lead may create a subtree commit set in an isolated branch; parent integration remains a separate commit and decision boundary. | Recover at the smallest affected subtree and propagate revised evidence to ancestors.                 |

Coordinator-only execution maps to the same contract with one assignment, one
owner decision, `local_owner` or `coordination_and_integration` mode, and no
fabricated parallel artifacts.

## Nested And Composite Architectures

Patterns may be nested. Apply adapters from leaf to root:

```text
leaf contribution
  -> inner adapter gate
  -> inner accepted output ref
  -> outer adapter gate
  -> slice delivery gate
```

Examples:

- generator-validator inside each fan-out branch;
- expert routing followed by a pipeline;
- supervisor with fan-out reviewers;
- hierarchical leads using supervisor or generator-validator subtrees.

Each layer must retain child evidence refs, decision owner, rejection state,
and metric scope. Persist the layer graph explicitly rather than relying only
on the order of pattern names. Outer synthesis must not relabel an inner
failure as success.

## Communication Compatibility

Communication methods affect evidence flow, not commit authority.

- `direct_handoff` supplies a successor input and freshness boundary.
- `orchestrator_delegation` creates bounded assignments.
- `parallel_report_aggregation` supplies fan-in inputs.
- `evaluator_feedback` creates a revision edge, not a completion event.
- `quorum_decision` records votes, quorum, veto, dissent, and decision owner.
- `route_mediation` records selected route evidence.
- `context_request`, `approval_request`, `human_decision_request`, and
  `coordination_negotiation` interrupt delivery and require resume material.
  A human decision selects only the declared bounded action; it does not imply
  commit, ownership, completion, or successor authority.
- `final_synthesis` materializes the accepted output but does not bypass
  validation, ownership, or source-control gates.

## Contribution And Lane Modes

Context packages may use lane labels such as `serial-first`, `parallel-safe`,
`read-only-review`, or `monitor`. Normalize them by contribution kind:

- source-writing lanes contribute `source_change` and require write claims;
- review lanes contribute `finding` or `validation` and remain read-only;
- monitoring lanes contribute `monitoring` observations and never create source
  commits by themselves;
- route and approval lanes contribute decisions and may unblock delivery but do
  not own the resulting source.

This prevents a context-specific dispatch label from becoming an unrecognized
architecture or accidental commit authority.

## Inferred Architecture Extension

An architecture inferred from current artifacts is compatible when it either:

1. selects a registered common adapter; or
2. declares an extension adapter with `extendsPatternId` and every normalized
   delivery field.

The extension must also name:

- pattern and nested-pattern ids;
- dependency and aggregation shape;
- decision and commit authority;
- required contribution and validation evidence;
- partial completion, disagreement, interruption, and resume policy;
- metric aggregation and provenance retention;
- the source artifact from which the architecture was inferred.

An unknown name is not itself a blocker. Missing normalized semantics is. Keep
the architecture `delivery_unresolved`, prevent commit and completion claims,
and return it to pre-route workflow resolution when those semantics cannot be
derived safely.

## Commit And Delivery Authority

Commit policy is selected during readiness:

- `automatic_after_validation`;
- `approval_required`;
- `manual_only`;
- `no_commit`.

Only the named delivery owner may stage the accepted path set. Stage explicit
paths and compare them with session ownership claims. Do not use worker count,
worker completion, or access to a shared worktree as commit authority.

For plan-driven work, the outer delivery adapter uses `completionUnit: phase`
and `commitGranularity: phase_atomic`. Accepted internal slices aggregate into
one phase commit after the phase validation ladder passes. Worker branches and
revisions remain contribution evidence and do not require intermediate commits
in the integration branch. Preserve rejected, superseded, or unintegrated
contributions as evidence without claiming delivery.

Because Git and the session ledger are not one transaction, record commit
intent, create the Git commit, finalize the commit record, then publish the
slice checkpoint. Recovery reconciles the intent, expected tree, actual commit,
and owned paths without rewriting unrelated history.

## Observability Aggregation

Metrics keep their original scope and aggregate only after pattern-local gates.
Shared reports map context-local ids to the
[Operational Observability Contract](../../observation/execution-supervision/operational-observability/contract.md)
and preserve population, data-quality, source, privacy, and authority metadata.

- Sum additive counts such as tokens, calls, failures, and duration with
  concurrency-aware wall-time separation.
- Separate uncached input, cached input, cache writes, output, reasoning, tool,
  container, and other metered cost before applying the selected price
  snapshot.
- Use maximum or distribution values for queue depth, fan-in wait, heartbeat
  age, and review latency.
- Preserve branch, revision, task, and subtree refs in diagnostic evidence
  before computing slice or session totals. Do not export those unbounded ids
  as metric dimensions.
- Report rejected revisions, non-selected routes, dissent, deferred branches,
  failed workers, and coordinator interventions separately from delivered
  output.
- Distinguish exact, estimated, and inferred values.
- Compute cost per successful task only from outputs that passed their declared
  contract and validation; retain failed and rejected attempt cost separately.

Model cost aggregation follows
[Model Cost Routing Governance](../../../loop-architecture/components/execution-routing/policies/model-cost-routing-governance.md). Preserve the
requested and returned model identities, canonical effort, surface preset,
service class, price snapshot, and assignment/phase/session scopes. Do not
aggregate currency across snapshots or providers without an explicit
normalization policy.

Final completion is decided by acceptance evidence. Metrics explain progress,
cost, quality, coordination, delivery, and recovery; they do not silently turn
an incomplete contract into success.

## Required Delivery Artifacts

Every completed slice produces or references:

- architecture adapter and pattern stack;
- accepted contribution and per-layer aggregation evidence;
- validation and ownership audit;
- commit intent and commit set, or a recorded `no_commit` reason;
- slice completion summary;
- session checkpoint with next slice or completion candidate;
- revision-bound `phase_acceptance/v1` evidence before a successor is enabled;
- residual risk and recovery state.

A completed session additionally produces a final report that maps slices,
commits, criteria, agent execution, metrics, decisions, and remaining risk.

Phase acceptance does not close delivery. If publication, fan-in candidate
creation, integration, push, or review remains, keep the session active and the
worktree in an operating or review state. Close in this order: delivery task
settlement, worker disposition, assignment and claim release, canonical and
projection reconciliation, final report, close checkpoint, canonical session
close, then worktree completion. Use the
[Runtime Operation Convergence Contract](../../observation/post-completion-reconciliation/runtime-operation-convergence-contract.md)
to report mismatches before the close decision.

## Guardrails

Stop delivery or keep it unresolved when:

- the selected or inferred architecture has no adapter semantics;
- nested aggregation loses lower-level evidence or dissent;
- commit authority is inferred from a role label;
- a worker contribution bypasses the pattern-local acceptance rule;
- staging includes paths outside accepted claims or the slice;
- failed or non-selected contributions are rewritten as delivered;
- metrics are aggregated across incompatible scopes without labels;
- model cost omits failed attempts, uses a stale/unidentified price snapshot,
  or reports a partial estimate as exact;
- a commit exists but cannot be reconciled with the session ledger.
- a validator task completed but the current revision has no accepted phase
  decision;
- a successor dependency treats a rejected or narrowed validation report as
  accepted.

## Relationship To Other Documents

Use [Pre-Route Workflow Resolution](../../../loop-architecture/components/execution-routing/pre-route-workflow-resolution.md) to select
or infer workflow architecture, [Execution Provenance Governance](../../observation/execution-supervision/execution-provenance-governance.md)
to prove participation, [Runtime Work Session Governance](../session-handoff-resume/runtime-work-session-governance.md)
for durable state and ownership, and [Source Control Governance](../shared-worktree-coordination/source-control-governance.md)
for Git safety. Apply the
[Slice Delivery Checkpoint Hook](../../../gates/hooks/slice-delivery-checkpoint/hook.json) after
validation to bind the candidate revision, then apply the
[Phase Acceptance Gate Hook](../../../gates/phase-acceptance/phase-acceptance-gate-governance.md) before the
post-slice continuation enables the declared successor.
