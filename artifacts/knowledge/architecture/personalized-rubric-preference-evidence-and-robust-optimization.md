# Personalized Rubric Preference Evidence And Robust Optimization

## Knowledge Identity

- Knowledge ID: `knowledge:architecture:personalized-rubric-preference-evidence`
- Knowledge type: `decision-context`
- Status: `draft`
- Scope: `context-bound personal optimization over engineering-eligible candidates using canonical rubrics, preference evidence, uncertainty, and non-compensatory multi-criteria decision support`
- Owners: `architecture, engineering-effectiveness, pilot-experience, privacy, and decision-policy owners`
- Tags: `personalization, rubric, preference-evidence, constrained-MCDA, ELECTRE, robust-ordinal-regression, preference-learning, swing-weight, uncertainty, sensitivity, pilot-profile, privacy`
- Last reviewed: `2026-08-20`
- Review cadence: `90 days or on rubric, preference-learning, privacy, pilot-profile, optimization, or decision-policy change`
- Content revision: `personalized-rubric-preference-evidence/v4-draft`
- Reuse role: `research-backed boundary and candidate mechanism for personalized rubric extensions, scope/purpose/impact-conditioned preferences, evidence confidence, opposing-characteristic comparison, robust ranking, correction, and evaluation`

## Summary

Personalized optimization is not a weighted rewrite of the engineering rubric.
It is a constrained decision process with three separately typed planes:

1. a canonical engineering rubric defines eligibility through mandatory vetoes
   and minimum floors;
2. candidate evaluation measures eligible alternatives on comparable
   objectives; and
3. a pilot preference projection ranks or narrows those alternatives for one
   declared scope, purpose, and impact envelope.

Preference importance and preference evidence strength are different facts.
Importance says how much a pilot values a criterion swing. Evidence strength
says how confidently the system knows that importance in this context. Stronger
evidence narrows uncertainty around a weight or tradeoff; it does not
automatically make the weight larger. Safety, authority, privacy, provenance,
recoverability, and project quality floors remain outside the personalized
weight vector and cannot be removed by a generated criterion or a learned
preference.

The recommended mechanism uses explicit preferences, pairwise or swing
elicitation, consented repeated choices, and contextual evidence to construct a
set or distribution of compatible preference models. A candidate is called a
robust personalized recommendation only when it remains preferred across the
admissible uncertainty set and declared impact scenarios. Otherwise expose the
equivalent set, rank reversal, or information gap and route the material choice
to correction, a bounded experiment, or the eligible human owner.

## Scope And Applicability

Use this page when an engineering workflow must personalize comparison among
already eligible alternatives, admit a task-specific comparative criterion,
combine explicit and observed preference evidence, or decide whether a
recommendation is stable enough to present as preferred. It applies to a bound
pilot, task, optimization scope, purpose, impact envelope, environment, and
time horizon.

Do not use it to create or relax safety, authority, privacy, provenance,
recoverability, policy, or project-quality constraints; to infer competence or
authority from behavior; to accept residual risk; or to activate an effect. A
canonical rubric, evidence owner, decision owner, HITL contract, gate, and
activation mechanism retain those responsibilities.

## Research Assessment

The evidence base has different maturity. Do not treat an arXiv submission and
a peer-reviewed proceedings or journal article as interchangeable.

| Research family                                   | Evidence status at review                                                   | What may be reused                                                                                                                   | What must remain provisional                                                                              |
| ------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| P-Check                                           | peer-reviewed ACL 2026 long paper                                           | query-specific criteria and criterion saliency derived from user history can improve personalized reward prediction                  | its learned checklist is not a safety rubric, authority source, or proven engineering-workflow schema     |
| Personalized RewardBench                          | arXiv v2 marked accepted to COLM 2026; proceedings publication not observed | separate general response quality from user-specific rubric adherence and validate against downstream behavior                       | benchmark results and exact thresholds need re-check after proceedings publication and local reproduction |
| PARL                                              | arXiv v1 preprint                                                           | rubric induction should test representativeness, user consistency, and discriminativeness and may self-validate against history      | generated criteria are hypotheses until admitted and independently evaluated                              |
| COMPASS                                           | arXiv v2 preprint                                                           | distinguish feasibility from utility optimization and measure the feasible-optimal gap                                               | travel-planning results do not establish an engineering decision policy                                   |
| Hard Rules, Soft Preferences                      | arXiv v1 preprint                                                           | symbolic hard rules, preference learning, and constrained optimization can be separate stages                                        | one application/domain and deployment report do not prove general safety or transferability               |
| ELECTRE and robust ordinal regression             | peer-reviewed journal literature                                            | veto/non-compensation, compatible-model sets, necessary/possible preference, and visible inconsistency                               | method selection, thresholds, and scale construction remain decision-specific                             |
| MCDA good-practice literature                     | peer-reviewed task-force reports                                            | define problem, criteria, performance, scores, weights, aggregation, uncertainty, and interpretation separately                      | health-domain examples do not supply local engineering weights or acceptance authority                    |
| Bayesian preference learning and implicit ranking | peer-reviewed conference literature                                         | pairwise observations can update a probabilistic preference model and implicit behavior can support ranking hypotheses               | observed behavior is ambiguous and must not silently override explicit, current intent                    |
| compositional weight analysis                     | peer-reviewed statistical literature                                        | a non-negative weight vector summing to one belongs to a simplex and needs joint, ratio-aware uncertainty analysis                   | a log-ratio model does not decide which engineering criteria or priors are legitimate                     |
| paired-comparison models                          | peer-reviewed statistical literature                                        | randomized pairwise choices can estimate relative latent preference without demanding false precision from direct weight entry       | the model depends on comparison coverage, order controls, identifiability, and contextual stability       |
| SMAA                                              | peer-reviewed operations-research literature                                | uncertain or incomplete weights can be explored as a weight space and reported through rank acceptability rather than one winner     | acceptability is conditional on the admitted model and input distributions, not a population truth        |
| single-case and N-of-1 methods                    | peer-reviewed reporting and statistical literature                          | prospective repeated crossovers can strengthen within-person comparison when order, carryover, trend, and dependence are handled     | arbitrary repeated self-use is not an N-of-1 trial and cannot establish cross-user validity               |
| transportability and operational TEVV             | peer-reviewed causal literature plus official NIST and SRE guidance         | population and deployment claims need target-population overlap, independent assessment, deployment-like observation, and monitoring | reweighting or simulation cannot manufacture missing people, independent reviewers, or provider effects   |

