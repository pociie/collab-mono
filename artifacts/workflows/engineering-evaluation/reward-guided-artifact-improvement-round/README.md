# Reward-Guided Artifact Improvement Round

This report-only Workflow composes one bounded round:

```text
Working Memory
  -> Workset Simulation
       -> pre/post observable quality intervention
  -> Simulation Evidence Assessment ----\
  -> Protected Reward Evaluation --------+-> Evaluation-Guided Improvement
```

The graph is deliberately acyclic. A decision whose `nextAction` requests
another development evaluation creates a successor invocation only after the
candidate or evidence fingerprint changes and the Working Memory Loop records a
new checkpoint. Exhausted patience, an unchanged rejected fingerprint,
protected failure, unresolved intent, or unsettled resources stop the series.

## Exact execution topology

The evaluation, reward, and improvement nodes select the existing
`generator_validator` Workflow Pattern, bounded-revision coordination policy,
requirement-realization Agent Architecture, and functional-requirement-
realization Agent Swarm through the default AI execution-control Composition.
Selection remains declarative until a qualified provider adapter projects it.
Before an admitted model arm, the Simulation Loop reduces its observable
route, reasoning-effort, topology-operation, protected, and task-specific
criteria. After execution, an `operated` Architecture or Swarm claim must carry
digest-bound operation evidence. The Workflow exposes this decision beside the
evaluation, reward, and improvement results.

For Orca operation, reuse the existing Tool Capability Resolution and Orca
orchestration adapter contracts. Orca Run/Task/Dispatch state is execution
evidence only: it cannot change the Workflow graph, Artifact meaning, reward,
acceptance, or source-effect authority. Retain only sanitized metadata in
`.collab/artifacts/**`; live handles, prompt bodies, transcripts, credentials,
and mutable task state remain in `.collab/memory/**` or the Orca runtime.

## Outputs

- provider-neutral pre/post quality-intervention decision;
- provider-neutral evaluation report;
- protected-gate-first reward decision; and
- bounded native-owner improvement decision with a typed next action.

No output mutates, integrates, promotes, or activates a candidate.
