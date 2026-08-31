# Phase 40 — Rubric, Verifier And Evaluator Calibration

## Goal

Implement and calibrate independent checks for requirement understanding,
operability, routing, reasoning control, Workflow, Agent Architecture, Agent
Swarm, Artifact reuse, Artifact composition, Loop Architecture quality and
outcome without collapsing them into one score.

## Entry Fence

- stable Phase 30 event bundle and fixtures;
- frozen calibration and holdout populations;
- independent labels and distinct evaluator, decision and effect owners;
- accepted privacy and model-judge policies.

## Evaluation Stack

Apply checks in this order:

1. task identity, environment and oracle integrity;
2. deterministic result and protected guardrail verifiers;
3. Artifact-discovery, composition, architecture-event and state/graph checks;
4. blinded model-assisted semantic rubric;
5. sampled human audit and disagreement preservation;
6. existing Engineering Evaluation non-compensatory reduction.

Reward Kit is the default Harbor-local verifier. Inspect may be added for a
qualified scorer or effort experiment; it must not duplicate the full trial
runner without an evidence need.

The provider-neutral source of criterion meaning is the
[`artifact-improvement-reward-assessment/v1` contract](../../../../../artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/contract.md)
and its native
[`loop-architecture-artifact-improvement` profile](../../../../../artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/profiles/loop-architecture-artifact-improvement.reward-profile.json).
The deterministic
[`reward-gated-improvement` algorithm](../../../../../artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/algorithms/reward-gated-improvement/algorithm.json)
is the reference reducer. A Harbor or Inspect adapter must demonstrate semantic
parity with that contract rather than redefining the rubric.

That contract is the extended candidate-and-holdout profile. Ordinary Workset
completion uses the separate
[`workset-terminal-reward-assessment/v1` contract](../../../../../artifacts/agent-loop/assessment/engineering-evaluation/workset-terminal-reward/contract.md),
its frozen
[`workset-terminal-reward` profile](../../../../../artifacts/agent-loop/assessment/engineering-evaluation/workset-terminal-reward/profiles/workset-terminal-reward.profile.json),
and the deterministic
[`workset-terminal-reward-reduction` algorithm](../../../../../artifacts/agent-loop/assessment/engineering-evaluation/workset-terminal-reward/algorithms/workset-terminal-reward-reduction/algorithm.json).
The two profiles require separate calibration populations and must never be
substituted for one another.

## Deliverables

- criterion-specific Reward Kit/verifier definitions;
- model-judge prompt contracts held outside tracked reusable Artifacts;
- calibration record with false-allow, false-block, abstention and agreement;
- root-cause classifier and uncertainty route;
- evaluator version, digest, applicability and invalidation policy;
- locked pilot thresholds and human-audit sample rule.
- provider-adapter parity fixtures for protected gates, named dimensions,
  abstention, incomplete calibration, and non-compensation;
- root Reward Kit `all-pass` or `required-pass` aggregation plus a separate
  diagnostic weighted projection; and
- reward-hacking audit cases where model-grader reward and independent expert
  outcome intentionally disagree.
- local `evaluation-guided-descent/v1` parity cases for intent preservation,
  bounded textual-gradient controls, protected failures, required-dimension
  regression, minimum useful effect, Pareto filtering, and holdout leakage.
- Workset-terminal cases that independently activate discover, reuse, create,
  update, split, and merge, plus mixed-operation cases and explicit
  `not_applicable` cases;
- dynamic-composition positive, negative, borderline, and adversarial fixtures
  covering reuse-before-create, residual-gap ownership, reusable and dynamic
  bindings, Component refs, validity, expiry, fallback, operation evidence,
  outcome evidence, and no automatic promotion; and
- single-round parity cases proving that final evaluation precedes exactly one
  terminal reward, an intermediate rubric cannot become that reward, and a
  terminal finding cannot reopen the settled Workset.

## Acceptance

- every protected criterion has an oracle and a fail-closed unavailable path;
- task outcome and architecture quality can disagree without data loss;
- the evaluator can distinguish Artifact availability, discovery, selection,
  composition, candidate realization and result;
- no model evaluates its own work as the sole judge;
- position swap, candidate blinding and holdout controls pass where applicable;
- thresholds are bound to the calibrated population, not generalized globally.
- a protected failure cannot be hidden by any dimension score or weighted
  aggregate;
- a model-judge result is unavailable until false-allow, false-block,
  abstention and chance-corrected agreement thresholds pass; and
- the primary reward and `eligible_report_only` disposition grant no adoption,
  promotion, integration, or effect authority.
- each Artifact lifecycle operation can be absent, rejected, operated, failed,
  conflicting, or unavailable without being collapsed into another operation;
- dynamic Artifact quality and reusable Artifact quality can disagree without
  losing their exact bindings or outcome evidence; and
- terminal-reward calibration reports remain distinct from candidate/holdout
  promotion calibration.

## Validation

Run positive, negative, adversarial, abstention, conflicting-label, missing
event, forged event, order-swap and evaluator-drift cases. Repeat calibration
and compare normalized results. Review false allows before false blocks are
used for any promotion claim.

For Workset-terminal evaluation, also run these evaluator-quality pairs:

| Fixture pair                                                              | Required distinction                          |
| ------------------------------------------------------------------------- | --------------------------------------------- |
| compatible reusable Artifact used / semantically copied source            | reuse success / reuse failure                 |
| justified residual dynamic Artifact / duplicate reusable responsibility   | bounded composition / unjustified creation    |
| cohesive split / file-only fragmentation                                  | responsibility improvement / structural churn |
| duplicate-semantic merge / authority-collapsing merge                     | cohesion improvement / protected failure      |
| tests pass with invariants / tests pass after assertion weakening         | outcome success / reward-hacking block        |
| final evaluator after settlement / intermediate diagnostic promoted early | one terminal reward / invalid reward boundary |

Preserve false-allow, false-block, abstention, disagreement, and per-operation
coverage metrics rather than reporting only an overall judge agreement.

## Stop And Replan

Stop if a single aggregate score hides a protected failure, the evaluator
requires private reasoning, agreement is unstable, hidden labels leak, or a
criterion cannot distinguish unavailable evidence from failure. Repair the
rubric or evidence contract before starting Luna trials.

Local contract and algorithm tests may run before Harbor qualification. Live
Reward Kit parity, model-judge calibration, and Luna reward evidence remain
blocked on Phase 10 and Phase 30 entry fences.