## Knowledge Claims

| Claim ID                                                | Epistemic kind | Reusable roles         | Statement                                                                                                                                                                                                                                  | Confidence  | Source refs                                                                                   |
| ------------------------------------------------------- | -------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- | --------------------------------------------------------------------------------------------- |
| `claim:personalized-rubric:feasibility-before-utility`  | inference      | rule, constraint       | Hard constraints and minimum floors define the eligible set before any personalized utility or ranking is calculated.                                                                                                                      | high        | `source:compass`, `source:hard-rules-soft-preferences`, `source:local:engineering-rubric`     |
| `claim:personalized-rubric:noncompensatory-veto`        | fact           | constraint, decision   | Outranking methods support non-compensation and veto-like treatment, so a severe loss on a protected criterion need not be offset by gains elsewhere.                                                                                      | high        | `source:electre-overview`                                                                     |
| `claim:personalized-rubric:dynamic-criteria`            | fact           | interface, hypothesis  | Personalized evaluation can generate task-specific criteria and criterion saliency from user history, but those criteria remain candidate-agnostic evaluation hypotheses until admitted.                                                   | high        | `source:p-check`, `source:parl`                                                               |
| `claim:personalized-rubric:general-quality-separation`  | fact           | evaluation, constraint | Personalized evaluation should hold general quality reasonably constant so the comparison measures personal preference rather than rewarding correctness or relevance failures.                                                            | high        | `source:personalized-rewardbench`                                                             |
| `claim:personalized-rubric:importance-confidence-split` | inference      | interface, evidence    | Preference importance, source credibility, statistical precision, and recommendation stability are separate fields; multiplying them into one opaque weight loses decision meaning.                                                        | high        | `source:mcda-good-practice`, `source:bayesian-preference`, `source:robust-ordinal-regression` |
| `claim:personalized-rubric:context-conditioned`         | inference      | profile, decision      | Preference evidence is reusable only within a declared pilot, task, scope, purpose, impact, environment, and time context; cross-context transfer is a new inference with its own uncertainty.                                             | high        | `source:p-check`, `source:nist:ai-rmf-core`                                                   |
| `claim:personalized-rubric:compatible-model-set`        | fact           | decision, risk         | Robust ordinal regression retains all preference models compatible with admitted statements and distinguishes necessary from possible preference instead of selecting one arbitrary point estimate.                                        | high        | `source:robust-ordinal-regression`                                                            |
| `claim:personalized-rubric:uncertainty-analysis`        | fact           | procedure, evidence    | MCDA results should be interpreted with parameter, structural, and stakeholder heterogeneity analysis; the model supports a human decision rather than becoming the final authority.                                                       | high        | `source:mcda-good-practice`                                                                   |
| `claim:personalized-rubric:explicit-over-implicit`      | inference      | procedure, privacy     | Current, explicit, task-specific pilot evidence normally outranks implicit behavior; implicit observations may propose or update a model only with consent, ambiguity controls, and correction.                                            | high        | `source:bpr`, `source:nist:ai-rmf-core`                                                       |
| `claim:personalized-rubric:feedback-and-appeal`         | fact           | procedure, constraint  | Context, impacts, end-user feedback, appeal, and adjudicated correction should be defined and integrated into evaluation rather than treated as optional UI metadata.                                                                      | high        | `source:nist:ai-rmf-core`                                                                     |
| `claim:personalized-rubric:downstream-validation`       | fact           | evaluation, evidence   | Personalized evaluators should be tested for downstream decision correlation and not only in-sample preference accuracy.                                                                                                                   | medium-high | `source:personalized-rewardbench`                                                             |
| `claim:personalized-rubric:no-authority-effect`         | inference      | constraint             | A profile, learned criterion, weight, rank, or robust recommendation grants no engineering authority, approval, acceptance, capability, or effect.                                                                                         | high        | `source:local:engineering-rubric`, `source:local:agent-configuration`                         |
| `claim:personalized-rubric:simplex-weight-space`        | fact           | model, evidence        | Non-negative weights constrained to sum to one are compositional observations on a simplex; treating their components as independent unconstrained measurements produces misleading covariance and uncertainty.                            | high        | `source:aitchison-compositional-data`                                                         |
| `claim:personalized-rubric:pairwise-estimation`         | fact           | procedure, model       | Paired-comparison models estimate relative latent merit from repeated binary comparisons, allowing preference elicitation without requiring a pilot to state a spuriously exact full weight vector.                                        | high        | `source:bradley-terry`                                                                        |
| `claim:personalized-rubric:stochastic-acceptability`    | fact           | decision, risk         | SMAA explores uncertain weight and performance spaces and reports which valuations or rank acceptabilities support an alternative rather than hiding uncertainty behind one point-weight winner.                                           | high        | `source:smaa`                                                                                 |
| `claim:personalized-rubric:single-user-dependence`      | fact           | study, constraint      | Repeated observations from one person may contain period, order, carryover, trend, and within-subject correlation; repetitions can improve within-person information but remain one participant.                                           | high        | `source:cent-n-of-1`, `source:bayesian-n-of-1`                                                |
| `claim:personalized-rubric:no-statistical-rescue`       | inference      | constraint, claim      | Bootstrapping, Bayesian priors, compatible-weight sampling, or transport weights cannot turn one user's observations into representative multi-user evidence when the target population, overlap, and exchangeability evidence are absent. | high        | `source:transportability-iosw`, `source:nist:ai-rmf-core`                                     |
| `claim:personalized-rubric:evidence-upgrade-ladder`     | inference      | procedure, promotion   | Human population, independent-review, provider error/latency/recovery, and hard-gate safety claims require distinct representative, independent, deployment-like, and monitored evidence stages; one stage cannot proxy another.           | high        | `source:nist:ai-rmf-core`, `source:nist:false-rate-bounds`, `source:google-sre-canary`        |

