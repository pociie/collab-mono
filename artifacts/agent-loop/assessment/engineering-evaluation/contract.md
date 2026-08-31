# Engineering Evaluation Contract

## Purpose

This package evaluates one revision-bound engineering work object or reusable
artifact with a shared kernel and subject-specific profile. It compiles goals
into questions and claims, selects a compatible evaluation method, enforces
evidence and claim ceilings, reduces protected criteria without scalar
compensation, and emits a report-only disposition.

The contract never evaluates individual productivity and never grants task
completion, acceptance, adoption, migration, promotion, retirement, removal,
authority, or effect. Those decisions remain with their named owners and
existing contracts.

## Architecture

| Surface                                                                                          | Responsibility                                                                                                                     |
| ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| [governance](engineering-evaluation-governance.md)                                               | common boundaries, functional requirements, method selection, rubric use, six-mode operation, and RSI                              |
| [research evidence](research-evidence.md)                                                        | primary sources, project inferences, limitations, and refresh triggers                                                             |
| [method catalog](vocabularies/evaluation-method-policy.json)                                     | claim types, evidence levels, media, controls, claim ceilings, and report-only dispositions                                        |
| [metric catalog](vocabularies/evaluation-metric-policy.json)                                     | reuse-specific metric semantics and imported RSI metric source                                                                     |
| [work profile](profiles/work-evaluation.profile.json)                                            | stage-activated work questions across design, development, operation, optimization, and maintenance                                |
| [reusable-artifact profile](profiles/reusable-artifact-evaluation.profile.json)                  | discovery, adoption, negative-transfer, outcome, and retained-benefit questions                                                    |
| [Loop Architecture realizability profile](profiles/loop-architecture-realizability.profile.json) | prompt traceability, engineering context, discovery, runtime handshake, settlement, and migration questions                        |
| [completion-feedback profile](profiles/work-completion-feedback.profile.json)                    | protected completion-context, provenance, route-fit, independent-review, and short-lived task-criterion questions                  |
| [external simulation evidence](../engineering-workset-simulation/contract.md)                    | consumes settled provider-classified workset observations without owning Harbor, task packaging, model invocation, or cleanup      |
| [Workset terminal reward](workset-terminal-reward/contract.md)                                   | joins settled simulation to final evaluation, Artifact lifecycle and dynamic-composition dimensions, protected gates, and findings |
| [Artifact improvement reward](reward-evaluation/contract.md)                                     | candidate- and holdout-bound promotion-grade evaluation after a separate Workset-terminal decision                                 |
| [schemas](schemas/)                                                                              | closed profile, plan, report, and calibration record shapes                                                                        |
| [examples](examples/)                                                                            | digest-bound `require_context` fixtures that do not manufacture outcome evidence                                                   |
| [checker](scripts/check_engineering_evaluation.cjs)                                              | schema, digest, exact coverage, method compatibility, evidence floor, role separation, arithmetic, and derived disposition checks  |
| [feedback checker](scripts/check_work_completion_feedback.cjs)                                   | exact completion binding, protected rubric union, privacy, route compatibility, expiry, role separation, and disposition checks    |
| [tests](scripts/test_engineering_evaluation.cjs)                                                 | positive and adversarial conformance cases                                                                                         |

The kernel uses profile/strategy and ports/adapters patterns:

```text
exact subject + objective
  -> active subject profile
  -> goal/question/claim compilation
  -> claim-type method selector
  -> evidence adapter
  -> exact and semantic criterion results
  -> non-compensatory reducer
  -> report-only disposition
  -> separate decision/acceptance/effect owner
  -> accepted outcome + evaluator calibration
```

## Evaluation Plan

Create a plan before observing candidate results. Bind:

- exact subject kind, ref, revision, and file digest;
- evaluation stage and profile digest;
- objective, consumer, environment, constraints, population, exclusions,
  workload, and baseline;
