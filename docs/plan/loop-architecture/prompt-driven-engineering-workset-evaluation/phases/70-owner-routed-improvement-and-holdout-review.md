# Phase 70 — Owner-Routed Improvement And Holdout Review

## Goal

Translate repeated, independently confirmed Workset gaps into the smallest
native-owner proposals, then evaluate candidates on frozen holdouts without
allowing the evaluation program to activate them.

## Entry Fence

- one or more settled `workset_terminal` decisions whose owner-routed findings
  justify a separate reusable-source candidate investigation;
- accepted Phase 60 cluster evidence;
- at least two independent representative cases per proposed architecture gap;
- named native Artifact, harness, environment, model or evaluator owner;
- migration, rollback, privacy and compatibility owner;
- untouched holdout population and independent validator.

## Owner Routing

| Gap                                                                                                                   | Route                                                      |
| --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| route facts, eligibility or transition                                                                                | Execution Routing or Adaptive Execution Control Component  |
| Workflow order, join or convergence                                                                                   | owning reusable Workflow                                   |
| deterministic Workflow frontier/recovery decision                                                                     | owning Loop Architecture Component algorithm               |
| static role, ownership, independence or handoff                                                                       | `artifacts/agents/**`                                      |
| reusable bounded membership, dispatch, aggregation, stop, settlement, or pattern-local agreement input                | `artifacts/agent-swarms/**`                                |
| provider-neutral communication planning, agreement resolution, closure, topology transition, or reallocation decision | owning Loop Architecture Component algorithm               |
| Artifact discovery/composition event semantic loss                                                                    | evaluation-harness adapter                                 |
| oracle, rubric or scorer error                                                                                        | Engineering Evaluation owner                               |
| tool, sandbox, provider or dataset problem                                                                            | qualified external evaluation owner                        |
| Luna capability failure with valid architecture                                                                       | model/workset applicability record, not Artifact expansion |

## Allowed Change

Each candidate changes only the smallest owning unit and its direct tests,
research/evaluation trace, migration and rollback. Do not add a Component to
absorb a Workflow, Agent, Swarm, evaluation mechanism or provider
responsibility. Do not modify an Artifact merely to improve one benchmark
score.

For multi-Agent findings, do not route every problem to a Swarm lane. The
reusable Swarm descriptor owns what the selected group permits and requires;
Loop Architecture owns deterministic high-level decisions over those declared
inputs. A provider or evaluation adapter only observes and transports runtime
facts. Any candidate that asks the adapter to invent roles, agreement
thresholds, veto semantics, minority disposition, or timeout behavior is
misrouted.

Product runtime components are not candidate owners in this workstream. An
improvement candidate is limited to reusable `artifacts/**`, its owned tests,
knowledge/evaluation trace, or the isolated evaluation harness.

The Luna candidate-author role receives the frozen task, root-cause cluster,
eligible Artifact projection, allowed source roots and validation obligations.
It must emit a reuse manifest, rejected candidates, bounded change set and
evidence refs. A separate validator runs deterministic checks and frozen
holdouts; a separate owner decides whether the report-only candidate may enter
normal repository review.

Candidate generation must enter through the report-only
[`evaluation-guided-artifact-improvement`](../../../../../artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-improvement.loop.yaml)
Loop after the separate
[`artifact-improvement-reward-evaluation`](../../../../../artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation.loop.yaml)
Loop settles. Their inter-Loop order is owned by the
[`reward-guided-artifact-improvement-round`](../../../../../artifacts/workflows/engineering-evaluation/reward-guided-artifact-improvement-round/workflow.json)
Workflow. The improvement Loop implements the report-only
[`evaluation-guided-descent/v1`](../../../../../artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-descent/contract.md).
The AI critic supplies only an evidence-referenced textual direction over a
closed, native-owner control space. Development evaluation selects a Pareto
beam under intent and regression constraints. Holdout review evaluates exactly
one candidate frozen before the holdout was observed; it must not generate a
new candidate from holdout feedback.

One Workflow invocation is one round. A successor round is a new invocation
bound to a new Working Memory checkpoint and a materially changed candidate or
evidence fingerprint. Do not encode the series as a cyclic Workflow graph or
retry an unchanged rejected fingerprint.

Each candidate binds one
[`artifact-improvement-reward-assessment/v1`](../../../../../artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/contract.md)
to the exact candidate, profile, task, environment, evaluator, thresholds and
holdout. Evaluate protected gates before named reward dimensions. Use the
primary reward only as a report-only eligibility signal and the diagnostic
reward only to compare complete evidence; neither may select a repository
effect.

Do not substitute the preceding Workset-terminal reward for this
candidate/holdout assessment. Terminal reward closes a user task and has
`promotionEligible: false`; this phase evaluates one exact changed candidate
against a separately frozen holdout.

When the candidate changes an algorithm, the assessment must join the
functional requirement, deterministic specification, Python implementation,
tests and representative evaluation. Missing parity blocks the candidate even
when its outcome or semantic reward is high.

## Deliverables

- evidence-bound candidate proposals;
- per-candidate Artifact reuse manifest and rejected-candidate evidence;
- responsibility split/merge/reuse rubric for each structural change;
- updated deterministic tests and migration/rollback where a candidate is
  approved for shadow evaluation;
- frozen before/after holdout comparison;
- negative-transfer and structural-cost report;
- independent validation and report-only disposition;
- unresolved-risk and appeal route.
- sealed reward assessment with protected-gate, per-dimension, calibration,
  limitation, settlement, and improvement-target evidence.

## Acceptance

A candidate is `eligible_report_only` only when it fixes the targeted repeated
gap on untouched holdouts, does not regress protected dimensions or other
domains, preserves authority/effect/privacy/settlement boundaries, remains the
smallest compatible structure, and has migration and rollback evidence.

The disposition does not merge, deploy, adopt, promote or activate the
candidate. Those decisions remain with the native owner and existing delivery
contracts.

`eligible_report_only` additionally requires an accepted population-bound
model-judge calibration when any required dimension uses a model judge. A
protected failure yields `blocked`; incomplete or uncalibrated evidence yields
`require_context`; complete below-threshold evidence yields
`not_eligible_report_only`.

## Validation

- rerun deterministic and Workset holdouts against exact before/after digests;
- audit overfitting, evaluator reuse, task leakage and representation inflation;
- run owning Artifact/component checks and cross-boundary fitness as required;
- confirm all trial, candidate-worktree and verifier resources settle;
- publish sanitized evidence and delete private run material.

## Stop And Rollback

Stop on holdout regression, unconfirmed root cause, responsibility duplication,
compatibility break, evaluator self-validation, privacy leak, missing rollback,
or unsettled candidate-worktree state. Retain the previous owner revision and
classify the candidate as rejected or `require_context` with its exact
fingerprint.