## Typed Decision Model

Use separate record types so the repository schema cannot express
`safety.weight = 0.1` or infer authority from a personalized score.

| Plane                 | Core question                                                                                    | Candidate records                                                                                      | Prohibited effect                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| canonical feasibility | Is the candidate eligible for comparison?                                                        | `engineeringRubricRef`, mandatory results, floors, vetoes, evidence and unknowns                       | no personal weight, total score, or preference-created eligibility |
| criterion evaluation  | How does each eligible candidate perform on each declared objective?                             | criterion definition, scale/direction, performance value, measurement evidence, uncertainty            | no hidden stakeholder value or authority grant                     |
| preference evidence   | What tradeoffs does this pilot prefer in this exact context, and how well is that known?         | source, elicitation, scope/purpose/impact, preference interval/distribution, confidence and correction | no competence or authority inference from identity/activity        |
| robust recommendation | Which eligible alternatives remain preferred across compatible preferences and impact scenarios? | necessary/possible relations, rank stability, switch points, regret/equivalence and unknowns           | no automatic acceptance of residual risk or material effect        |

Conceptually:

```text
Eligible(c)
  = every applicable hard criterion passes
    AND every applicable minimum floor is met

W(pilot, scope, purpose, impact, context)
  = all preference models compatible with admitted evidence

U_w(c)
  = sum over comparative criteria of w_i * value_i(c)
    for eligible c and one compatible w

necessary_preference(c, d)
  = U_w(c) >= U_w(d) for every w in W

possible_preference(c, d)
  = U_w(c) >= U_w(d) for at least one w in W
```

The equations describe comparison evidence, not a runtime authority rule. Use
an outranking/veto or other non-additive method when criterion interactions,
incommensurable scales, or non-compensation make additive utility invalid.

## Statistical Interpretation Of Preference Weights

A vector such as

```text
speed           0.35
explainability  0.25
maintainability 0.25
automation      0.15
```

is not four independent measurements. The components are non-negative and sum
to one, so increasing one component mechanically reduces at least one other
component. Treat the vector as a point on a simplex. Store it as an
`elicitation_seed` or posterior/compatible-set summary, never as a timeless
fact about the person. A statistically useful record separates:

- the exact criterion swings and normalization that give each component
  meaning;
- the elicitation design, comparison order, task context, candidate exposure,
  timestamp, corrections, and missing choices;
- the joint weight distribution or compatible simplex region, with marginal
  intervals shown only as projections of that joint object;
- measurement uncertainty in candidate performance, preference uncertainty,
  and structural/model uncertainty;
- observation count, participant count, dependence assumption, and an
  effective-information reference; and
- sensitivity, rank acceptability, switch thresholds, and the current claim
  ceiling.

When parametric estimation is justified, use ratio-aware coordinates such as a
log-ratio or logistic-normal representation and transform results back to the
simplex for presentation. Do not run four independent normal regressions and
renormalize their point estimates; that loses the dependence created by the
sum constraint. When data are sparse or the model is disputed, retain a
polytope/compatible set or sample the admissible weight space instead of
pretending a posterior is precise.

Direct allocation is appropriate for an editable starting profile. Pairwise
elicitation is usually easier to answer and can be modeled with a
Bradley-Terry-type likelihood when comparisons are sufficiently connected.
Randomize or counterbalance left/right and candidate order, preserve ties or
abstentions, and use held-out repeated pairs to measure predictive calibration.
Do not count a model-generated comparison, a repeated rendering of the same
choice, and an independent human observation as three independent samples.

For uncertain weights and performance, SMAA-style analysis can report:

- rank acceptability for every eligible candidate;
- the central compatible weight region supporting each candidate;
- necessary versus possible winners across the admitted space;
- probability or frequency of a rank switch under the declared sampling
  model; and
- regions where no single candidate is sufficiently robust.

These are conditional decision-support quantities. They must be labelled with
the assumed distribution/model and must not be presented as the probability
that a candidate is objectively correct.

## Repeated Single-User Study Design

Call a study an `N-of-1 trial` only when it is prospectively planned as a
multiple-crossover design, such as randomized or counterbalanced ABAB/ABCABC,
with defined periods, outcomes, stopping, carryover, and analysis. Ordinary
repeated use remains a `repeated_measures_self_pilot` or `single_case_observational`
study. This naming difference prevents an observational convenience sample
from inheriting the evidentiary meaning of an experiment.

Before a self-pilot begins, freeze:

1. the unit of analysis, baseline/treatment or presentation conditions,
   primary outcome, guardrails, minimum useful change, and oracle;
2. task blocks, candidate and condition order, run-in, washout or carryover
   handling, holdout cases, and context-change rules;
3. trend/autocorrelation model, missingness and censoring treatment, interim
   looks, stopping rule, and sensitivity analysis;
4. participant count separately from observations, periods, choices, and
   effective information; and
