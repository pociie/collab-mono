# Agent Engineering External Tool Surface Roadmap

## Purpose

Make externally owned CLI, API, MCP and connected-app information usable by
agent engineering without copying provider manuals into common architecture,
turning tool visibility into authority, or storing runtime-private state in
tracked artifacts.

This is the selected follow-up to the existing external-tool-context baseline.
It does not replace that baseline and does not select runtime execution.

## Structural Decision

- Purpose: `design + implement + validate`
- Effect: `local_mutation`
- Output: `validated_candidate`
- Temporal shape: bounded `multi_phase`
- Contribution: `one_owner`
- Uncertainty/risk: `medium / medium`
- Selected workflow: `loop` with an ordered `pipeline`; validation is a
  distinct report-only stage.
- Authority effect: `none`

## Phase Order

| Order | Phase | Outcome | Successor gate |
| --- | --- | --- | --- |
| 1 | [Boundary and document convention](phases/10-boundary-and-document-convention.md) | problem model, source taxonomy and project reference | responsibilities and residual schema gaps are explicit |
| 2 | [Source-managed skill and role binding](phases/20-source-managed-skill-and-role-binding.md) | reusable skill, prompt contract, advisory role and authority-map entry | deterministic skill/profile/contract checks pass |
| 3 | [Report-only context pilot and validation](phases/30-report-only-context-pilot-and-validation.md) | dated portable context, validation ledger and adoption decision | exact candidate passes focused and repository fitness |

Only one phase is operationally active in mutable run state. This roadmap is
ordering context, not phase state or an execution receipt.

## Cross-Phase Invariants

1. Common contracts own semantic intent; provider guides own exact syntax.
2. Tool/profile/guide availability has no authority effect.
3. Provider versions, plugin/connector versions and installed observations are
   separate facts with timestamps and invalidation triggers.
4. Portable artifacts contain no prompt bodies, transcripts, secrets, raw
   output, absolute local paths or mutable runtime handles.
5. MCP exposure is default-deny and narrowed to reviewed capabilities.
6. Runtime execution, runtime adapter implementation and enforcement are
   non-scope.
7. Conflicts and unknowns remain visible and fail closed when required.

## Completion Contract

The slice is complete when all three phase contracts are represented by one
exact candidate, the new project reference and problem/solution ledger agree,
the skill and prompt contract validate, the agent profile is mapped, a dated
external-tool context passes its checker, and repository architecture fitness
passes. Completion does not activate a runtime tool or grant provider access.

## Retry, Rollback And Replan

One changed-fingerprint correction is allowed per phase. A repeated rejection
or unchanged external-documentation blocker stops equivalent work and routes
to replan. Rollback removes the new role, skill, candidate contract/context and
reference while preserving the problem report and validation evidence. A
request for runtime effects, a new tool ID or mandatory enforcement selects a
new plan.
