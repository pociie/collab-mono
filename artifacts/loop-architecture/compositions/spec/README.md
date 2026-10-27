# Loop Architecture Composition Spec

`loop-architecture-component-composition/v2` describes a prompt-driven,
report-only high-level controller Workflow. It requires:

- a runtime-only prompt-derived input envelope with no prompt body;
- a runtime-only distributed artifact-candidate projection bound to the reuse
  resolver;
- all six routing modes and their exact active-stage projections;
- distributed native Loop, Workflow, Gate, Agent, Agent Swarm, knowledge, and
  external family handling without a central catalog;
- Skill, Tool, and MCP fallback responsibilities for residual capability gaps;
- one composition-local domain-concern grouping in which every stage appears
  exactly once, every concern spans at least two stages, task-specific
  extracted artifacts are excluded, and native Component ownership is retained;
- one stage per component and typed component/data dependencies;
- every component artifact port to be bound exactly once; and
- a bounded successor-revision material-change reassessment edge.

For request-scoped consumption, the default Composition additionally owns the
report-only `request-execution-expression/v1` projection contract. Its
deterministic checker derives and exactly partitions request semantic units,
stages, domain concerns, exposed outputs, Artifact families, capability
fallbacks, and native execution boundaries. This projection does not change
the static Composition schema or become a central owner of the referenced
semantics.

An artifact-port binding is either a static reusable artifact reference or a
compatible artifact reference produced by an upstream component. Agent
coordination must receive its Agent Architecture and Agent Swarm from topology
selection rather than a fixed composition-local choice.

The checker rejects unresolved or kind-incompatible injections, candidate
Agent Architecture/Agent Swarm mismatches, direct topology bypass, route/stage
drift, missing or multiply grouped domain stages, missing ports, cyclic
dependencies, central-catalog activation, package dependencies, and inline
prompt, semantic, or runtime bodies.

```sh
node artifacts/loop-architecture/compositions/spec/scripts/check_loop_architecture_compositions.cjs
node artifacts/loop-architecture/compositions/spec/scripts/test_loop_architecture_compositions.cjs
node --test artifacts/loop-architecture/compositions/default-ai-execution-control/scripts/test_request_execution_expression.cjs
```
