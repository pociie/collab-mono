# Cycle 07 — Operational-Continuity Routing Component

## Input fingerprint

Typed ports and obligations from cycles 03–06.

## Change

Implement a report-only Python Component that selects required operational Loops,
an available Workflow, and interaction obligations from normalized engineering
situation facts. Preserve unknown/conflicting facts and deterministic reason codes.

## Acceptance

Schema fixtures and unit tests prove deterministic selection, hold, clarification,
and negative-authority behavior. No runtime handle or prompt body is persisted.

## Validation and handoff

Run package-local Python tests and schema checks. Pass output to cycle 08.
