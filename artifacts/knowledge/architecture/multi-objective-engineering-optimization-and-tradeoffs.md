# Multi-Objective Engineering Optimization And Tradeoffs

## Knowledge Identity

- Knowledge ID: `knowledge:architecture:multi-objective-engineering-optimization`
- Knowledge type: `decision-context`
- Status: `draft`
- Scope: `optimization of agentic engineering systems under authority, safety, quality, reliability, cost, flow, and human constraints`
- Owners: `architecture, engineering-effectiveness, reliability, and agent-operation owners`
- Tags: `optimization, personalization, pilot-profile, preference-evidence, robust-preference, sensitivity-analysis, value-composition, tradeoff, Pareto, quality-attribute, causal-evidence, experiment-design, tail-latency, queueing, cost, reliability, human-load, Goodhart`
- Last reviewed: `2026-08-19`
- Review cadence: `90 days or on objective, metric, observability, or lifecycle change`
- Content revision: `multi-objective-optimization-research/v4`
- Reuse role: `portable optimization model, scope/purpose/impact-bound pilot preference projection, characteristic/value-composition map, causal experiment contract, tradeoff vocabulary, distribution-aware measurement procedure, and anti-pattern controls`

## Summary

Optimize accepted engineering outcomes, not isolated activity. First preserve
non-compensatory authority, safety, privacy, provenance, and recoverability
constraints. Next require minimum quality and reliability floors. Compare the
remaining candidates across multiple objectives and expose a Pareto frontier or
explicit tradeoff rather than hiding value judgments in one score.

Local speed, token reduction, concurrency, automation, or gate removal may be a
system-level regression when it increases rework, human queueing, uncertainty,
incident risk, or time to accepted delivery. Slack, redundancy, diversity,
independence, observability, and optionality are not waste by default; they may
purchase resilience, assurance, learning, and recovery.

Optimization evidence must also match the strength of the claim. A historical
observation or synthetic replay can expose a hypothesis, but it cannot by
itself establish that a change caused the outcome. Measure distributions and
queues, not only averages: tail latency and the oldest pending human or gate
decision often determine end-to-end delivery behavior.

Personal optimization is a contextual preference problem, not a permanent
ranking of people. Capability is task-specific and evidence-backed; interests,
interaction needs, time horizon, and risk preference may change by context.
Apply pilot weights only after mandatory constraints and minimum floors have
selected eligible candidates. A pilot profile may raise a floor or narrow an
authority envelope, but cannot lower project safety, privacy, provenance,
quality, or acceptance requirements.

Preference importance and evidence strength are separate. Importance describes
the value of a criterion swing; evidence strength describes confidence that the
stated importance applies to this pilot, scope, purpose, impact, and time. More
credible evidence narrows the compatible preference range instead of
automatically increasing a weight. A personalized winner is robust only when it
survives admitted preference and impact uncertainty; otherwise expose the
equivalent set, switch point, or need for correction/HITL.

## Scope And Applicability

Apply this decision context to loop architecture, agent workflows, model/tool
routing, context construction, validation, review queues, worktrees, gates,
HITL, delivery, and operational observability. Use it for a bounded current
baseline and a named engineering outcome. It does not provide universal metric
weights or authorize a change.

Avoid optimization claims when accepted-outcome attribution is missing, the
baseline differs materially, sample size is insufficient, or the proposed
gain moves cost to an unmeasured consumer. Label such observations as coverage,
hypotheses, or local improvements rather than end-to-end optimization.

## Knowledge Claims

