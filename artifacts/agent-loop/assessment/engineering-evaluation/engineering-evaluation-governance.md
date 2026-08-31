# Engineering Evaluation Governance

## Purpose

Engineering evaluation binds one revision-bound subject to an objective,
questions, claims, methods, evidence, rubric criteria, metric observations,
and a report-only disposition. It adds a common evaluation control plane for
work and reusable artifacts without replacing the contracts that own plan
realization, gates, observations, discovery, interoperability, RSI,
acceptance, or effects.

Evaluation answers three separate questions:

1. what must be learned about this exact subject and context;
2. which evaluation method can support each claim; and
3. what conclusion the collected evidence supports without exceeding its
   claim ceiling.

It does not decide whether an effect is authorized, a result is accepted, an
artifact is adopted, or a control is promoted.

## Responsibility Boundaries

| Concern                                             | Owning mechanism                                | Evaluation responsibility                       |
| --------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------- |
| exact identity, revision, digest, shape, vocabulary | deterministic checker                           | bind and report exact evidence                  |
| transition, retry, recovery, settlement             | state machine and canonical receipts            | assess trace completeness and outcome           |
| reachability, dependency closure, cycle             | graph algorithm                                 | bind result and semantic limitation             |
| deterministic behavior                              | test or replay harness                          | preserve oracle, workload, and revision         |
| contextual or multi-quality fitness                 | rubric and independent review                   | activate criteria and preserve dissent          |
| stochastic behavior                                 | representative repeated evaluation              | record population, uncertainty, and limitations |
| runtime effect                                      | shadow, paired workload, canary, or observation | preserve attribution and claim ceiling          |
| authority, acceptance, migration, promotion, effect | separately named owner                          | prepare evidence only                           |

Facts, traces, metrics, rubric assessments, evaluation dispositions,
decisions, and effects remain different objects. A passing checker proves
internal consistency, not real-world effectiveness.

## Reusable Architecture

```text
objective and exact subject
  -> goal/question/metric compiler
  -> subject profile and active criteria
  -> claim-type method selector
  -> evidence ports and media adapters
  -> exact checks and bounded semantic assessment
  -> non-compensatory reducer
  -> report-only disposition
  -> separate decision, acceptance, or effect
  -> outcome observation and evaluator calibration
```

The kernel uses profile/strategy and ports/adapters patterns. Profiles own
subject-specific questions and evidence floors. The method catalog owns
provider-neutral method semantics. Adapters collect or evaluate evidence but
cannot change a criterion, disposition, or authority boundary.

## Functional Requirements

The system must:

- bind one subject kind, reference, revision, and digest;
- preserve objective, environment, consumer, workload, population,
  exclusions, baseline, stop, invalidation, and rollback context;
- derive evaluation questions before selecting metrics;
- classify every claim as exact, transition, deterministic behavior,
  interoperability, semantic, stochastic, runtime, or causal;
- select a method compatible with the claim and requested claim ceiling;
- freeze profile, method catalog, subject, plan, workload, evaluator, and
  thresholds before observing a candidate;
- cover every stage-activated mandatory and qualifying criterion exactly once;
- preserve unavailable, partial, conflicting, failed, supported, and
  independently verified evidence without scalar compensation;
- join post-outcome claims to an exact accepted outcome;
- retain evaluator correlation, uncertainty, dissent, correction, and
  invalidation; and
- emit `authorityEffect: none` for every reusable record.

## Subject Profiles

### Work

Work evaluation applies to one `request`, `task`, `phase`, `slice`,
`change_set`, `delivery`, or `session`. It evaluates the work object and its
result, never individual productivity. It activates objective and scope
binding, output realization, semantic correctness, architecture fitness,
validation adequacy, authority integrity, recoverability, accepted outcomes,
rework, escaped corrections, and cost per accepted outcome according to the
selected stage.

### Reusable artifact

