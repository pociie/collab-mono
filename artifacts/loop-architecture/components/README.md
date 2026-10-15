# Loop Architecture Components

This root owns reusable high-level control components. Each component is one
cohesive change boundary containing its typed ports, compliance requirements,
research trace, deterministic decision mechanism, schemas, evaluation cases,
and unit tests. It co-locates its independently selectable policy Patterns and
references injected Agent Architecture or Agent Swarm artifacts without
copying their meaning.

```text
components/<unit>/
  component.json
  README.md
  patterns/<policy-unit>/<native descriptor>
  compliance/requirements.json
  research/<algorithm>.research.json
  algorithms/<algorithm>/
    algorithm.json
    implementation.py
    schemas/{input,output}.schema.json
    evaluation/cases.json
    tests/test_implementation.py
```

`components/spec/` owns only common descriptor contracts, Pattern envelopes,
structural checkers, and meaning-neutral evaluation tools. It is not a semantic
catalog.

A directory is a native high-level component only when it owns a conforming
`component.json` and its exact `complianceRef`. A compatibility migration,
harness support bundle, or collection of scripts placed under this root does
not become a high-level component by location alone; migrate it through a
separate responsibility decision before adding it to a composition.

The default component set is:

- `execution-routing`: resolves the six-mode route;
- `execution-plan-admission`: requires an exact roadmap, executable phase,
  readiness review, request revision, and content digests for `loop` and
  `orchestration`, while emitting explicit `not_required` for other modes;
- `artifact-reuse-resolution`: maps prompt-derived concerns to qualified,
  distributed reusable artifact refs and explicit capability gaps;
- `work-pattern-context-resolution`: projects a timely rubric assessment of
  task-domain and work-pattern requirements into explicit Workflow, topology,
  coordination, and pattern-gap evidence without owning domain truth or
  promotion;
- `execution-topology-requirement`: resolves whether the routed work needs no
  separate topology, one static Agent Architecture, or an Agent Architecture
  plus Agent Swarm from observable role and operation-capability facts;
- `agentic-architecture`: resolves the framework execution shape from
  component-owned Workflow-pattern policies only when the topology requirement
  activates it;
- `agent-execution-topology-selection`: projects qualified reusable Agent Swarm
  candidates from distributed native descriptors, then selects a compatible
  Agent Architecture, Workflow pattern, coordination policy, and Agent Swarm
  pair;
- `agent-architecture-coordination`: binds a reusable Agent Architecture and
  Agent Swarm selected by the topology component to the coordination policy,
  resolves all six pattern-specific coordination plans, checks closure, and
  reports whether an Architecture-plus-Swarm selection is backed by actual
  acknowledged contributions, communication, validation, aggregation, and
  settlement evidence;
- `workflow-execution-coordination`: derives a deterministic ready frontier,
  holds, and convergence disposition from an immutable reusable Workflow graph
  plus exact topology bindings or explicit `not_required` states and
  observations;
- `work-queue-coordination`: derives a bounded persistent lane frontier so a
  settled lane can start its next qualified Workflow invocation without a
  global barrier, while changed framework revisions are adopted at safe lane
  boundaries and exact rubric/reward bindings survive;
- `adaptive-execution-control`: detects material changes, requests a successor
  routing revision, classifies coverage-gap and explicit-hold resolution,
  projects bounded HITL and post-settlement RSI candidates, admits finite RSI
  candidate automation and standing-authority source-promotion operation
  candidates, and resolves a compatible successor topology plus maximum-
  coverage pending-work reallocation candidate. It never performs the source
  effect.

The default Composition presents its selected Components through four broader
domain concerns: intent and reasoning control, capability and work-pattern
resolution, execution structure and coordination, and execution lifecycle and
adaptation. Those groups are the normal consumer-facing configuration surface;
the Component directories remain separate because their ports, algorithms,
failure dispositions, validation, and owners evolve independently.

Only Components selected as Composition stages enter that domain view.
Task-specific extracted artifacts, support-only bundles, generated evidence,
provider adapters, and optional Components such as persistent work-queue
coordination remain outside the default grouping until a Composition selects
them explicitly. Directory placement alone never promotes one of those units
into the default architecture.

Components are report-only and grant no authority, approval, acceptance,
settlement, or runtime effect.

## Agent Subject Operation Boundary

A Component descriptor owns decision semantics; an Agent operating it owns one
bounded outcome. Before material inspection, composition, or change, bind the
Agent Agency and exact Component or Composition candidate through
`reusable-artifact-operation-request/v2`. The binding names success evidence,
protected constraints, non-goals, lifecycle intent, discovery limits,
validation, and material-change triggers without prescribing the Agent's plan
or action vocabulary.

Inside that envelope, the Agent may choose methods, follow evidence across an
admitted relationship, preserve dissent, and propose a smaller owner-aligned
correction. It must not infer that a related Artifact is in scope, create a new
Component to avoid a hold, rewrite a native Artifact's meaning, or treat a
checker result as acceptance. A change to purpose, native owner, port contract,
public consumer, authority/effect boundary, selected route/topology, or source
revision is a material change and returns to the structural owner for
reassessment.

Responsibility classes retain their framework meaning: a `specialist` supplies
bounded evidence, a `builder` changes only the admitted unit and runs focused
validation, a `validator` checks independently without rewriting the candidate,
an `integration_owner` delivers only accepted output, and an `orchestrator`
coordinates boundaries without silently reimplementing them. Once the bound
success and validation evidence exists, operation stops; adjacent improvements
remain unexecuted follow-up.
