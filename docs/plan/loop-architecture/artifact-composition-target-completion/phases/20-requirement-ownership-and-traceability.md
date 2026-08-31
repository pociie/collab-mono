# Phase 20: Requirement Ownership And Traceability

## Owner And Goal

The Loop Architecture Agent context makes a primary Loop declaration the
semantic source and keeps its cohesive requirement catalog and Workflow
realization view mutually consistent.

## Outputs

- concern and functional-requirement catalogs under
  `artifacts/agents/loop-architecture/catalogs/`;
- a context-local checker and negative tests without a new package contract;
- direct consistency checks across Loop declarations, the context catalog, and
  Workflow realization bindings without a generated semantic copy;
- cross-owner validation for Loop, local Workflow, Agent Architecture, Agent,
  Gate, Contract/Checker, output, and runtime-evidence refs.

## Validation And Exit

Every requirement occurs in one Loop manifest, one context catalog record, one
Workflow node, one realization binding, and one output mapping. Missing
fragments, owner disagreement, invented Workflow requirements, and duplicate
Loop owners must fail.
