# Workflow Artifact Landscape

## Status And Scope

- Projection status: current documentation snapshot
- Workflow contract: `workflow-composition/v2`
- Workflow authority effect: none
- Workflow runtime effect: none
- Snapshot date: 2026-08-26

This page presents the current reusable Workflow portfolio and the Loop
Architecture control plane that supplies execution-topology decisions. The
image is a documentation projection, not a semantic catalog or runtime state
owner. The referenced native descriptors remain authoritative.

For a component-by-component view of what happens after a prompt arrives, see
[Loop Architecture Prompt Execution Detail](loop-architecture-prompt-execution-detail.md).

![Current Workflow artifact landscape](assets/workflow-artifact-landscape.jpg)

## How To Read The Image

The top row is the full Loop Architecture control path used by
`single_task`, `loop`, and `orchestration` modes:

```text
Routing
  -> Artifact Reuse
  -> Agentic Architecture
  -> Topology Selection
  -> Agent Coordination
  -> Workflow Coordination
  -> Adaptive Control
```

`communication` and `investigation` stop after reusable-artifact resolution,
while `session_control` uses routing only. A material change may create a new
report-only reassessment candidate; it does not silently mutate the active
Workflow or grant execution authority.

The middle row shows the three current Workflow descriptors:

| Workflow                                                                                                                                 | Composed Loop flow                                                                                                      | Distinguishing composition                                                                                          | Terminal projection                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [Default AI Execution Preparation](../../artifacts/workflows/execution-preparation/default-ai-execution-preparation/workflow.json)       | context resolution fans out to working-memory and tool-capability resolution, then all inputs join at prompt assistance | one explicit all-required fan-in; unresolved inputs emit a report-only gap                                          | prepared instruction envelope                                              |
| [Governance-Managed Loop Inspection](../../artifacts/workflows/loop-assurance/governance-managed-loop-inspection/workflow.json)          | governance management precedes exact-target conformance inspection                                                      | the baseline-to-inspection edge binds the reusable governance-baseline Gate and selected pre/post evaluation Hooks  | loop conformance report                                                    |
| [Functional Requirement Realization](../../artifacts/workflows/requirement-realization/functional-requirement-realization/workflow.json) | context, routing, reuse, realization, assessment, settlement observation, improvement, and documentation                | the realization node binds an exact Workflow Pattern + coordination policy + Agent Architecture + Agent Swarm tuple | settlement observation, improvement disposition, and documentation handoff |

The bottom row summarizes reusable source artifacts discovered in the current
tree: 13 unique Loops referenced by the three Workflows, 18 Gate descriptors,
70 valid Agent profiles, 5 Agent Architectures, 2 Agent Swarms, and 10 Loop
Architecture Python algorithms. These counts describe this snapshot and may
change as native artifacts are added or retired.

## Ownership Boundary

- A Loop remains the primary owner of one bounded functional requirement and
  its local lifecycle.
- A Workflow owns only inter-Loop topology, port handoffs, joins, Gate
  placement, terminal outputs, and convergence.
- Loop Architecture Components qualify routing, reuse, topology,
  coordination, Workflow frontier, and reassessment candidates.
- Agent Architecture owns static responsibility topology; Agent Swarm owns
  bounded dynamic role-operation policy.
- Every illustrated decision is report-only. Runtime assignment, capability
  activation, external effects, acceptance, and settlement authority remain
  with their separate runtime and governance owners.

## Authoritative Sources

- [Reusable Workflow specification](../../artifacts/workflows/spec/README.md)
- [Default AI Execution Control composition](../../artifacts/loop-architecture/compositions/default-ai-execution-control/composition.json)
- [Loop Architecture Component inventory](../../artifacts/loop-architecture/components/README.md)
- [Agent Architecture specification](../../artifacts/agents/spec/README.md)
- [Agent Swarm specification](../../artifacts/agent-swarms/spec/README.md)
