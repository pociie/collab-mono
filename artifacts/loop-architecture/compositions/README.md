# Loop Architecture Compositions

A composition is the Loop Architecture high-level controller Workflow. It
binds a runtime-only prompt-derived request, activates stages from the
six-mode route, resolves reusable artifact coverage, selects a Workflow
pattern and an Agent Architecture/Agent Swarm topology, connects compatible
data and artifact ports, derives a reusable Workflow frontier, and declares
bounded material-change reassessment plus successor-topology disposition.
It does not inline any prompt body, reusable artifact semantics, pattern,
algorithm, Agent role, Swarm member, or runtime state.

A request-scoped consumer uses the default Composition's
`request-execution-expression/v1` projection to account explicitly for every
request semantic unit and every closed Composition surface. The projection is
an exact-partition view only: it records `not_required`, `hold`, and
`superseded` rather than treating absence as a decision, and it creates no new
semantic owner or runtime effect.

Consumers use the composition through domain concerns rather than treating
each decision stage as a separate top-level capability. A domain concern is a
composition-local grouping only: every selected stage belongs to exactly one
group, task-specific extracted artifacts are excluded, and each Component
retains its native ports, owner, validation, and failure disposition.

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
  -> intent and reasoning control
  -> capability and work-pattern resolution
  -> execution structure and coordination
  -> execution lifecycle and adaptation
  -> explicit hold resolution through technical, external, bounded HITL,
     task-local, native-owner reassessment, or post-settlement RSI boundaries
  -> optional finite RSI candidate automation and conditionally invocable
     source-promotion operation under exact standing authority and receipts
```

`communication` and `investigation` stop after artifact reuse when no execution
topology is needed. `session_control` stops after routing. `single_task`,
`loop`, and `orchestration` may activate the complete topology, coordination,
Workflow, and reassessment path. Route activation grants no authority or
runtime effect.
