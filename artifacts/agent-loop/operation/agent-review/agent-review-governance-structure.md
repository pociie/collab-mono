# Agent Review Governance Structure

## Purpose

This package selects and operates the smallest viable report-only architecture
for agent-backed review. It composes existing validator and assurance profiles,
common workflow patterns, prompt contracts, runtime assignments,
observability, and settlement without granting candidate mutation, acceptance,
integration, risk-acceptance, or control-activation authority.

## Artifact Layout

```text
artifacts/agent-loop/operation/agent-review/
  loop.yaml
  agent-review-governance-structure.md
  skill/agent-review-loop-operation/
    SKILL.md
    agents/openai.yaml
    references/review-operation-protocol.md
```

## Guaranteed Local References

- [Agent Review Architecture Contract](../../../loop-architecture/package/agent-review-architecture-contract/README.md)
- [Workflow, Loop, And Agent Responsibility Governance](../../../loop-architecture/core/workflow-loop-agent-responsibility-governance.md)
- [Loop Phase Workflow Candidate](../../../loop-architecture/package/loop-phase-workflow-candidate.md)
- [Agent Role Profile Contract](../../../loop-architecture/package/agent-role-profile-contract.md)
- [Prompt Engineering Contract](../../../loop-architecture/package/prompt-engineering-contract/README.md)
- [Reviewer Competence Evaluation Contract](../../../loop-architecture/package/reviewer-competence-evaluation-contract/README.md)
- [Assurance Agent Authority Contract](../../../loop-architecture/package/assurance-agent-authority-contract/README.md)
- [Assurance And Control Transition Contract](../../../loop-architecture/package/assurance-control-transition-contract/README.md)
- [Operational Observability Contract](../../../loop-architecture/package/operational-observability-contract/README.md)
- [Runtime Artifact Governance](../../../loop-architecture/core/runtime-artifact-governance.md)
- [Review Operation Protocol](skill/agent-review-loop-operation/references/review-operation-protocol.md)

## Discovered Evidence

Every run discovers the current request, plan and phase revision; exact
candidate commit/tree or content digest; policy, evidence bundle and rubric
digests; impact signals; available reviewer profiles; model, prompt, source,
harness and dataset correlations; runtime capabilities and assignments;
validation and acceptance owners; queue capacity; cost; findings; external
decisions; lifecycle projections; and settlement state.

None of those mutable values belongs in this package. Store live assignments,
claims, handles, retry state, and current approvals under `.collab/memory/**`.
Store only sanitized immutable architecture, findings, observation, acceptance
refs, and settlement evidence under `.collab/artifacts/**`.

## Role Separation

| Role                              | Owns                                                                     | Must not own                                                   |
| --------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------- |
| candidate owner                   | immutable subject and corrected revisions                                | own independent review or acceptance                           |
| review coordinator                | baseline, architecture selection, routing, backpressure, lossless fan-in | author missing findings, qualify reviewers, accept candidate   |
| independent validator             | one rubric/lens, evidence, limitations, recommendation                   | candidate mutation, integration, hidden threshold change       |
| synthesis owner                   | classification of all required packets and dissent retention             | overwrite lens verdicts or grant acceptance                    |
| solution-decision owner           | choose, reject, defer, or escalate one proposed correction               | infer acceptance or make the reviewer a writer                 |
| correction owner                  | publish a new immutable candidate revision from an accepted option       | self-validate the new revision                                 |
| independent revalidator           | validate the corrected exact candidate against declared acceptance tests | candidate mutation, prior-review self-confirmation, acceptance |
| review-evidence integration owner | immutable accepted finding-packet set and delivery handoff               | candidate acceptance, source commit, or candidate integration  |
| eligibility issuer                | exact-policy reviewer eligibility                                        | review outcome or self-issuance                                |
| governance owner/delegate         | residual-risk decision within current authority                          | activation, integration, or out-of-envelope approval           |
| acceptance owner                  | accept/reject one exact candidate revision                               | infer acceptance from reviewer agreement or completion         |
| integration owner                 | integrate an already accepted exact revision                             | accept an unvalidated candidate                                |

The coordinator may also be the synthesis owner only when it retains every
finding, limitation, missing input, and dissent unchanged. It never becomes the
acceptance owner through aggregation.

For `review-investigation-resolution/v1`, candidate and correction ownership
are one writer group. Writer, reviewer, solution-decision, revalidation,
acceptance, and integration groups are otherwise pairwise distinct. Justified
retention is a separately evidenced disposition with an owner, reason, and wake
condition; it is not review completion or settlement.

## Architecture Selection

1. Run deterministic checks and record their criterion coverage.
2. Use one independent reviewer for one bounded semantic rubric.
3. Use `fan_out_fan_in` for materially distinct lenses and outputs. Add a
   nested `expert_pool` only when one specialist is selected from multiple
   capability candidates and retain that selection evidence.
4. Use `generator_validator` only when criteria are clear, revision value is
   measurable, the candidate owner produces every new revision, and correction
   is bounded.
5. Express `panel_quorum` as `fan_out_fan_in` with explicit eligible reviewer,
   participation, approval threshold, veto, abstention, missing-input, tie,
   dissent, correlation, and human-owner policy. `expert_pool` alone is not a
   panel because its common meaning selects one specialist. Agreement has no
   acceptance effect.
6. Use the qualified assurance chain only when a protected policy or control
   decision requires competence, eligibility, distinct safety/architecture
   review, governance acceptance, and activation evidence.

`supervisor` and `hierarchical_delegation` can wrap these modes for routing or
scale. They do not change the review contract or grant a parent the child's
review decision.

