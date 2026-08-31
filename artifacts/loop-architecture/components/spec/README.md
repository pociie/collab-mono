# Loop Architecture Component Spec

`loop-architecture-component/v1` is a reusable component template. It declares:

- typed input and output ports;
- artifact ports with accepted roots, expected kinds, cardinality, and fallback;
- optional reusable defaults that a composition must still bind explicitly;
- one exact component-local compliance descriptor and failure disposition.

Semantic or multi-dimensional decisions may inject a `decision_rubric`
separately from the Component's deterministic `architecture_algorithm`. The
rubric defines applicable questions, anchors, evidence, and timing. The
algorithm validates or projects the resulting assessment without inventing
missing meaning. Neither side grants authority or compensates for a failure in
the other.

`loop-architecture-component-compliance/v1` owns the required port IDs, local
algorithm refs, qualification checks, invariants, refusals, and package/runtime
exclusions. `component-algorithm-research/v1` joins research sources to stable
implementation requirement IDs and exact evaluation cases.

`patterns/` owns the meaning-neutral `architecture-pattern/v1` envelope,
schema, and structural checker. Pattern policy bodies remain beneath their
owning Component's `patterns/**` directory and bind back through exact
`componentRef`; this spec directory contains no policy catalog.

Agent roles and swarm membership remain owned by their injected descriptors.
An artifact port never transfers authority from the referenced artifact.
`zero_or_one` cardinality is reserved for an optional exact binding, such as an
Agent Swarm omitted by an `architecture_only` topology; it is not an open
candidate set or permission to infer a missing artifact.

Validate with:

```sh
node artifacts/loop-architecture/components/spec/scripts/check_loop_architecture_components.cjs
node artifacts/loop-architecture/components/spec/scripts/test_loop_architecture_components.cjs
node artifacts/loop-architecture/components/spec/patterns/scripts/check_architecture_patterns.cjs
node artifacts/loop-architecture/components/spec/patterns/scripts/test_architecture_patterns.cjs
node artifacts/loop-architecture/components/spec/algorithms/scripts/check_component_algorithms.cjs
python3 artifacts/loop-architecture/components/spec/tools/evaluate_component_algorithms.py
```