| Claim ID                                       | Epistemic kind | Reusable roles         | Statement                                                                                                                                                                                                                                        | Confidence | Source refs                                                                                                       |
| ---------------------------------------------- | -------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- | ----------------------------------------------------------------------------------------------------------------- |
| `claim:optimization:multi-objective`           | fact           | rationale, decision    | Architecture decisions involve competing quality attributes and identifiable tradeoff points; optimization must make the affected scenarios and sensitivities explicit.                                                                          | high       | `source:sei:atam`, `source:local:characteristics`                                                                 |
| `claim:optimization:hard-constraints-first`    | inference      | rule, constraint       | Authority, safety, privacy, provenance, and recoverability invariants are non-compensatory; a cost or latency gain cannot offset their failure.                                                                                                  | high       | `source:local:operating-model`, `source:local:engineering-rubric`                                                 |
| `claim:optimization:accepted-outcome`          | inference      | rule, measurement      | Compare cost, tokens, time, and work only through an exact join to accepted and, where relevant, converged outcomes; raw task or worker counts are activity measures.                                                                            | high       | `source:local:observability`, `source:local:workflow-patterns`                                                    |
| `claim:optimization:balanced-flow-stability`   | fact           | rationale, measurement | Delivery performance must be read through both throughput and instability dimensions; optimizing only one can conceal rework or failure.                                                                                                         | high       | `source:dora:metrics`, `source:google:sre-risk`                                                                   |
| `claim:optimization:risk-budget`               | fact           | procedure, constraint  | Error budgets provide a mechanism to trade release velocity against reliability: when the budget is exhausted, change policy tightens until reliability recovers.                                                                                | high       | `source:google:sre-risk`                                                                                          |
| `claim:optimization:human-multidimensional`    | fact           | rationale, measurement | Developer productivity is multidimensional and cannot be captured by one metric or activity measure; satisfaction, performance, activity, communication, and efficiency supply different signals.                                                | high       | `source:microsoft:space`                                                                                          |
| `claim:optimization:pareto-before-weights`     | inference      | procedure, decision    | After hard constraints and minimum floors, expose non-dominated candidates before an authorized owner selects preferences or weights; hidden scalarization conceals stakeholder values.                                                          | medium     | `source:sei:atam`, `source:local:operating-model`                                                                 |
| `claim:optimization:resilience-reserve`        | inference      | rationale, risk        | Slack, redundancy, independent validation, diversity, and rollback capacity may reduce nominal utilization while improving resilience, error detection, recoverability, and option value.                                                        | high       | `source:google:sre-risk`, `source:local:operating-model`                                                          |
| `claim:optimization:measurement-can-distort`   | inference      | risk, constraint       | A metric used as a target can induce gaming, proxy substitution, and unmeasured cost transfer; pair measures with guardrails, qualitative review, data-quality coverage, and periodic retirement.                                                | medium     | `source:microsoft:space`, `source:local:observability`                                                            |
| `claim:optimization:bounded-experiment`        | procedure      | procedure, evidence    | An optimization change should state a baseline, hypothesis, objective vector, constraints, expected tradeoffs, bounded experiment, attribution method, rollback, and accept/reject rule before activation.                                       | high       | `source:sei:atam`, `source:google:sre-risk`, `source:local:plan-efficiency`                                       |
| `claim:optimization:queue-aware`               | inference      | risk, measurement      | Increasing parallel work or automated output without matching review and integration capacity increases queues and end-to-end latency even when worker utilization rises.                                                                        | high       | `source:local:plan-efficiency`, `source:local:bounded-parallel`                                                   |
| `claim:optimization:explore-exploit`           | inference      | decision, risk         | Reuse and standardization improve exploitation efficiency, while bounded exploration preserves learning and avoids locking the system into a locally optimal but globally inferior design.                                                       | medium     | `source:sei:atam`, `source:local:workflow-patterns`                                                               |
| `claim:optimization:causal-strength`           | procedure      | evidence, constraint   | The strength of an optimization claim must not exceed its design: controlled experiments support stronger causal attribution than matched or before/after observations, while replay and expert hypotheses remain discovery evidence.            | high       | `source:nist:doe`, `source:local:observability`                                                                   |
| `claim:optimization:confounder-control`        | fact           | procedure, evidence    | Experimental planning should define the unit of analysis, response, factors, nuisance factors, randomization/blocking or another assignment strategy, adequacy, stopping, and missing-data policy before interpreting treatment differences.     | high       | `source:nist:doe`                                                                                                 |
| `claim:optimization:tail-aware`                | fact           | risk, measurement      | As systems scale and utilization rises, rare slow components and queue delays can dominate end-to-end latency; average-only optimization can hide the experience that determines acceptance and delivery.                                        | high       | `source:google:tail-at-scale`, `source:local:plan-efficiency`                                                     |
| `claim:optimization:relation-classification`   | inference      | decision, measurement  | Before accepting an apparent tradeoff, classify it as a true tradeoff, removable inefficiency, measurement artifact, or constraint violation; only the first requires an authorized preference among eligible candidates.                        | medium     | `source:sei:atam`, `source:nist:doe`, `source:local:engineering-rubric`                                           |
| `claim:optimization:scope-hierarchy`           | inference      | interface, measurement | Attempt, task, phase, loop, delivery, and portfolio observations have different denominators and time horizons; aggregation across them requires explicit allocation and cannot silently convert local improvement into end-to-end optimization. | high       | `source:local:observability`, `source:local:workflow-patterns`                                                    |
| `claim:optimization:profile-after-eligibility` | inference      | rule, constraint       | Pilot weights and preferences apply only to candidates that pass non-compensatory rubric criteria and minimum floors; preference cannot manufacture eligibility or authority.                                                                    | high       | `source:nasa:systems-engineering-handbook`, `source:local:engineering-rubric`, `source:local:agent-configuration` |
| `claim:optimization:contextual-capability`     | inference      | profile, evidence      | Personalization binds task, knowledge, observable skill, context, confidence, and freshness rather than assigning one global novice/expert label to a person.                                                                                    | high       | `source:nist:nice-framework`, `source:iso:human-centred-design`                                                   |
| `claim:optimization:user-adaptation`           | fact           | rationale, interface   | Different users can need conflicting levels of complexity, support, vocabulary, and presentation, and those needs may change with ability or context; adaptation therefore requires explicit user-controlled preferences and a usable default.   | high       | `source:w3c:wai-adapt`                                                                                            |
| `claim:optimization:robust-preference`         | inference      | decision, risk         | Weighted comparison should publish weight provenance, uncertainty, sensitivity, switching thresholds, and rank stability so small or inferred preference changes do not masquerade as a robust optimum.                                          | high       | `source:nasa:systems-engineering-handbook`, `source:local:engineering-rubric`                                     |
| `claim:optimization:preference-evidence-split` | inference      | interface, evidence    | Preference importance, evidence credibility/precision, candidate performance, and recommendation stability are distinct fields; a single multiplied score hides which uncertainty changed the result.                                            | high       | `source:local:personalized-rubric`, `source:mcda:good-practice`                                                   |
| `claim:optimization:purpose-impact-binding`    | inference      | profile, constraint    | A personal preference applies only to its declared optimization scope, purpose, impact envelope, environment, risk, and time horizon; transfer across them is a new inference requiring uncertainty and correction.                              | high       | `source:local:personalized-rubric`, `source:nist:ai-rmf-core`                                                     |
| `claim:optimization:robust-model-set`          | fact           | decision, risk         | Robust ordinal regression can retain all preference models compatible with admitted statements and distinguish necessary from possible preference rather than choosing one arbitrary point estimate.                                             | high       | `source:robust-ordinal-regression`                                                                                |
| `claim:optimization:dynamic-criteria-bounded`  | inference      | interface, constraint  | Personalized dynamic criteria may extend comparative/observational evaluation after admission, but they cannot create, remove, or weaken canonical hard constraints and minimum floors.                                                          | high       | `source:p-check`, `source:local:personalized-rubric`, `source:local:engineering-rubric`                           |
| `claim:optimization:composed-value`            | inference      | architecture, decision | Some valuable system properties emerge only from compatible combinations, such as bounded autonomy plus observability and recovery yielding safe delegation; component-local metrics alone cannot establish the composed value.                  | medium     | `source:sei:atam`, `source:local:characteristics`, `source:local:workflow-patterns`                               |

