# Phase 20: Component-Local Algorithm And Tool Migration

Status: completed on 2026-08-26.

## Objective

Move every deterministic mechanism beneath the component whose responsibility
it realizes and place only meaning-neutral validation utilities in the common
component specification surface.

## Actions

1. move routing, Workflow qualification, coordination closure, and material
   change algorithms under their owning components;
2. move the shared algorithm schema/checker under `components/spec/algorithms`;
3. move the deterministic evaluator and isolated unit runner under
   `components/spec/tools`;
4. update component and pattern refs without copying algorithm bodies;
5. remove the former top-level algorithm root after reference closure.

## Exit Evidence

- filesystem discovery finds algorithms through component directories;
- common tools can evaluate all component-local units without domain-specific
  branching;
- no active native ref targets `artifacts/loop-architecture/algorithms/**`.