5. a `descriptive_single_user` ceiling unless the design justifies a narrower
   within-person attributable statement.

A Bayesian analysis may combine a declared prior with the person's repeated
time-series evidence and can model trend, autocorrelation, and carryover. The
posterior must retain prior provenance and sensitivity. It cannot create an
independent reviewer, a second user, target-population overlap, or provider
traffic. Resampling the same person's observations likewise estimates
within-person sampling variation, not between-person heterogeneity.

## Evidence Upgrade Paths For Currently Unavailable Claims

Use the following paths as non-substitutable claim gates:

| Desired claim                                                  | Evidence upgrade path                                                                                                                                                      | Minimum statistical or operational record                                                                                                             | What still does not suffice                                                                 |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `judangs` understands the presentation and avoids overreliance | counterbalanced repeated-measures self-pilot with independent oracle and correction exercises                                                                              | task blocks, initial/final decisions, correctness oracle, comprehension, over/underreliance confusion matrix, intervals, missingness and dependence   | satisfaction alone or repeated exposure to only correct advice                              |
| personalization is stable for `judangs`                        | pairwise/swing elicitation plus holdout repeats and simplex/compatible-weight analysis                                                                                     | exact context, randomized order, choices/ties, joint weight uncertainty, rank acceptability, switch threshold, regret and correction                  | a single point allocation or more repeated observations counted as more users               |
| personalization is stable across users                         | predeclared target population and a multi-user stratified or series-of-N-of-1 cohort; use hierarchical partial pooling and, only when assumptions hold, transport analysis | participant-level results, heterogeneity, target covariates, overlap/positivity, calibration and leave-one-user-out performance                       | bootstrapping `judangs`, synthetic personas, or inverse-odds weights without target overlap |
| preference prediction works for a new user                     | prospective cold-start holdout where each test user is excluded from fitting                                                                                               | nested or leave-one-user-out evaluation, calibration, abstention, subgroup uncertainty and neutral fallback                                           | within-user holdout tasks from the sole training user                                       |
| review is independent                                          | a separately eligible non-writer reviewer bound to the exact frozen candidate and method                                                                                   | qualification, relationship/conflict, assignment, immutable input digest, verdict and dissent                                                         | self-review, another agent under the same author authority, or a statistical adjustment     |
| provider false allow/block is bounded                          | owner-approved shadow observation against a predeclared independent oracle, followed by bounded canary if selected                                                         | stratified confusion-matrix counts and denominators, exact or Wilson/binomial intervals, unknown/join coverage, policy/provider/environment revisions | deterministic rejection fixtures or simulated provider status alone                         |
| runtime latency and recovery are bounded                       | deployment-like workload, failure injection where authorized, shadow/canary waves, readback and settlement                                                                 | stage-specific p50/p95/p99/max, censoring, queue/lock wait, time-to-recovery, partial/duplicate/unknown effects and rollback                          | local schema execution or average latency without tails and failures                        |
| hard-gate operation is safe                                    | report-only → shadow → bounded canary/progressive wave → separately authorized enforcement with continuous monitoring                                                      | predeclared thresholds, absolute guardrails, false-decision bounds, stop/rollback, independent review, postcondition and production monitoring        | one successful canary, a self-pilot, or architectural fitness alone                         |

NIST AI RMF distinguishes representative human-subject evaluation,
deployment-like performance assessment, independent assessment, and production
monitoring. Google SRE canarying similarly treats a canary as a partial,
time-bounded deployment evaluated against a control and absolute service
objectives. The local architecture therefore preserves these as separate
planes and does not allow a higher score in one plane to compensate for an
unavailable plane.

For binary false-allow/false-block observations, publish numerator,
denominator, oracle/join coverage, and a confidence or credible bound rather
than only the observed rate. Very small samples and zero observed failures do
not imply zero risk. The selected interval method, confidence level, stopping
rule, repeated-look treatment, and risk threshold must be frozen before the
result can participate in a promotion decision.

## Optimization Decision Context

Personalization is invalid without a decision context. Bind at least:

- `decisionContextId`, objective revision, candidate cohort, baseline, consumer,
  and decision owner;
- optimization scope: `attempt`, `task`, `phase`, `loop`, `delivery`, or
  `portfolio`, plus component/environment/operation boundaries;
- purpose: defect repair, learning, exploration, delivery, assurance,
  recovery, cost containment, accessibility, or another explicit outcome;
- impact envelope: affected artifacts/components/people, authority/effect tier,
  blast radius, reversibility, time horizon, externalities, and cost bearer;
- environment and workload class, risk tier, deadline/budget envelope, and
  expected downstream review/integration/recovery path;
- applicable project floors, pilot-raised floors, prohibited preferences,
  privacy/retention policy, and recalibration trigger.

The same pilot may legitimately prefer different tradeoffs for a production
incident and a refactoring exercise. A profile revision bound to one purpose or
impact tier is not silently portable to another.

## Criterion Admission And Personalized Rubric Extension

Keep canonical and personalized criteria in different namespaces:

```text
canonical engineering criteria
  - policy-owned
  - mandatory, minimum-floor, comparative, or observational
  - only the owner can revise type, threshold, or evidence requirement

personalized criterion extensions
  - pilot/context-derived proposals
  - comparative or observational only
  - cannot delete, weaken, rename, or shadow canonical criteria
```

A dynamic criterion proposed from P-Check/PARL-like processing is admitted only
after checking:

1. provenance, consent, privacy classification, retention, and withdrawal;
2. exact task/query and purpose/impact applicability;
3. candidate independence and absence of answer leakage;
4. distinction from generic quality, safety, competence, and authority;
5. semantic uniqueness, overlap/double-counting, direction, scale, and
   measurement feasibility;