Reusable-artifact evaluation applies after discovery and before an adoption or
lifecycle decision. It evaluates stable responsibility, provenance,
contract completeness, contextual applicability, dependency closure, typed
interoperability, representative validation, migration and rollback,
adaptation cost, negative transfer, realized outcome, retained benefit, and
consumer/evaluator drift. Prior use count is diagnostic and cannot establish
fitness in the current environment.

### Work-completion feedback

Completion feedback applies only after one completion level has been stated and
the exact objective, subject revision, outputs, validation, accepted outcomes,
constraints, consumers, environment, exclusions, unresolved facts, selected
remaining work, and dormant successors have been frozen as a completion
context. Interpret feedback against that context, not against a model's generic
assumptions about what the work should have meant.

Classify feedback as a correction, defect, requirement clarification,
preference, dissatisfaction, positive outcome, risk, knowledge gap, or
improvement suggestion. Bind source class, target, target revision,
applicability, materiality, evidence, counterevidence, privacy, and validity
window before activating a task-specific criterion. A task criterion must cite
the feedback that created it, expire with the feedback context, and compose
over the inherited protected union without weakening it.

The resulting assessment is report-only. `correction_candidate`,
`work_reopen_candidate`, `knowledge_change_candidate`,
`artifact_improvement_candidate`, `rubric_change_candidate`, and
`successor_selection_candidate` are routes to separately owned decisions. They
do not reopen completed scope, publish knowledge, change a reusable artifact,
select a successor, or authorize an effect.

## Goal, Question, Metric Compilation

1. Bind the beneficiary, objective, subject, viewpoint, environment, intended
   use, non-goals, constraints, accepted outcome, and owners.
2. Express each uncertainty as one answerable evaluation question.
3. Bind each question to a falsifiable claim and counterevidence.
4. Classify the claim type before selecting a method.
5. Select metric semantics only when the metric can answer the question for
   the declared population and unit of analysis.
6. Retain unmeasurable material questions as explicit limitations; do not
   replace them with activity proxies.

## Method Selection Algorithm

Use the first compatible method that supports the required claim, then add a
stronger design only when the claim requires it:

1. exact invariant -> deterministic checker;
2. lifecycle transition -> state-machine trace;
3. deterministic behavior or missing direct oracle -> property or metamorphic
   test and deterministic replay;
4. producer/consumer relation -> schema/contract test plus failure scenarios;
5. contextual or multi-quality meaning -> quality scenario rubric and
   independent review;
6. stochastic behavior -> representative benchmark with repeated trials and
   uncertainty;
7. comparative outcome -> same-case paired workload or no-effect shadow;
8. live operational claim -> bounded canary or observational time series;
9. causal claim -> authorized controlled assignment with interference and
   affected-party controls.

Select the strongest feasible and ethical design, but emit only the weakest
claim supported by the actual design. Synthetic evidence cannot satisfy a
runtime claim. Before/after observations with uncontrolled environment drift
cannot be relabelled as paired evidence.

## Model-Assisted Rubric Boundary

A model grader is a semantic evidence adapter, not an oracle or owner. It
requires a closed rubric, blinded candidate identity, order-swapped pairwise
checks when alternatives are compared, a human-labeled holdout, an explicit
abstention path, evaluator revision, and disagreement evidence. Position,
verbosity, self-enhancement, reference, or reasoning limitations remain
visible. A model grader cannot be the sole evidence for a Tier 0/1 criterion,
high-risk acceptance, reviewer competence, or its own promotion.

## Non-Compensatory Reduction

Derive the disposition in this order:

```text
exact binding and mandatory criteria
  -> protected guardrails and evidence floors
  -> qualifying criteria
  -> required independent review
  -> accepted-outcome join for outcome stages
  -> sustainability boundary
  -> comparative and efficiency evidence
```

One mandatory failure produces `blocked`. A missing, partial, conflicting, or
under-evidenced required criterion produces `require_context`. Only an exact
active-criterion set that passes the protected sequence can produce
`eligible_report_only`. No score, mean, weight, majority, rank, or activity
count can compensate for an earlier layer.

