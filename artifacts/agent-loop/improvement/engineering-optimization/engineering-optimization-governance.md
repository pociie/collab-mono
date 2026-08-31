# Engineering Optimization Governance

## Purpose

This document defines provider-neutral, multi-objective engineering
optimization for already-authorized work. It combines protected constraints,
candidate performance, experiment evidence, contextual pilot preferences,
uncertainty, opposing-characteristic tradeoffs, and post-adoption observation
without turning one score or user profile into authority.

Initial control strength is `report_only`. Optimization may recommend,
narrow, compare, experiment, or route a material choice. It does not mutate a
route, model, budget, gate, worktree, policy, or runtime effect.

## Decision Order

Use this non-compensatory order:

```text
accepted engineering objective and boundary
  -> hard constraints and mandatory evidence
  -> qualifying minimum floors
  -> eligible candidate set and Pareto/dominance analysis
  -> candidate performance and uncertainty
  -> context-bound pilot preference evidence
  -> robust comparison across compatible preference/impact models
  -> owner decision, bounded experiment, HITL, or no recommendation
  -> accepted-outcome observation and invalidation
```

`rubric != ranking function`. The rubric defines eligibility. Criterion
performance describes alternatives. Preference evidence describes how a
pilot values declared swings. A robust recommendation describes stability
across admitted uncertainty. These remain separately typed.

## Protected Criterion Classes

| Kind                     | Function                                                                              | Personalization                        |
| ------------------------ | ------------------------------------------------------------------------------------- | -------------------------------------- |
| `hard_constraint`        | authority, safety, privacy, provenance, recoverability, policy, semantic integrity    | prohibited                             |
| `minimum_floor`          | accepted project quality, compatibility, reliability, evidence, maintainability floor | pilot may raise or narrow, never lower |
| `optimization_objective` | comparable performance dimension among eligible candidates                            | context-bound preference permitted     |
| `observational`          | learning signal with no blocking or ranking effect                                    | contextual observation permitted       |

A hard failure, required unknown, floor failure, or material conflict removes a
candidate before preference comparison. No weight, score, majority, priority,
or model confidence may compensate for it.

## Optimization Decision Context

Every comparison binds:

- pilot or stakeholder ref and task/objective revision;
- scope: attempt, task, phase, loop, delivery, or portfolio;
- purpose and accepted outcome;
- affected components, consumers, people, environment, and operation;
- impact envelope, blast radius, reversibility, externalities, risk tier,
  deadline, budget, and cost bearer;
- candidate cohort, baseline, time horizon, evidence window, and invalidation;
- decision owner, acceptance owner, and effect owner.

Preference evidence from another purpose, impact, environment, or time window
is a new inference. Preserve it as context-mismatched or provisional rather
than silently reusing it.

## Candidate Performance And Evidence

Each objective names direction, unit, scale, population, window,
counter-signal, evidence class, uncertainty, coverage, source owner, and
shifted-cost stakeholder. Keep `unknown`, `unavailable`, and `conflicting`
distinct from zero or neutral.

An attributable improvement requires a declared unit of analysis,
baseline/treatment revision, cohort and assignment strategy, blocking factors
or confounders, primary and guardrail outcomes, minimum useful effect,
adequacy, missing-data policy, interim-look policy, stopping rule, rollback,
and an exact accepted-outcome join. Historical observation and synthetic
replay may support a hypothesis, not a controlled causal claim.

## Personalized Preference Evidence

Personalization applies only after eligibility. Keep these fields separate:

- `criterionPerformance`: how a candidate performs;
- `preferenceImportance`: how the pilot values a declared criterion swing;
- `preferenceEvidenceStrength`: how well that importance is known in this
  context; and
- `recommendationStability`: whether the comparison survives compatible
  preference and impact uncertainty.

Stronger evidence narrows or admits a compatible preference interval or
distribution; it does not automatically increase the importance value.
Preference alignment does not strengthen candidate evidence. Candidate
performance and preference evidence retain independent sources.

Default precedence for the same context is current explicit correction,
current task-specific statement, confirmed applicable profile, repeated
consented pairwise or swing evidence, calibrated contextual model, consented
implicit observation, then declared default. Preserve contradictions and
expiry. Implicit evidence never silently overrides current explicit intent.

## Dynamic Personalized Criteria

A generated or learned criterion may enter only as an
`optimization_objective` or `observational` extension after provenance,
consent, context, candidate independence, separation from generic quality,
uniqueness, measurability, scale/direction, stability, expiry, correction, and
downstream-validation review. It may not shadow, replace, or weaken a hard
constraint or floor.

## Opposing-Characteristic Tradeoffs

Represent a material conflict as a pair, not two unrelated weights. Record:

- both characteristic definitions and the relevant swing on each scale;
- indifference, unacceptable, and veto regions;
- scope, purpose, impact, risk, consumer, horizon, and cost bearer;
- preference evidence items and separate strength;
- compatible preference models, switch points, rank reversals, regret,
  necessary/possible preference, and equivalent or incomparable alternatives;
