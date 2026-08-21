# Engineering Optimization Contract

## Purpose

`engineering-optimization/v1` is the provider-neutral, report-only contract
for multi-objective engineering comparison inside an accepted objective and
authority envelope. It keeps eligibility, candidate performance, contextual
pilot preference, preference-evidence strength, robustness, experiments, and
accepted outcomes separately typed.

## Package Layout

```text
engineering-optimization-contract/
  README.md
  vocabularies/engineering-optimization-criterion-catalog.json
  fixtures/personalization-calibration-fixtures.json
  schemas/engineering-optimization.schema.json
  schemas/artifact-governance-baseline.schema.json
  examples/engineering-optimization.example.json
  examples/artifact-governance-baseline.example.json
  scripts/check_engineering_optimization.cjs
  scripts/check_artifact_governance_baseline.cjs
  scripts/collect_artifact_governance_baseline.cjs
  scripts/measure_artifact_governance_checks.cjs
  scripts/check_deprecated_artifact_roots.cjs
  scripts/test_check_engineering_optimization.cjs
  scripts/test_artifact_governance_baseline.cjs
  scripts/test_deprecated_artifact_roots.cjs
  vocabularies/deprecated-artifact-root-baseline.json
```

## Role Separation

Rubric owners define protected constraints and floors. Evidence owners measure
candidate performance. A pilot owns explicit context-bound preference and its
correction. The optimizer admits compatible models and reports sensitivity.
Decision, experiment, acceptance, and effect owners remain distinct. A
recommendation grants none of their authority.

## Guaranteed And Discovered Evidence

The local schema, checker, example, and governance are guaranteed. Objectives,
candidate measurements, consented preference evidence, compatible models,
causal assignment, costs, externalities, accepted outcomes, and current
authority are discovered evidence. The fixture is a deterministic mechanism
test, not proof of live-user preference or realized value.

## Governance And Guardrails

Governance owns objective boundaries, protected criteria, admissible evidence,
context, privacy, decision, and promotion. Guardrails first reject candidates
that fail constraints or floors, then restrict weights to optimization
objectives. Every compatible model covers all and only those objectives and
uses one normalized zero-to-one, higher-is-better utility scale. Guardrails
enforce preference correction/withdrawal and precedence, preserve same-
precedence conflicts, recompute necessary and possible winners plus rank
reversal, and permit a single recommendation only when it is stable and its
preference evidence satisfies explicit strength and interval-width policy.
Evidence strength narrows what importance values are credible; it never
multiplies or raises importance.

The statistical inference fragment treats normalized weights as a joint
simplex object. It records elicitation design, estimator, participant and
observation counts, within-person dependence, effective information, order and
carryover controls, joint uncertainty, sensitivity, target population, and
claim ceiling. A point vector is a seed or summary, never ground truth. One
participant cannot declare a target-population claim, a Bradley-Terry estimator
requires pairwise observations, and unknown repeated-observation dependence
cannot support an automatic robust winner.

## Personalized Robust Mechanism

```text
hard constraints and floors
  -> eligible candidates
  -> criterion performance with uncertainty
  -> exact scope/purpose/impact preference evidence
  -> compatible weight models, not one hidden profile
  -> necessary/possible comparison and rank-reversal check
  -> robust recommendation, bounded question/experiment, or no recommendation
```

Dynamic personalized criteria can only extend comparative or observational
dimensions after provenance, consent, context, uniqueness, measurability,
expiry, correction, scale/direction review, protected-criterion separation,
and downstream validation. They cannot shadow a protected criterion. Material
opposing characteristics are paired with two distinct optimization objectives,
explicit swings, and veto regions. Emergent value requires end-to-end evidence
and double-count control, not a sum of component scores.

## Personalization Calibration Fixtures

The calibration corpus covers preference-before-eligibility, context drift,
explicit/implicit conflict, strong-evidence/low-importance, weak-evidence/high-
estimate, compatible-model rank reversal, dynamic-criterion shadowing,
characteristic interference, and correction/withdrawal. Every path keeps
importance separate from evidence strength and forbids personalization from
creating eligibility or authority. It also rejects point-weight certainty,
single-user population promotion, and independent-sample treatment of unknown
within-person dependence. These cases validate mechanism behavior; they do not
substitute for a consented representative pilot cohort.

## Validation

```sh
node artifacts/loop-architecture/package/engineering-optimization-contract/scripts/test_check_engineering_optimization.cjs

node artifacts/loop-architecture/package/engineering-optimization-contract/scripts/check_engineering_optimization.cjs \
  --input artifacts/loop-architecture/package/engineering-optimization-contract/examples/engineering-optimization.example.json \
  --pretty

node artifacts/loop-architecture/package/engineering-optimization-contract/scripts/test_artifact_governance_baseline.cjs

node artifacts/loop-architecture/package/engineering-optimization-contract/scripts/test_deprecated_artifact_roots.cjs

node artifacts/loop-architecture/package/engineering-optimization-contract/scripts/check_deprecated_artifact_roots.cjs \
  --pretty

node artifacts/loop-architecture/package/engineering-optimization-contract/scripts/check_artifact_governance_baseline.cjs \
  --input artifacts/loop-architecture/package/engineering-optimization-contract/examples/artifact-governance-baseline.example.json \
  --pretty

node artifacts/loop-architecture/package/engineering-optimization-contract/scripts/collect_artifact_governance_baseline.cjs \
  --captured-at 2026-08-21T00:00:00.000Z --pretty

node artifacts/loop-architecture/package/engineering-optimization-contract/scripts/measure_artifact_governance_checks.cjs \
  --input .collab/artifacts/loop-architecture-artifact-governance-refactor/phase-00/artifact-governance-baseline.json \
  --output .collab/artifacts/loop-architecture-artifact-governance-refactor/phase-00/artifact-governance-baseline.measured.json \
  --condition cold --include-repository-fitness --pretty
```

## Artifact-Governance Baseline

`artifact-governance-baseline/v1` is the report-only Phase 00 measurement
envelope for documentation, schema/property, checker, graph, telemetry and
worktree-operation optimization. It binds measurements to exact plan, phase,
source and dirty-manifest digests, preserves cold/warm conditions and nullable
measurements, and requires a limitation whenever a value is unavailable.

The collector performs only repository-local inventory and static signal
counting. It does not call Orca, GitHub, a model provider or another external
adapter, and it does not close terminals, mutate worktrees, read workspace-
memory content, accept a phase or invent a target threshold. Provider and
lifecycle observations enter only through sanitized refs and aggregate counts
after their own operation contract is applied.

The deprecated-root baseline freezes the two legacy tracked roots by exact file
set and digest. Its report-only checker rejects additions, removals, mutations,
and drift in declared consumer/reference presence. Proposed destinations are
migration inputs only; they neither relocate history nor grant acceptance.

## Lifecycle

Version 1 remains `report_only`. It cannot change a route, budget, model,
worktree, gate, runtime, acceptance state, or effect. Promotion requires
representative hard-failure/high-preference, context drift, rank reversal,
correction, withdrawal, causal limitation, tail/queue regression, shifted
cost, and emergent-value cohorts plus independent validation and rollback.

## Related Governance

- [Engineering Optimization Governance](../../core/engineering-optimization-governance.md)
- [Engineering Decision Rubric Contract](../engineering-decision-rubric-contract/README.md)
- [Operational Observability Contract](../operational-observability-contract/README.md)
- [Engineering Calibration And Review Readiness Contract](../engineering-calibration-readiness-contract/README.md)
