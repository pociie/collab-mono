# Evaluation-Guided Artifact Optimization

## Knowledge Identity

- Knowledge ID: `knowledge:source:evaluation-guided-artifact-optimization`
- Knowledge type: `source-analysis`
- Status: `current`
- Scope: `criterion-specific textual feedback, constrained candidate search, user-intent preservation, minimum useful improvement, and holdout validation for reusable Artifacts`
- Owners: `engineering-evaluation and engineering-optimization knowledge owners`
- Tags: `evaluation, textual-gradient, ProTeGi, TextGrad, Pareto, holdout, minimum-useful-effect, Artifact-improvement`
- Last reviewed: `2026-08-27`
- Review cadence: `90 days or on optimizer, evaluator, Workset, prompt-optimization provider, or reward-policy change`
- Content revision: `evaluation-guided-artifact-optimization/v1`
- Reuse role: `algorithm-mechanism and evaluation-design evidence`

## Summary

Use textual feedback as an evidence-referenced direction for generating
discrete improvement candidates. Do not claim that prompt text, routing rules,
Workflow graphs, or repository structures have a differentiable loss surface.
Do not transfer convergence results from smooth numerical multi-objective
optimization to this setting.

The safe local composition is:

```text
minimized user-intent criteria
  -> protected eligibility and unresolved-intent boundary
  -> criterion-specific development failures
  -> model- or human-authored textual direction reference
  -> bounded proposal-only controls
  -> candidate beam
  -> deterministic paired evaluation
  -> required-dimension regression guards
  -> Pareto filtering and minimum useful effect
  -> one frozen-candidate independent holdout
  -> report-only native-owner proposal
```

The AI may propose where and how to change an eligible control. It does not
own the requirement, evaluator, acceptance decision, repository effect, or
promotion.

## Scope And Applicability

Apply this source analysis to proposal-only improvement of reusable Artifact,
Loop Architecture, Workflow, Agent, Agent Swarm, routing, reasoning-effort,
and evaluator controls. It covers development-set candidate generation,
deterministic paired comparison, protected intent criteria, Pareto filtering,
and a separately frozen holdout review. It does not cover live model-runtime
qualification, evaluator calibration, source mutation, acceptance, promotion,
or effect execution.

## Source Findings

### ProTeGi

ProTeGi forms natural-language critiques from minibatch errors, edits prompts
in the opposite semantic direction, and uses beam search plus bandit selection
to control candidate cost. This supports a candidate-generation pattern for
discrete instructions. Its reported benchmark gains are source-specific and
do not establish local Artifact improvement or general convergence.

Local adoption:

- retain the critique only by private reference and digest;
- bind each critique to failed task and criterion evidence;
- allow it to propose only declared controls;
- evaluate every candidate independently rather than trusting the critique;
- do not import its scalar task objective as a local architecture rubric.

### TextGrad

TextGrad applies textual feedback through a computation graph to prompts,
code, and other compound-system variables. Its paper explicitly describes
gradient terminology as a metaphor for feedback across functions that need not
be differentiable. This makes it a useful conceptual model for propagating a
downstream Workset failure to the native Loop Architecture, Workflow, Agent,
Swarm, or Artifact control that can address it.

Local adoption:

- use typed owner and dependency edges instead of an untyped text graph;
- preserve the exact downstream criterion and evidence ref at every edge;
- stop propagation at an authority, privacy, ownership, or unresolved-intent
  boundary;
- never store model private reasoning as the gradient;
- independently test the generated candidate.

### Multiple-gradient descent

The MGDA result identifies a common descent direction for several smooth
objective functions over a continuous design vector and converges to a
Pareto-stationary point under those assumptions. Artifact and prompt controls
are mostly discrete and their evaluators can be noisy, model-assisted, or
categorical. The result therefore supports two boundaries rather than a local
convergence claim:

1. retain objectives separately and prefer candidates that do not worsen any
   required objective; and
2. use a Pareto frontier rather than hiding conflicts in a weighted total.

The local implementation is a constrained textual candidate search, not MGDA.

### OpenAI evaluation and prompt optimization

The official OpenAI prompt optimizer uses datasets, grader results, human
annotations, and detailed output feedback, and recommends repeated generation,
annotation, grading, and optimization. The dataset-backed Evals prompt
optimizer is also scheduled for deprecation in 2026. The local architecture
must therefore remain provider-neutral and cannot make that UI or API the
semantic owner of improvement.

