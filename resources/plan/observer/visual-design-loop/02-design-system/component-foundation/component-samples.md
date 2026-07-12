# Component Samples

This document defines sample data used by `component-workbench.html`.

The goal is to make every important component visible as a realistic UI sample, not only as a slot list.

## Runtime Sample

| Field | Value |
|---|---|
| confidence score | `0.45` |
| threshold | `0.70` |
| decision | `blocked` |
| missing context | `route contract`, `approval policy` |
| risks | `context insufficient`, `approval gate unresolved` |
| recommended agents | `context-reviewer`, `architecture-boundary-reviewer` |
| required approval | `workspace write approval` |

## Context Inspection Sample

| Field | Value |
|---|---|
| status | `partial` |
| missing context | `route contract`, `test evidence` |
| risky context | `stale manifest snapshot` |
| misplaced context | `approval policy in run notes` |
| budget used by kind | `sourceRefs: 82%`, `traceEvents: 71%`, `docs: 38%` |
| exceeded kinds | `sourceRefs` |
| recommendation | `request route contract and approval policy before proceeding` |

## Context Sufficiency Sample

| Field | Value |
|---|---|
| status | `insufficient` |
| missing candidates | `route contract`, `approval policy`, `module test evidence` |
| rationale | `execution confidence is below threshold and required approval is unresolved` |
| reviewed | `run trace`, `manifest snapshot`, `workflow quality profile` |

## Static Module Sample

| Field | Value |
|---|---|
| module | `agent-runtime/context-inspection` |
| module score | `45` |
| fan-in | `18` |
| fan-out | `42` |
| instability | `0.72` |
| cycle | `yes` |
| hotspot | `high` |
| test file count | `3` |
| test ratio | `12%` |
| fitness status | `at-risk` |
| generated ignored count | `4` |
| compatibility wrapper count | `2` |
| deprecated alias count | `3` |
| domain/application/adapter count | `9 / 14 / 21` |

## Runtime Trace Sample

| Event | Status | Evidence | Time |
|---|---|---|---|
| confidence gate failed | `critical` | `ExecutionConfidenceReport.score 0.45 < threshold 0.70` | `09:42` |
| context inspection completed | `partial` | `missingContext: route contract, approval policy` | `09:44` |
| route observation requested context | `required` | `RoutingObservation.outcome: context_requested` | `09:45` |
| approval gate opened | `blocked` | `CoordinationRequest.controlSurface: workspace approval` | `09:46` |
| static risk correlated | `at-risk` | `fan-out 42, instability 0.72, test ratio 12%` | `09:48` |

## Recommendation Sample

| Field | Value |
|---|---|
| target | `agent-runtime/context-inspection` |
| proposed change | `split context budget policy from inspection report assembly` |
| rationale | `runtime confidence and context budget warnings correlate with high fan-out and low test ratio` |
| evidence | `ExecutionConfidenceReport`, `ContextInspectionReport`, `module static analysis` |
| impact | `high` |
| effort | `medium` |
| confidence | `0.76` |
| required approval | `architecture boundary change` |

## Coordination Sample

| Field | Value |
|---|---|
| kind | `approval_gate` |
| status | `required` |
| recommended action | `review workspace write approval` |
| control surface | `workspace approval panel` |
| responses | `pending reviewer response` |

## Vibe-Coding Handles

Each rendered component should expose visible tuning handles:

- density and row rhythm
- marker prominence
- row treatment strength
- time column width
- evidence note length
- source reference visibility
- raw trace technical tone
- action button prominence
- chart restraint
- recovery copy clarity
