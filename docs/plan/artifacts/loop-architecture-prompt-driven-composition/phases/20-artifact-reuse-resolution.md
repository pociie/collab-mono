# Phase 20: Artifact Reuse Resolution

- Status: completed

## Objective

Add a component-owned deterministic resolver that covers functional concerns
with compatible, qualified reusable artifacts and emits explicit capability
gaps when coverage is incomplete.

## Exit Evidence

- component, compliance, research, schemas, Python implementation, evaluation
  cases, and unit tests exist;
- selection is deterministic, order-invariant, package-independent, and
  authority-neutral.

## Result

`artifact-reuse-resolution` owns the concern-coverage algorithm, structured
research, schemas, exact digest cases, compliance, and focused tests. Missing
coverage remains an explicit capability gap, `require_context`, or `hold`.