6. stability across paraphrase/candidate order and discriminative usefulness;
7. conflict with canonical criteria or another personalized criterion; and
8. an expiry and correction path.

Rejected or uncertain extensions remain hypotheses. They may guide a question
or experiment, but cannot participate in an automatic rank.

## Preference Evidence Model

One evidence item should preserve:

- `preferenceEvidenceId`, pilot/profile revision, criterion or opposing-pair
  ref, source kind, elicitation method, collector, and observed time;
- task, scope, purpose, impact, environment, risk, and candidate-set binding;
- explicit statement, pairwise choice, swing allocation, correction, repeated
  behavior, or model inference as a typed observation;
- preference direction and importance interval/distribution;
- source independence, sample count, consistency, recency, contextual match,
  known confounders, missing alternatives, and model/version provenance;
- consent, purpose limitation, access, retention, redaction, withdrawal, and
  appeal state; and
- contradiction links, supersession, expiry, and residual uncertainty.

Use a qualitative evidence class plus quantitative uncertainty when justified:

| Evidence class                 | Typical example                                                                           | Permitted use                                                                       |
| ------------------------------ | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `verified_current_explicit`    | pilot confirms a task-specific swing or pairwise tradeoff for the current impact envelope | strongest profile constraint; still subject to inconsistency and sensitivity review |
| `repeated_consistent_explicit` | multiple consented choices across comparable tasks                                        | narrower reusable interval within the observed context                              |
| `calibrated_pairwise_model`    | held-out and calibration-tested preference model with known error                         | probabilistic/interval ranking with stated model limitations                        |
| `consented_implicit_pattern`   | repeated edits, selections, or removals with plausible alternatives observed              | proposal or broad interval; never assume non-interaction means dislike              |
| `single_observation`           | one choice, one review comment, or one correction                                         | local hint or elicitation prompt, not a stable profile                              |
| `model_inferred_only`          | criterion or weight inferred from text/history without confirmation                       | provisional hypothesis; no automatic material recommendation                        |
| `conflicting_or_stale`         | contradictions, changed purpose, expiry, or context drift                                 | unresolved; request correction or use the declared neutral default                  |

Evidence class is not mapped to a universal numeric multiplier. It affects the
width, reliability, or admissibility of the preference model. A strong explicit
preference for simplicity may have low importance; a weak inference that speed
is highly important remains weak evidence.

## Opposing-Characteristic Preference Mechanism

Represent a material tension as an explicit pair rather than two unrelated
weights:

- `tradeoffPairId`, characteristic A/B refs, scenario and candidate cohort;
- the relevant swing on both axes, measurement scales, and indifference or
  unacceptable region;
- scope, purpose, impact, risk, time horizon, and affected consumer;
- pilot direction/importance plus evidence items and confidence;
- canonical vetoes/floors and pilot-raised floors;
- compatible preference interval/set, switch points, rank reversals, and
  equivalent or incomparable candidates; and
- selected action, owner, rationale, correction/expiry, and observed outcome.

Examples include speed–assurance, automation–human control,
standardization–exploration, context compression–completeness,
utilization–slack, and personalization–team legibility.

When a pilot supplies stronger evidence for one side, update the compatible
preference set rather than editing candidate performance. If the evidence is
current, explicit, purpose-matched, and consistent, the set may narrow toward
that side. If evidence conflicts or is weak, widen the interval and expose the
rank instability. A material switch point should be shown to the pilot: “A is
preferred only if the speed swing is valued at least X relative to assurance.”

## Evidence Precedence And Conflict Handling

Default precedence for the same preference and context is:

1. current explicit correction or task-specific statement;
2. current explicit general profile confirmed applicable to the task;
3. repeated consented pairwise/swing evidence in comparable contexts;
4. calibrated contextual model evidence;
5. consented implicit behavior; and
6. declared project/default profile.

Precedence does not erase contradictions. Retain both observations and record
why one is applied. A more recent signal does not automatically supersede an
older one when purpose, impact, or candidate set changed. Never infer a
preference from protected identity, organizational rank, task count, response
speed, accessibility need, or reviewer competence.

## Robust Recommendation Procedure

1. Freeze the decision context, candidate cohort, baseline, canonical rubric,
   evidence revisions, and impact scenarios.
2. Exclude hard failures and floor violations. Preserve `unknown` where proof
   is required.
3. Normalize only valid comparative performance scales and report measurement
   uncertainty separately from preference uncertainty.
4. Remove dominated candidates and expose the Pareto frontier.
5. Elicit or retrieve admitted context-matched preference evidence. Build a
   compatible weight/model set rather than silently imputing one point vector.
6. Compute necessary/possible preference, switch points, rank stability,
   expected or worst-case regret, and scenario sensitivity.
7. Recommend one candidate only when the conclusion is stable enough for the
   declared impact and policy. Otherwise return an equivalent/incomparable set,
   ask a bounded question, or propose a value-of-information experiment.
8. Route residual-risk acceptance, privacy, authority, exception, or material
   irreversible choice to its separately eligible human/policy owner.
9. Record the choice and outcome as new evidence only with consent and exact
   context. Calibrate, permit correction/withdrawal, and watch for feedback
   loops or profile lock-in.

## Candidate Record Fragments

Future implementation may assess these companion records; their names are
provisional and report-only:

- `optimizationDecisionContext/v1`;
- `candidateCriterionEvaluation/v1`;
- `pilotPreferenceEvidence/v1`;
- `pilotPreferenceProjection/v1`;
- `tradeoffPairPreference/v1`;
- `robustPreferenceAssessment/v1`; and
- `personalizationCorrectionReceipt/v1`.