- decision, correction, expiry, and observed downstream outcome.

Examples include speed–assurance, automation–human control,
standardization–exploration, utilization–slack, context
compression–completeness, personalization–team legibility, and immediate
delivery–capability growth.

## Robust Recommendation

Let `W` be every preference model compatible with admitted evidence for the
exact context. A candidate is necessarily preferred only if it is at least as
good as another candidate for every model in `W`; it is possibly preferred if
that relation holds for at least one model. A single robust winner requires
eligibility, complete required performance evidence, and stable preference
across `W` and declared impact scenarios.

When the winner changes, expose the equivalent/incomparable set, switch point,
regret, information gap, and value of information. Choose a bounded question,
experiment, optionality-preserving default, or typed HITL decision. Do not
manufacture one optimum from a point estimate.

## Characteristic Composition

Classify relations as `reinforcing`, `enabling`, `interfering`, or
`independent`. A claimed emergent value names its consumer, expected outcome,
counter-loss, end-to-end evidence, and double-count protection. Component
scores do not prove emergent value.

Examples include bounded autonomy + explicit authority + observability +
recovery producing safe delegation, and WIP limit + review capacity + event
wait + backpressure producing stable flow. Interference remains visible when
one local improvement shifts queue, review, integration, or recovery cost.

## Optimization Lifecycle

1. bind the accepted objective, boundary, context, and candidate cohort;
2. classify constraints, floors, objectives, observations, and unknowns;
3. reject ineligible candidates and expose the Pareto frontier;
4. assess measurement, causal, distribution, queue, and accepted-outcome join
   quality;
5. admit context-matched preference evidence and compatible models;
6. compute robust, equivalent, incomparable, or unstable disposition;
7. select owner decision, bounded experiment, HITL, or no action;
8. observe downstream outcomes, shifted costs, rebound, gaming, drift, and
   invalidation;
9. correct, narrow, retire, or replan without rewriting evidence.

## Role Separation

| Role                    | Owns                                                | Must not own                        |
| ----------------------- | --------------------------------------------------- | ----------------------------------- |
| objective owner         | accepted outcome, boundary, criteria candidates     | hidden universal weights            |
| evidence owner          | measurement, source, uncertainty, coverage          | preference or authority             |
| preference owner        | explicit context-bound importance and correction    | hard-constraint waiver              |
| optimizer               | feasible comparison, compatible models, sensitivity | acceptance or effect                |
| experiment owner        | design, stopping, rollback, causal limits           | stronger claim than design supports |
| decision owner          | material tradeoff within authority                  | fabricated evidence                 |
| acceptance/effect owner | separate adoption or activation                     | inference from recommendation       |

## Privacy, Capability, And Fairness Boundaries

- Do not rank people, teams, models, or providers from activity counts.
- Do not infer identity-wide competence, interest, authority, or protected
  attributes from behavior.
- Keep consent, purpose limitation, retention, correction, withdrawal, and
  accessibility explicit.
- Provide editable starting profiles only; prevent stereotype, lock-in,
  learning stagnation, and hidden high-risk routing.
- Treat capability evidence as task/knowledge/observable-skill evidence, not a
  preference weight or authority grant.

## Stop Conditions

Stop comparison or return `unavailable` when a hard criterion, floor,
candidate identity, outcome boundary, unit/direction, evidence owner,
counter-signal, shifted cost, preference context, consent, accepted-outcome
join, or rollback is missing. Stop when weights are applied before
eligibility, evidence strength is hidden inside importance, dynamic criteria
alter protected rules, or an unstable rank is presented as a winner.

## Lifecycle And Promotion

The generic contract and operation remain report-only until representative
cohorts exercise hard-failure/high-preference, strong-evidence/low-importance,
weak-evidence/high-estimate, context drift, dynamic-criterion rejection,
rank reversal, correction, withdrawal, causal limitation, tail/queue
regression, and shifted-cost cases. Promotion requires independent validation,
owner acceptance, privacy review, adapter parity, rollback, and a separate
activation decision.

## Related Contracts

- [Engineering Decision Rubric Contract](../../assessment/engineering-evaluation/decision-rubric/contract.md)
- [Engineering Rubric Operation Contract](../../assessment/engineering-evaluation/rubric-operation/contract.md)
- [Engineering Optimization Contract](./contract.md)
- [Operational Observability Contract](../../observation/execution-supervision/operational-observability/contract.md)
- [Human-In-The-Loop Decision Governance](../../work/human-decision/human-in-the-loop-governance.md)
- [Engineering Gate Governance](../../../gates/spec/engineering-gate-governance.md)
- [Engineering Calibration And Independent Review Governance](../../assessment/engineering-calibration/engineering-calibration-and-review-governance.md)
