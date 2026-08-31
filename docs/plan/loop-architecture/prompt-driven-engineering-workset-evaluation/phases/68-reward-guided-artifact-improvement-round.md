# Phase 68 — Reward-Guided Artifact Improvement Round

## Goal

Operate a repeatable, evidence-bound evaluation and improvement series without
encoding a cycle inside `workflow-composition/v2`. Each invocation simulates,
evaluates, reduces protected reward, and derives one bounded native-owner
improvement decision. A materially changed successor candidate starts a new
invocation with a new Working Memory checkpoint.

This is the explicit reusable-source improvement and holdout extension, not the
default Workset completion path. Ordinary work first completes through
[`workset-terminal-reward-round`](../../../../../artifacts/workflows/engineering-evaluation/workset-terminal-reward-round/workflow.json).
A terminal finding may start this phase only as a separate invocation with a
new Working Memory checkpoint, candidate identity, development comparison, and
holdout boundary. Do not reopen or continue the completed Workset invocation.

## Entry Fence

- settled Workset-terminal reward and owner-routed finding when this phase is
  entered from ordinary Workset operation;
- exact Workset source, license, task, platform, Oracle, model, effort,
  instruction, Artifact projection, verifier, and adapter revisions;
- validated `engineering-workset-simulation-request/v1` and Working Memory
  binding;
- frozen evaluation subject, reward assessment, intent criteria, closed
  proposal-only control space, development/holdout boundary, round budget,
  patience, regression, and minimum-useful-effect policies;
- separate candidate-author, evaluator, validator, decision-owner, and
  effect-owner roles;
- qualified Pattern–coordination-policy–Agent-Architecture–Agent-Swarm tuple;
- valid transition-perspective coverage report and exact task-criterion to
  native-reward binding when the round diagnoses route, Workflow,
  Architecture, Swarm, or session transitions;
- no Agent Runtime or Chat Gateway dependency.

## Native Composition

Use
[`reward-guided-artifact-improvement-round`](../../../../../artifacts/workflows/engineering-evaluation/reward-guided-artifact-improvement-round/workflow.json),
which orders:

1. Working Memory binding;
2. Engineering Workset Simulation;
3. provider-neutral Simulation Evidence Assessment;
4. protected-gate-first Artifact Improvement Reward Evaluation; and
5. Evaluation-Guided Artifact Improvement.

The Workset Simulation node uses the engineering-workset-simulation Agent
Architecture and Agent Swarm. The last three nodes use the existing
`generator_validator` Workflow Pattern,
bounded-revision coordination policy, requirement-realization Agent
Architecture, and functional-requirement-realization Agent Swarm through the
default AI execution-control Component Composition.

This extended Workflow retains candidate generation because its objective is
source improvement. It must not replace the shorter terminal-reward Workflow
for routine task evaluation.

## Orca Projection

When Orca is selected, reload its version-matched CLI and orchestration guides,
qualify the existing Orca tool adapter, create one Run and exact Tasks, and
project the selected role graph through supervised Dispatches. Keep Luna
workset/evaluator lanes read-only and keep the accepted Sol improvement owner
as the sole source writer. A worker-start, update prompt, input admission,
worker completion, archive, or release failure remains provider-operation
evidence and cannot be reclassified as an Artifact failure.

Retain mutable Run/Task/Dispatch/terminal state under Orca and
`.collab/memory/**`. Publish only sanitized metadata through the reusable
Composition Operability Evidence Loop. A provider receipt cannot establish
Pattern qualification, Swarm compatibility, reward eligibility, candidate
acceptance, source integration, or settlement by itself.

## Round Protocol

1. Freeze the round fingerprint before observing candidate results.
2. Run identical baseline and Artifact-aware Workset arms.
3. Settle provider resources and produce provider-neutral simulation evidence.
4. Assess the subject independently.
5. Reduce protected gates before dimension and diagnostic rewards.
6. If protected or required evidence fails, stop or request context.
7. On complete development evidence, run deterministic evaluation-guided
   descent over the closed native-owner control space.
8. Preserve selected, rejected, Pareto, regression, structural-cost, dissent,
   and unresolved evidence.
9. Create a successor invocation only when the candidate/evidence fingerprint
   changes and the Working Memory Loop records a new checkpoint.
10. Stop on maximum rounds, patience exhaustion, unchanged rejected
    fingerprint, holdout disclosure, protected regression, or unsettled state.

## Deliverables

- exact one-round Workflow input and output bindings;
- reward decision and improvement decision with deterministic parity;
- exact topology-selection and coordination-closure receipts;
- sanitized Orca/Harbor provider-operation classifications;
- per-round Working Memory checkpoint and canonical fingerprint;
- before/after development comparison and untouched holdout boundary;
- native owner, migration, rollback, and unresolved-risk routes.

## Acceptance

The phase may emit `shadow_candidate_proposed` only when the evaluation and
reward Loops are settled, every protected condition passes, required dimensions
meet frozen thresholds, the candidate is Pareto-eligible under regression and
structural-cost policy, and a separate validator confirms exact algorithm
parity. It remains report-only.

`meaningful_holdout_gain_report_only` requires exactly one candidate frozen
before holdout observation. It does not create source, integration, promotion,
or effect authority.

## Validation

```sh
node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs --loop \
  artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation.loop.yaml

node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs --loop \
  artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-improvement.loop.yaml

node artifacts/workflows/spec/scripts/check_workflow_composition_v2.cjs \
  artifacts/workflows/engineering-evaluation/reward-guided-artifact-improvement-round/workflow.json

python3 artifacts/agent-loop/assessment/engineering-evaluation/reward-evaluation/algorithms/reward-gated-improvement/tests/test_implementation.py

python3 artifacts/agent-loop/improvement/engineering-optimization/evaluation-guided-descent/tests/test_implementation.py
```

Additionally validate the exact simulation request and evidence, Artifact-aware
observation, Composition operability evidence, provider resource settlement,
privacy ceiling, and successor-round fingerprint.

## Stop And Replan

Stop on unqualified provider input, non-comparable arms, provider-specific
facts imported into reusable semantics, missing Pattern/Architecture/Swarm
compatibility, author-validator collapse, post-outcome threshold changes,
holdout feedback used for selection, equivalent rejected retry, or any
unsettled terminal/worktree/verifier resource.