## Objective And Constraint Model

Evaluate one candidate against a declared vector rather than a universal
score. A useful default vector is:

| Dimension                        | Example outcome signal                                         | Counter-signal or guardrail                             |
| -------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------- |
| outcome quality                  | rubric pass, defect escape, user-accepted utility              | evaluator drift, low evidence coverage                  |
| authority, safety, privacy       | unauthorized effects, mandatory-control pass                   | never compensable by another dimension                  |
| reliability and recoverability   | change failure, incident/retry rate, restoration/rollback time | nominal throughput                                      |
| flow and latency                 | lead time, decision wait, critical-path wall time              | rushed review, rework, queue age                        |
| cost and resource use            | token/compute/tool/human cost per accepted outcome             | shifted cost, missing join coverage                     |
| throughput and concurrency       | accepted outcomes per period, useful parallel speedup          | work in progress, fan-in delay, duplicate work          |
| human attention                  | avoidable requests, review time, oldest pending decision       | decision quality, coercion, fatigue                     |
| context and cognitive load       | relevant context ratio, rereads, handoff compression           | omitted constraints, lossy transformations              |
| maintainability and evolvability | change surface, coupling, rollback scope, reuse                | abstraction overhead, premature generalization          |
| observability and evidence       | exact-join coverage, freshness, decision traceability          | instrumentation cost, privacy/high-cardinality exposure |
| environmental/resource footprint | compute/storage/network usage per accepted outcome             | resilience reserve and validation coverage              |

Classify each condition as:

1. `hard_constraint`: candidate is ineligible on fail or unknown where policy
   requires proof;
2. `minimum_floor`: candidate must meet a satisficing threshold;
3. `optimization_objective`: improve, reduce, or balance after eligibility;
4. `observational`: collect for learning without making it a decision target.

## Pilot-Specific Optimization Profile

Keep the existing engineering rubric non-compensatory. Do not add a weighted
total to `engineering-decision-rubric-contract/v1`, whose checker deliberately
rejects weight and total fields. Instead, bind a separate, non-authorizing pilot
preference projection to the comparative stage after eligibility:

```text
project hard constraints
  -> project and pilot-raised minimum floors
    -> eligible/Pareto candidates
      -> criterion performance with measurement uncertainty
        -> scope/purpose/impact-bound preference evidence
          -> compatible preference model set
            -> sensitivity and robust-recommendation review
              -> owner selection or bounded experiment
```

A reusable projection should contain:

- `pilotProfileRef`, revision, owner/consent, source kind, expiry, correction,
  withdrawal, privacy, and retention policy;
