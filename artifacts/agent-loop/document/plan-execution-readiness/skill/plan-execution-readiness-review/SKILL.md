---
name: plan-execution-readiness-review
description: Use when Codex must review an implementation, migration, refactor, design, documentation, or governance plan before execution; derive a bounded active slice from a roadmap; reduce repeated context, validation, evidence, or orchestration cost; preflight tools and baselines; or decide whether a plan is ready, needs warnings, must be re-scoped, or is blocked.
---

# Plan Execution Readiness Review

Review plans before execution so work starts with a bounded slice, proportional
evidence, and a validated tool and verification strategy.

## Core Rules

- Treat a roadmap as destination evidence, not automatically as one executable
  work order.
- When a broad plan is reused without selecting a phase, require a validated
  `reusable-plan-operation-resolution/v1` from current native owners before
  deriving readiness. Historical phase structure is evidence, not the current
  execution base.
- Start from the selected plan and current repository evidence, not prior
  conversation memory.
- Optimize context, coordination, validation, and evidence cost separately.
- Prefer coordinator-only execution for small or shared-contract work.
- Use parallel roles only when outputs and ownership are distinct and context
  capsules are smaller than coordinator context.
- Use one canonical evidence ledger; generate or reference repeated summaries.
- Keep automated findings report-only until a human or coordinator makes the
  readiness decision.
- Consume a materialized, document-validated plan handoff and return findings
  to plan generation when revision is required.
- Bind accepted execution to an explicit `.collab/memory` create or resume
  policy, assignment-scoped outputs, workspace-wide claims, checkpoints, and
  recovery.
- Resolve every role through an authority-bounded composition before readiness
  acceptance; user runtime preferences may only preserve or narrow authority.

## Workflow

1. If the request reuses a broad plan without selecting a phase, run the
   [reusable plan operation extraction Skill](../reusable-plan-operation-extraction/SKILL.md)
   and stop on `require_current_source`.
2. Verify the generation handoff: plan ref, document role, generation evidence,
   document-validation refs, revision cycle, and prior review ref.
3. Discover the plan, governing instructions, worktree state, relevant source,
   validation baseline, and tool requirements.
4. Run the readiness analyzer and classify its signals with the
   [readiness review protocol](references/readiness-review-protocol.md).
5. Select a fast coordinator review for small, low-cost, single-owner work or a
   full review for multi-phase, cross-boundary, parallel, tool-dependent,
   validation-heavy, baseline-uncertain, or repeatedly revised work.
6. Derive one active slice with owner, scope, non-scope, dependencies,
   compatibility, validation, delivery boundary, and stop condition.
7. Define a source index and bounded context capsule for each selected role.
8. Apply the [tool readiness and validation protocol](references/tool-readiness-and-validation.md)
   to baseline debt, resources, runners, tools, validation levels, and retries.
9. Select one canonical evidence ledger and freeze provenance fields before
   dispatch.
10. Resolve the selected loop's agent composition, coordinator mode, reusable
    project and loop-local profiles, delegation, validators, integration owner,
    runtime narrowing and human gates.
11. Apply the
    [runtime session and worker ownership protocol](references/runtime-session-and-worker-ownership.md)
    to session selection, assignments, claims, peer references, transfer,
    checkpoints, review backpressure, and recovery.
12. Resolve primary, nested, and inferred architectures through the common
    delivery adapter contract; freeze contribution, aggregation, authority,
    commit, recovery, and metric semantics. Return unresolved architectures to
    pre-route workflow resolution.
13. Decide `ready`, `ready_with_warnings`, `rescope`, or `blocked`; record the
    decision using the [readiness review template](../../templates/readiness-review.md)
    or compatible structured artifact.
14. For `rescope`, return accepted findings to plan generation, increment the
    cycle, rerun document validation and the analyzer, then review again. For
    `blocked`, stop until the blocking condition changes.
15. Link an accepted review artifact from the plan or active work order, create
    or resume the selected work session, run its activation checkpoint, then
    bind workflow architecture and enable execution.

## Scripts And Hooks

- Run
  `python3 artifacts/agent-loop/document/plan-execution-readiness/scripts/review_plan_readiness.py <plan-path>`
  for deterministic structural and cost signals.
- Use the common
  [Plan Readiness Review Hook](../../plan-execution-efficiency-governance.md)
  before agent composition, dispatch, or implementation.
- Analyzer output is evidence only; it does not authorize execution or select
  architecture.

## Validation

- Validate the package, links, and local skill shape.
- Smoke-test the readiness analyzer in Markdown and JSON modes.
- Confirm the review names its source evidence, coordinator decision, warnings,
  blockers, and next action.
- Confirm the generation handoff, revision cycle, prior review, and accepted
  readiness artifact are traceable.
- Confirm the session binding, assignment ids, ownership claims, peer read-only
  policy, transfer owner, checkpoint, and recovery fallback are traceable.
- Confirm every assignment resolves to a binding and the coordinator mode,
  validator, integration owner and human gates are consistent.
- Confirm every architecture layer has a delivery adapter and explicit
  aggregation, partial-completion, decision, commit, recovery, and metric rules.
- Confirm no current task status or repository-specific command became reusable
  skill guidance.

## Avoid

- Do not execute every roadmap phase in one branch without an explicit bounded
  slice decision.
- Do not propagate the full plan and historical reports to every worker.
- Do not rerun an expensive full matrix after every local correction when a
  smaller invalidated scope can be proven.
- Do not discover broad baseline or tool failures only at the final gate.
- Do not add provenance requirements after workers have started.
- Do not interpret line count, phase count, or missing keywords as an automatic
  block.
- Do not enable execution from plan creation, document validation, or analyzer
  success alone.
