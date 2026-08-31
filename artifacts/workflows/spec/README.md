# Workflow Composition Specification

## Purpose

`workflow-composition/v2` is the package-independent, report-only high-level
component that composes two or more reusable `agent-loop/v2` Loops into one
functional outcome. It owns inter-Loop nodes, public-port edges, input
bindings, branching, joins, Gate refs, terminal outputs, and convergence.

Version 1 remains a compatibility format for existing compositions that bind
central contract/checker/evidence refs. It is not the target format for new
Loop Architecture workflows.

Reusable local topology is expressed by each Loop's finite `localWorkflow`;
this specification describes composition among independently reusable Loops
and does not centralize those local patterns.

## Responsibility Boundary

The Workflow owns:

- immutable Loop refs and Workflow-local node identities;
- entry, terminal, branch, join, and failure edges;
- typed producer-output to consumer-input port bindings;
- exact reusable Gate refs on inter-Loop edges;
- one primary Loop node for every referenced Loop-owned functional
  requirement;
- one primary producer for every functional requirement output;
- Workflow-level terminal output and convergence classification;
- Workflow input bindings and fan-in requirements.

The Workflow does not own:

- Loop-local iteration, retry, recovery, Agent Architecture, or stage graph;
- Agent-profile instructions or runtime assignments;
- Gate policy bodies, authority decisions, or effect activation;
- provider commands, credentials, prompts, private reasoning, or runtime
  handles;
- runtime evidence merely because the composition is valid.

When a Workflow uses a Loop Architecture Component Composition,
`executionTopologyBindings` binds one or more exact topology tuples to one Loop
node. `bindingScope: loop_operation` binds the Loop's own Architecture;
`bindingScope: subject_execution` binds a distinct evaluated Subject topology
inside a Controller-bearing Loop. Subject scope is valid only when the Loop
exposes a typed Subject-operation receipt and explicitly forbids Controller
events and Controller identity from counting as Subject operation. Each tuple
declares `architecture_only` or `architecture_and_swarm`.
Architecture-only tuples carry a null Agent Swarm ref; Architecture-plus-Swarm
tuples bind the Workflow-pattern ref and id, coordination-policy ref, Agent
Architecture ref, and exact Agent Swarm ref. Parallel pattern and Swarm
allowlists are not used because their cross-product could admit a pairing nobody
declared. Every tuple must resolve through the Workflow-pattern descriptor,
matching coordination policy, Architecture pattern support, optional Swarm
compatibility binding, target Loop Architecture, and injected Composition
candidates. The required Component outputs also fence coordination planning and
closure, Workflow frontier resolution, and successor-topology decisions before
the node can be reported as operated.

The Workflow still owns execution order only through its Loop graph. Component
stage order and Swarm dispatch policy do not replace `loopNodes` and `edges`.

Universal governance and exact-target diagnosis remain Loop responsibilities.
For example, a `management` Loop may emit a governance baseline and an
`inspection` Loop may consume it; the Workflow owns only that typed handoff.
Checker bindings and exact Gate Hook attachment selections stay local to the
owning Loop and are not repeated as Workflow-wide lists.

## Loop Composition

Every composition has at least two Loop nodes. The graph must be acyclic in
version 2, every node must be reachable from an entry, and every node must be
able to reach a terminal. A later version may introduce an explicitly bounded
Workflow-level cycle, but a Loop-local iteration must not be expanded into an
inter-Loop cycle merely for convenience.

Every Loop node binds its reusable `loop.yaml`, the functional requirements it
primarily owns, and exact public input/output ports. Traceability is direct:

```text
functional requirement
  -> primary Loop
  -> Loop-owned input/output ports
  -> inter-Loop Workflow edge
  -> Workflow output and convergence
```

The Loop retains its local Workflow, Agent Architecture, role bindings, Gate
bindings, validation, and settlement. An inter-Loop edge binds one producer
port to one consumer port, a condition, failure policy, and zero or more
reusable Gate refs. Runtime evidence remains outside reusable Workflow source.

## Gate Separation

An edge references reusable Gate units under `artifacts/gates/**`; it never
copies a Gate policy body or a live evaluation. Evaluation, authority,
activation, acceptance, and postcondition evidence remain distinct.

## Capability Boundary

Skill, Tool, MCP, and external-capability selection belongs to the Loop that
owns the functional requirement. The Workflow transports only the resulting
Loop output port. It does not qualify a capability, infer availability, or
grant use or effect authority.

## Files

- `schemas/workflow-composition-v2.schema.json` defines the canonical record;
- `scripts/check_workflow_composition_v2.cjs` validates Loop/requirement/port,
  graph, Gate, join, convergence, exact Pattern–policy–Architecture–Swarm
  tuples, privacy, and no-package-owner invariants;
- `scripts/test_workflow_composition_v2.cjs` contains positive and adversarial
  v2 cases;
- `schemas/workflow-composition.schema.json` and the Python checker retain v1
  compatibility;
- `examples/two-loop-with-external-capability.example.json` is a v1
  compatibility example and is not a template for new compositions;
- `scripts/check_workflow_composition.py` validates graph, ownership, Gate,
  capability, privacy, and no-authority invariants;
- `scripts/test_workflow_composition.py` contains positive and adversarial
  cases.

Canonical package-independent examples are:

- `artifacts/workflows/execution-preparation/default-ai-execution-preparation/workflow.json`;
- `artifacts/workflows/loop-assurance/governance-managed-loop-inspection/workflow.json`.

## Validation

```sh
node artifacts/workflows/spec/scripts/check_workflow_composition_v2.cjs \
  artifacts/workflows/execution-preparation/default-ai-execution-preparation/workflow.json

node --test artifacts/workflows/spec/scripts/test_workflow_composition_v2.cjs
```

Passing these checks proves only internal structure and declared reference
boundaries. It grants no execution, assignment, capability, authority,
acceptance, integration, publication, or settlement effect.
