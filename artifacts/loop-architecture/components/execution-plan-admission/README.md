# Execution Plan Admission Component

## Responsibility

This Component converts the route's mode-level plan obligation and the native
Plan Execution Readiness projections into one exact, report-only admission
decision. It runs after six-mode routing and before domain/work-pattern or
execution-topology selection.

`loop` and `orchestration` require an exact selected plan, active phase, phase
entry decision, and readiness review. Every ref, digest, request revision, and
mode must agree. Missing, stale, blocked, or rescope evidence produces `hold`.
Other modes produce `not_required` and may not carry a fabricated plan binding.

The Component does not create or edit a plan, advance a phase, dispatch an
Agent, choose a Workflow pattern, grant authority, or accept an outcome. Those
responsibilities remain with their native owners.

## Owned Capability

- `component.json`: typed route, request, decision, algorithm, and validator ports;
- `algorithms/execution-plan-admission-resolution/`: deterministic admission;
- `research/execution-plan-admission-resolution.research.json`: source-to-rule trace;
- `compliance/requirements.json`: non-compensatory invariants.

## Downstream Meaning

A `ready` result only proves that the selected mode has coherent plan-entry
evidence. For orchestration it also declares the downstream evidence classes
that must later be satisfied: domain expertise coverage, Agent Architecture,
Agent Swarm, operation receipt, contribution ledger, validation, aggregation,
and settlement. It does not prove any of those operations occurred.
