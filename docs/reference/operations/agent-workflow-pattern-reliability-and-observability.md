# Agent Workflow Pattern Reliability And Observability

## Knowledge Identity

- Knowledge ID: `knowledge:operation:agent-workflow-pattern-reliability-runtime`
- Knowledge type: `procedure`
- Status: `current`
- Scope: `Collab agent workflow selection, Orca/Codex evidence, and report-only outcome attribution`
- Owners: `agent-operation, operational-observability, and bounded-integration owners`
- Tags: `agent-pattern, handoff, lifecycle, convergence, token, duration, accepted-outcome`
- Last reviewed: `2026-08-12`
- Review cadence: `30 days or on Orca/Codex lifecycle envelope change`
- Content revision: `workflow-pattern-reliability/v1`
- Projection profile ref: `projection:collab-workflow-pattern-reliability/v1`

## Summary

Collab has credible executions of `pipeline`, `fan_out_fan_in`, and
`generator_validator`, but no exact cross-system cohort for their completion,
token, time, or accepted-outcome efficiency. `expert_pool`, `supervisor`, and
`hierarchical_delegation` must remain uncredited until their pattern-specific
bindings materialize. Every future execution should use one report-only record
that binds pattern lifecycle, handoff receipts, projection convergence, and
usage joins to the same objective and phase revision.

## Scope And Applicability

Apply before agent dispatch, at every fan-in or validation boundary, and during
post-completion reconciliation. It applies to Orca orchestration and Codex
session evidence but remains provider-neutral. It does not repair the current
Backend P0 state, release terminals, retire worktrees, or perform registry,
deploy, migration, GitHub, or other external effects.

## Composition Purpose

- Objective: make workflow architecture claims reconstructable and make cost,
  time, reliability, and outcome comparisons honest.
- Intended consumers and use: coordinators select a pattern; workers receive
  bounded output contracts; validators assess activation/acceptance;
  integration owners assess convergence; observability owners build cohorts.
- Target refs and revisions: current pre-route workflow resolution,
  operational-observability contract, Orca CLI 1.4.179/1.4.180 observations,
  and the 2026-08-05 through 2026-08-12 audit window.
- Risk class and failure concerns: high; false completion, duplicate work,
  wrong cost attribution, lifecycle drift, and accidental authority promotion.
- Context budget: selected plan phase, stable pattern page, direct owner
  contracts, one sanitized observation, focused validation output, and explicit
  limitation reserve; exclude raw logs and full transcripts.
- Work kind and phase: planning, execution observation, validation, integration,
  and post-completion reconciliation.
- Required consumer capabilities: current Orca capability observation,
  source-control evidence, operational observation checker, and exact
  validation commands.

## Projection Binding

- Record kind: `knowledge-projection/v1`
- Projection identity and revision policy: increment
  `projection:collab-workflow-pattern-reliability/v1` when pattern vocabulary,
  lifecycle join, or source applicability changes.
- Authority policy and governing scope: pre-route workflow resolution owns
  selection semantics; lifecycle owners own state; validation owns acceptance;
  operational observations have `authorityEffect: none`.
- Source snapshots: reusable knowledge revision
  `workflow-pattern-evaluation/v1`, local owner documents at candidate tree,
  sanitized 2026-08-12 audit snapshot, and current capability observation.
- Phase view: select simplest candidate; bind output and negative evidence;
  observe delivery; validate output; reconcile projections; then attribute
  usage only through exact joins.
- Integrity evidence: each instantiated execution uses a digest-bound pattern
  observation record and retains high-cardinality refs outside metric
  dimensions.

## Knowledge Claims

