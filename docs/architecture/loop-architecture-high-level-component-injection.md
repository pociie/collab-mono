# Loop Architecture High-Level Component Injection

## Decision

Loop Architecture is a high-level composition framework. It owns its framework
routing patterns, Workflow patterns, coordination patterns, algorithms,
component ports, injected-artifact compatibility, ordering, fallback,
reassessment, and non-authority boundaries. It does not own reusable Agent
Profile, Agent Architecture, or Agent Swarm meaning merely because those
elements are used by a Loop.

The reusable placement rule is:

```text
loop-architecture/components/<unit>/
  component.json
  patterns/<policy-unit>/<native descriptor>
  compliance/requirements.json
  research/<algorithm>.research.json
  algorithms/<algorithm>/algorithm.json
loop-architecture/components/spec/patterns/
  schemas/architecture-pattern.schema.json
  scripts/check_architecture_patterns.cjs
loop-architecture/compositions/<unit>/composition.json
agents/<domain>/architectures/<architecture>.json
agent-swarms/<domain>/<unit>/swarm.json
```

Each independently evolvable meaning has one descriptor. A high-level
component owns its internal patterns and algorithms, and injects external
reusable Agent Architecture and Agent Swarm artifacts by typed ref without
copying their rules.

## Current Concern And Algorithm Audit

| Concern                     | Current compatibility surface                                                                          | Mechanism that must be represented                                                                  | Target semantic owner                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| six-mode routing            | AI execution routing policy/catalog and operation governance                                           | required-fact validation, non-compensatory blockers, mode eligibility, tie-break, `require_context` | `components/execution-routing` + injected routing policy                                             |
| Agentic Architecture        | distributed Workflow-pattern descriptors and phase-pattern vocabulary                                  | compatibility, activation evidence, disqualifiers, simplest-sufficient selection                    | `components/agentic-architecture` + injected Workflow-pattern policies                               |
| collaboration coordination  | Agent Coordination Policy contract and pattern catalog                                                 | channel topology, delivery/acknowledgement, agreement closure, dissent, timeout, escalation         | `components/agent-architecture-coordination` + injected policy                                       |
| adaptive execution          | adaptive architecture transition and mode-transition contracts                                         | material-change detection, reclassification, successor revision, stop-on-repeat                     | `components/adaptive-execution-control`                                                              |
| Agent execution composition | reusable Agent Architecture and Agent Swarm families                                                   | static responsibility topology plus bounded dynamic participant selection and settlement            | injected `artifacts/agents/**` and `artifacts/agent-swarms/**` refs                                  |
| runtime realization         | Tool adapters, Skills, MCP bindings, external capability profiles                                      | exact invocation, version/capability probe, effect reconciliation, read-back                        | referenced Tool/Skill/MCP/external artifact, never an inline command                                 |
| validation and evidence     | schemas, checkers, rubrics, runtime evidence contracts                                                 | structural validation, negative cases, exact candidate binding, outcome join                        | Contract/Checker refs and runtime-evidence shape refs                                                |
| Gate/Hook lifecycle binding | Gate definitions, ref-only `hookAttachments`, native Gate Hook protocols, and exact binding selections | keep condition and normalized decision separate from Hook timing, failure behavior, and receipt     | native Gate + `artifacts/gates/hooks/**` + owning Loop/Workflow binding; no new high-level component |

Earlier package records were migration evidence only. New patterns,
algorithms, components, and compositions neither import nor reference them.

## Research Material Placement

Research is kept beside the component that consumes it, not in a central
algorithm catalog. Each `*.research.json` distinguishes owner policy, reusable
policy, injected-artifact contracts, and general evaluation method. A source
entry records extracted facts and limitations; a requirement entry binds those
facts to `implementation.py#resolve` and exact local evaluation case IDs.

| Component                         | Primary repository evidence                                                                                                          | Implementation questions answered                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `execution-routing`               | pre-route governance, native six-mode routing policy, algorithm-evaluation knowledge                                                 | required facts, non-compensatory blockers, least-cost eligibility, non-authority              |
| `agentic-architecture`            | pre-route pattern lifecycle, pattern contract, six independent Workflow-pattern descriptors, algorithm-evaluation knowledge          | eligibility, activation evidence, disqualifiers, stable cost tie-break, coordination binding  |
| `agent-architecture-coordination` | delivery/closure governance, coordination pattern contract, Agent Architecture and Agent Swarm specs, algorithm-evaluation knowledge | acknowledgement, attributable dissent/outcomes, timeout behavior, per-participant settlement  |
| `adaptive-execution-control`      | pre-route reassessment rules, adaptive transition governance, native routing policy, algorithm-evaluation knowledge                  | material paths, repeated fingerprint suppression, earliest owner, successor-only reassessment |