- optimization scope, purpose, affected consumers/components, blast radius,
  reversibility, externalities, task class, risk tier, engineering environment,
  objective revision, time horizon, accessibility/interaction context, and
  intended decision;
- task-specific knowledge and observable skill evidence, confidence,
  freshness, limitations, support needs, and learning goals;
- interests and desired outcomes separated from authority, competence, and
  minimum quality;
- direct-allocation, rank, pairwise, or swing-weight evidence for each eligible
  objective or opposing-characteristic pair; defaulted or inferred values stay
  visibly provisional;
- preference importance separated from evidence class, source independence,
  contextual match, sample count, consistency, recency, known confounders, and
  the resulting weight interval/distribution;
- compatible weight/model set, normalization cohort, canonical vetoes,
  pilot-raised floors, fallback profile, and reasons for zero or omitted weight;
- sensitivity results, rank stability, switching thresholds, dominated and
  near-equivalent candidates, necessary/possible preferences, regret, expected
  losses, and residual uncertainty; and
- selected assistance level, explanation depth, review cadence, autonomy
  ceiling, context density, budget/latency preference, correction route, and
  recalibration trigger.

Weights are normalized only across currently eligible comparative objectives.
A missing preference uses an explicit project default or returns an unresolved
comparison; it is not silently inferred from identity, activity, job title, or
one past choice. Observed behavior can propose a change, but the pilot must be
able to inspect, correct, reset, or withdraw it. Capability evidence is scoped
to a task and may decay; interest is not competence, and competence is not
authority.

Evidence strength never acts as a blind multiplier on preference importance.
A verified current statement can narrow the admissible interval around a low
importance, while a model-inferred high importance remains broad and
provisional. Default evidence precedence is current task-specific explicit
correction, applicable explicit profile, repeated consented pairwise/swing
evidence, calibrated contextual model, consented implicit behavior, then the
declared project default. Preserve contradictions and context drift rather than
overwriting them by timestamp.

Personalized or dynamically generated rubric criteria are admitted only as
comparative or observational extensions. They require provenance, consent,
task/purpose/impact applicability, candidate independence, generic-quality
separation, semantic uniqueness, measurable scale, stability, expiry, and
correction. They cannot delete, shadow, or weaken canonical criteria. The full
mechanism and publication-status-qualified research are defined in
[Personalized rubric preference evidence and robust optimization](personalized-rubric-preference-evidence-and-robust-optimization.md).

Starting profiles may help a pilot express intent, but they are templates rather
than personas that classify the person:

| Starting profile                | Higher comparative emphasis                                      | Required counterweight                                              |
| ------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------- |
| guided learning                 | explanation, feedback, reversibility, skill growth               | bounded cognitive load, no permanent low-autonomy lock-in           |
| independent delivery            | accepted-outcome latency, concise context, bounded autonomy      | quality floors, rollback, drift and overconfidence checks           |
| assurance-focused review        | independence, evidence strength, traceability, counterevidence   | reviewer load, queue age, proportionate depth                       |
| bounded exploration             | option value, diversity, hypothesis learning, sandbox iteration  | blast-radius limit, time/cost budget, deterministic stop            |
| accessibility-adapted operation | familiar language, reduced distraction, interaction alternatives | preserve critical evidence, explicit user control, correction/reset |

Run sensitivity before calling a weighted winner “personalized optimum.” At
minimum vary uncertain weights within their declared ranges, disclose the
weights at which the preferred candidate changes, and retain a set rather than
one winner when rankings are unstable. Prefer necessary/possible relations over
a fabricated point rank when multiple preference models fit the evidence. A
material risk preference, residual-risk acceptance, privacy decision, or hard-
enforcement choice still routes to its owning HITL or policy decision.

## Characteristic Composition And Emergent Value

Optimization characteristics can reinforce each other, interfere, or remain
independent. Record the relationship and the consumer who receives the value;
do not infer system value by summing component scores.

| Characteristic combination                                             | Emergent or added value                  | Necessary evidence                                                          |
| ---------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------------------------------------------- |
| relevant context + exact delta + provenance + accessible presentation  | comprehensible evidence capsule          | omission review, freshness, comprehension and correction                    |
| bounded autonomy + exact authority + observability + rollback/recovery | safe delegated operation                 | admitted effects, exact receipts, containment and recovery test             |
| WIP limit + review capacity + event-driven wait + backpressure         | stable end-to-end flow                   | queue depth/age, wall time, accepted throughput and missed-event fallback   |
| independent/diverse review + exact candidate + explicit aggregation    | defensible assurance                     | correlation analysis, dissent retention, coverage and accepted disposition  |
| stable contracts + bounded adapters + local specialization             | portable interoperability                | compatibility fixtures, typed failure mapping and alternate-adapter path    |
| user control + contextual profile + accessible support + correction    | adaptive agency and appropriate reliance | consent, preference provenance, usability, reliance and withdrawal evidence |
| causal experiment + exact outcome join + guardrails + rollback         | trustworthy learning velocity            | predeclared design, attribution strength, tail/rebound and rollback result  |
| reuse + bounded exploration + retirement feedback                      | evolvable reuse                          | reuse coverage, novelty value, drift and lifecycle review                   |