Every candidate binds exact candidate, policy, evidence-bundle, and rubric-set
digests. Every reviewer binding names an exact, unique owner that is distinct
from candidate, acceptance, and integration owners. Its separation set names
those three downstream owners without naming the reviewer itself. Two or more
reviewers also bind a shared material-correlation matrix and unique output
artifact refs; output contract types may repeat. Worker-backed execution
additionally binds an exact capability probe, queue and concurrency capacity,
fan-in timeout, context-request limit, unavailable-reviewer policy,
partial-completion policy, and cost envelope.

## Phase Workflow

### Phase 0 — Freeze Subject And Baseline

Freeze candidate, owner, phase, policy, evidence, rubric, governing contracts,
worktree state, simplest deterministic baseline, and review-capacity snapshot.
Exit only when every identity is exact and current.

### Phase 1 — Select Architecture

Record activation signals, the six-mode execution mode, review mode and common
pattern stack, rejected review candidates, required lenses, correction,
aggregation, invalidation, stop, privacy, cost, and observation contracts.
Validate and digest the
`agent-review-architecture/v1` record.

### Phase 2 — Resolve Composition And Assignments

Reuse exact-purpose project profiles. A missing responsibility may use one
independently validated dynamic blueprint. Materialize distinct runtime
assignments with read-only claims, prompt contracts, authority intersection,
independence, correlation, output, expiry, and settlement. Qualified assurance
also resolves competence and external authority predecessors.

### Phase 3 — Execute Read-Only Review

Each reviewer receives the same candidate identity and only its bounded
knowledge/evidence view. It publishes one immutable output contract containing
findings, evidence, limitations, recommendation, invalidation triggers, and no
private reasoning. An actionable finding uses
`review-investigation-resolution/v1` to record reproduction, causal evidence,
root-cause confidence and unknowns, affected scope, alternative solutions,
one recommendation, acceptance tests, and residual risks. Missing evidence
produces a typed request or abstention instead of an invented cause.

### Phase 4 — Aggregate And Deliver Without Acceptance

Require every declared input or the explicit quorum/veto rule. Preserve
missing inputs, dissent, limitations, and rejected findings. The separate
solution-decision owner chooses, rejects, or escalates a proposed option. A
chosen correction returns to the candidate owner and creates a new immutable
revision; a distinct revalidator receives that exact revision. The fan-in
packet is a recommendation handoff, not acceptance. The review-evidence
integration owner materializes only the accepted immutable finding-packet set;
the separate candidate integration owner remains outside this loop.

### Phase 5 — Observe, Invalidate, And Settle

Record selected, activated, completed, validated, accepted, and converged as
separate states. Join common metrics to accepted outcomes, retain local
calibration refs, reconcile external outcomes, settle assignments and
resources, then run composition-improvement review.

## Governance And Guardrails

Governance selects risk policy, execution mode, review mode, rubrics, reviewer source,
correction, aggregation, acceptance owner, and promotion path. Guardrails
reject malformed records, self-review, candidate mutation, missing prompt
contracts, unknown material correlation, incomplete fan-in, unbounded retry,
assurance predecessor gaps, stale candidates, privacy violations, and
unsettled convergence.

The report-only checker has `authorityEffect: none`. It may reject an
architecture candidate but cannot appoint workers, issue eligibility, mutate
source, accept a review, integrate a commit, change a phase, or activate a
control.

## Review Evidence Contract

Every runtime handoff binds:

- architecture id/revision/digest and common pattern stack;
- candidate, phase, policy, evidence bundle, rubric, and governing digests;
- assignment, profile or dynamic-blueprint, prompt-contract, capability,
  independence and correlation refs;
- lens output, reproducible finding, causal evidence, solution options,
  recommendation, acceptance-test, limitations, evidence and invalidation refs;
- solution-decision, candidate-correction and independent-revalidation refs;
- aggregation, missing-input, dissent and correction state;
- separate acceptance, integration, governance and activation refs;
- workflow-pattern observation, common metrics, local calibration, join
  quality, cost and settlement.

## Observability And Improvement

Use the common metric catalog for queue depth, fan-in wait, first-pass
validation, acceptance-evidence coverage, rework, accepted-output time, and
accepted-criterion cost. Keep finding confirmation, dismissal, escape,
disagreement, order sensitivity, human override, and material correlation as
locally defined calibration until they map to accepted common semantics.

Counts and speed are denominators or capacity context, not reviewer
productivity scores. Never place agent, assignment, prompt, run, worker, or
worktree identities in bounded metric dimensions. Preserve source refs for
drill-down evidence outside the metric snapshot.

## Stop And Recovery

Stop on candidate/rubric/policy/prompt/profile/model/assignment drift, missing
required evidence or lens, reviewer conflict, unknown material correlation,
unavailable protected authority, repeated failure fingerprint, queue
backpressure, privacy breach, lifecycle divergence, or unknown settlement.

Preserve completed immutable packets. Recompute the architecture and start a
new review revision rather than rewriting prior evidence. An unchanged blocker
or closed fingerprint creates no equivalent new assignment.

## Governance Fitness

- Framework layer: common responsibility, pattern, prompt, competence,
  assurance, observability, artifact, and settlement contracts.
- Context layer: this package's review-mode selection and phase workflow.
- Run layer: exact subject, assignments, findings, decisions, observations, and
  settlement.
- Initial control strength: report-only schema and deterministic semantic
  checks.
- Promotion: representative runtime calibration, false-positive/negative
  review, accepted-outcome joins, rollback, independent review, and owner
  acceptance.

## Reporting Expectations

Report the subject and architecture digests, simplest baseline, selection
signals and rejected candidates, reviewer bindings, lens coverage, missing
inputs, findings and dissent, correction fingerprint, separate acceptance and
integration state, common metrics, local calibration, join quality, cost,
invalidation, lifecycle convergence, settlement, and residual risk.
