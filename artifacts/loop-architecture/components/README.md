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
  resolves all six pattern-specific coordination plans, and checks closure;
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

Components are report-only and grant no authority, approval, acceptance,
settlement, or runtime effect.
