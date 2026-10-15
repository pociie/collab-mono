# Reusable Artifacts

`artifacts/` contains source-managed capabilities that can be reused without a
live assignment or provider session. Organize a reusable source as:

```text
family/domain/unit/native descriptor
```

- `family` identifies the artifact type and its responsibility contract;
- `domain` identifies the reusable concern, never the framework that happened
  to introduce it;
- `unit` is the smallest independently reviewable, versionable, and removable
  capability;
- the native descriptor owns that unit's meaning in the format appropriate to
  its family.

For example, one Gate is
`gates/requirement-realization/requirement-admission/gate.json`; it is not one
entry inside a framework-wide Gate catalog.

## Family Boundaries

| Family              | Native responsibility                                                                                                               |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `loop-architecture` | provider-neutral high-level control Components, their deterministic mechanisms, and Composition wiring without runtime authority    |
| `agent-loop`        | functional requirements, public ports, bounded iteration, recovery, convergence, and settlement                                     |
| `agents`            | reusable role responsibility, bounded Agency, and static Agent Architecture topology                                                |
| `agent-swarms`      | bounded role selection, member Agency, dispatch, concurrency, aggregation, stop, and settlement                                     |
| `workflows`         | inter-Loop ordering, branching, typed handoff, join, terminal output, and convergence only                                          |
| `gates`             | reusable conditions plus ref-attached Gate Hook timing and evidence protocols                                                       |
| `knowledge`         | reusable claims, guidance, provenance, and conflict-aware references                                                                |
| `external`          | sanitized, versioned facts about externally owned domains and providers                                                             |
| `plugins`           | independently versioned native-capability packages with local discovery, host projections, rubric, lifecycle policy, and validation |

## Unit And Manifest Rule

Do not accumulate independently evolvable Requirements, Concerns, Gates, Agent
profiles, or external facts as inline declarations in one catalog. Give each
meaning owner its own unit descriptor. When exact membership is required, a
source manifest may contain portable refs and envelope metadata only. It must
not repeat the referenced units' policy, responsibility, or lifecycle meaning.

A generated index may provide discovery and search views, but is never the
semantic owner. A Workflow or Agent Swarm may remain one descriptor because it
is itself one composition unit; it references Agents, Loops, and Gates instead
of embedding their definitions.

## Companion Surfaces

A unit may add `README.md`, `references/`, `schemas/`, `scripts/`, `tests/`,
`skills/`, `adapters/`, or `examples/` when declarative source alone cannot
validate or operate the responsibility. Companion code validates, adapts, or
operates the native descriptor; it must not silently become a second meaning
owner.

Mutable assignments, credentials, current worker handles, provider sessions,
and retry state belong under `.collab/memory/**`. Sanitized immutable execution
evidence belongs under `.collab/artifacts/**`, not in reusable artifact units.

An Agent operating one of these units remains an objective-owning subject, not
the semantic owner of every related artifact. Bind its exact target unit,
requested outcome, success evidence, non-goals, discovery budget, validation,
and stop conditions before material inspection or change. The Agent may choose
its method inside that boundary and may report adjacent findings, but only the
native owner may admit a responsibility, public-interface, consumer, lifecycle,
or cross-unit expansion.
