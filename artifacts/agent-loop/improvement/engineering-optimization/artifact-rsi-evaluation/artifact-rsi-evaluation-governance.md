# Artifact RSI Evaluation Governance

## Purpose

Artifact RSI evaluation determines whether a revision-bound reusable artifact
has improved a declared engineering outcome without weakening protected
requirements, shifting hidden cost or risk, or making a claim stronger than
its evidence.

This governance complements, rather than replaces, the existing recursive
improvement controller:

```text
Artifact Improvement Cycle
  owns candidate operations and evidence-closed evolution readiness

Artifact RSI Evaluation
  owns improvement hypotheses, metric meaning, measurement design,
  baseline/treatment comparison, guardrails, uncertainty and claim ceiling

Engineering Optimization
  compares only the already eligible treatment set

Operational Observability
  owns observation and metric transport, not improvement truth
```

Initial strength is `report_only`. An evaluation cannot mutate an artifact,
select an operation, admit an instruction, accept an outcome, authorize a
migration, promote a rubric, retire or remove a source, or grant an effect.

## What Counts As Improvement

An RSI candidate satisfies improvement only when all activated layers close:

1. **requirement realization** — the exact functional responsibility or
   quality scenario named by the objective is better satisfied;
2. **protected non-regression** — authority, safety, privacy, semantic
   integrity, compatibility, reliability, recovery, and acceptance floors do
   not regress;
3. **accepted outcome** — the treatment is joined to the consumer- or
   owner-accepted outcome it claims to improve;
4. **measurement validity** — population, unit, numerator, denominator,
   windows, workload, evaluator, evidence level, uncertainty, missingness, and
   confounders are explicit and comparable;
5. **operational value** — runtime behavior, recovery, settlement, and
   downstream impact support the claim where operation is in scope;
6. **efficiency** — cost, latency, context, coordination, or effort improves
   only after the first five layers pass; and
7. **sustainability** — maintenance, migration, rollback, stale-consumer,
   change-amplification, and retained-benefit evidence do not externalize the
   gain to a later lifecycle stage.

One favorable metric is insufficient. Static conformance can establish a
design property but cannot establish live value. Activity is not outcome.
Adoption is not acceptance. Short-term speed is not improvement when failures,
tail risk, operator load, or maintenance cost regress.

## Operation-Specific Satisfaction

| Operation | Primary improvement claim                                                      | Mandatory counterevidence                                                                                |
| --------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `create`  | a stable uncovered responsibility becomes reusable and accepted                | discovery/reuse exhaustion, prospective consumer adoption, added portfolio and maintenance cost          |
| `improve` | the same semantic identity produces a better accepted primary outcome          | compatibility, protected regression, treatment cost, migration and rollback                              |
| `split`   | distinct responsibilities become more cohesive and independently evolvable     | lossless behavior/consumer partition, new coupling/cycles, migration fan-out, duplicate maintenance      |
| `merge`   | overlapping responsibilities become simpler to discover, compose, and maintain | union coverage, conflict preservation, owner/lifecycle compatibility, consumer breakage, migration       |
| `retire`  | new selection stops without harming existing consumers or recovery             | successor/no-replacement acceptance, watch window, stale selection, support and rollback                 |
| `remove`  | a retired artifact leaves the active surface safely                            | complete semantic closure, zero active consumers, settlement, retention/tombstone and recovery rehearsal |
| `retain`  | no change has higher expected value than a bounded intervention                | current benefit, current burden, rejected alternatives, reassessment trigger                             |

`retire` and `remove` remain distinct. A metric cannot authorize either.

## Five Evaluation Perspectives

### Design

Evaluate exact responsibility traceability, quality-attribute scenarios,
interface/correspondence consistency, architecture risks, sensitivity points,
tradeoffs, and reversal conditions. Use static and synthetic evidence for
design claims only. Scenario count without stakeholder relevance is not design
quality.

### Development

Evaluate accepted change lead time, validation rework, change failure,
deployment rework, escaped regression, deterministic replay, and review
disagreement on the same application/service and delivery definition. Do not
rank people or infer productivity from commits, lines, prompts, messages,
agent activity, or tool invocation.

