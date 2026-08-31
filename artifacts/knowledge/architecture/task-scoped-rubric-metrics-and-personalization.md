# Task-scoped Rubric Metrics And Personalization

## Knowledge Identity

- Knowledge ID: `knowledge:architecture:task-scoped-rubric-metrics-personalization`
- Knowledge type: `decision-context`
- Status: `draft`
- Scope: `goal-derived short-lived metrics, six-perspective comparison, robust preference assistance, privacy, and lifecycle`
- Owners: `engineering operating-model, rubric, metric, preference, privacy, and decision owners`
- Tags: `rubric, metric, GQM, decision-support, personalization, provenance, MCDA, expiry`
- Last reviewed: `2026-08-24`
- Review cadence: `90 days or on EOM goal, rubric policy, privacy, preference, or algorithm change`
- Content revision: `task-scoped-rubric-metrics-personalization/v1`
- Reuse role: `portable evidence and mechanism boundary for task-scoped metric profiles and bounded personalization`
- Disclosure depth: `D2`
- Abstraction level: `A5`

## Summary

A task-scoped metric is not a small permanent telemetry metric. It is a
purpose-bound measurement definition created while one rubric decision needs
it and invalidated or discarded when the objective, subject, consumer,
evidence, preference, environment, or task expires. The safe sequence is:

```text
engineering goal -> decision question -> temporary metric
  -> six-perspective evidence projection
  -> protected eligibility
  -> compatible-preference comparison
  -> report-only recommendation
  -> correction/outcome observation
  -> invalidate or discard
```

The metric helps the system understand the user's **current requested working
conditions**, not infer a durable identity or personality.

## Scope And Applicability

Use this page when one bounded engineering task needs temporary evidence
definitions, six-perspective goal comparison, or task-specific preference
assistance before a report-only recommendation. The task, objective, subject,
consumer, rubric revision, evidence window, and expiry must be explicit.

Do not use it to build a durable user profile or infer identity or competence.
It must not collect raw prompts or private reasoning, relax protected
engineering goals, select an authority owner, activate an effect, or accept a
result. Repeated learning and population claims require a separately governed
study and are not established by one task profile.

## Knowledge Claims

| Claim ID                              | Kind        | Statement                                                                                                                                                               | Confidence | Source refs                  |
| ------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------- |
| `claim:task-metric:gqm`               | mechanism   | Metrics should be derived from an explicit goal, decision question, object, purpose, quality focus, and viewpoint instead of collected because they are available.      | high       | `source:gqm`                 |
| `claim:task-metric:provenance`        | mechanism   | A temporary metric needs explicit entity/activity/agent provenance, revision, derivation, time, and invalidation relationships.                                         | high       | `source:w3c-prov`            |
| `claim:task-metric:human-ai`          | interaction | A personalized assistant should make capability and uncertainty understandable and support efficient invocation, dismissal, and correction over time.                   | high       | `source:human-ai-guidelines` |
| `claim:task-metric:context-risk`      | governance  | AI measurements should be tied to deployment/use context and informed by domain experts and affected users.                                                             | high       | `source:nist-ai-rmf`         |
| `claim:task-metric:privacy`           | safety      | Profile construction must be purpose- and role-aware and minimize retained data while keeping requirements verifiable.                                                  | high       | `source:nist-privacy`        |
| `claim:task-metric:robust-preference` | algorithm   | With incomplete ordinal preferences, necessary and possible relations across all compatible value models are more honest than one fabricated precise ranking.           | high       | `source:ror`                 |
| `claim:task-metric:adaptive-learning` | limitation  | Contextual-bandit personalization needs logged action probabilities and offline replay or comparable safeguards; ordinary task history is insufficient evaluation data. | high       | `source:bandit-replay`       |

## Sources And Provenance

