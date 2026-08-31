# Phase 20: Family Responsibility Standard

## Objective

Document one consistent project-structure rule without forcing every artifact
kind into an identical internal shape.

## Actions

1. add an `artifacts/` router for family, domain, unit, and native-descriptor
   ownership;
2. document Agent, Gate, Workflow, and Agent Swarm family boundaries;
3. allow `references/`, `scripts/`, `tests/`, `schemas/`, `skills/`, and
   `adapters/` only as companions to a native descriptor;
4. require one independently owned descriptor per Requirement, Concern, and
   Gate; permit only ref-only manifests or generated indexes across units;
5. keep mutable assignments, credentials, runtime handles, and execution
   evidence outside reusable source.

## Exit Evidence

- each family has a bounded README;
- the Agent Swarm responsibility is distinct from Agent Architecture and
  Workflow;
- a catalog cannot become the semantic owner of multiple independently
  evolvable units;
- Loop Architecture is a consumer context, not a required domain name in the
  four reusable families.
