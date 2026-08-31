# Artifact RSI Evaluation Contract

## Purpose

This package makes an artifact RSI improvement claim mechanically inspectable
across design, development, operation, optimization, and maintenance. It binds
every current component RSI metric to a construct, arithmetic meaning,
direction, role, evidence floor, accepted-outcome join, and anti-gaming
countermetric.

The package is `report_only`. Passing its checker means that the evaluation
record is internally coherent and evidence-honest. It does not prove a live
improvement and grants no execution, acceptance, promotion, migration,
retirement, removal, or settlement effect.

## Surfaces

| Surface                                                                | Responsibility                                                                                                                  |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| [governance](artifact-rsi-evaluation-governance.md)                    | what improvement means, lifecycle perspectives, decision order, evidence ceilings, and recursive evaluator improvement          |
| [research evidence](research-evidence.md)                              | primary-source constructs, inferences, limitations, and refresh risks                                                           |
| [evaluation catalog](vocabularies/artifact-rsi-evaluation-policy.json) | five perspectives, metric roles, designs, operation activations, all 40 component metric meanings, and common lifecycle metrics |
| [JSON Schema](schemas/artifact-rsi-evaluation.schema.json)             | closed portable `artifact-rsi-evaluation/v1` record                                                                             |
| [current example](examples/artifact-rsi-evaluation.current.json)       | static contract-surface evaluation that preserves unavailable runtime evidence                                                  |
| [checker](scripts/check_artifact_rsi_evaluation.cjs)                   | digest, catalog parity, arithmetic, evidence, non-compensatory decision, and authority-boundary validation                      |
| [tests](scripts/test_artifact_rsi_evaluation.cjs)                      | positive, omission, spoofing, zero-denominator, low-evidence, guardrail, role, and integrity cases                              |

## Relationship To Existing RSI

This package does not select an evolution operation. The existing artifact
improvement cycle continues to own `create`, `improve`, `split`, `merge`,
`retire`, `remove`, and `retain` candidates, semantic closure, historical
replay, migration, rollback, and separate effect review.

```text
improvement objective and operation candidate
  -> component RSI profile
  -> frozen measurement plan
  -> baseline and candidate observations
  -> metric outcomes and five perspective states
  -> protected non-regression
  -> accepted-outcome and maintenance joins
  -> report-only disposition
  -> separate owner decision/effect process
```

Operational observability transports measurements; it does not decide that an
artifact improved. Engineering optimization compares only the set that passed
mandatory RSI and guardrail conditions.

## Metric Meaning

The catalog currently covers all nine artifact component classes and all 40
metrics in `artifact-rsi-profile-catalog/v1`:

- workflow, loop, agent profile, and agent architecture;
- skill and hook;
- contract/checker;
- knowledge/reference; and
- dynamic blueprint.

Each metric carries:

- component metric ID and component class;
- lifecycle perspective;
- `primary_outcome`, `guardrail`, `diagnostic`, `efficiency`, or
  `sustainability` role;
- increase, decrease, target-range, or invariant direction;
- unit, numerator, denominator, and an exact improvement question;
- minimum evidence level; and
- same-profile countermetrics.

The evaluation record supplies the changing context: artifact and revisions,
population, workload, environment, baseline/candidate windows, observations,
sample sizes, evidence, accepted-outcome join, uncertainty, missingness,
confounders, owners, stop conditions, and rollback reference.

## Non-Compensatory Evaluation

The checker derives rather than trusts:

1. profile and operation applicability;
2. exact metric and mandatory-criterion coverage;
3. numerator/denominator and delta arithmetic;
4. evidence-bounded metric outcomes;
5. each lifecycle perspective state;
6. primary-outcome, guardrail, sustainability, efficiency, accepted-outcome,
   and independent-review states; and
7. final `blocked`, `require_context`, or `eligible_report_only` disposition.

One protected regression blocks the record even when a primary metric
improves. Missing context remains unavailable. No aggregate score, weighted
average, majority, or preference may compensate for an earlier failure.

## Evaluation Designs

Use the weakest claim that the design supports:

| Design                      | Typical use                                 | Default claim ceiling |
| --------------------------- | ------------------------------------------- | --------------------- |
| `static_contract`           | schema, trace, invariant, design risk       | descriptive           |
| `synthetic_replay`          | deterministic mechanism behavior            | descriptive           |
| `shadow_replay`             | representative no-effect comparison         | comparative           |
| `paired_workload`           | same frozen cases and evaluator             | comparative           |
| `canary`                    | bounded live treatment with stop/rollback   | comparative           |
| `randomized_controlled`     | authorized randomized assignment            | causal                |
| `observational_time_series` | operational intervention without assignment | associative           |

An evidence level is a floor, not a score. Several E1 records do not become
E3. Agent or reviewer count does not establish independence when sources,
models, framing, evaluators, or owners remain correlated.

## Lifecycle Operation

### Design

Bind exact requirements and stakeholder-relevant quality scenarios. Record
architecture sensitivities, risks, tradeoffs, interface correspondence,
reversal conditions, and the operation-specific counterevidence.

### Development

Compare the same change and delivery definition. Observe accepted change lead
time, validation rework, change failure, deployment rework, escaped regression,
and deterministic replay. Activity counts remain diagnostic and cannot rank a
person, team, agent, model, or provider.

### Operation

Join consumer-facing SLI observations to the owner objective and a separate
action policy. Measure runtime parity, recovery, settlement, error-budget use,
support burden, and field feedback. Offline success does not satisfy this
perspective.

### Optimization

Compare primary benefit per cost only after mandatory and protected conditions
pass. Preserve uncertainty, tails, subgroups, externalities, sensitivity, and
the Pareto set where objectives conflict.

### Maintenance

Observe semantic consumer closure, change amplification, migration and
rollback outcomes, stale consumers, evaluator freshness, longitudinal retained
benefit, support effort, deprecation watch, and corrections.

## RSI Of The Evaluation System

The catalog, checker, evaluator, workload, rubric, and decision rules are
reusable artifacts themselves. A child improvement cycle may propose their
change, but the changed evaluator cannot replay and promote itself.

Track false-improve, false-regress, false-block, abstention, disagreement,
calibration, interval coverage, rank reversal, drift latency, missingness,
zero-denominator frequency, accepted-outcome join coverage, instrumentation
cost, countermetric coverage, gaming discoveries, and correction/appeal
outcomes. Use temporal, component-family, operation, graph-failure,
adversarial, and correction holdouts with independent labels.

## Commands

Generate the digest-bound current record after source formatting:

```sh
node artifacts/agent-loop/improvement/engineering-optimization/artifact-rsi-evaluation/scripts/build_artifact_rsi_evaluation_example.cjs
```

Validate it and run regression tests:

```sh
node artifacts/agent-loop/improvement/engineering-optimization/artifact-rsi-evaluation/scripts/check_artifact_rsi_evaluation.cjs \
  artifacts/agent-loop/improvement/engineering-optimization/artifact-rsi-evaluation/examples/artifact-rsi-evaluation.current.json

node --test \
  artifacts/agent-loop/improvement/engineering-optimization/artifact-rsi-evaluation/scripts/test_artifact_rsi_evaluation.cjs
```

The checker also accepts `--json`. Both formats retain `authorityEffect: none`.

## Current Limitation

The current example deliberately returns `require_context`. It proves that the
catalog, schema, deterministic derivation, evidence ceiling, and failure cases
work. A realized artifact improvement still requires a frozen representative
baseline, same-workload candidate evidence, protected guardrails, exact
accepted outcomes, independent review, runtime/maintenance observation, and
the separately governed migration, rollback, and effect process.
