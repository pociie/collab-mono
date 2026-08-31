# Phase Workflow Composition Contract

## Purpose

`phase-workflow-composition/v1` is the small report-only manifest that composes
existing phase-level responsibilities by reference. It replaces the semantic
bundle formerly described by `loop-phase-workflow-candidate/v2`.

The high-level `workflow-composition/v1` owns composition among reusable Loops.
This contract binds one primary Loop's phase realization to its Loop-local
Workflow pattern, Agent Architecture, Agent profiles or dynamic Agent contract,
exact Gate bindings, supporting capabilities, contracts/checkers,
runtime-evidence contract, execution binding, delivery adapter, and convergence
contract.

## Responsibility Boundary

The manifest owns only exact reference composition and one bounded phase
identity. Referenced owners retain all semantics. The manifest must not copy
role bodies, prompts, commands, Hook catalogs, tool grants, runtime state,
provider details, acceptance, or settlement evidence.

Capability bindings support the primary Loop through an application port and
qualification boundary. They do not prove current availability or grant an
effect.

## Compatibility

`../loop-phase-workflow-candidate.md` remains a short compatibility router for
historical v2 readers. New source and machine consumers use
`phase-workflow-composition/v1`. Historical immutable evidence may retain the
old identity but cannot be used as current activation input without explicit
migration.

## Files And Validation

- schema: `schemas/phase-workflow-composition.schema.json`;
- example: `examples/phase-workflow-composition.example.json`;
- checker: `scripts/check_phase_workflow_composition.py`;
- tests: `scripts/test_phase_workflow_composition.py`.

```sh
python3 artifacts/workflows/spec/phase-workflow-composition/scripts/check_phase_workflow_composition.py
python3 artifacts/workflows/spec/phase-workflow-composition/scripts/test_phase_workflow_composition.py
```

Passing proves reference and separation invariants only. It grants no phase,
execution, capability, authority, approval, acceptance, integration, or
settlement effect.