| Claim ID                                        | Origin  | Epistemic kind | Project roles   | Source authority    | Normativity | Lifecycle/freshness               | Overrideability | Statement                                                                                                                                                      | Confidence | Source/input refs                                                    |
| ----------------------------------------------- | ------- | -------------- | --------------- | ------------------- | ----------- | --------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------------- |
| `claim:collab-pattern:three-proven`             | source  | observation    | evidence        | runtime-observation | informative | observed 2026-08-12               | owner-only      | Representative task-root and Backend Phase 2 executions materialized pipeline, bounded parallel fan-in, and generator-validator outputs.                       | high       | `source:collab-pattern:audit`                                        |
| `claim:collab-pattern:three-unproven`           | derived | inference      | constraint      | not-applicable      | advisory    | current until exact records exist | owner-only      | Expert-pool, supervisor, and hierarchical-delegation executions are not proven by specialist names, coordinator presence, Task parentage, or worktree lineage. | high       | `source:collab-pattern:audit`, `source:collab-pattern:portable`      |
| `claim:collab-pattern:completion-delivery-risk` | source  | observation    | risk            | runtime-observation | informative | observed 2026-08-12               | prohibited      | 179 of 571 observed worker completion messages were rejected for capability reasons, so local send attempts cannot be treated as canonical delivery.           | high       | `source:collab-pattern:audit`                                        |
| `claim:collab-pattern:join-gap`                 | derived | inference      | risk, interface | owner-document      | advisory    | current baseline                  | owner-only      | Session usage cannot support token-per-accepted-outcome until Dispatch, Task, phase, pattern, acceptance, and delivery refs join exactly.                      | high       | `source:collab-pattern:audit`, `source:collab-pattern:observability` |
| `claim:collab-pattern:five-state`               | source  | procedure      | rule            | curated-source      | normative   | current reusable revision         | owner-only      | Record selected, activated, completed, accepted, and converged separately and never infer a later state from an earlier state.                                 | high       | `source:collab-pattern:portable`                                     |
| `claim:collab-pattern:no-diversity-target`      | derived | procedure      | constraint      | curated-source      | normative   | current reusable revision         | owner-only      | Do not target pattern diversity; use the lowest-complexity viable pattern and record why more complex candidates were rejected.                                | high       | `source:collab-pattern:portable`                                     |

## Sources And Provenance

| Source ID                             | Authority           | Locator                                                                                                                                       | Revision or observation                   | Supports                                       | Limitations                                                       |
| ------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------- |
| `source:collab-pattern:portable`      | curated-source      | [Agent workflow pattern selection and evaluation](../../../artifacts/knowledge/operations/agent-workflow-pattern-selection-and-evaluation.md) | workflow-pattern-evaluation/v1            | reusable selection and evidence claims         | Does not authorize local execution.                               |
| `source:collab-pattern:workflow`      | owner-document      | [Pre-route workflow resolution](../../../artifacts/loop-architecture/components/execution-routing/pre-route-workflow-resolution.md)                                   | current candidate tree                    | local pattern and binding language             | Report-only.                                                      |
| `source:collab-pattern:observability` | owner-document      | [Operational observability contract](../../../artifacts/agent-loop/observation/execution-supervision/operational-observability/contract.md)               | pattern observation v1                    | record, join and metric semantics              | Adapter implementation remains future work.                       |
| `source:collab-pattern:audit`         | runtime-observation | [Problem report](../../report/agent-workflow-pattern-reliability/problem.md)                                                                  | 2026-08-05 through 2026-08-12 observation | counts, representative executions, limitations | Sanitized local snapshot, not canonical runtime or billing truth. |

## Reusable Knowledge Inputs

- `knowledge:operation:agent-workflow-pattern-selection-evaluation`, revision
  `workflow-pattern-evaluation/v1`: all selection, evidence, attribution, and
  non-authority claims selected.
- `knowledge:operation:bounded-parallel-lane-planning`: completion capability
  smoke and bounded fan-out selected.
- `knowledge:operation:event-driven-orchestration`: delivery acknowledgement
  and no-progress handling selected.
- `knowledge:operation:post-completion-reconciliation`: accepted output and
  cross-system settlement selected.
- General framework implementation examples were excluded because the project
  needs semantic evidence, not a new runtime framework.

## Selection And Transformation

Local Orca and Codex observations were aggregated by bounded population and
session identity. Provider-specific sequential/concurrent/routing/evaluator/
orchestrator terms were mapped to the six local patterns. The transformation is
lossy and records unmapped group-chat and magentic semantics as exclusions.
High-cardinality Run, Task, session, worktree, and terminal identifiers remain
external source refs rather than metric dimensions.