Official GPT-5.6 guidance recommends preserving hard constraints, approval
boundaries, success criteria, and representative-task evaluation; it also
recommends comparing effort settings on the same workload rather than assuming
that more reasoning is better. This supports treating reasoning effort as one
bounded control in the candidate space, with task success, evidence, latency,
tokens, and cost retained separately.

## User-Intent Projection

The optimizer consumes the existing task-context rubric profile by binding
metadata without retaining prompt content. Preserve these classes:

| Intent class  | Improvement use               | Failure behavior                  |
| ------------- | ----------------------------- | --------------------------------- |
| `required`    | protected eligibility         | any candidate violation blocks    |
| `prohibited`  | protected eligibility         | any candidate violation blocks    |
| `negotiable`  | eligible-candidate comparison | cannot waive a gate               |
| `unknown`     | explicit missing fact         | affected control requires context |
| `conflicting` | explicit competing facts      | affected control requires context |

An unresolved item that the candidate does not affect remains visible as a
limitation. It is not converted to zero, ignored, or inferred from a user-wide
profile. A new explicit correction creates a successor intent revision.

## Meaningful Improvement Rule

Do not call one higher average a meaningful improvement. Freeze these values
before observing candidates:

- paired task population and exact revisions;
- required and target dimensions;
- minimum paired tasks and distinct domain families;
- minimum median target gain;
- minimum fraction of tasks improved;
- maximum median regression for every required dimension;
- maximum task-level regression;
- structural-cost comparison and beam width;
- development, temporal, adversarial, and untouched holdout split; and
- evaluator, role, privacy, stopping, invalidation, and rollback policy.

Development evidence may propose a shadow candidate. Only an independently
validated, previously frozen candidate can receive
`meaningful_holdout_gain_report_only`. Even that disposition grants no adoption
or effect authority.

## Failure And Gaming Controls

- A textual critic can overfit grader phrasing; use independent deterministic
  checks and protected holdouts.
- The same model can create correlated candidate and grader errors; keep role
  identities distinct.
- A weighted reward can hide intent or safety loss; reduce protected and
  required-dimension regressions before comparison.
- Repeated optimization can consume the holdout; permit one frozen-candidate
  final review and create a new holdout revision after disclosure.
- A broad candidate can improve more dimensions by absorbing responsibility;
  retain native owner, changed refs, structural cost, and responsibility
  cohesion.
- A critique can expose private prompt or oracle material; track only sanitized
  refs, digests, criterion ids, task ids, and proposed control ids.

## Knowledge Claims

| Claim ID                                             | Kind                 | Statement                                                                                                                                 | Confidence | Source refs                                                               |
| ---------------------------------------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------- |
| `claim:optimization:textual-direction`               | source-and-inference | Natural-language critique can guide discrete candidate generation, but the candidate still requires independent evaluation.               | high       | `source:protegi`, `source:textgrad`, `source:local:reward-evaluation`     |
| `claim:optimization:gradient-metaphor`               | source               | TextGrad explicitly uses differentiation and gradients as a metaphor for feedback over not-necessarily-differentiable calls.              | high       | `source:textgrad`                                                         |
| `claim:optimization:no-numeric-convergence-transfer` | source-and-inference | MGDA smooth continuous assumptions do not establish convergence for discrete Artifact or prompt search.                                   | high       | `source:mgda`, `source:textgrad`                                          |
| `claim:optimization:pareto-before-preference`        | source-and-inference | Required dimensions should remain separate and non-regressing candidates should be Pareto-filtered before contextual preference.          | high       | `source:mgda`, `source:local:engineering-optimization`                    |
| `claim:optimization:dataset-feedback-cycle`          | source               | Prompt optimization needs task examples plus grader or human feedback and repeated re-evaluation.                                         | high       | `source:openai:prompt-optimizer`                                          |
| `claim:optimization:holdout-authority-boundary`      | local-inference      | A development gain proposes a shadow candidate; only frozen independent holdout evidence can support a report-only meaningful-gain claim. | high       | `source:local:reward-evaluation`, `source:local:engineering-optimization` |

## Sources And Provenance

