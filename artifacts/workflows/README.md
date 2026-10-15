# Reusable Workflows

`artifacts/workflows/<domain>/<unit>/workflow.json` owns one high-level graph
that composes reusable Loops. The canonical `workflow-composition/v2` form
defines Loop nodes, Loop-owned port bindings, typed edges, branching and
fan-in, inter-Loop Gate refs, terminal outputs, failure, and convergence.

A Workflow references Loop requirements and public ports without copying
Loop-local stages, Agent responsibilities, Gate policy bodies, or evidence
shape semantics. It does not run unbounded retries, grant role authority, or
store runtime state. One Workflow is one composition unit, so its graph may
remain one native descriptor rather than being split into a catalog of stages.

`workflow-composition/v1` remains readable for compatibility. New Workflows use
v2 and must not introduce `artifacts/loop-architecture/package/**` as a semantic
owner.

A Workflow that opts into a Loop Architecture Component Composition declares
an `executionTopologyBindings` entry for each swarm-operated Loop node. The
entry references exact Workflow-pattern, coordination-policy, Agent
Architecture, and Agent Swarm tuples plus required coordination, frontier, and
transition outputs without copying member, dispatch, agreement, or settlement
policy.

Plugin package lifecycle operations use the bounded
`plugin-management/artifact-plugin-lifecycle-round` Workflow. It connects
Working Memory to the Plugin management Loop without owning Plugin rubrics,
creating a generated catalog, or turning Plugin selection into capability or
effect admission.

Task-relative Plugin selection uses the conditional
`execution-preparation/plugin-capability-resolution-round` Workflow. It joins
one Plugin resolution request with objective-scoped Working Memory and emits an
exact-package, discoverable-package, direct-native, not-required, or unresolved
result. It does not run for every task, manage package lifecycle, or admit a
selected Tool or effect.
