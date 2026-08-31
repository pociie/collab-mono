# Engineering Rubric Operation Governance

## Purpose

This document defines when, where, and how an engineering rubric participates
in a loop. A rubric is a revision-bound decision-support interface: it names
criteria, applicability, evidence, anchors, aggregation, uncertainty, and
limitations. It is not a universal score, exact algorithm, lifecycle engine,
policy authority, acceptance decision, or effect actuator.

Initial control strength is `report_only`. The common interface is universal;
criterion activation, thresholds, evidence, preferences, and decisions remain
bounded to their project, domain, component, team, user, task, and time context.

## Functional Requirement And Mechanism Boundary

Use the smallest mechanism that preserves the requirement's semantics.

| Requirement shape                                        | Owning mechanism                                   | Rubric role                                        |
| -------------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------- |
| exact invariant, closed inputs, one deterministic result | deterministic rule                                 | optional explanation only                          |
| lifecycle, concurrency, retry, or recovery transition    | deterministic state machine                        | evaluate entry/exit evidence, not drive state      |
| bounded objective with an exact computable optimum       | exact algorithm                                    | admissibility and guard criteria only              |
| repeatable large search without a feasible exact optimum | deterministic heuristic in shadow first            | eligibility, error, and rollback rubric            |
| semantic judgment or several material quality dimensions | engineering rubric                                 | primary evidence-classification interface          |
| context-bound tradeoff or personal preference            | rubric, then robust compatible-preference analysis | preference only after protected eligibility        |
| unresolved material authority, values, or residual risk  | human decision support                             | prepare evidence; the named human retains decision |
| unbounded model judgment                                 | model-assisted shadow evaluation                   | never direct authority or acceptance               |

The control mechanism and selection mechanism are independent. For example, a
state machine may control a review lifecycle while a rubric classifies evidence
and an exact graph algorithm selects a dependency-closed candidate set.

## Rubric Applicability Algorithm

Apply this deterministic precedence before constructing a rubric packet:

1. Bind the exact requirement, objective, subject revision, effect, owner,
   materiality, uncertainty, repetition, and evidence boundary.
2. Select `deterministic_state_machine` for lifecycle control when state,
   concurrency, retry, recovery, or settlement is material.
3. Set `rubric_required` when semantic judgment, multiple material quality
   dimensions, preference sensitivity, or high/critical materiality combined
   with non-low uncertainty is present.
4. If a closed invariant exists and step 3 is false, select
   `deterministic_rule`.
5. Else if an exact algorithm and measurable objective exist and step 3 is
   false, select `exact_algorithm`.
6. Else if preference sensitivity is present, select
   `rubric_with_robust_preference`.
7. Else if step 3 is true, select `rubric`.
8. Else if repetition, cross-context reuse, or independent review makes the
   decision worth structuring, select `rubric_supporting`; otherwise retain a
   checklist.
9. Preserve `require_context` for missing owner, authority, protected
   criterion, evidence, or applicability facts. A score cannot fill the gap.

This algorithm decides the evidence interface, not the decision outcome.

## Trigger And Timing Model

| Trigger                    | Rubric responsibility                                                | Must remain separate            |
| -------------------------- | -------------------------------------------------------------------- | ------------------------------- |
| `requirement_intake`       | determine applicability, qualities, owners, and evidence demand      | routing and plan selection      |
| `candidate_admission`      | apply mandatory and qualifying criteria                              | effect authority                |
| `alternative_comparison`   | compare only the eligible set                                        | hidden universal weights        |
| `pre_effect_review`        | revalidate exact candidate, policy, evidence, and expiry             | gate authority and activation   |
| `post_outcome_observation` | join the decision to accepted outcome, correction, and harm          | acceptance and causal overclaim |
| `periodic_review`          | inspect drift, stale profiles, maintenance cost, and false decisions | automatic promotion             |
| `drift_reassessment`       | invalidate affected bindings and rebuild the profile                 | rewriting prior evidence        |

Use a rubric at the last responsible point where the necessary evidence is
available and before the controlled decision boundary. Reassess on objective,
subject, candidate, rubric, profile, source, policy, user correction,
environment, or accepted-outcome change.

## Profile Composition Algorithm

Resolve profiles in this fixed order:

```text
universal -> project -> domain -> component -> team -> user -> task
```

The resolver uses these non-compensatory rules:

1. bind every layer by ref, revision, and digest;
2. take the union of all applicable mandatory and qualifying criteria;
3. reject the composition when one criterion ID has conflicting definition,
   kind, tier, or owner semantics;
4. permit lower layers to narrow scope, add a uniquely named scoped criterion,
   or raise an evidence floor; never delete or weaken an inherited floor;
5. keep comparative and observational criteria separate from eligibility;
6. prohibit user-profile layers from introducing authority, safety, privacy,
   semantic-integrity, evidence-truth, acceptance, or effect criteria;