Classify a proposed combination as `reinforcing`, `enabling`, `interfering`,
or `independent`. An enabling characteristic may be locally slower or more
expensive while making another optimization valid—for example provenance and
rollback make faster autonomous iteration admissible. An interfering pair
must expose the loss and owner; an apparently reinforcing pair still needs an
end-to-end cohort because duplicate measures can double-count the same value.

## Experiment And Evidence Contract

An optimization proposal that makes an attributable claim should declare:

- `unitOfAnalysis`, `baselineRevision`, `treatmentRevision`,
  `cohortDefinition`, `assignmentStrategy`, `blockingFactors[]`, and
  `knownConfounders[]`;
- `primaryOutcome`, `guardrailOutcomes[]`, `minimumUsefulEffect`, and the
  measurement window;
- `sampleAdequacy`, `missingDataPolicy`, `interimLookPolicy`, and
  `stoppingRule`;
- instrumentation revision, outcome-join coverage, privacy/retention boundary,
  rollback rule, invalidation triggers, and experiment owner; and
- a predeclared decision rule for accept, reject, narrow, continue observing,
  or request an authorized tradeoff decision.

The assignment strategy may be randomized, blocked, matched, time-sliced, or
another justified design. Record why it is sufficient for the claim and which
confounders remain. Simultaneously changing workload, metric definition,
policy, evaluator, and treatment makes attribution unavailable unless the
design can identify their separate effects.

Classify the evidence strength independently from whether the result is
favorable:

| Evidence strength                  | Permitted interpretation                                                            |
| ---------------------------------- | ----------------------------------------------------------------------------------- |
| `controlled_experiment`            | bounded causal claim within the declared cohort and assumptions                     |
| `matched_comparison`               | comparative claim with retained matching limitations and residual confounders       |
| `before_after_with_stable_context` | local temporal association when context stability is evidenced                      |
| `historical_observation`           | baseline or correlation hypothesis; no treatment attribution                        |
| `synthetic_replay`                 | contract/counterexample behavior under synthetic assumptions; no live outcome claim |
| `expert_hypothesis_only`           | prioritized question or design candidate; no measured improvement claim             |

Use a value-of-information check before expensive experiments or HITL: name
which unresolved decision the additional evidence can change, the maximum
decision value, collection cost, delay, privacy exposure, and stop condition.

## Scope, Distribution, And Relationship Classification

Bind every measure to one scope: `attempt`, `task`, `phase`, `loop`,
`delivery`, or `portfolio`. Preserve the exact join across scopes and withhold
aggregated efficiency when allocation or outcome identity is ambiguous.

For latency, queue, cost, and workload, report at least count/coverage plus
`p50`, `p95`, `p99`, and maximum when the cohort permits. Relevant queue
signals include oldest pending human decision, review and integration queue
depth, gate-evaluation-to-activation time, correction count, fan-in wait, and
recovery age. Low sample counts stay visible rather than fabricating precise
percentiles.

Before calling two objectives a tradeoff, classify the observed relation:

- `true_tradeoff`: both outcomes are valid, eligible, and move in opposing
  directions under comparable conditions;
- `removable_inefficiency`: one candidate can improve without a material loss
  after accounting for shifted cost;
- `measurement_artifact`: definition, instrumentation, cohort, missing data,
  or attribution changes explain the apparent relation; or
- `constraint_violation`: the candidate is ineligible and never reaches
  preference comparison.

## Optimization Procedure

1. Name the accepted outcome, consumer, time horizon, baseline revision, and
   system boundary. Include downstream review, integration, and recovery.
2. Inventory constraints and quality-attribute scenarios. Separate hard rules
   from preferences and retain unknowns.
3. Select a small objective vector, counter-metrics, attribution coverage, and
   owner. Avoid one composite score until the owner explicitly chooses a
   documented decision rule.
4. Describe the hypothesis and expected losses as well as gains. Identify which
   stakeholder pays each cost.
5. Predeclare the unit, assignment, blocking/confounder treatment, primary and
   guardrail outcomes, evidence strength, adequacy, missing-data/interim-look/
   stopping policies, and rollback. Run the smallest reversible experiment
   whose design can support the intended claim.
6. Classify apparent relations as true tradeoff, removable inefficiency,
   measurement artifact, or constraint violation. Compare only eligible,
   comparable candidates. Remove dominated options and expose the Pareto
   frontier, and route material preference or residual-risk selection to its
   authorized owner.