| Source ID                               | Authority        | Locator                                                                                                                             | Observation                             | Supports                                                                  | Limitations                                               |
| --------------------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------- |
| `source:protegi`                        | primary-external | [Automatic Prompt Optimization with “Gradient Descent” and Beam Search](https://aclanthology.org/2023.emnlp-main.494/)              | ACL Anthology paper observed 2026-08-27 | textual critiques, minibatches, beam and bandit candidate search          | prompt-task results do not prove Artifact improvement     |
| `source:textgrad`                       | primary-external | [TextGrad: Automatic “Differentiation” via Text](https://arxiv.org/abs/2406.07496)                                                  | author paper observed 2026-08-27        | compound-system feedback propagation and gradient-metaphor boundary       | model feedback can be wrong or correlated                 |
| `source:mgda`                           | primary-external | [Multiple-gradient descent algorithm for multiobjective optimization](https://www.numdam.org/articles/10.1016/j.crma.2012.03.014/)  | journal paper observed 2026-08-27       | smooth multi-objective descent and Pareto-stationary assumptions          | assumptions do not hold for discrete text/source controls |
| `source:openai:prompt-optimizer`        | primary-external | [OpenAI Prompt optimizer](https://developers.openai.com/api/docs/guides/prompt-optimizer)                                           | official docs observed 2026-08-27       | datasets, annotations, critiques, graders, iteration and deprecation      | provider feature is not a local semantic owner            |
| `source:openai:gpt-5.6-guidance`        | primary-external | [OpenAI GPT-5.6 model guidance](https://developers.openai.com/api/docs/guides/latest-model)                                         | official docs observed 2026-08-27       | intent, constraints, representative comparisons and effort control        | model behavior and APIs may change                        |
| `source:local:reward-evaluation`        | owner-document   | [Reward Evaluation Contract](../../agent-loop/assessment/engineering-evaluation/reward-evaluation/contract.md)                      | current branch                          | protected-first scoring and independent holdout                           | live calibration remains gated                            |
| `source:local:engineering-optimization` | owner-document   | [Engineering Optimization Governance](../../agent-loop/improvement/engineering-optimization/engineering-optimization-governance.md) | current branch                          | Pareto, robust comparison, minimum useful effect and authority separation | report-only                                               |

## Verification Record

- Decision: `accepted-with-limitations`
- Verified by: `implementation owner against primary papers, official OpenAI documentation, and local governance`
- Method: `assumption comparison, responsibility-boundary analysis, deterministic positive/negative/adversarial tests`
- Residual uncertainty: `no accepted private Workset, no calibrated textual critic, no live Luna optimization round, no untouched holdout result, and no independent candidate review`

## Relationships

- `knowledge:source:reward-gated-artifact-improvement-evaluation`
- `knowledge:source:engineering-loop-algorithms-evaluation`
- [Evaluation-guided Descent Contract](../../agent-loop/improvement/engineering-optimization/evaluation-guided-descent/contract.md)
- [Engineering Workset architecture](../../../docs/architecture/loop-architecture-engineering-workset-evaluation.md)

## Retrieval Cues

`textual gradient Artifact improvement`, `prompt intent evaluation descent`,
`minimum useful holdout gain`, `constrained Pareto beam`, `AI critique native
owner routing`, `Loop Architecture optimization`.

## Unknowns And Conflicts

- No accepted private Workset currently establishes representative task or
  domain coverage.
- No calibrated textual critic, live GPT-5.6 Luna optimization round, or
  independent frozen-holdout review has been accepted.
- ProTeGi, TextGrad, and MGDA use different objective and regularity
  assumptions; this document preserves those differences and makes no shared
  convergence claim.

## Invalidation And Refresh

Re-review this source when the optimizer contract, evaluator or Workset
revision, task-context rubric, reward policy, OpenAI prompt-optimization API,
GPT-5.6 guidance, or any cited primary result materially changes. Invalidate a
local meaningful-improvement claim when its task split, evaluator, thresholds,
intent revision, control vocabulary, candidate digest, reviewer independence,
or holdout secrecy changes.

## Non-Authority Boundary

This source analysis and any derived candidate, gradient, reward, Pareto set,
or meaningful-gain disposition grants no routing, phase, ownership, capability,
instruction-admission, authority, acceptance, integration, promotion, runtime,
effect, or settlement state.

## Change History

- `2026-08-27`: created the provider-neutral textual-direction, protected
  intent, Pareto-beam, and frozen-holdout evidence model; added deterministic
  local contract and algorithm-test references.