`pilotPreferenceProjection` references but does not embed or mutate the
canonical rubric. `robustPreferenceAssessment` references the exact candidate,
context, performance evidence, preference-evidence set, method/revision,
uncertainty, sensitivity, and expiry. None is an approval token.

## Evaluation And Calibration

Evaluate the mechanism on more than preference-prediction accuracy:

- hard/floor preservation and zero eligibility manufactured by preferences;
- criterion representativeness, user consistency, discriminativeness,
  duplication, leakage, and generic-quality separation;
- held-out pairwise accuracy, rank correlation, calibration, and downstream
  accepted-outcome correlation;
- necessary/possible relation coverage, rank stability, switch-point error,
  regret, and counterfactual/profile-reversal rate;
- correction, reset, withdrawal, explanation comprehension, and pilot
  satisfaction;
- stale/context-mismatched inference, implicit-feedback ambiguity, privacy
  incidents, subgroup harms, and profile-lock-in;
- cost, latency, HITL load, abstention, equivalent-set usefulness, and value of
  additional evidence.

Use synthetic fixtures to prove schema and non-compensation invariants, held-out
historical data for calibration hypotheses, and bounded prospective pilots for
downstream effects. No single benchmark establishes local authority or safety.

## Failure And Refusal Cases

Return `unresolved` or the declared neutral default rather than a personalized
winner when:

- the candidate has a hard/floor failure or required evidence is unknown;
- scope, purpose, impact, candidate, rubric, or profile revisions do not match;
- only stale, unconsented, identity-derived, or model-inferred evidence exists;
- criterion scales are not comparable or an additive independence assumption
  is false;
- preferences are contradictory beyond the admitted tolerance;
- rank order changes materially across compatible weights or impact scenarios;
- general quality differs enough that the test no longer isolates personal
  preference; or
- the requested choice is actually authority, risk acceptance, privacy consent,
  or an exception decision.

## Representative Pilot Cohort Rubric

The claim “personalized optimization is stable” is always bounded to a user,
task scope, purpose, impact, candidate set, model/template revision, and profile
validity window. Collect only the profile version and evidence lineage needed
for that claim: explicit current choices, separately marked learned or
contextual inferences, eligible candidate ids, criterion vectors, opposing
characteristic pairs, preference weights and confidence, evidence-strength
class, ranking, selected candidate, correction/withdrawal/expiry events,
neutral-fallback result, delivery reference, and accepted-outcome reference.
Raw interaction history is neither necessary nor admissible to the tracked
study artifact.

Evaluate four distinct questions:

1. **equivalent-context consistency:** does an explicit choice remain stable
   on repeated equivalent comparisons;
2. **legitimate adaptivity:** does a ranking change only when declared task
   scope, purpose, impact, candidate, or current preference evidence changes;
3. **robustness:** how much controlled weight or evidence perturbation causes a
   rank reversal, and which candidates are necessary or possible winners; and
4. **outcome validity and control:** can the recommendation be joined to an
   accepted outcome, and do correction, withdrawal, expiry, and neutral
   fallback reconcile completely.

Hard-constraint bypass is a separate zero-tolerance rate. Safety, authority,
policy, privacy, and mandatory evidence never receive personal weights. For an
eligible opposing-characteristic tradeoff, a larger user weight increases the
evidence budget—task-matched repetitions, held-out consistency, freshness,
coverage, sensitivity analysis, or independent review—rather than converting
weak evidence into a stronger utility score. When explicit and inferred
preferences disagree, preserve both sources and let a current explicit
correction supersede the inference with lineage.

Do not collapse consistency, preference regret, outcome attribution, profile
freshness, user control, and hard-bypass into one score. A high preference fit
cannot compensate for a stale profile, missing outcome join, failed withdrawal,
or ineligible candidate. The user surface should show the preference source,
scope, weight, evidence strength, uncertainty, expiry, ranking-sensitive
tradeoff, and one-step neutral fallback.

### Single-user self-pilot interpretation

For one current engineering user, equivalent-context repetitions,
counterbalanced candidate order, predeclared holdout tasks and a fixed oracle
may support a descriptive within-person assessment of preference consistency,
rank/switch stability, regret, correction and profile freshness. The unit is
the named user's contextual comparison or accepted outcome, not a population.
More repetitions can narrow uncertainty for that unit but cannot establish
stability across users or convert self-observation into independent evidence.

The provider/gate domain stays unavailable when no runtime is selected. A
single-user preference result cannot proxy false allow/block, queue/lock,
latency or recovery. Publication also remains a distinct decision because an
`n=1` aggregate is normally attributable even after direct identifiers are
removed.

## Sources And Provenance