| Source ID                    | Authority        | Locator                                                                                                                                | Revision or observation                 | Supports                                                                             | Limitations                                                     |
| ---------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `source:gqm`                 | primary-external | [NASA-hosted Goal/Question/Metric paradigm](https://ntrs.nasa.gov/api/citations/19920008884/downloads/19920008884.pdf?attachment=true) | observed 2026-08-24                     | goal-specific questions, metrics, data collection and interpretation                 | Does not prescribe this repository's goals or thresholds.       |
| `source:w3c-prov`            | primary-external | [PROV-O](https://www.w3.org/TR/prov-o/)                                                                                                | W3C Recommendation; observed 2026-08-24 | interoperable provenance entities, activities, agents, derivation and time           | Ontology vocabulary; not a metric lifecycle engine.             |
| `source:human-ai-guidelines` | primary-external | [Guidelines for Human-AI Interaction](https://doi.org/10.1145/3290605.3300233)                                                         | CHI 2019; observed 2026-08-24           | initial behavior, context change, correction, explanation and control                | Design guidance; not an acceptance algorithm.                   |
| `source:nist-ai-rmf`         | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                            | AI RMF 1.0; observed 2026-08-24         | Govern/Map/Measure/Manage and context-bound measurement                              | Voluntary; no local conformance or threshold.                   |
| `source:nist-privacy`        | primary-external | [NIST Privacy Framework](https://www.nist.gov/privacy-framework)                                                                       | observed 2026-08-24                     | profiles, roles, privacy-risk communication and validation                           | Voluntary; legal obligations remain external.                   |
| `source:ror`                 | primary-external | [Robust ordinal regression](https://link.springer.com/article/10.1007/s10994-013-5365-4)                                               | journal article; observed 2026-08-24    | compatible models, necessary/possible relations, interactive preference construction | Requires coherent preference inputs and solver implementation.  |
| `source:bandit-replay`       | primary-external | [Unbiased offline contextual-bandit evaluation](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/Published-3.pdf)   | primary research; observed 2026-08-24   | propensity-aware logged-policy replay and partial-feedback limits                    | Applies to repeated randomized interactions, not a single task. |

## Temporary Metric Anatomy

Every task metric should answer these questions:

| Field                         | Required meaning                                                                        |
| ----------------------------- | --------------------------------------------------------------------------------------- |
| `goalIds`                     | which stable EOM goals motivate measurement                                             |
| `questionRef`                 | which bounded decision question it answers                                              |
| `metricRole`                  | guard, decision, personalization, or diagnostic                                         |
| `sourceSignalIds`             | which explicit request, correction, accepted source, or current observation supports it |
| `measurementScale`            | boolean, count, ratio, duration, ordinal, category, or relation                         |
| `populationRef` / `windowRef` | denominator and time/task boundary                                                      |
| `direction`                   | higher, lower, target, or no preference                                                 |
| `thresholdRef`                | owner-selected threshold or `null`; never an invented default                           |
| `missingDisposition`          | require context, withhold comparison, or not applicable                                 |
| `allowedUses`                 | eligibility, comparison, presentation, workflow assistance, or diagnosis                |
| `expiresAt` / invalidation    | when reuse stops and which material changes revoke it                                   |
| privacy class                 | whether tracked storage is permitted; high-cardinality identity is excluded             |

Do not turn `detail requested`, `clarification accepted`, `implementation scope`,
`evidence rigor`, `workflow preference`, or `risk concern` into stable user
traits. Keep them as sourced task conditions. Correction outranks an earlier
task statement, and absence remains unknown.

## Six-perspective Comparison

The six EOM perspectives are not equally weighted categories. Each produces a
typed projection:

| Perspective  | Typical task question                                                | Guard/minimum examples | Comparison examples                     |
| ------------ | -------------------------------------------------------------------- | ---------------------- | --------------------------------------- |
| design       | Does the option preserve intent and boundaries?                      | `DES-01`–`DES-03`      | replaceability and tradeoff clarity     |
| development  | Can behavior be built and independently falsified?                   | `DEV-01`–`DEV-04`      | feedback and diagnostic quality         |
| operations   | Can state converge, recover, and be diagnosed?                       | `OPS-01`–`OPS-04`      | bounded capacity/operating fit          |
| maintenance  | Can owners understand, migrate, and evolve it?                       | `MNT-01`–`MNT-04`      | coupled-change and retained learning    |
| optimization | Is improvement joined to accepted outcomes inside guards?            | `OPT-01`–`OPT-03`      | robust flow/cost/latency improvement    |
| security     | Are authority, data, evidence, dependencies, and recovery protected? | `SEC-01`–`SEC-05`      | no comparison outside the protected set |

First derive category eligibility. One protected failure makes the candidate
ineligible. Missing material evidence returns `require_context`. Only eligible
candidates enter cross-category comparison; therefore an optimization benefit
cannot compensate for a security, correctness, or recovery failure.

## Mechanism Selection

| Decision shape                                      | Preferred mechanism                               | Rubric role                                                    |
| --------------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------------- |
| exact invariant or closed calculation               | deterministic rule/algorithm                      | explain evidence and exceptions                                |
| lifecycle, retry, concurrency, expiry               | state machine                                     | evaluate transitions; do not drive them by score               |
| several eligible alternatives, no preference        | Pareto dominance/frontier                         | expose dominated and incomparable candidates                   |
| explicit pairwise/ordinal preference                | robust ordinal regression                         | expose necessary, possible, equivalent, incomparable relations |
| interval/distributional uncertainty                 | SMAA-style analysis in shadow                     | expose rank acceptability/sensitivity, not certainty           |
| deciding whether more context is worth its cost     | value of information                              | prioritize the smallest decision-changing question             |
| repeated consented interaction with propensity logs | contextual bandit in shadow, offline replay first | learn only after safety/eligibility and evaluation readiness   |
| low-materiality reminder                            | checklist                                         | avoid rubric overhead                                          |

The first implementation validates mechanism **selection and evidence shape**;
it does not implement ROR, SMAA, VoI optimization, or bandit learning.

## Whole-engineering Responsibility Map

| Surface                          | Produces                                                          | Consumes                                       | Must not infer                 |
| -------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------- | ------------------------------ |
| request/context intake           | explicit task conditions, corrections, unknowns                   | goal and question vocabulary                   | identity-wide traits           |
| Engineering Operating Model      | stable goal IDs and Tier precedence                               | accepted product direction                     | task thresholds/preferences    |
| rubric definition/profile        | criteria, anchors, applicability and protected union              | goal and evidence refs                         | factual truth/authority        |
| task metric profile              | temporary metric definitions, category projections, expiry        | task signals and rubric refs                   | cross-task reuse               |
| deterministic rule/state machine | exact invariant/lifecycle result                                  | closed inputs                                  | semantic preference            |
| comparison algorithm             | Pareto/ROR/SMAA/VoI/bandit-shadow relations                       | eligible candidates and admissible preferences | acceptance/effect              |
| artifact/code/test               | implementation and falsifying evidence                            | selected design/requirement                    | user preference from activity  |
| observability/feedback           | bounded outcome, correction, drift, negative transfer             | exact profile/revision join                    | unknown=zero or activity=value |
| RSI/calibration                  | error, disagreement, correction, maintenance and retained benefit | independently labeled populations              | self-promotion                 |

## Reuse Boundary

Use the task-context profile only while its exact task, objective, subject,
consumer, rubric revision, evidence, and preference remain valid. Expiry or an
invalidation trigger means reconstruct, not renew by copying. A task profile
may supply calibration evidence after content minimization, but it does not
become a persistent user profile or reusable threshold.

The report-only implementation belongs to the
[Engineering Rubric Operation Contract](../../agent-loop/assessment/engineering-evaluation/rubric-operation/contract.md).

## Verification Record

- Decision: `revise`
- Verified by: `rubric and knowledge author; independent architecture, privacy, and decision-method review pending`
- Method: `primary-source comparison, local EOM and rubric-contract crosswalk, schema/checker validation, and adversarial fixture review`
- Residual uncertainty: `representative task populations, false-positive and false-negative rates, preference stability, solver calibration, and repeated-learning safety require independent shadow evaluation`

## Transformation And Evaluation

This page synthesizes measurement, provenance, human-AI interaction, risk,
privacy, robust ordinal comparison, and contextual-bandit evaluation sources
into a local report-only contract. The six goal categories, protected goal IDs,
TTL values, invalidation triggers, mechanism precedence, and no-authority rule
are project decisions; no external source supplies them.

Evaluate the derived contract with valid, missing-context, stale-binding,
protected-goal, preference-conflict, privacy, and adaptive-learning fixtures.
Before any solver or runtime learning is enabled, add independently labeled
holdouts, calibration and sensitivity evidence, correction/withdrawal tests,
negative-transfer measures, and an explicit activation and rollback owner.

## Relationships

- `knowledge:architecture:engineering-decision-rubrics-reuse`
- `knowledge:architecture:personalized-rubric-preference-evidence`
- `knowledge:architecture:multi-objective-engineering-optimization`
- `knowledge:operation:knowledge-reference-lifecycle-rubric`
- [Engineering Operating Model](../../../docs/architecture/engineering-operating-model.md)
- [Engineering Rubric Operation Governance](../../agent-loop/assessment/engineering-evaluation/rubric-operation/engineering-rubric-operation-governance.md)
- [Engineering Rubric Operation Contract](../../agent-loop/assessment/engineering-evaluation/rubric-operation/contract.md)

## Retrieval Cues

`task metric`, `temporary metric`, `short-lived indicator`, `rubric profile`,
`decision personalization`, `six engineering goals`, `protected eligibility`,
`Pareto`, `robust ordinal regression`, `SMAA`, `value of information`,
`contextual bandit`, `preference expiry`, `negative transfer`.

## Unknowns And Conflicts

- The 168-hour profile and 72-hour preference ceilings are conservative local
  policy choices, not universal research thresholds.
- Robust ordinal regression can preserve incomplete preferences, but the local
  implementation validates only selection prerequisites and does not solve a
  compatible-model set.
- More observations do not establish user value, independence, or population
  representativeness; activity counts remain diagnostic only.
- Adaptive learning may reduce repeated elicitation, but partial feedback,
  non-stationarity, privacy, and exploration cost can create negative transfer.
  It remains in shadow until consented propensity logs and offline replay exist.

## Invalidation And Refresh

Refresh when the Engineering Operating Model goal IDs or ordering, rubric
schema, protected-goal policy, context-signal policy, privacy boundary,
preference evidence order, mechanism prerequisites, or cited primary sources
change. Invalidate a task profile immediately on objective, subject, consumer,
rubric revision, source evidence, preference correction/withdrawal,
environment, or expiry change; reconstruct it rather than extending it by
copying.

## Non-Authority Boundary

This page and its example cannot infer a durable user trait, waive an
engineering guard, choose an owner, authorize work, activate a mechanism,
accept residual risk, execute a solver, publish personal data, or settle a
task. It supplies report-only decision evidence to the existing authority and
effect contracts.

## Change History

- 2026-08-24: Added the draft task-scoped metric lifecycle, six-category
  projection, bounded personalization, mechanism-selection boundary,
  machine-readable contract, and adversarial validation model.
