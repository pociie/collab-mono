# Loop Architecture Compositions

A composition is the Loop Architecture high-level controller Workflow. It
binds a runtime-only prompt-derived request, activates stages from the
six-mode route, resolves reusable artifact coverage, selects a Workflow
pattern and an Agent Architecture/Agent Swarm topology, connects compatible
data and artifact ports, derives a reusable Workflow frontier, and declares
bounded material-change reassessment plus successor-topology disposition.
It does not inline any prompt body, reusable artifact semantics, pattern,
algorithm, Agent role, Swarm member, or runtime state.

Native units use `compositions/<unit>/composition.json`. The default
composition discovers candidates through distributed family descriptors; it
does not maintain one artifact catalog. Candidate Agent Architectures and
Agent Swarms are injected into topology selection, while coordination receives
only the compatible selected pair. Their roles, members, qualification, and
runtime activation remain owned outside the composition.

The default flow is:

```text
prompt-work-request ref + distributed artifact-candidate projection
  + immutable Workflow snapshot when execution-bearing stages are eligible
  -> six-mode route and stage eligibility
  -> functional-concern artifact reuse plan
  -> Workflow-pattern selection
  -> Agent Architecture + Agent Swarm pair selection
  -> pattern-specific bounded coordination plan and closure
  -> Workflow frontier, holds, and convergence disposition
  -> explicit hold resolution through technical, external, bounded HITL,
     task-local, native-owner reassessment, or post-settlement RSI boundaries
  -> optional finite RSI candidate automation and conditionally invocable
     source-promotion operation under exact standing authority and receipts
  -> successor-revision reassessment, topology transition, and pending-work matching
```

`communication` and `investigation` stop after artifact reuse when no execution
topology is needed. `session_control` stops after routing. `single_task`,
`loop`, and `orchestration` may activate the complete topology, coordination,
Workflow, and reassessment path. Route activation grants no authority or
runtime effect.