### Operation

Evaluate consumer-facing SLI/SLO, error-budget use, runtime parity, failure and
recovery, uncertain effects, resource settlement, support burden, and field
feedback. Keep the measured indicator, owner-defined objective, and action
policy separate. Offline success cannot satisfy an operational claim.

### Optimization

After every protected gate passes, compare primary benefit, cost per accepted
outcome, latency/throughput distributions, context and coordination cost,
externalities, and uncertainty. Preserve a Pareto set when objectives conflict.
A mean improvement cannot hide a tail or subgroup regression.

### Maintenance

Evaluate change amplification, semantic consumer/dependency closure, stale
consumers, documentation and evaluator freshness, migration success, rollback
rehearsal, maintenance effort, deprecation watch, and retained parent benefit.
Use a longitudinal window appropriate to the artifact's change cadence.

## Metric Semantics

Every RSI metric binds:

- stable metric and component-metric IDs;
- improvement construct and question;
- perspective and metric role;
- artifact, component class, operation, population, and exclusions;
- event/unit of analysis, numerator, denominator, unit, aggregation and
  desired direction;
- baseline/treatment revision, workload, evaluator, environment and windows;
- value status, sample size, missingness, dependence and known confounders;
- uncertainty method and interval when the claim requires inference;
- evidence level and accepted-outcome join;
- objective-bound decision rule frozen before candidate observation;
- anti-gaming countermetrics and protected guardrails; and
- measurement, criterion, decision, acceptance, migration and effect owners.

Zero denominator is `unavailable`, never zero performance. Missing evidence is
`unavailable`, not a pass. A changed population, unit, workload, evaluator,
environment, rule, or window makes baseline and treatment non-comparable unless
an explicit adjustment with a lower claim ceiling is accepted.

## Metric Roles And Decision Order

| Role              | Use                                                               | Can block                                | Can rank                |
| ----------------- | ----------------------------------------------------------------- | ---------------------------------------- | ----------------------- |
| `primary_outcome` | exact improvement hypothesis and accepted result                  | yes when missing, failed or inconclusive | no by itself            |
| `guardrail`       | protected non-regression and harm boundary                        | yes                                      | no                      |
| `diagnostic`      | explanation, mechanism, bottleneck, early signal                  | no                                       | no                      |
| `efficiency`      | cost, latency, effort or resource use among eligible alternatives | no before gates                          | yes within eligible set |
| `sustainability`  | maintenance and retained-benefit boundary                         | yes when activated                       | no by itself            |

Decision order:

```text
exact bindings and mandatory operation invariants
  -> measurement comparability and evidence floor
  -> primary outcome
  -> protected guardrails
  -> accepted-outcome and runtime join
  -> maintenance sustainability
  -> efficiency and Pareto comparison
  -> owner decision and bounded effect review
```

No sum, mean, weight, RSI score, or majority may compensate for an earlier
layer.

## Evidence Levels And Claim Ceilings

| Level | Evidence                                                                                         | Default maximum claim                            |
| ----- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| `E0`  | unavailable or unresolved                                                                        | none                                             |
| `E1`  | static contract, schema, trace, architecture analysis                                            | descriptive                                      |
| `E2`  | deterministic synthetic replay                                                                   | descriptive                                      |
| `E3`  | representative shadow or paired workload                                                         | comparative                                      |
| `E4`  | bounded canary or controlled field observation                                                   | comparative; causal only with justified control  |
| `E5`  | independently reviewed accepted outcomes, field feedback, maintenance window and correction join | bounded claim permitted by the underlying design |

Evidence levels are floors, not scores. Several weak sources do not become one
strong source. Agent or reviewer count does not establish independence when
source, framing, evaluator, model, or owner is correlated.

## Evaluation Algorithm

1. Bind objective, artifact identity, component RSI profile, operation,
   baseline/candidate revisions, candidate fingerprint, consumers and owners.
2. Resolve the component metric semantics and operation-specific activated
   perspectives.