- one claim for each activated criterion;
- claim type, method, medium, oracle, evidence floor, controls, and limitations;
- evaluator revision, stop, invalidation, and rollback references; and
- distinct evaluation, independent-validation, decision, acceptance, and
  effect owners.

Each method declares required controls and a maximum claim ceiling. For
example, a model-assisted rubric requires closed criteria, hidden candidate
identity, position swap, a human holdout, and abstention. A synthetic replay
cannot be labelled runtime or causal evidence.

## Work Evaluation

The work profile applies to a request, task, phase, slice, change set,
delivery, or session. It activates criteria by stage rather than treating all
work as equally mature:

- `pre_execution`: objective/scope and authority/effect integrity;
- `post_realization`: required outputs, semantic correctness, validation,
  architecture quality scenarios, recovery, rework, and scope deviation;
- `post_acceptance`: exact accepted-outcome joins and maintenance evidence;
- `periodic`: escaped corrections, sustained outcomes, change amplification,
  and cost per accepted outcome.

Evaluation follows the work object and result. Raw action count, tokens,
commits, tool calls, or time cannot be used as a person, team, agent, model,
or provider ranking.

## Reusable-Artifact Evaluation

The reusable-artifact profile composes with discovery, interoperability,
observability, and artifact RSI; it does not replace them.

- `discovery`: stable responsibility, provenance, and contract visibility;
- `pre_adoption`: current-context applicability, semantic dependency closure,
  interoperability, migration, and rollback;
- `shadow`: representative same-case evidence and negative-transfer guard;
- `post_adoption`: independently accepted outcome and field evidence;
- `periodic`: retained benefit, corrections, drift, maintenance cost, and
  consumer diversity.

Negative transfer means a protected outcome regressed against a frozen
current or bespoke baseline under a comparable workload. A case without
complete subject, baseline, environment, evaluator, workload, and outcome
joins is unavailable, not a non-regression success.

## Prompt-Driven Loop Architecture Realizability

Loop Architecture realizability is a specialized reusable-artifact profile.
It evaluates native responsibility partition, prompt and objective
traceability, engineering-goal and environment binding, artifact discovery and
compatibility, the Composition-to-runtime preparation handshake, authority and
effect separation, representative prompt behavior, observability,
validation/settlement closure, structural cost, and migration compatibility.

Use
[`loop-architecture-realizability.profile.json`](profiles/loop-architecture-realizability.profile.json)
with its exact [plan](examples/loop-architecture-realizability.plan.example.json)
and [report](examples/loop-architecture-realizability.report.example.json).
The profile is report-only. Source conformance cannot satisfy a runtime claim,
and a failed goal-binding or runtime-handshake criterion cannot be compensated
by documentation or structural quality.

## Work-Completion Feedback

Use `work-completion-feedback-bundle/v1` only after the current objective has a
declared completion level. Freeze the exact subject and objective revisions,
outputs, validation, accepted outcomes, constraints, environment, consumers,
unresolved facts, selected remaining work, dormant successors, exclusions,
feedback window, and completion-context digest before interpreting feedback.

Every feedback item binds a sanitized source ref, source class, exact target
and revision, kind, materiality, fact status, evidence, counterevidence,
privacy, environment, consumers, limitations, and expiry. The common profile
defines the protected floor. A user- or task-specific criterion may narrow the
assessment or raise its evidence requirement only when it cites source
feedback and expires inside the same window.

The checker maps semantic assessments to `blocked`, `require_context`, or
`eligible_report_only` without a scalar total. It also checks that every
feedback item has exactly one compatible candidate route. All automatic scope
reopening, knowledge mutation, and effects are fixed to `false`; a route still
requires its existing owner, admission, revision, validation, and acceptance
contract.

## Workset Terminal Reward

Ordinary Workset execution uses
[`workset-terminal-reward-assessment/v1`](workset-terminal-reward/contract.md).
It runs once after settled simulation evidence has received its final
independent evaluation. The reducer preserves protected gates, active named
dimensions, diagnostic comparison, operational observations, and owner-routed
findings separately.

