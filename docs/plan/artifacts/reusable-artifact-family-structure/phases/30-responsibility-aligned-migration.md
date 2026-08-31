# Phase 30: Responsibility-Aligned Migration

## Objective

Move current requirement-realization artifacts to their semantic owners and
add the missing reusable Agent Swarm artifact.

## Actions

1. move Agent profiles, Agent Architecture, and Agent context to
   `artifacts/agents/requirement-realization/`;
2. split functional requirements and concerns into one descriptor per unit
   under the primary Loop package; keep only a ref-only manifest when exact
   membership is needed;
3. split reusable Gate definitions into one unit per Gate under
   `artifacts/gates/**`; keep only a ref-only Gate-set manifest and leave exact
   Gate bindings with the consuming Loop;
4. move the high-level Workflow to `artifacts/workflows/**`;
5. add a provider-neutral Agent Swarm descriptor, schema, checker, and fixture
   under `artifacts/agent-swarms/**`;
6. remove `loop-architecture` prefixes from the migrated reusable Agent,
   Agent Architecture, Workflow, Gate-catalog, and Agent Swarm identities where
   those prefixes do not express semantic ownership.

## Exit Evidence

- the old Agent context and old Workflow paths are absent;
- all four reusable families have native descriptors;
- no live assignment, provider handle, or authority grant enters the new
  descriptors.
