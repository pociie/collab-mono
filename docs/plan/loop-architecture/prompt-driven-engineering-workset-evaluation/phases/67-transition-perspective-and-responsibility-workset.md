# Phase 67 — Transition-Perspective And Responsibility Workset

## Goal

Evaluate each engineering task as an observable journey across user intent,
requirements, design, implementation, validation, operation, maintenance,
security, and cost perspectives. Confirm that six-mode routing, Workflow
frontier changes, Agent Architecture changes, Agent Swarm reconfiguration, and
session transitions remain distinct decisions with distinct native owners.

This phase is a deterministic conformance and Workset-design phase. It does not
claim that a Harbor trial, Architecture, or Swarm operated.

## Entry Fence

- private task prompts are represented only by opaque refs and digests;
- every scenario freezes a domain, document topology, operating context, and
  responsibility expectation;
- the six-mode route resolver, material-change reassessment algorithm, and
  execution-shape transition algorithm have exact revisions;
- the native Artifact-improvement reward profile is digest-bound;
- no Agent Runtime or Chat Gateway dependency is admitted.

## Native Owners

| Decision                                                                     | Native owner                                |
| ---------------------------------------------------------------------------- | ------------------------------------------- |
| initial and effective six-mode route                                         | Execution Routing Component                 |
| earliest owner affected by material change                                   | Adaptive Execution Control Component        |
| `none`, Architecture-only, or Architecture-and-Swarm transition              | Adaptive Execution Control Component        |
| inter-Loop order, branch, join, recovery, and settlement frontier            | Workflow                                    |
| stable role topology and ownership                                           | Agent Architecture                          |
| bounded dynamic membership, dispatch, aggregation, dissent, and reassignment | Agent Swarm                                 |
| perspective coverage, responsibility expectations, and criterion reduction   | Engineering Evaluation Loop                 |
| provider task construction and trial lifecycle                               | Engineering Workset Simulation Loop adapter |

Routing never grants capability, authority, approval, acceptance, effect, or
settlement. A single primary owner never removes an independently required
validator.

## Population And Required Coverage

Use independent scenario descriptors under
`artifacts/agent-loop/assessment/engineering-evaluation/workset-transition-evaluation/fixtures/scenarios/**`.
The population must cover:

- every one of the six modes;
- at least five material mode edges;
- `none`, `architecture_only`, and `architecture_and_swarm` execution shapes;
- mode, Workflow, Architecture, Swarm-reconfiguration, and session transition
  kinds;
- primary owner, specialist, validator, orchestrator, integration owner, and
  session operator responsibilities;
- at least six domains and six document-topology families; and
- at least four perspectives per scenario, always including user intent,
  validation, and operation.

Task-level criterion aliases bind to the existing protected gates and named
reward dimensions through
`vocabularies/reward-criterion-binding.json`. This mapping refines the native
reward profile; it does not create a second scoring or acceptance authority.

## Harbor Promotion Boundary

A deterministic scenario becomes eligible for a Harbor successor slice only
after its private prompt, workspace, verifier, source license, model, effort,
adapter, and settlement policy are frozen. Harbor materialization must keep two
topologies separate:

1. the controller topology used to generate, execute, or evaluate a task; and
2. the subject topology selected by Loop Architecture inside the task.

Provider traces may observe the second topology but cannot invent it. Run a
simple compatible baseline and the Artifact-aware arm on the exact same task
revision. Luna effort arms remain task execution evidence; a bounded Sol xhigh
candidate author may change only the diagnosed native owner, followed by a
separate validator and untouched holdout.

## Deliverables

- transition-perspective Workset contract, policy, schema, and native cases;
- exact reward-criterion binding to the native reward profile;
- deterministic Workset checker and coverage report;
- Component-owned execution-shape transition algorithm with research,
  schemas, tests, and evaluation cases;
- reusable engineering-workset-simulation Agent Architecture and Agent Swarm
  qualification in the one-round Workflow;
- Working Memory coverage evidence and successor Harbor slice fingerprint.

## Validation

```sh
python3 artifacts/agent-loop/assessment/engineering-evaluation/workset-transition-evaluation/scripts/test_transition_workset.py

python3 artifacts/agent-loop/assessment/engineering-evaluation/workset-transition-evaluation/scripts/check_transition_workset.py \
  --output .collab/memory/prompt-driven-engineering-workset-evaluation/worksets/transition-perspective-v1/coverage-report.json

python3 artifacts/loop-architecture/components/adaptive-execution-control/algorithms/execution-shape-transition/tests/test_implementation.py

node artifacts/loop-architecture/components/spec/algorithms/scripts/check_component_algorithms.cjs

python3 artifacts/loop-architecture/components/spec/tools/evaluate_component_algorithms.py
```

Also validate the default Component Composition, Agent specifications, Agent
Swarm specifications, and the reward-guided one-round Workflow.

## Acceptance

The phase passes only when the deterministic population satisfies every
coverage floor, each detailed criterion resolves to a native protected gate or
reward dimension, all owner algorithms reproduce the expected observable
decisions, and no raw prompt/private reasoning/provider state enters tracked
artifacts.

The output remains `acceptedAsEvidence: false` until a separately frozen
Harbor trial produces provider-neutral evidence and terminal settlement.

## Execution Record — 2026-08-27

The deterministic phase boundary is complete. The accepted coverage packet
contains seven domain- and document-topology-specific scenarios, all six
modes, six material mode edges, all three execution-shape levels, five
transition kinds, six responsibility classes, and a total mapping from 22
Workset criteria to 14 native protected gates or reward dimensions. Component,
Composition, Agent, Agent Swarm, Workflow, generated-view parity, and central
repository fitness checks pass.

This record does not promote the live-evidence boundary. The first Artifact-
aware Harbor successor failed during provider image-platform selection; its
explicit amd64 successor reached agent startup but failed run-private Codex
authentication before Luna executed the task. Both attempts are classified as
`HARNESS_ADAPTER_GAP`, have no Artifact-quality reward meaning, and must not be
used to infer that an Agent Architecture, Agent Swarm, or Composition operated.
A responsibility-corrected successor Workset is frozen, but an unchanged retry
is prohibited until fresh run-private authentication is qualified.