Artifact evaluation is not one `reuse` score. The terminal profile activates
discover, reuse, create, update, split, and merge dimensions from the frozen
task. It also evaluates reusable-plus-dynamic Artifact composition only when a
residual gap required it, and then requires high-level Component, operation,
outcome, validity, expiry, and fallback evidence. Inapplicable operations are
explicit and excluded rather than scored as failures or successes.

This result closes the current Workset and always prohibits promotion. A
finding can seed a separate candidate/holdout improvement invocation; it cannot
reopen the completed task.

## Rubric And Metric Rules

Rubrics are appropriate for contextual meaning, quality-attribute scenarios,
tradeoffs, and bounded semantic judgment. Deterministic checkers own exact
shape and identity; state machines own lifecycle; graph algorithms own
closure; tests own behavior; runtime designs own field claims.

Each reducer evaluates in this order:

```text
mandatory exact binding
  -> protected guardrails and evidence floors
  -> qualifying semantic criteria
  -> independent review
  -> accepted-outcome join when activated
  -> sustainability
  -> comparative efficiency
```

One mandatory failure is `blocked`. Missing, partial, conflicting, or
under-evidenced required information is `require_context`. Only the exact
active set can become `eligible_report_only`; this still grants no authority.
No total, weighted average, rank, majority, or activity proxy is allowed.
A Workset-terminal reducer may retain a weighted diagnostic only after the
protected boundary and may not treat it as a disposition or promotion signal.

## Evaluator Calibration And RSI

Calibrate a checker, rubric, model grader, adapter, workload, or evaluator on
an independently labeled and frozen population. The calibration record derives
false-allow, false-block, abstention, and chance-corrected agreement. A zero
denominator remains `null`. Owner thresholds are population-bound and do not
activate a changed evaluator.

Use temporal, subject-family, operation, relation-failure, correction,
adversarial, and drift holdouts. A candidate evaluator may not author its
labels, validate itself, decide its promotion, and apply the effect. Feed
accepted evaluator changes through the existing artifact improvement cycle
with migration, rollback, deprecation, and appeal evidence.

## Commands

Regenerate digest-bound profiles and examples after source changes:

```sh
node artifacts/agent-loop/assessment/engineering-evaluation/scripts/build_engineering_evaluation_examples.cjs --write
```

Check generated parity, all examples, and adversarial cases:

```sh
node artifacts/agent-loop/assessment/engineering-evaluation/scripts/build_engineering_evaluation_examples.cjs --check
node artifacts/agent-loop/assessment/engineering-evaluation/scripts/check_engineering_evaluation.cjs --check-all --pretty
node --test artifacts/agent-loop/assessment/engineering-evaluation/scripts/test_engineering_evaluation.cjs
node artifacts/agent-loop/assessment/engineering-evaluation/scripts/build_work_completion_feedback_example.cjs --check
node artifacts/agent-loop/assessment/engineering-evaluation/scripts/check_work_completion_feedback.cjs --check-all --pretty
node --test artifacts/agent-loop/assessment/engineering-evaluation/scripts/test_work_completion_feedback.cjs
```

A consumer may validate one bundle with `--profile`, `--plan`, and `--report`,
or one calibration record with `--calibration`.

## Current Boundary

The examples prove contract coherence, deterministic derivation, and negative
cases only. They deliberately preserve missing representative, independent,
runtime, accepted-outcome, and maintenance evidence as `require_context`.
Real adoption or promotion requires separately authorized shadow/canary work,
historical holdout labels, migration and rollback evidence, and exact accepted
outcomes.

The completion-feedback fixture additionally proves only structural binding,
non-compensatory reduction, route compatibility, expiry, privacy scanning, and
no-effect closure. It retains independent review and representative feedback
history as unavailable, so it does not validate classification accuracy,
consumer benefit, or a production feedback loop.