7. preserve unavailable and conflicting layers as `require_context` rather
   than silently skipping them; and
8. freeze the resolved criterion set and digest before assessment.

Task-specific policy may add a stricter mandatory criterion. Personalization
may alter presentation, workflow preference, an optimization objective, or the
requested evidence budget, but cannot lower the safe set.

## Personalized System Boundary

Personalization is purpose-, subject-, environment-, and expiry-bound. Admit
only explicit correction, current task statement, confirmed profile,
consented repeated preference evidence, calibrated contextual evidence, or
consented shadow observation in that order.

Allowed uses are interaction presentation, workflow preference, optimization
preference among eligible candidates, and a stronger evidence budget.
Prohibited uses are authority, safety/privacy waiver, factual evidence strength,
reviewer competence, acceptance, effect permission, hidden risk routing, and
identity-wide inference. Every entry must be correctable, withdrawable,
expiring, and content-minimized. Raw prompts, transcripts, identities,
credentials, and runtime handles stay outside tracked artifacts.

Point weights are never personal truth. When preference evidence admits more
than one compatible model, expose necessary, possible, equivalent,
incomparable, switch-point, or no-recommendation outcomes. Use the existing
Engineering Optimization Contract for that comparison.

## Task-scoped Temporary Metric Profile

Create a `task-context-rubric-metric-profile/v1` only when the active rubric
needs information that is material to the current task but should not become a
project metric or persistent user profile. Derive it in this order:

```text
stable EOM goal
  -> bounded decision question
  -> source-bound temporary metric
  -> six-perspective eligibility projection
  -> eligible comparison mechanism
  -> report-only relation
  -> correction/outcome join
  -> invalidation or discard
```

Every metric binds goal IDs, question, role, explicit source signals,
population, window, scale, direction, threshold owner or `null`, missing-data
behavior, permitted uses, privacy class, expiry, and invalidation. A tracked
profile stores refs and bounded observations, not prompt text, transcripts,
identity, private reasoning, credentials, runtime handles, or high-cardinality
labels.

Project the task across design, development, operations, maintenance,
optimization, and security. These are typed views, not equal weights. Resolve
the union of mandatory and qualifying goals first. A failure is ineligible; a
material unknown is `require_context`; only the eligible set reaches comparison
or personalization. An optimization benefit cannot compensate for an
authority, correctness, privacy, integrity, recovery, or compatibility floor.

Personalization metrics describe a current requested condition such as
presentation depth, workflow preference, evidence budget, or eligible-option
tradeoff. They must derive from a current task statement, explicit correction,
or confirmed task preference, expire no later than the task profile, and never
target a protected goal. Do not infer a stable user trait from interaction
speed, tool use, acceptance, silence, or one behavior.

Select the comparison mechanism from decision shape:

| Shape                                                          | Mechanism                 | Control strength                   |
| -------------------------------------------------------------- | ------------------------- | ---------------------------------- |
| closed invariant or one admissible candidate                   | deterministic rule        | existing owner decides effect      |
| several eligible candidates without preference evidence        | Pareto frontier           | report-only                        |
| explicit pairwise or ordinal preference                        | robust ordinal regression | report-only relations              |
| interval/distributional preference uncertainty                 | SMAA-style analysis       | shadow only                        |
| decision-changing information may justify collection cost      | value of information      | report-only next-question priority |
| repeated consented interaction with logged action propensities | contextual bandit         | shadow and offline replay only     |

The common implementation checks profile shape and mechanism selection. It does
not implement or claim validation of ROR, SMAA, VoI, or contextual-bandit
solvers. Use the
[Task-scoped Rubric Metrics And Personalization](../../../../knowledge/architecture/task-scoped-rubric-metrics-and-personalization.md)
knowledge page and the task-context files in the
[Engineering Rubric Operation Contract](./contract.md).

## Operation State Machine

```text
draft -> profile_resolved -> evidence_ready -> evaluated -> observed
  -> calibration_due -> deprecated -> retired

any non-retired state -> invalidated
invalidated -> draft | deprecated
```

Each transition binds a trigger, previous record, exact subject and rubric
digests, owner, invalidation conditions, and review time. `evaluated` does not
mean accepted. `observed` requires an exact accepted-outcome join or an explicit
partial/unavailable join limitation. Deprecation and retirement do not remove
source or migrate consumers; those effects retain separate owners.

## Operating Observations

Keep facts, traces, bounded metrics, rubric signals, decisions, and outcomes
separate. Minimum bounded measures are:

- applicability and required-criterion coverage;
- mandatory unknown/conflict and abstention counts;
- accepted-outcome join coverage;
- false allow and false block counts on an independently labeled population;
- user correction/withdrawal and profile drift;
- evaluator disagreement with correlation stated;
- decision latency and evaluation cost;
- stale-profile and maintenance burden; and
- outcome regression, shifted cost, or inaccessible interaction.