General algorithm-engineering material informs repeatability, input
immutability, permutation behavior, counterexamples, and separated validity
checks. It does not define repository policy or grant promotion authority.

## What The Composition Guide Cannot Express By Itself

`loop-architecture-artifact-composition.md` can explain ownership and show a
conceptual graph, but prose alone cannot provide:

1. an executable decision order with exact inputs, blockers, tie-breaks, and
   closed outputs;
2. versioned compatibility between a routing decision, Workflow pattern,
   coordination policy, and algorithm realization;
3. negative validation for missing activation evidence, unresolved dissent,
   unbounded rounds, stale revisions, or unsupported runtime capabilities;
4. an exact realization boundary distinguishing the native Python decision
   engine from input adapters, Tool/Skill/MCP effects, and human decision
   support;
5. digest- or revision-bound reassessment after a material objective, effect,
   dependency, capability, or lifecycle change;
6. machine-checkable proof that high-level components reference semantic
   owners instead of duplicating catalogs or embedding provider commands.

Those concerns require native descriptors, local input/output schemas, pure
Python decision engines, deterministic evaluation cases, unit tests, and typed
implementation refs. Runtime evidence remains outside reusable source.

## Artifact Responsibilities

### Architecture Pattern

`architecture-pattern/v1` owns a reusable declarative policy. Its `domain` is
one of `routing`, `workflow`, or `coordination`.

- Routing owns input dimensions, decision order, blocker classes, eligible
  outputs, and reassessment triggers.
- Workflow owns one stable dependency/aggregation kernel, activation evidence,
  disqualifiers, output shape, and coordination-policy ref.
- Coordination owns topology, delivery semantics, agreement mechanism,
  acknowledgement, dissent, stop, escalation, and settlement requirements.

It does not own executable code, live assignment, authority, provider choice,
or runtime receipts. Its exact `componentRef` binds the policy to the
framework capability that realizes it; routing, Workflow, and coordination
patterns bind their corresponding components instead of becoming parallel
component owners.

### Architecture Algorithm

`architecture-algorithm/v1` is owned beneath the high-level component whose
responsibility it realizes. It contains one bounded mechanism and one native
Python implementation unit:

- exact inputs and outputs;
- deterministic or explicitly bounded mechanism class;
- invariants and non-compensatory failure states;
- step ordering and stop conditions;
- `implementation.py#resolve`, local input/output schemas, exact evaluation
  cases, and unit-test refs;
- an exact component ref, adjacent research ref, and stable implementation
  requirement IDs;
- limitations, fallback, and promotion boundary.

Qualification proves only pure decision behavior: exact output, repeatability,
input immutability, typed negative cases, and where applicable input-order
invariance. It does not prove that a runtime adapter can collect trustworthy
inputs or perform an effect. Tool, Skill, MCP, provider, and human-decision
boundaries remain separately admitted capabilities.

### Loop Architecture Component

`loop-architecture-component/v1` owns:

- a high-level responsibility and typed input/output ports;
- required injected artifacts and their expected kinds;
- fallback disposition when an injected capability is unavailable;
- one adjacent compliance descriptor for required ports, local algorithms,
  invariants, qualification checks, and prohibited responsibilities;
- one structured research descriptor per algorithm, joining source facts to
  implementation and evaluation case IDs;
- component-local algorithms and evidence outputs;
- explicit non-authority.

The `component.json` descriptor must not contain routing predicates,
Workflow-pattern bodies, coordination round rules, algorithm steps, provider
commands, or live runtime state. Those algorithm steps live only in the local
algorithm descriptor and pure implementation, while independently reusable
pattern bodies remain under `patterns/**`.

## Default High-Level Components

```text
execution-routing
  -> artifact-reuse-resolution
  -> agentic-architecture
  -> agent-execution-topology-selection
  -> agent-architecture-coordination
  -> selected execution envelope

material change
  -> adaptive-execution-control
  -> reassess from execution-routing with a successor revision
```

