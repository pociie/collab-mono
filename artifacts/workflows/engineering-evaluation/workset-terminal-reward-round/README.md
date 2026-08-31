# Workset Terminal Reward Round

This is the default report-only Workset evaluation Workflow:

```text
Working Memory
  -> Workset Simulation and settlement
  -> final Simulation Evidence Assessment
  -> Workset Terminal Reward
```

One invocation completes one Workset and calculates one terminal reward. The
reward node joins both the settled simulation evidence and its final evaluation
report, so it cannot run in parallel with evaluation. Intermediate quality
rubrics remain observations and intervention inputs; they do not calculate or
aggregate the terminal reward.

The terminal reward preserves mandatory gates, named quality dimensions,
Artifact discover/reuse/create/update/split/merge dimensions, reusable-plus-
dynamic Artifact composition quality, findings, and operational metrics. It
always reports `promotionEligible: false` and cannot reopen the settled
Workset.

When invoked by a persistent lane, this entire Workflow is lane-local. Queue
coordination carries only an opaque work ref before invocation and a
digest-bound terminal receipt plus resource-settlement refs afterward; it does
not copy or reinterpret the Workflow's rubric, reward, model-effort, Artifact,
Architecture, or Swarm fields.

When findings justify a reusable-source change, start the separate
`reward-guided-artifact-improvement-round` with a new Working Memory checkpoint,
candidate, development comparison, and holdout boundary. That extended
Workflow is not part of ordinary Workset completion.

## Harbor projection

Harbor may collect process observations in earlier multi-step verifiers, but
the last verifier owns the complete Workset reward vector. Use
`multi_step_reward_strategy = "final"` only when that last verifier represents
the entire task. Reward Kit dimensions remain separate, protected gates use an
all-required aggregation, and weighted output remains diagnostic. Raw grader
details and provider material stay run-private.

Harbor uses the aborted step's verifier result when an earlier `min_reward`
stops a trial under the `final` strategy. Project that result as a typed
aborted/protected-failure assessment, or withhold the completed final-evaluation
binding; never present it as the ordinary end-to-end terminal reward.

No output grants task acceptance, Artifact mutation, integration, promotion,
provider effect, or product-runtime activation.
