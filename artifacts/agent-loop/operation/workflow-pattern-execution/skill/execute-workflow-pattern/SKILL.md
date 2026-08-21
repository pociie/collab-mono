---
name: execute-workflow-pattern
description: Operate an already accepted canonical agent workflow pattern with bounded activation, handoffs, synthesis, recovery, validation evidence, and settlement. Use when six-mode/pre-route selection or a validated dynamic-loop blueprint already chose the pattern; do not use to select a pattern, design a review, supervise active work, or deliver the final slice.
---

# Execute Workflow Pattern

Operate one selected `pipeline`, `fan_out_fan_in`, `expert_pool`,
`generator_validator`, `supervisor`, or `hierarchical_delegation` execution
without changing its selection, authority, or delivery semantics.

## Required Inputs

- accepted pre-route candidate or validated dynamic-loop blueprint and digest;
- effective execution envelope, objective/phase revision, resolved assignments,
  exact outputs, claims, budgets, selected execution strategy and evidence, and
  registry-resolved delivery handoff;
- one prompt-contract ref and role-scoped Knowledge Projection only for each
  materially distinct model-backed consumer or stage;
- independent validation and resource-settlement contracts.

## Workflow

1. Read [the execution protocol](references/execution-protocol.md).
2. Reject stale, missing, conflicting, aliased, unbounded, or unknown inputs and
   return to pre-route resolution without dispatching equivalent work.
3. Resolve the kernel descriptor, responsibility profile, execution strategy,
   and delivery adapter parent chain from their registries.
4. Materialize generic execution units and handoffs. Validate provider receipts
   only through the selected strategy evidence schema; local deterministic work
   requires no prompt, worker, Task, or Dispatch receipt.
5. Synthesize every required output losslessly. Preserve accepted, rejected,
   deferred, blocked, failed, unresolved, missing, and dissenting evidence.
6. Keep `selected`, `activated`, `completed`, `accepted`, and `converged`
   separate; independent validation owns acceptance.
7. After validation, hand the accepted exact output to the referenced
   session-slice delivery adapter and settle every resource.
8. Run the report-only checker and return its findings and next owner/action.

## Guardrails

- Do not choose a pattern or decide whether dynamic composition is justified.
- Do not create prompt bodies, profiles, authority, capabilities, gates,
  source claims, acceptance, commits, pull requests, releases, or canonical
  runtime state.
- Do not infer later lifecycle states from `input_accepted`, terminal presence,
  Task state, or `worker_done`.
- Do not flatten nested failures or dissent into success.
- Do not duplicate session-slice delivery adapter semantics.

## Output

Return a `workflow-pattern-execution-record/v2` reference, checker findings,
explicit lifecycle states, validation and delivery handoffs, unsettled
resources, and the exact next owner/action.

Read v1 only for compatibility. Use the deterministic v1-to-v2 migrator and
retain `require_context` when the historical record cannot prove a strategy.