7. Accept, reject, narrow, or continue observation using predeclared rules.
   Retain rollback and invalidation evidence.
8. Watch for rebound effects, queue transfer, metric gaming, evaluator drift,
   and baseline change. Retire metrics that no longer support a decision.

## Opposing Concepts And Tradeoffs

| Optimization pressure       | Counter-concept                          | Tradeoff to make explicit                                                       |
| --------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------- |
| maximum utilization         | slack and backpressure                   | idle capacity versus queue growth, recovery headroom, and human bottlenecks     |
| minimum duplication         | redundancy and independent validation    | local efficiency versus correlated failure detection and assurance              |
| fastest path                | safety, reversibility, evidence          | latency versus blast radius, rollback proof, and acceptance confidence          |
| lowest token/tool cost      | context completeness and outcome quality | spend per attempt versus rework and cost per accepted outcome                   |
| maximum automation          | meaningful human control                 | throughput versus human-owned intent, exceptions, and residual-risk decisions   |
| standardization and reuse   | diversity and bounded exploration        | consistency versus discovery, adaptability, and common-mode risk                |
| local component performance | end-to-end system outcome                | component gain versus shifted queue, integration, or recovery cost              |
| stable known design         | optionality and evolvability             | immediate simplicity versus future change cost and lock-in                      |
| more metrics                | privacy and cognitive simplicity         | observability versus collection risk, interpretation load, and Goodhart effects |
| average improvement         | tail and queue protection                | common-case gain versus p95/p99, oldest-pending, recovery and fan-in experience |
| immediate optimization      | value of information                     | action latency versus the cost and decision value of resolving uncertainty      |
| strong causal claim         | bounded observational evidence           | decision usefulness versus what the experiment design can actually attribute    |
| uniform default             | contextual personalization               | interoperability/predictability versus individual fit and accessibility         |
| inferred preference         | explicit user control and privacy        | adaptation speed versus consent, opacity, correction, and surveillance risk     |
| current-task speed          | capability growth and learning           | immediate delivery versus long-term independence and skill development          |
| stable weighted winner      | preference uncertainty and optionality   | decisive routing versus sensitivity, lock-in, and changing interests            |
| personalized assistance     | shared team legibility                   | individual cognitive fit versus common language and transferable operation      |

## Sources And Provenance

