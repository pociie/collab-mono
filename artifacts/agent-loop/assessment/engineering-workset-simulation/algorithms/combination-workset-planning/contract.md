# Combination Workset Planning

- Contract: `engineering-workset-combination-plan/v1`
- Owner: Engineering Workset Simulation Loop
- Status: report only
- Authority effect: none

This contract derives a complete Workset matrix from injected native routing
mode, Workflow-pattern, Agent Architecture, and Agent Swarm compatibility
facts. It never creates a central catalog or changes reusable Artifact meaning.

Every Cartesian cell is retained. Unsupported combinations become explicit
`no_topology` or `incompatible` negative units rather than being silently
discarded or spending model tokens. An `eligible` cell means only that the
candidate tuple may proceed to task-specific semantic qualification; it does
not prove selection, operation, authority, or acceptance.

Each unit declares `bindingEffect`. `coverage_stimulus_only` means its Pattern,
Architecture, Swarm, and policy references exist only to exercise a matrix
axis; they are not selected Subject topology. Only candidate-compatible units
may declare `candidate_binding`, and the semantic qualifier must still resolve
the effective Subject binding independently.

The population plan never admits model tokens, including for a
candidate-compatible `eligible` tuple. Each such unit must pass the separate
semantic unit-qualification algorithm using exact native route,
topology-requirement, topology-selection, and operation-capability evidence.

The five `population-shard-*` lane identities are neutral scheduling metadata.
They are assigned deterministically over the stable matrix order and every
lane receives units from all six modes. A lane id never selects a routing mode,
Workflow Pattern, Agent Architecture, Agent Swarm, or reward responsibility.
Every claimed task still resolves those concerns from its own current prompt
and workspace evidence.
