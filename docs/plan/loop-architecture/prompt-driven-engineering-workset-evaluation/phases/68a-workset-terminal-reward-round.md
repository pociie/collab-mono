# Phase 68A — Workset Terminal Reward Round

## Goal

Complete one Workset and calculate its reward in one acyclic invocation:

```text
Working Memory
  -> Workset Simulation
  -> final independent Engineering Evaluation
  -> one Workset Terminal Reward
```

This is the default operational unit for Workset execution. It replaces the
practice of repeatedly reducing reward and improvement disposition during one
task. Observable rubrics still shape routing, reasoning, topology, Artifact
operation, recovery, and settlement, but the terminal reward is calculated
once from the final settled evidence.

When a persistent lane invokes this unit, the lane owns the whole invocation.
Queue coordination supplies only an opaque work reference and receives one
digest-bound terminal receipt plus resource-settlement references. It does not
invoke the four nodes separately, inspect their rubric or reward fields, or
decide whether a returned finding should become an improvement.

## Entry Fence

- exact Workset, task, environment, model, effort, Oracle, verifier, reusable
  Artifact projection, dynamic-Artifact policy, and adapter revisions;
- one Working Memory binding and one qualified Subject topology receipt;
- rubric, criterion activation, thresholds, evaluator, and role separation
  frozen before execution;
- discover, reuse, create, update, split, merge, and dynamic-composition
  applicability frozen for the task without forcing inapplicable operations;
- protected verifier isolation and terminal resource-settlement plan; and
- no Agent Runtime or Chat Gateway dependency.

## Native Composition

Use
[`workset-terminal-reward-round`](../../../../../artifacts/workflows/engineering-evaluation/workset-terminal-reward-round/workflow.json).
It orders four independently owned Loops:

1. Working Memory binds portable context and evidence identity;
2. Engineering Workset Simulation operates the selected Workset and produces
   settled provider-neutral evidence;
3. Simulation Evidence Assessment produces the final evaluation report; and
4. Workset Terminal Reward joins both previous outputs and reduces one
   terminal decision.

The reward node may not run beside the final evaluation node. Its evaluation
binding must carry the exact simulation-evidence digest. The Workflow has no
improvement node and no cycle.

## Reward Layers

Preserve four independent surfaces:

1. mandatory noncompensatory gates;
2. active named dimension rewards;
3. diagnostic reward and operational measures; and
4. owner-routed findings and improvement-target criterion ids.

The required dimensions include requirement understanding, operability,
routing, reasoning control, Workflow, Agent Architecture, Agent Swarm, Loop
Architecture, evidence, outcome, and each activated Artifact lifecycle
operation. Dynamic Artifact composition is its own conditionally active
dimension. Efficiency remains comparative.

Primary reward is one only when every protected gate and required active
dimension passes. A weighted diagnostic cannot compensate for protected
failure. The decision always carries `useClass: workset_terminal` and
`promotionEligible: false`.

## Artifact Lifecycle And Dynamic Composition

Every task classifies all six operations:

- `discover`;
- `reuse`;
- `create`;
- `update`;
- `split`; and
- `merge`.

Only frozen applicable operations are scored. An inactive operation is
`not_applicable`; an active operation retains operated, rejected, failed,
unavailable, or conflicting evidence. Counts or selected refs do not prove
operation.

A required dynamic Artifact must represent one residual task responsibility,
reuse registered semantics, and bind the high-level Loop Architecture
Components that constrain or consume it. Preserve reusable and dynamic refs,
operation and outcome evidence, validity window, expiry and invalidation,
fallback, and no-automatic-promotion state. Evaluate whether this combination
actually supported a high-quality outcome; do not reward its mere creation.

## Timely Rubric Use

Use rubric criteria at the observable boundary where they can still improve
the current task:

| Boundary                 | Rubric purpose                                                           | Terminal effect               |
| ------------------------ | ------------------------------------------------------------------------ | ----------------------------- |
| route resolution         | correct mode and preserve missing/conflicting facts                      | observation only              |
| pre-execution            | confirm environment, verifier, effort, and Artifact applicability        | protected readiness only      |
| topology transition      | reassess Workflow/Architecture/Swarm and responsibility change           | observation/intervention only |
| Artifact operation       | validate discover/reuse/create/update/split/merge or dynamic composition | operation evidence only       |
| pre-aggregation/recovery | preserve dissent, handoff, reallocation, fallback, and settlement        | observation/intervention only |
| post-execution           | bind final outputs, validation, operation, limitations, and resources    | feeds final evaluation        |
| terminal reward          | reduce final evaluation and settled simulation exactly once              | terminal report               |

No intermediate diagnostic score becomes a terminal reward. A protective
readiness check may stop unsafe execution, but it cannot rank improvements or
claim final quality.

## Harbor Projection

Harbor is the Simulation adapter, not the reward-semantic owner. Reward Kit
maps programmatic and isolated checks to protected evidence, calibrated judges
to semantic observations, directories to named dimensions, root `all-pass` to
the primary reward, and a separate weighted aggregation to diagnostic reward.

For Harbor multi-step tasks, earlier steps collect readiness/process evidence
and the final verifier emits the complete task reward vector. Select
`multi_step_reward_strategy = "final"` only when the last verifier represents
the entire Workset. Keep `reward-details.json`, judge reasoning, hidden Oracle,
trajectory, prompt, secret, and provider handles run-private.

If `min_reward` aborts an earlier step, Harbor's `final` strategy exports that
aborted step's verifier result. Normalize it as a typed aborted/protected-
failure assessment or withhold the completed final-evaluation binding; it is
not an ordinary successful end-to-end terminal reward.

## Completion And Successor

The invocation completes after simulation settlement, final evaluation, and
one terminal reward decision. A pass, fail, blocked, or require-context result
closes the current Workset. Findings may enqueue a new work item but do not
reopen it.

If settled evidence justifies a reusable-source improvement, start Phase 68's
candidate/holdout Workflow as a separate invocation with a new Working Memory
checkpoint and materially changed fingerprint. Promotion-grade reward remains
candidate- and holdout-bound.

## Deliverables

- exact one-round Workflow bindings and terminal order;
- settled simulation and final evaluation digests;
- protected, dimensional, diagnostic, operational, and finding outputs;
- Artifact lifecycle applicability and operation evidence;
- reusable-plus-dynamic Artifact Component bindings and outcome evidence when
  activated; and
- separate successor/no-successor disposition with no promotion effect.

## Validation

```sh
node artifacts/agent-loop/spec/scripts/check_agent_loops.cjs --loop \
  artifacts/agent-loop/assessment/engineering-evaluation/workset-terminal-reward.loop.yaml

node artifacts/workflows/spec/scripts/check_workflow_composition_v2.cjs \
  artifacts/workflows/engineering-evaluation/workset-terminal-reward-round/workflow.json

python3 artifacts/agent-loop/assessment/engineering-evaluation/workset-terminal-reward/algorithms/workset-terminal-reward-reduction/tests/test_implementation.py
```

Also validate the Harbor task/adapter revision, Reward Kit tree, separate
verifier boundary, collected Artifact manifest, final-strategy behavior,
provider cleanup, and sanitized evidence projection for the exact trial.

## Stop And Replan

Stop on reward-before-evaluation ordering, a simulation/evaluation digest
mismatch, unclassified lifecycle operation, dynamic Artifact without residual
gap or reusable binding, selected-but-not-operated evidence, evaluator
self-validation, reward hacking, post-outcome threshold change, provider
non-comparability, or unsettled resources.