| Source ID                                  | Authority        | Locator                                                                                                                                                                    | Revision or observation                                  | Supports                                                         | Limitations                                                                             |
| ------------------------------------------ | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `source:sei:atam`                          | primary-external | [Steps in the Architecture Tradeoff Analysis Method](https://sei.cmu.edu/library/steps-in-an-architecture-tradeoff-analysis-method-quality-attribute-models-and-analysis/) | observed 2026-08-19                                      | competing attributes, scenarios, sensitivity and tradeoff points | ATAM is an evaluation method, not this repository's activation authority.               |
| `source:google:sre-risk`                   | primary-external | [Google SRE: Embracing Risk](https://sre.google/sre-book/embracing-risk/)                                                                                                  | observed 2026-08-19                                      | error budgets, innovation/reliability balance                    | Service reliability examples require mapping to engineering-loop outcomes.              |
| `source:microsoft:space`                   | primary-external | [The SPACE of Developer Productivity](https://www.microsoft.com/en-us/research/publication/the-space-of-developer-productivity-theres-more-to-it-than-you-think/)          | observed 2026-08-19                                      | multidimensional productivity and metric limitations             | Framework dimensions do not prescribe local measures or thresholds.                     |
| `source:dora:metrics`                      | primary-external | [DORA metrics](https://dora.dev/guides/dora-metrics/)                                                                                                                      | observed 2026-08-19                                      | throughput and instability balance                               | Software-delivery outcomes are only one slice of agentic engineering.                   |
| `source:nist:doe`                          | primary-external | [NIST Engineering Statistics Handbook: Objectives of Experimental Design](https://itl.nist.gov/div898/handbook/pmd/section3/pmd31.htm)                                     | observed 2026-08-19                                      | responses, factors, nuisance factors, experimental objectives    | General DOE guidance; local evidence-strength vocabulary is a composition.              |
| `source:google:tail-at-scale`              | primary-external | [The Tail at Scale](https://research.google/pubs/the-tail-at-scale/)                                                                                                       | observed 2026-08-19                                      | tail-latency amplification in large-scale services               | Distributed-service findings require careful mapping to engineering queues.             |
| `source:nasa:systems-engineering-handbook` | primary-external | [NASA Systems Engineering Handbook](https://www.nasa.gov/wp-content/uploads/2018/09/nasa_systems_engineering_handbook_0.pdf)                                               | observed 2026-08-19                                      | decision criteria, weighted trade evaluation and sensitivity     | Mission/system decision guidance; local pilot profiles and authority are a composition. |
| `source:iso:human-centred-design`          | primary-external | [ISO 9241-210:2019](https://www.iso.org/standard/77520.html)                                                                                                               | observed 2026-08-19                                      | human-centred lifecycle and context-sensitive system design      | Abstract page only; it does not define local weights or evidence schemas.               |
| `source:nist:nice-framework`               | primary-external | [NICE Framework: getting started](https://www.nist.gov/itl/applied-cybersecurity/nice/nice-framework-resource-center/getting-started)                                      | observed 2026-08-19                                      | task, knowledge, observable skill and competency decomposition   | Cybersecurity workforce scope; generalized here only as a capability model.             |
| `source:w3c:wai-adapt`                     | primary-external | [WAI-Adapt Overview](https://www.w3.org/WAI/adapt/)                                                                                                                        | observed 2026-08-19                                      | user-controlled adaptation for differing needs and preferences   | Web/accessibility scope; engineering-workflow adaptation is an inference.               |
| `source:p-check`                           | primary-external | [P-Check, ACL 2026](https://aclanthology.org/2026.acl-long.2011/)                                                                                                          | peer-reviewed ACL 2026 long paper                        | query-specific personalized criteria and criterion saliency      | Reward-modeling domain; learned criteria are not engineering hard constraints.          |
| `source:mcda:good-practice`                | primary-external | [ISPOR MCDA Emerging Good Practices Report 1](https://doi.org/10.1016/j.jval.2015.12.003)                                                                                  | peer-reviewed Value in Health 19, 2016 task-force report | separate scoring, weighting, uncertainty, and interpretation     | Health context; it does not supply local weights or authority.                          |
| `source:robust-ordinal-regression`         | primary-external | [Robust ordinal regression in preference learning and ranking](https://doi.org/10.1007/s10994-013-5365-4)                                                                  | peer-reviewed Machine Learning 93, 2013                  | compatible model sets and necessary/possible preference          | Local method fit and computational behavior remain untested.                            |
| `source:nist:ai-rmf-core`                  | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                                                                | observed 2026-08-19                                      | context/impact mapping, feedback, appeal, and evaluation         | Voluntary framework; does not define local preference weights.                          |
| `source:local:operating-model`             | owner-document   | [Engineering operating model](../../../docs/architecture/engineering-operating-model.md)                                                                                   | current repository baseline                              | tiered non-compensatory decision support                         | Decision support only.                                                                  |
| `source:local:characteristics`             | owner-document   | [Architecture characteristics and tradeoffs](architecture-characteristics-and-tradeoffs.md)                                                                                | current repository baseline                              | local quality-attribute scenarios and tradeoff analysis          | Does not define an optimization lifecycle.                                              |
| `source:local:engineering-rubric`          | owner-document   | [Engineering decision rubric contract](../../agent-loop/assessment/engineering-evaluation/decision-rubric/contract.md)                                                     | current repository baseline                              | criterion kinds and aggregation                                  | Rubric result grants no authority.                                                      |
| `source:local:observability`               | owner-document   | [Operational observability contract](../../agent-loop/observation/execution-supervision/operational-observability/contract.md)                                                         | current repository baseline                              | exact joins, coverage, report-only metrics                       | Current cohorts may lack complete accepted-outcome joins.                               |
| `source:local:workflow-patterns`           | owner-document   | [Agent workflow pattern selection and evaluation](../operations/agent-workflow-pattern-selection-and-evaluation.md)                                                        | workflow-pattern-evaluation/v1                           | pattern cost, acceptance, convergence, nested allocation         | Pattern evidence is not a universal productivity measure.                               |
| `source:local:plan-efficiency`             | owner-document   | [Plan execution efficiency governance](../../agent-loop/document/plan-execution-readiness/plan-execution-efficiency-governance.md)                                                               | current repository baseline                              | validation ladder, review capacity, bounded execution            | Optimizes plan execution but not the full objective vector.                             |
| `source:local:bounded-parallel`            | owner-document   | [Bounded parallel lane planning](../operations/bounded-parallel-lane-planning.md)                                                                                          | current repository baseline                              | concurrency, review capacity, fan-in                             | Applies only to component-bounded lanes.                                                |
| `source:local:agent-configuration`         | owner-document   | [Agent configuration governance](../../agents/spec/agent-configuration-governance.md)                                                                           | current repository baseline                              | user selection may narrow but never widen authority              | It does not define preference weights or sensitivity analysis.                          |
| `source:local:personalized-rubric`         | owner-document   | [Personalized rubric preference evidence and robust optimization](personalized-rubric-preference-evidence-and-robust-optimization.md)                                      | current draft                                            | preference-evidence classes, context binding, robust ranking     | Candidate mechanism; no accepted runtime schema or pilot cohort.                        |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `author-side primary-source and local-contract contradiction review; independent publication reviewer pending`
- Method: `official-source comparison, local metric-boundary mapping, counterexample and cost-transfer review`
- Residual uncertainty: `representative exact-join cohorts, locally calibrated adequacy rules, tail distributions, and owner-selected thresholds do not yet exist for several dimensions`

## Transformation And Evaluation

ATAM quality-attribute tradeoffs, SRE error-budget control, SPACE productivity
dimensions, DORA delivery outcomes, NIST experimental-design guidance,
tail-latency research, NASA decision analysis, ISO human-centred design, NICE
task/knowledge/skill decomposition, WAI-Adapt, P-Check, MCDA uncertainty
practice, and robust ordinal regression were composed into a
provider-neutral engineering optimization model. The composition is lossy:
none of the sources defines local HITL, worktree, agent-pattern, preference-
projection, or acceptance entities.

Evaluate this model by replaying representative decisions and testing whether
it detects hard-constraint violations, dominated candidates, shifted costs,
queue growth, and misleading metric improvements. Compare against the current
single-dimension decision and record disagreements for owner review.
For personalized comparisons, additionally test weight provenance, task-scope
capability drift, scope/purpose/impact mismatch, importance-confidence
conflation, explicit/implicit conflict, criterion admission, correction,
uncertain-weight sensitivity, necessary/possible preference, template escape,
and whether the same candidate remains preferred without weakening a hard
constraint or minimum floor.

## Relationships

- `knowledge:architecture:characteristics-tradeoffs`
- `knowledge:architecture:engineering-decision-rubrics-reuse`
- `knowledge:architecture:personalized-rubric-preference-evidence`
- `knowledge:operation:agent-workflow-pattern-selection-evaluation`
- `knowledge:operation:event-driven-orchestration`
- `knowledge:operation:human-in-the-loop-decision-loop`
- [Plan execution efficiency governance](../../agent-loop/document/plan-execution-readiness/plan-execution-efficiency-governance.md)
- [Agent configuration governance](../../agents/spec/agent-configuration-governance.md)
- [Reviewer competence evaluation contract](../../agent-loop/assessment/agent-review/reviewer-competence/contract.md)

## Retrieval Cues

`optimization`, `performance`, `cost`, `token efficiency`, `latency`, `Pareto`,
`tradeoff`, `quality attribute`, `error budget`, `developer productivity`,
`Goodhart`, `premature optimization`, `human queue`, `slack`, `redundancy`,
`accepted outcome`, `experiment design`, `confounder`, `evidence strength`,
`tail latency`, `p99`, `value of information`, `worktree cleanup`,
`context compression`, `pilot profile`, `personalized optimization`, `preference
weight`, `preference evidence`, `importance confidence`, `scope purpose impact`,
`necessary preference`, `possible preference`, `sensitivity analysis`, `rank
stability`, `task-specific capability`, `accessibility adaptation`, `emergent
value`, `characteristic composition`.

## Unknowns And Conflicts

The local observability contract correctly prevents claims beyond join
coverage, but current repository evidence does not yet supply representative
accepted-outcome cohorts for every pattern, model, or HITL path. Environmental
resource accounting is also not standardized locally.

Stakeholders may value dimensions differently. This page defines how a pilot
may supply contextual weights but intentionally does not choose them. There is
no accepted repository-wide profile schema, representative pilot cohort,
preference calibration baseline, accepted elicitation/evidence classes, or
proof that behavioral inference would be acceptable. Material preference, risk
tolerance, and exception decisions remain human/policy-owner responsibilities.

## Invalidation And Refresh

Refresh when the engineering operating model, rubric, operational
observability, usage/cost envelope, acceptance/convergence model, DORA/SPACE
guidance, SRE risk policy, agent-configuration, reviewer-competence, or
accessibility guidance changes; when a pilot corrects or withdraws a profile;
or when a bounded experiment exposes an unmodeled objective, value
combination, or shifted cost.

## Non-Authority Boundary

This page cannot set a budget or threshold, waive a hard constraint, choose a
tradeoff, alter a model/tool route, dispatch workers, retire worktrees, accept a
candidate, infer a person's preferences or competence, or activate an
optimization.

## Change History

- 2026-08-19: Added the multi-objective model, opposing concepts, bounded
  experiment procedure, and accepted-outcome measurement boundary.
- 2026-08-19: Added causal evidence-strength classes, predeclared experiment
  fields, scope/distribution rules, tail and queue measures, value-of-
  information, and apparent-tradeoff classification.
- 2026-08-19: Added task/context-bound pilot preference projections,
  eligibility-before-weighting, capability and accessibility evidence,
  sensitivity analysis, starting-profile guardrails, and characteristic
  composition/emergent-value patterns.
- 2026-08-19: Added scope/purpose/impact binding, preference importance versus
  evidence-confidence separation, dynamic comparative-criterion admission,
  compatible preference model sets, and necessary/possible robust ranking.