Unknown is not zero. Activity volume is not value. High-cardinality subject,
assessment, source, and user refs remain trace evidence, not metric labels.
Thresholds, windows, populations, denominators, and response policies belong to
the metric owner and are not universal defaults.

## Meta-Rubric

Evaluate each reusable rubric against these dimensions before promotion or
continued use:

| Dimension                        | Question                                                                                           |
| -------------------------------- | -------------------------------------------------------------------------------------------------- |
| purpose fit                      | Does the rubric answer the declared decision without taking another owner's responsibility?        |
| construct coverage               | Are material qualities, affected people, environments, failure modes, and counterevidence covered? |
| non-compensatory integrity       | Can no aggregate hide a protected failure or unknown?                                              |
| evidence traceability            | Does every favorable anchor resolve to current applicable evidence?                                |
| anchor clarity                   | Can independent assessors distinguish anchors and non-applicability?                               |
| actionability                    | Does every blocking or uncertain result name an owner and next evidence action?                    |
| personalization safety           | Can customization only raise/narrow safe options and remain correctable?                           |
| fairness, accessibility, privacy | Are affected groups, access routes, purpose limitation, and minimization represented?              |
| reliability and disagreement     | Are repeatability, assessor correlation, dissent, and confidence visible?                          |
| outcome validity                 | Are false allow/block and accepted outcomes joined without causal overclaim?                       |
| operational efficiency           | Is decision value worth latency, token/tool, review, and coordination cost?                        |
| maintainability and drift        | Are owner, version, invalidation, correction, deprecation, and retirement explicit?                |

A meta-rubric is subject to the same evidence, independence, privacy, and
non-authority rules as the rubric it reviews. It must not self-promote.

## Role And Authority Separation

| Role                  | Owns                                                     | Must not own                          |
| --------------------- | -------------------------------------------------------- | ------------------------------------- |
| applicability owner   | requirement-to-mechanism classification                  | outcome or authority                  |
| rubric owner          | criteria, anchors, applicability, aggregation, lifecycle | factual evidence or acceptance        |
| profile owner         | one bounded layer and its provenance                     | weakening inherited constraints       |
| evidence owner        | source, freshness, uncertainty, coverage                 | preference or authority               |
| assessor              | criterion application and limitations                    | candidate mutation or self-acceptance |
| preference owner      | explicit context-bound preference and correction         | protected-floor waiver                |
| metric owner          | population, denominator, window, threshold, response     | inferred acceptance                   |
| calibration owner     | false decisions, drift, disagreement, revision proposal  | direct promotion                      |
| decision/effect owner | separately authorized choice or effect                   | evidence fabrication                  |

## Promotion And Stop Conditions

Remain report-only until representative normal, edge, negative, adversarial,
missing, conflicting, correction, withdrawal, drift, inaccessible, false
allow/block, and outcome-join cases are evaluated. Promotion additionally
requires independent review, privacy review, known limitations, owner
acceptance, provider parity where applicable, migration, observability, and
rollback.

Stop when applicability, protected criteria, source identity, profile conflict,
owner, privacy, correction, outcome join, metric population, or rollback is
missing. Stop when a user preference lowers a floor, a score precedes
eligibility, a state transition is inferred, an activity metric is presented as
value, or one rubric assesses and promotes itself.

## Sources And Related Contracts

The lifecycle and evidence-feedback model is grounded in the NIST AI RMF
Govern–Map–Measure–Manage functions and their continuous review, independent
assessment, feedback, monitoring, and decommissioning guidance. ISO/IEC
25010:2023 supplies a nine-characteristic quality reference model, not local
thresholds. NIST SP 800-55 Volume 1 supports explicit measure selection and
measurement programs. Robust Ordinal Regression supplies the necessary versus
possible preference distinction used for uncertain personal tradeoffs.

- [NIST AI RMF Core](https://airc.nist.gov/airmf-resources/airmf/5-sec-core/)
- [ISO/IEC 25010:2023](https://www.iso.org/standard/78176.html)
- [NIST SP 800-55 Volume 1](https://csrc.nist.gov/pubs/sp/800/55/v1/final)
- [Robust ordinal regression in preference learning and ranking](https://link.springer.com/article/10.1007/s10994-013-5365-4)
- [Engineering Decision Rubric Contract](../decision-rubric/contract.md)
- [Algorithm Mechanism Assessment Contract](../algorithm-mechanism-assessment/contract.md)
- [Engineering Optimization Governance](../../../improvement/engineering-optimization/engineering-optimization-governance.md)
- [Engineering Calibration And Independent Review Governance](../../engineering-calibration/engineering-calibration-and-review-governance.md)
- [Engineering Gate Governance](../../../../gates/spec/engineering-gate-governance.md)
