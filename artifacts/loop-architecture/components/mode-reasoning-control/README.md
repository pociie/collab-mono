# Mode Reasoning Control

This report-only component connects one exact six-mode route decision to the
reusable Mode-Aware Prompt Assistance Meta Loop. It decides whether a Subject
must create, use, supersede, or observe a `mode-reasoning-envelope/v1` at an
observable boundary. A companion typed edge carries either explicit absence or
one validated `mode-user-support-delivery-binding/v1`; a present binding keeps
its ref, digest, consumer binding, individual/team context selection, and
expiry unchanged.

It does not create the envelope. The Meta Loop remains the semantic owner of
mode profiles, observable reasoning obligations, context lenses, rubric
ordering, stop conditions, and advisory budget classes. A runtime-private
consumer materializes the admitted instruction and chooses the model and
provider effort.

```text
six-mode route decision
  + absent-or-exact mode-user-support delivery binding
  -> mode reasoning control decision
  + checker-validated delivery binding projection
  -> mode-aware prompt assistance Meta Loop
  -> runtime-private prompt materialization
  -> Subject execution
  -> observable outcome join
```

The component is invoked at route resolution and may be revisited at material
change, topology transition, recovery, pre-aggregation, and post-execution
boundaries. An Adaptive Execution Control decision resumes at routing; the
successor route revision then produces a successor reasoning-control decision.
Topology-only continuity may reuse a still-valid envelope, while mode-state,
selected-mode, objective, target-scope, rubric, or Artifact-binding changes
supersede it.

The delivery checker validates source scope, consumer minimization, freshness,
and the timely rubric checkpoints. It does not infer user intent or team
consensus. Individual context and team shared context remain different source
classes; a team convention cannot become an individual's preference and one
member cannot define team context.

No decision here proves that a model used the envelope or reasoned well. Those
claims require runtime evidence and independent evaluation.

## Validation

```sh
python3 artifacts/loop-architecture/components/mode-reasoning-control/algorithms/mode-reasoning-control-resolution/tests/test_implementation.py
python3 artifacts/loop-architecture/components/spec/tools/evaluate_component_algorithms.py
python3 artifacts/agent-loop/meta/mode-aware-prompt-assistance/user-understanding/scripts/test_user_understanding_projection.py
node artifacts/loop-architecture/components/spec/scripts/check_loop_architecture_components.cjs
```