## Rubric Use

Use a rubric for semantic fitness, quality-attribute scenarios, competing
qualities, incomplete evidence, and contextual tradeoffs. Use deterministic
mechanisms for exact invariants, state, graph, arithmetic, and integrity.
Compose rubric layers in the existing order:

```text
universal -> project -> domain -> component -> team -> user -> task
```

Lower layers may narrow scope, add criteria, or raise evidence floors. They
cannot remove inherited protected criteria, infer authority, or weaken safety,
privacy, semantic, recovery, evidence-integrity, or acceptance boundaries.

## Calibration And RSI

The evaluator, method catalog, profile, rubric, dataset, oracle, adapter, and
checker are reusable artifacts. Calibrate them on an independently labeled
population using false allow, false block, abstention, correction, disagreement,
chance-corrected agreement, evidence missingness, latency, cost, and accepted-
outcome join coverage. Thresholds are owner- and population-bound; zero
denominators are unavailable.

Use temporal, subject-family, operation, relation-failure, adversarial,
correction, and drift holdouts. A changed evaluator cannot replay and promote
itself. Candidate author, independent validator, decision owner, and effect
owner remain distinct for material changes. RSI operations use the existing
artifact improvement cycle and retain migration, rollback, deprecation, and
removal boundaries.

For completion feedback, calibrate classification and routing on revision-bound
historical labels. Keep correction, defect, clarification, preference,
positive-outcome, and improvement labels distinct. Report route-specific false
allow, false block, abstention, stale-target detection, protected-floor
violation, time-to-acknowledgement, time-to-owner-route, accepted-outcome join,
correction recurrence, and appeal/override observations separately. A missing
denominator remains unavailable; one total satisfaction or feedback score
cannot promote the rubric. A changed rubric, evaluator, or route catalog starts
in report-only shadow and cannot author its labels, validate itself, decide its
promotion, and activate itself.

## Six-Mode Operation

Six-mode routing precedes evaluation. Evaluation cannot change the selected
mode.

| Mode              | Evaluation use                                                      |
| ----------------- | ------------------------------------------------------------------- |
| `communication`   | explain an existing plan or report                                  |
| `investigation`   | collect evidence, conflicts, and limitations without mutation       |
| `single_task`     | evaluate one exact subject and revision                             |
| `loop`            | repeat baseline, treatment, outcome, and calibration within a bound |
| `orchestration`   | fan out independent lenses and preserve dissent at fan-in           |
| `session_control` | checkpoint, hold, resume, or invalidate an evaluation revision      |

Mode, agent count, reviewer count, or majority does not create independence,
authority, or acceptance.

## Privacy And Stop Conditions

Tracked evaluation records contain refs, digests, bounded codes, counts, and
sanitized limitations. Raw prompts, transcripts, private reasoning,
credentials, identities, runtime handles, source bodies, and unrestricted tool
output stay outside tracked artifacts.

Stop on a missing objective, subject identity, owner, profile, protected
criterion, method compatibility, population, workload, environment, oracle,
baseline required by the claim, independent review, outcome join, migration,
rollback, or effect owner. Stop when evaluation activity is presented as value
or one evaluator authors, assesses, decides, and promotes the same change.

## Related Contracts

- [Engineering Operating Model](../../../../docs/architecture/engineering-operating-model.md)
- [Engineering Rubric Operation Governance](rubric-operation/engineering-rubric-operation-governance.md)
- [Engineering Gate Governance](../../../gates/spec/engineering-gate-governance.md)
- [Operational Observability Governance](../../observation/execution-supervision/operational-observability/operational-observability-governance.md)
- [Component Interoperability Rubric Contract](./component-interoperability/contract.md)
- [Artifact RSI Evaluation Governance](../../improvement/engineering-optimization/artifact-rsi-evaluation/artifact-rsi-evaluation-governance.md)
- [Engineering Evaluation Contract](./contract.md)