| Component                            | Injected semantic artifacts                                                                                            | High-level output                                                            |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `execution-routing`                  | six-mode routing policy + route-resolution algorithm                                                                   | evidence-bound mode decision or `require_context`                            |
| `artifact-reuse-resolution`          | distributed reusable-artifact candidates + reuse-resolution algorithm                                                  | qualified reuse plan and explicit capability gaps                            |
| `agentic-architecture`               | six independent Workflow-pattern policies + qualification algorithm                                                    | Agentic Architecture decision, selected policy, and activation-evidence gaps |
| `agent-execution-topology-selection` | reusable Agent Architecture/Agent Swarm candidates + topology-selection algorithm                                      | compatible selected Architecture/Swarm pair                                  |
| `agent-architecture-coordination`    | selected pattern's coordination policy + coordination-closure algorithm + reusable Agent Architecture/Agent Swarm refs | bounded coordination envelope and dissent/stop requirements                  |
| `adaptive-execution-control`         | adaptive-reassessment algorithm + transition/checkpoint contracts                                                      | no-change, hold, or successor-revision reassessment request                  |

The composition is reusable configuration, not execution evidence. It cannot
activate workers, change a phase, approve output, integrate changes, settle
resources, or perform an external effect.

Gate/Hook coupling does not add another high-level component. The
`artifact-reuse-resolution` component may select a reusable Gate whose
definition attaches compatible native Gate Hooks, but it does not extract
those attachments into a parallel high-level stage. The consuming Loop or
Workflow binds the Gate to the protected stage, edge, resource, or effect and
selects attachment ids on that exact binding. Gate evaluation and Hook receipt
remain separate outputs.

## Injection Contract

Every injected binding contains:

- a stable binding ID and artifact role;
- an exact repository-relative `artifactRef`;
- an `expectedKind` checked against the referenced descriptor;
- whether the binding is `one`, `one_or_more`, or `selected_one`;
- an unavailable disposition such as `hold`, `require_context`, or
  `human_decision_support`;
- an exact native Python implementation and evaluation ref for algorithm
  bindings.

The component checker rejects unresolved refs, kind mismatch, duplicate
bindings, package catalogs used as native pattern refs, inline semantic bodies,
runtime handles, commands, credentials, authority effects, and cyclic default
composition edges.

## Package-Independent Algorithm Boundary

The six native algorithms do not use package catalogs, generated registry
code, or package checkers. Each unit is co-located with its owning component and
contains its descriptor, Python decision engine, input/output schemas,
evaluation cases, and unit tests. Adjacent research descriptors preserve the
source facts, limitations, stable implementation requirement IDs, and exact
case coverage. A structure check rejects package refs, cross-component
algorithm ownership, unresolved research links, and package imports.

Physical deletion of unrelated package files remains separate work because
other consumers may still depend on them. That retirement requires exhaustive
consumer closure, replacement parity, rollback, independent validation, and
owner acceptance; it is not a dependency of the new algorithm surface.

## Change Rules

1. Change an independently reusable pattern in its native pattern directory.
2. Change an algorithm, its compliance, and research trace inside the owning
   component directory; do not create a parallel global algorithm owner.
3. Update the output digest fixtures and tests only when an accepted
   input/output, invariant, failure state, or tie-break change intentionally
   changes deterministic behavior.
4. Add a Tool, Skill, MCP, or external binding outside the pure decision engine
   when input collection or an effect is required; never embed a command in the
   component or algorithm.
5. Preserve unknown, conflicting, unavailable, and dissenting evidence.
6. Treat all descriptors and checks as `authorityEffect: none`.

## Implemented Validation Boundary

As of 2026-08-26, the native surface contains 13 pattern units, 4 high-level
components with 4 component-owned Python algorithm units, and 1 composition.
Every component has a checked compliance descriptor and every algorithm has a
research-to-implementation-to-case trace. The algorithm
evaluator runs 16 cases and verifies exact output digests, repeatability, input
immutability, schema conformance, typed negative behavior, and relevant input
order invariance. Per-unit Python tests add 16 behavioral checks.

Focused validation and repository typecheck pass. Repository-wide central
fitness still reports historical package evidence whose accepted digests or
baseline commits predate the current structure. Those records are not runtime
or semantic dependencies of the new surface and must be revised through a
separate evidence-migration and acceptance slice rather than silently resealed.