3. Freeze population, exclusions, unit, workload, environment, evaluator,
   windows, decision rules, stop conditions and rollback before treatment.
4. Validate numerator/denominator arithmetic, zero-denominator behavior,
   direction, units, evidence levels and anti-gaming countermetrics.
5. Establish baseline and treatment comparability. Downgrade the claim ceiling
   or return `require_context` for drift, missingness, dependence or confounding.
6. Derive per-metric state: `unavailable`, `observed_only`, `inconclusive`,
   `improved`, `unchanged`, `regressed`, or `conflicting`.
7. Derive each of the five perspective states without averaging.
8. Block on one exact/mandatory failure or protected guardrail regression.
9. Return `require_context` for missing primary outcomes, incomplete accepted-
   outcome/runtime/maintenance joins, insufficient evidence, or inconclusive
   activated metrics.
10. Mark `eligible_report_only` only when at least one predeclared primary
    outcome improved, every activated guardrail and sustainability condition
    passed, accepted outcomes are exact, independent review is complete, and
    the claim remains within its ceiling.
11. Compare efficiency or preference only among eligible treatments and retain
    Pareto, sensitivity, subgroup/tail and externality evidence.
12. Observe later maintenance, drift, correction and rollback outcomes as a
    child cycle; never rewrite the parent evaluation.

## Evaluation Design Selection

Choose the strongest feasible, ethical, authorized design; do not label an
observational comparison as an experiment.

- use `static_contract` for exact design and conformance properties;
- use `synthetic_replay` for deterministic mechanism behavior;
- use `shadow_replay` for representative workload comparison without consumer
  effect;
- use `paired_workload` when the same frozen cases can evaluate both revisions;
- use `canary` for bounded runtime treatment with stop and rollback;
- use `randomized_controlled` only with authorized random assignment,
  interference controls and appropriate affected-party safeguards; and
- use `observational_time_series` for operational interventions when causal
  assignment is unavailable, preserving associative claim ceilings and known
  confounders.

## RSI Of The Evaluation System

The evaluator, metric catalog, rubric, checker, workload, and decision rules
are themselves reusable artifacts. Improve them only through a separate child
cycle with frozen parent evidence.

Observe:

- metric missingness and zero-denominator frequency;
- accepted-outcome join coverage;
- false improve, false regress and false block decisions on independent labels;
- abstention and assessor disagreement;
- calibration, interval coverage and rank reversal;
- drift detection and response delay;
- instrumentation, evaluation and maintenance cost;
- countermetric coverage and discovered gaming;
- component-family and operation coverage; and
- correction/appeal outcomes.

Require temporal, component-family, operation, relation-failure, adversarial,
and correction holdouts. The changed evaluator cannot replay and promote itself.
Candidate author, metric owner, independent validator, decision owner and
effect owner remain distinct for material changes.

## Stop And Promotion Boundary

Stop on a missing objective, owner, baseline, candidate identity, primary
outcome, protected guardrail, numerator/denominator, population, window,
workload, evaluator, evidence level, accepted-outcome join, maintenance window,
independent review, migration, rollback, or effect owner. Stop when an average
hides a subgroup/tail regression or an activity proxy becomes a target.

The contract may recommend further measurement or a separate effect review. It
cannot execute RSI. Stronger use requires representative history, independent
labels, proven metric reliability, privacy and affected-party review, owner-
accepted thresholds, canary/rollback operations, and explicit governance
activation.

## Related Contracts

- [Governed Recursive Artifact Improvement](../../reusable-artifact-capability-lifecycle/improvement-cycle/artifact-recursive-improvement-governance.md)
- [Engineering Optimization Governance](../engineering-optimization-governance.md)
- [Component Interoperability Rubric Contract](../../../assessment/engineering-evaluation/component-interoperability/contract.md)
- [Artifact Improvement Cycle Contract](../../reusable-artifact-capability-lifecycle/improvement-cycle/contract.md)
- [Operational Observability Contract](../../../observation/execution-supervision/operational-observability/contract.md)
- [Artifact RSI Evaluation Contract](./contract.md)
