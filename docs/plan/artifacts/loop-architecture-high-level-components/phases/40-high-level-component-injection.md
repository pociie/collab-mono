# Phase 40: High-Level Component Injection

## Objective

Make Loop Architecture a high-level consumer of reusable pattern and algorithm
artifacts.

## Actions

1. define `loop-architecture-component/v1` and composition shapes;
2. add execution-routing, Workflow-pattern-selection,
   Agent-architecture-coordination, and adaptive-control components;
3. bind every required pattern, algorithm, contract/checker, Skill, Tool, MCP,
   or external capability by typed ref;
4. inject reusable Agent Architecture and Agent Swarm descriptors from
   `artifacts/agents/**` and `artifacts/agent-swarms/**` without copying role or
   swarm policy meaning;
5. add one default high-level composition and explicit fallback/reassessment
   edges;
6. reject inline pattern tables, algorithm bodies, provider operations, and
   authority grants from component descriptors.

## Exit Evidence

- component injection refs resolve and match expected kinds;
- the composition is ordered, bounded, and authority-neutral;
- changing one injected unit does not require editing unrelated components.
