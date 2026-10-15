# Agent Execution Topology Selection

## Responsibility

Select one compatible execution topology from injected reusable candidates
after routing, artifact reuse, and Workflow-pattern qualification. The explicit
topology requirement distinguishes `architecture_only` from
`architecture_and_swarm`; a Swarm is never introduced merely because a reusable
descriptor is present.

After selection, the `subject-operation-scope-binding` algorithm binds the
exact `effective_primary` or `segment` route scope to one content-bound Subject
topology. It gives Workset coverage, ambient orchestration, and evaluation
Controller scopes explicit `coverage_stimulus_only`, `context_only`, and
`control_plane_only` dispositions. None of those scopes can be counted as
Subject operation. A nested `single_task` or `investigation` segment therefore
does not inherit the outer Loop or Controller topology by implication.

Topology compatibility is also insufficient by itself. Selection consumes a
revision- and digest-bound Subject-operation capability qualification for the
current runtime adapter. The qualification must name the exact mode, Workflow
pattern, coordination policy, Agent Architecture, and optional Agent Swarm.
A generic single-Agent adapter therefore cannot be relabeled as an
Architecture or Swarm execution merely because the task outcome succeeded.

Before bounded selection, the combination-space port materializes the complete
six-mode × six-Architecture-pattern × all injected agreement-policy
population. It also expands an Architecture-only variant and every injected
reusable Swarm variant. Every arm receives an observable disposition, so full
review remains distinguishable from selecting or executing an arm. This
pre-token population is provider-neutral and does not claim that Harbor or
another runtime operated the represented topology.

For `architecture_only`, the component selects the least costly compatible
Agent Architecture and emits a null Swarm ref. For `architecture_and_swarm`, it
first projects eligible Agent Swarms from their native descriptors and current
runtime qualification observations, then selects a pair only when the Swarm
references the selected Agent Architecture and supports the exact Workflow
pattern and coordination policy. Candidate extraction computes a normalized
digest of that pattern's reusable agreement policy, and topology selection
preserves the digest for the coordination Component. The full policy remains
owned by the selected Swarm descriptor rather than being copied into the
selection decision.

Selection requires a unique minimum structural cost. Equal-cost eligible
Architectures or Architecture–Swarm pairs produce
`ambiguous_minimum_structural_cost`; artifact path ordering is never a hidden
preference. The decision also reports whether the selected Workflow Pattern is
the Architecture's `primary` or a `nested` pattern and emits the exact selected
Swarm binding pattern id. This makes a real Swarm selection distinguishable
from Architecture-only execution and from a nested-pattern match.

## Owned Capability

- `component.json`: selection inputs, candidate ports, and selected ref outputs;
- `compliance/requirements.json`: topology-level integrity, pair compatibility, role coverage, cost, and
  fallback rules;
- `research/agent-execution-topology-selection.research.json`: source facts
  mapped to implementation and evaluation;
- `algorithms/execution-combination-space-materialization/`: deterministic
  complete-population materializer used before bounded arm selection;
- `algorithms/agent-execution-topology-selection/`: deterministic topology selector.
- `algorithms/subject-operation-scope-binding/`: deterministic primary/segment
  binding and non-Subject topology exclusion before native operation handoff;
- `algorithms/reusable-agent-swarm-extraction/`: deterministic native-descriptor
  projection that keeps source identity and agreement-policy digest separate
  from runtime qualification.

## Does Not Own

Agent role definitions, Agent Swarm membership, live assignment, dispatch,
provider execution, acceptance, or authority.
