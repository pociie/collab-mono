# Evaluation-Guided Descent Contract

## Purpose

`evaluation-guided-descent/v1` turns criterion-specific failures and paired
Workset observations into a bounded next improvement proposal. It applies a
gradient-descent analogy to discrete prompt, routing, reasoning-control,
Workflow, Agent Architecture, Agent Swarm, and reusable-Artifact controls.

The gradient is textual and directional, not a mathematical derivative of
repository files. An AI evaluator may produce a critique reference and propose
which bounded controls to change. The deterministic Python algorithm owns
input closure, intent protection, development/holdout separation, regression
guards, Pareto filtering, minimum-useful-effect checks, and the report-only
disposition. It never writes the proposed change.

## Why This Mechanism

Artifact source and prompt instructions are discrete, non-differentiable, and
multi-objective. Classical gradient descent and multiple-gradient descent
assume a continuous design vector and smooth objectives, so their convergence
claims do not transfer here. ProTeGi and TextGrad instead use natural-language
critique as a direction for candidate generation. This contract adopts only
that bounded analogy and adds local protections that those methods do not own:

- hard requirements and prohibitions before comparison;
- missing and conflicting intent preservation;
- separate reward dimensions and non-compensatory gates;
- identical paired task populations;
- development-only candidate selection;
- one frozen-candidate independent holdout review;
- minimum useful improvement and negative-transfer checks; and
- native-owner routing with no authority effect.

## Fine-Grained Control Model

Each proposed control has one `controlKind` and one native owner. Supported
control kinds are:

- `prompt_instruction_group`;
- `routing_fact_or_threshold`;
- `reasoning_effort_policy`;
- `workflow_transition_or_stop`;
- `agent_architecture_topology`;
- `swarm_coordination_policy`;
- `artifact_discovery_or_composition`; and
- `evaluation_criterion_or_threshold`.

The control lists its allowed values and the intent criteria it can affect.
The algorithm rejects an unknown control, an out-of-domain value, a candidate
that changes a product-runtime path, and a candidate that touches unresolved
material intent. This allows an AI to suggest a fine-grained direction without
granting it arbitrary source or policy mutation.

Each reward dimension has its own `target` or `guard` policy, minimum median
gain, minimum improved-task fraction, maximum median regression, and maximum
task-level regression. The intent owner also chooses whether one target
dimension or every target dimension must meet its threshold. This keeps fine
control explicit without turning dimension importance into an opaque weight.

## Intent Boundary

The input carries minimized criterion metadata, never the prompt body. Each
criterion is `required`, `prohibited`, `negotiable`, `unknown`, or
`conflicting`, and separately `protected`, `qualifying`, or `preference`.

- `required` and `prohibited` criteria must be protected and active.
- an affected protected `unknown` or `conflicting` criterion yields
  `require_context`;
- an unresolved criterion outside the candidate change remains an explicit
  limitation rather than becoming a score;
- preference can order already eligible candidates but cannot waive a gate;
- a correction creates a successor intent-profile revision; it does not
  silently rewrite the current round.

The binding composes the existing
`task-context-rubric-metric-profile/v1`; this package does not create a second
user-profile owner.

## Two Operations

### `propose_shadow_step`

Use only the frozen development population. Compare the baseline with a beam
of bounded candidates generated from evidence-referenced textual gradients.
Emit `shadow_candidate_proposed` only when at least one candidate:

1. preserves every protected gate and exact paired task identity;
2. preserves every required dimension within the allowed regression bound;
3. reaches the minimum median gain and improved-task fraction on at least one
   user-intent target dimension;
4. meets minimum paired-task and domain coverage;
5. stays on the Pareto frontier of independently retained dimensions; and
6. declares only proposal-only controls owned by eligible Artifact units.

The output beam is lexicographic and deterministic. It does not use one
weighted quality total.

Each round binds its round number, current and previous failure fingerprints,
material-change flag, and consecutive no-improvement count. An unchanged
failure fingerprint stops equivalent retries. A round with no useful candidate
stops and replans when its maximum-round or patience budget is exhausted. The
outer improvement Loop owns scheduling and successor activation; this
algorithm only reports the stop condition.

### `review_frozen_holdout`

Use exactly one candidate frozen before the holdout was observed. The
candidate author, critic, evaluator, independent validator, decision owner,
and effect owner remain distinct. Emit
`meaningful_holdout_gain_report_only` only when the same non-regression and
minimum-useful-effect checks pass on the untouched holdout. The disposition is
evaluation evidence, not adoption or integration.

## Algorithm And Files

- `algorithm.json` — deterministic decision specification;
- `schemas/evaluation-guided-descent.schema.json` — tracked input contract;
- `implementation.py` — closed validator and reducer;
- `examples/evaluation-guided-descent.example.json` — synthetic development
  example; and
- `tests/test_implementation.py` — typical, edge, negative, adversarial,
  privacy, intent, regression, holdout, and determinism cases.

The mechanism-selection rationale is independently expressed as a native
[`algorithm-mechanism-assessment-set/v1`](../../../assessment/engineering-evaluation/algorithm-mechanism-assessment/examples/evaluation-guided-artifact-improvement.example.json).
It classifies textual candidate generation as model-assisted shadow evidence
and retains independent review as a limitation.

## Validation

```sh
python3 artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-descent/implementation.py \
  --input artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-descent/examples/evaluation-guided-descent.example.json \
  --pretty

python3 artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-descent/tests/test_implementation.py
```

Passing these tests establishes local contract behavior only. It does not
claim that an Artifact improved in a real engineering environment. That claim
requires the selected Workset roadmap's accepted framework, private Workset,
calibrated evaluators, Luna shadow trial, untouched holdout, and independent
review gates.

## Related Contracts

- [Engineering Optimization](../contract.md)
- [Task-context Rubric Metric Profile](../../../assessment/engineering-evaluation/rubric-operation/contract.md)
- [Artifact Improvement Reward Evaluation](../../../assessment/engineering-evaluation/reward-evaluation/contract.md)
- [Algorithm Mechanism Assessment](../../../assessment/engineering-evaluation/algorithm-mechanism-assessment/contract.md)
- [Evaluation-guided optimization knowledge](../../../../knowledge/sources/evaluation-guided-artifact-optimization.md)

## Authority Boundary

The algorithm is `report_only`. It grants no routing, phase, ownership,
capability, instruction-admission, authority, acceptance, integration,
promotion, runtime, effect, or settlement state.