The representative pattern table is evidence of existence, not an exhaustive
cohort. Pattern-specific completion or cost remains unavailable until every
included execution has an exact `patternExecutionRef` and allocation policy.

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `bounded integration reviewer`
- Method: `local aggregate reconstruction, representative output-contract review, official-source mapping, deterministic schema tests`
- Residual uncertainty: `exact pattern benefit, billing cost, and lifecycle repair rate await runtime adapters and a larger cohort`

## Evaluation And Feedback

For each phase revision, compare the chosen pattern with its simplest viable
baseline using the same acceptance criteria. Minimum report dimensions are:

- activation ratio and pattern-specific output-contract coverage;
- accepted-outcome and final-convergence ratio;
- completion-delivery acceptance and reconciliation ratio;
- wall, queue, worker, validation/rework, and fan-in time;
- input/cached/output/reasoning tokens and cost only when joins are exact;
- first-pass validation, revision count, residual risk, and resource settlement;
- source completeness, join coverage, freshness, and clock quality.

Feedback that identifies a runtime or contract defect becomes a bounded change
proposal. A metric breach cannot directly retry a Task or change lifecycle
state.

## Execution-context Boundary

Coordinators, validators, and integration owners may derive an
`execution-context/v1` from the exact Projection revision and selected phase.
They may omit unrelated pattern claims and compress examples, but must retain
authority limits, pattern-specific binding, join limitations, stop conditions,
and P0 exclusions. The ephemeral record belongs in approved runtime/private
evidence; raw prompts, transcripts, mutable handles, and provider-private
payloads never belong in this page.

## Operating Procedure

1. Define the acceptance criteria and simplest viable baseline.
2. Select primary and nested patterns from evidence signals. Record rejected
   candidates and expected benefit; do not select for diversity.
3. Bind pattern-specific inputs, outputs, aggregation/routing, validation,
   worker cap, revision limit, interruption, context and cost allocation.
4. Run one placement/input/completion-delivery smoke when Orca workers are
   required. A failed unchanged fingerprint stops fan-out.
5. Create one `workflow-pattern-observation/v1` record for the exact objective
   and phase revision. Each Task/Dispatch/session carries its execution ref.
6. At handoff, record capability, idempotency, send, acknowledgement, and
   reconciliation/fallback receipts separately.
7. Mark completed only from pattern output materialization; mark accepted only
   from validator evidence; mark converged only when applicable projections are
   terminal-compatible and settlement is known.
8. Project bounded metrics. If any cost join edge is partial or unavailable,
   publish join coverage and no efficiency value.
9. Reconcile and retain/settle resources through their owning lifecycle
   contracts. This procedure emits no mutation.

## Relationships

- [Problem report](../../report/agent-workflow-pattern-reliability/problem.md)
- [Implementation roadmap](../../plan/agent-operation/workflow-pattern-reliability-observability/00-roadmap.md)
- [Event-driven orchestration supervision](event-driven-orchestration-supervision.md)
- [Post-completion reconciliation](post-completion-reconciliation.md)

## Retrieval Cues

`Orca worker_done rejected`, `handoff delivery`, `pattern completion rate`,
`Codex token join`, `phase Run Task worktree PR convergence`, `expert pool not
used`, `supervisor evidence`, `hierarchical delegation`, `accepted outcome`.

## Unknowns And Conflicts

The current runtime may expose provider-specific receipt fields that do not map
one-to-one to the report-only record. Adapters must preserve meaning and source
refs rather than rename a send attempt as acknowledgement. Pricing and cached
token semantics remain provider/version-specific.

Pattern absence can mean `not selected`, `selected but not activated`, or
`unmeasured`; it must not automatically count as failure. Conversely, a
completed worker cannot count as pattern success without output and acceptance
evidence.

## Invalidation And Refresh

Refresh on Orca placement/input/completion changes, Codex session/usage envelope
changes, pattern vocabulary changes, phase transition or post-completion
contract changes, and after the first exact-join cohort. The operational-
observability owner reviews the record; lifecycle and validation owners review
state and acceptance mappings.

## Non-Authority Boundary

This reference cannot create or retry Tasks, dispatch or stop workers, change a
phase, accept output, update worktree/PR state, compute billing truth, release a
resource, or perform an external effect.

## Change History

- 2026-08-12: Published the Collab-specific pattern lifecycle, handoff receipt,
  convergence, and accepted-outcome observability procedure.