| Source ID                             | Authority        | Locator                                                                                                                                   | Revision or observation                                            | Supports                                                                                                               | Limitations                                                                                     |
| ------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `source:p-check`                      | primary-external | [P-Check, ACL 2026](https://aclanthology.org/2026.acl-long.2011/)                                                                         | peer-reviewed ACL 2026 long paper, observed 2026-08-19             | dynamic personalized checklist and preference-contrastive criterion saliency                                           | LLM reward modeling; does not define engineering eligibility or authority.                      |
| `source:personalized-rewardbench`     | primary-external | [Personalized RewardBench](https://arxiv.org/abs/2604.07343)                                                                              | arXiv v2, 2026-07-30; marked accepted to COLM 2026                 | general-quality-controlled personalized rubric pairs and downstream correlation                                        | Proceedings version and independent local reproduction were not observed.                       |
| `source:parl`                         | primary-external | [Preference-Aware Rubric Learning](https://arxiv.org/abs/2605.31545)                                                                      | arXiv v1 preprint, 2026-05-29                                      | representativeness, user consistency, discriminativeness, rubric induction/self-validation                             | Not peer-reviewed at observation; text-generation domain.                                       |
| `source:compass`                      | primary-external | [COMPASS](https://arxiv.org/abs/2510.07043)                                                                                               | arXiv v2 preprint, 2026-04-16                                      | hard-constraint feasibility separated from user-utility optimality                                                     | Travel benchmark and preprint; local engineering mapping is an inference.                       |
| `source:hard-rules-soft-preferences`  | primary-external | [Hard Rules, Soft Preferences](https://arxiv.org/abs/2607.15562)                                                                          | arXiv v1 preprint, 2026-07-17                                      | staged hard rules, preference learning, constrained optimization                                                       | Single application/domain; no peer review observed.                                             |
| `source:electre-overview`             | primary-external | [An Overview of ELECTRE Methods and their Recent Extensions](https://doi.org/10.1002/mcda.1482)                                           | peer-reviewed Journal of Multi-Criteria Decision Analysis 20, 2013 | outranking, thresholds, imperfect knowledge, absence of systematic compensation                                        | Does not select a local ELECTRE variant or threshold.                                           |
| `source:robust-ordinal-regression`    | primary-external | [Robust ordinal regression in preference learning and ranking](https://doi.org/10.1007/s10994-013-5365-4)                                 | peer-reviewed Machine Learning 93, 2013                            | compatible preference models, inconsistency, robust necessary/possible relations                                       | Method assumptions and computational costs require local evaluation.                            |
| `source:mcda-good-practice`           | primary-external | [ISPOR MCDA Emerging Good Practices Report 1](https://doi.org/10.1016/j.jval.2015.12.003)                                                 | peer-reviewed Value in Health 19, 2016 task-force report           | separate problem, criteria, performance, scoring, weighting, aggregation, uncertainty, interpretation; swing weighting | Health-decision context; local values and authority are not transferable.                       |
| `source:bayesian-preference`          | primary-external | [Preference Learning with Gaussian Processes](https://doi.org/10.1145/1102351.1102369)                                                    | peer-reviewed ICML 2005 paper                                      | Bayesian modeling of pairwise preference and uncertainty                                                               | A probabilistic model does not make implicit data unambiguous.                                  |
| `source:bpr`                          | primary-external | [Bayesian Personalized Ranking from Implicit Feedback](https://auai.org/uai2009/papers/UAI2009_0139_48141db02b9f0b02bc7158819ebfa2c7.pdf) | peer-reviewed UAI 2009 paper                                       | learning user-specific ranking from implicit interaction                                                               | Recommender-domain ranking; non-events, exposure, and causality remain ambiguous.               |
| `source:aitchison-compositional-data` | primary-external | [The Statistical Analysis of Compositional Data](https://doi.org/10.1111/j.2517-6161.1982.tb01195.x)                                      | peer-reviewed JRSS Series B 44(2), 1982                            | proportions of a whole as simplex data and transformed-normal models                                                   | Does not choose engineering criteria, priors, or a local elicitation design.                    |
| `source:bradley-terry`                | primary-external | [Rank Analysis of Incomplete Block Designs: I. The Method of Paired Comparisons](https://doi.org/10.1093/biomet/39.3-4.324)               | peer-reviewed Biometrika 39(3–4), 1952                             | latent relative merit estimated from paired comparisons                                                                | Binary comparison assumptions, connectedness, ties, and context need local review.              |
| `source:smaa`                         | primary-external | [SMAA—Stochastic Multiobjective Acceptability Analysis](<https://doi.org/10.1016/S0377-2217(97)00163-X>)                                  | peer-reviewed EJOR 106(1), 1998                                    | exploration of uncertain weight/performance spaces and alternative acceptability                                       | Acceptability remains conditional on chosen distributions and decision model.                   |
| `source:cent-n-of-1`                  | primary-external | [CENT 2015 explanation and elaboration](https://doi.org/10.1136/bmj.h1793)                                                                | peer-reviewed BMJ 350, 2015                                        | prospective multiple-crossover N-of-1 terminology, periods, randomization, carryover, and within-subject correlation   | Clinical reporting guidance; engineering adaptation and outcomes require review.                |
| `source:bayesian-n-of-1`              | primary-external | [Bayesian Models for N-of-1 Trials](https://pmc.ncbi.nlm.nih.gov/articles/PMC10817775/)                                                   | peer-reviewed statistical review, observed 2026-08-20              | Bayesian single/series models with trend, autocorrelation, and carryover                                               | Priors and repeated observations cannot supply missing participants or independence.            |
| `source:transportability-iosw`        | primary-external | [Transportability of Trial Results Using Inverse Odds of Sampling Weights](https://pmc.ncbi.nlm.nih.gov/articles/PMC5860052/)             | peer-reviewed American Journal of Epidemiology, 2017               | target-population definition and conditional assumptions for transportability                                          | No valid reweighting exists without target covariates, overlap, and assumptions.                |
| `source:nist:ai-rmf-core`             | primary-external | [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)                                                               | observed 2026-08-19; AI RMF 1.0 revision underway                  | context, impact, human oversight, feedback, appeal, evaluation and documentation                                       | Voluntary framework; does not define local preference weights.                                  |
| `source:nist:false-rate-bounds`       | primary-external | [NIST TN 2119: Estimating Instrument Performance with Confidence Intervals and Bounds](https://doi.org/10.6028/NIST.TN.2119)              | official NIST Technical Note 2119, 2020                            | detection/false-alarm rate point estimates, confidence intervals, and bounds                                           | Instrument-testing domain; local oracle, risk tolerance, and sequential design remain required. |
| `source:google-sre-canary`            | primary-external | [Google SRE Workbook: Canarying Releases](https://sre.google/workbook/canarying-releases/)                                                | official Google SRE Workbook chapter, observed 2026-08-20          | partial time-limited deployment, control comparison, absolute measures, monitoring, and rollback                       | Operational guidance rather than proof of this repository's provider behavior.                  |
| `source:local:engineering-rubric`     | owner-document   | [Engineering decision rubric contract](../../loop-architecture/package/engineering-decision-rubric-contract/README.md)                    | current repository baseline                                        | non-compensatory criterion and evidence boundary                                                                       | Decision support only; current checker rejects weights and totals.                              |
| `source:local:agent-configuration`    | owner-document   | [Agent configuration governance](../../loop-architecture/core/agent-configuration-governance.md)                                          | current repository baseline                                        | user selection can narrow but not widen authority                                                                      | Does not define preference learning or robust ranking.                                          |
| `source:local:optimization`           | owner-document   | [Multi-objective engineering optimization](multi-objective-engineering-optimization-and-tradeoffs.md)                                     | current draft                                                      | objective vectors, Pareto analysis, causal evidence, pilot profiles                                                    | This page specializes its personalization mechanism.                                            |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `author-side primary-source status and local-contract contradiction review; independent publication reviewer pending`
- Method: `publication-status check, peer-reviewed/preprint separation, statistical-method crosswalk, non-compensation, dependence, transportability, and authority counterexample review`
- Residual uncertainty: `local self-pilot observations, target population, accepted priors and estimator, preference elicitation UI, privacy acceptance, calibrated evidence thresholds, independent reviewer, provider cohort, and hard-runtime behavior remain future work`

## Transformation And Evaluation

P-Check/PARL dynamic rubrics, Personalized RewardBench evaluation,
COMPASS/Hard Rules constrained personalization, ELECTRE non-compensation,
robust ordinal regression, MCDA uncertainty practice, Bayesian pairwise
preference learning, implicit ranking, and NIST context/impact/feedback controls
were composed into one provider-neutral engineering decision-support model.
The composition intentionally strengthens the cited systems: personalized
criteria may only extend comparative evaluation after canonical feasibility,
and preference evidence never grants authority.

Evaluate the page with hard-failure/high-preference, strong-evidence/
low-importance, weak-evidence/high-estimated-importance, explicit/implicit
conflict, purpose drift, impact escalation, scale interaction, rank reversal,
equivalent alternatives, correction, withdrawal, and downstream-outcome
fixtures.

## Relationships

- `knowledge:architecture:multi-objective-engineering-optimization`
- `knowledge:architecture:engineering-decision-rubrics-reuse`
- `knowledge:operation:human-in-the-loop-decision-loop`
- `knowledge:governance:scope-aware-assurance-reviewer-competence`
- [Agent configuration governance](../../loop-architecture/core/agent-configuration-governance.md)
- [Engineering operating model](../../../docs/architecture/engineering-operating-model.md)

## Retrieval Cues

`personalized rubric`, `pilot preference`, `preference evidence`, `criterion
weight`, `weight confidence`, `dynamic checklist`, `P-Check`, `PARL`,
`Personalized RewardBench`, `constrained MCDA`, `ELECTRE`, `veto`,
`non-compensatory`, `robust ordinal regression`, `necessary preference`,
`possible preference`, `swing weighting`, `pairwise preference`, `rank
stability`, `scope purpose impact`, `opposing characteristics`, `correction`,
`withdrawal`.

Additional statistical cues: `simplex`, `compositional data`, `log ratio`,
`Bradley Terry`, `paired comparison`, `SMAA`, `rank acceptability`, `N-of-1`,
`repeated measures`, `autocorrelation`, `carryover`, `transportability`,
`inverse odds sampling weights`, `confidence bound`, `shadow`, `canary`.

## Unknowns And Conflicts

The strongest direct dynamic-rubric source is now peer-reviewed, but it remains
an LLM reward-modeling result. Other 2026 sources are preprints or accepted
prepublications, and none proves that learned personal criteria are safe as
engineering hard constraints. The repository has no accepted profile schema,
representative pilot cohort, elicitation calibration, privacy acceptance, or
selected robust MCDA implementation.

Additive utility is simple but assumes compatible scales and sufficient
independence. ELECTRE/ROR avoid some compensation and point-estimate problems
but add elicitation, explanation, and computation complexity. The method owner
must select by decision context; this page does not prescribe one algorithm for
all comparisons.

## Invalidation And Refresh

Refresh when the cited proceedings or preprints change; when the engineering
rubric, optimization, HITL, agent-configuration, privacy, or acceptance model
changes; when a pilot corrects or withdraws evidence; or when local evaluation
finds criterion leakage, rank instability, downstream mismatch, or harmful
profile lock-in.

## Non-Authority Boundary

This page cannot create a criterion, collect personal data, infer a profile,
choose weights, waive a hard rule, approve risk, accept a candidate, route an
effect, or activate personalized optimization.

## Change History

- 2026-08-19: Added publication-status-qualified research, the four-plane
  decision model, scope/purpose/impact binding, criterion admission,
  importance-confidence separation, preference evidence classes,
  opposing-characteristic records, robust ranking, correction, privacy, and
  evaluation requirements.
- 2026-08-20: Added the representative pilot collection vector, consistency,
  context adaptivity, rank sensitivity, regret, outcome attribution, profile
  freshness, hard-bypass, and user-control rubric with evidence-budget rules.
- 2026-08-20: Added the single-user self-pilot interpretation, within-person
  evidence-strength ceiling, provider exclusion and `n=1` publication boundary.
- 2026-08-20: Added simplex/compositional weight semantics, pairwise estimation,
  stochastic acceptability, prospective repeated-measures/N-of-1 controls,
  transportability limits, binary error bounds, and non-substitutable human,
  independent-review, provider, and hard-gate evidence-upgrade paths.
