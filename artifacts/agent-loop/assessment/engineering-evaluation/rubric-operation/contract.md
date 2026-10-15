# Engineering Rubric Operation Contract

## Purpose

`engineering-rubric-operation/v1` makes rubric applicability, profile
composition, personalization boundaries, assessment timing, outcome
observation, calibration, and retirement machine-checkable without replacing
the existing Engineering Decision Rubric definition/profile/assessment family.

The contract is provider-neutral and `report_only`. It cannot grant routing,
phase, assignment, authority, acceptance, integration, promotion, or effect.

This package remains the engineering specialization for Engineering Operating
Model applicability, profile composition, and calibration. The
[cross-domain Rubric Management Loop](../../rubric-management/loop.yaml)
owns the generic definition/profile/operation/lineage shapes and lifecycle
invariants. Neither contract imports cafe or other domain-specific criteria,
and compatibility does not make one package the other's runtime authority.

## Package Layout

```text
engineering-rubric-operation-contract/
  README.md
  schemas/engineering-rubric-operation.schema.json
  schemas/task-context-rubric-metric-profile.schema.json
  vocabularies/engineering-rubric-operating-policy.json
  vocabularies/task-context-rubric-metric-policy.json
  examples/engineering-rubric-operation.example.json
  examples/task-context-rubric-metric-profile.example.json
  scripts/check_engineering_rubric_operation.py
  scripts/check_task_context_rubric_metric_profile.py
  scripts/test_engineering_rubric_operation.py
  scripts/test_task_context_rubric_metric_profile.py
```

## Task-context Metric Profile

`task-context-rubric-metric-profile/v1` is a subordinate report-only record for
metrics created only for one task and rubric revision. It binds context signals
without retaining raw interaction content, derives metric definitions through
Goal-Question-Metric, projects all six Engineering Operating Model categories,
resolves protected eligibility before comparison, selects a compatible
decision mechanism, and expires or invalidates rather than silently becoming a
persistent user profile.

The deterministic checker validates EOM goal identity, exact policy and EOM
digests, six-category closure, metric/source relationships, TTL, privacy,
protected-goal personalization exclusion, eligibility precedence, and
mechanism selection. It validates the decision interface, not a solver result,
user intent, threshold, acceptance, or runtime effect.

## Deterministic Algorithms

The checker implements two bounded algorithms.

The applicability algorithm independently derives:

- `controlMechanism`: `none` or `deterministic_state_machine`; and
- `selectionMechanism`: `checklist`, `deterministic_rule`,
  `exact_algorithm`, `rubric_supporting`, `rubric`, or
  `rubric_with_robust_preference`.

Semantic judgment, multiple material dimensions, preference sensitivity, and
material uncertainty activate a rubric. A closed invariant or exact algorithm
owns the decision only when those rubric-required signals are absent.
Lifecycle state is always controlled separately.

The composition algorithm resolves exactly:

```text
universal -> project -> domain -> component -> team -> user -> task
```

It validates layer identity and digests, rejects semantic conflicts for a
criterion ID, takes an exact union, protects mandatory and qualifying criteria,
and prevents user layers from creating protected gates. Task policy may add a
stricter scoped criterion. Personalization remains a separate, correctable,
expiring projection.

## Record Sections

| Section           | Responsibility                                                     |
| ----------------- | ------------------------------------------------------------------ |
| `decisionContext` | exact subject and mechanism-selection facts                        |
| `applicability`   | checker-reproducible mechanism disposition                         |
| `rubricBindings`  | policy, definition, ordered profiles, and resolved criterion set   |
| `personalization` | allowed context-bound customization and protected-use exclusion    |
| `assessment`      | criterion anchors and report-only disposition                      |
| `observation`     | accepted-outcome join, bounded metrics, and drift                  |
| `metaRubric`      | rubric-quality assessment across twelve dimensions                 |
| `lifecycle`       | one valid state transition, review owner, expiry, and invalidation |
| `privacy`         | content minimization and prohibited tracked material               |

## Non-Compensatory Checks

- a mandatory or qualifying failure/unknown must not be hidden by comparison;
- a preference model is inadmissible before protected eligibility passes;
- a user profile cannot introduce or weaken mandatory/qualifying criteria;
- a complete outcome claim requires a complete accepted-outcome join;
- false allow/block observations require an independently labeled population;
- an `observed` transition requires a complete assessment and outcome record;
- every policy metric and meta-rubric dimension remains visible;
- definition, profile, policy, subject, and record digests must be exact; and
- tracked records cannot contain raw prompts, transcripts, credentials,
  identities, runtime handles, or absolute local paths.

## Validation

```sh
python3 artifacts/agent-loop/assessment/engineering-evaluation/rubric-operation/scripts/check_engineering_rubric_operation.py \
  --input artifacts/agent-loop/assessment/engineering-evaluation/rubric-operation/examples/engineering-rubric-operation.example.json \
  --pretty

python3 artifacts/agent-loop/assessment/engineering-evaluation/rubric-operation/scripts/test_engineering_rubric_operation.py

python3 artifacts/agent-loop/assessment/engineering-evaluation/rubric-operation/scripts/check_task_context_rubric_metric_profile.py \
  --input artifacts/agent-loop/assessment/engineering-evaluation/rubric-operation/examples/task-context-rubric-metric-profile.example.json \
  --pretty

python3 artifacts/agent-loop/assessment/engineering-evaluation/rubric-operation/scripts/test_task_context_rubric_metric_profile.py
```

The example and tests are deterministic contract simulations. They do not
establish assessor agreement, representative user validity, live telemetry,
causal outcome improvement, policy-engine compatibility, or runtime adoption.

## Promotion Boundary

Promotion requires representative and adversarial workload evidence, known
false allow/block behavior, current accepted-outcome joins, independent
review, privacy and accessibility review, profile correction/withdrawal,
provider parity where applicable, migration, rollback, and separate owner
acceptance. Each consuming rubric adopts separately.

## Related Contracts

- [Cross-domain Rubric Management Governance](../../rubric-management/governance.md)
- [Engineering Rubric Operation Governance](engineering-rubric-operation-governance.md)
- [Engineering Decision Rubric Contract](../decision-rubric/contract.md)
- [Algorithm Mechanism Assessment Contract](../algorithm-mechanism-assessment/contract.md)
- [Engineering Optimization Contract](../../../improvement/engineering-optimization/contract.md)
- [Engineering Calibration And Review Readiness Contract](../../engineering-calibration/contract.md)
