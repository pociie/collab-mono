---
name: loop-operation
description: Use when Codex must operate, continue, audit, or update an iterative work loop from markdown planning documents, especially long-running refactor, architecture, behavior-preserving migration, governance, or implementation loops. Trigger for requests about current/next work, loop-managed plan files, operating-plan updates, work-order/checklist maintenance, model-change pauses, slice execution, validation evidence, avoiding duplicate plans, or preserving public contracts while progressing toward a documented goal. The skill was extracted from `resources/plan/agent-runtime`, but applies to any same-purpose loop with comparable markdown documents. Ignore `.svg` files unless the user explicitly asks for diagrams.
---

# Loop Operation

Operate a documented work loop from current markdown evidence so repeated iterations produce the same quality of planning, execution, validation, and status reporting.

## Core Rules

- Start from the loop's markdown plan directory, not from prior conversation memory.
- Identify the loop goal, stable boundaries, current status, next slice, validation rules, and stop conditions before touching code.
- Treat same-purpose plans as one loop; update the right existing document instead of creating another near-duplicate plan.
- Execute one behavior-preserving slice at a time unless the user explicitly requests planning only.
- Preserve public contracts and module ownership unless a model-change proposal is requested or accepted.
- Stop implementation when the current model cannot satisfy the next slice safely; explain the model change before continuing.
- Record validation evidence honestly; do not mark a slice complete merely because a plan was written.
- Treat provider turn duration, terminal output, and workspace-card activity as
  observations, not canonical progress or completion evidence.
- For role-based loops, do not mark execution complete until required role
  artifacts, execution provenance, fan-in synthesis, and validation evidence are
  materialized.
- Resolve agent composition before role-based dispatch. Framework, project,
  loop-local and user layers may specialize or narrow authority but may not
  widen it.
- Before using tools, agents, workspace effects, or session control, distinguish
  work purpose, high-level AI execution mode, capability decisions, evidence
  policy, coordinator mode, architecture pattern, and execution surface. None
  of these labels substitutes for an accepted capability-owner decision.
- For model-backed work, resolve model quality class, reasoning effort, service
  class, price snapshot, and cost envelope as an independent policy decision.
  Mode and role are inputs, not fixed model assignments or spending authority.
- For material reusable, generated-loop, or dynamic-agent instructions,
  validate `prompt-engineering-contract/v1` before runtime materialization.
  Prompt methods, personas, and reasoning effort cannot widen authority.
- Ignore diagrams such as `.svg` unless the user explicitly asks to use or update them.

## Workflow

1. Classify the request as status audit, next-slice planning, slice execution, document update, or model-change pause.
2. Inventory the relevant markdown documents and classify them with [references/managed-documents.md](references/managed-documents.md).
3. Follow [references/operation-protocol.md](references/operation-protocol.md) to load the minimal source set and determine the active loop state.
4. If the loop has module-specific rules, extract the public boundary, non-responsibilities, stop conditions, and validation commands from the loop documents.
5. For file edits or delivery work, follow [references/source-control-protocol.md](references/source-control-protocol.md) before editing and after validation.
6. Use the contract placement checks in [references/operation-hooks.md](references/operation-hooks.md) when the slice moves types, ports, facades, or cross-module collaboration shapes.
7. Resolve or verify the accepted execution-policy envelope. Stop or degrade
   when required context, authority, evidence, approval, or runtime parity is
   unresolved.
8. If the loop uses role-based execution, confirm or create shared evidence,
   role output artifact paths, execution surface, dispatch waves, and fan-in report
   expectations before implementation.
9. Resolve composition bindings with
   [references/agent-composition-resolution.md](references/agent-composition-resolution.md)
   and materialize selected bindings as session assignments before dispatch.
10. For model-backed execution, run the
    [Model Cost Selection Hook](../../hooks/model-cost-selection.md) once for the
    accepted slice. Ask the user directly when required facts or an approved
    cost envelope are missing; do not start another discovery/readiness loop.
11. When instructions are materially generated or specialized, resolve the
    prompt contract after objective, authority, Projection, output, and tool
    policy; stop on missing method prerequisites or unbounded retries.
12. Choose or update one slice that moves the loop toward its stated goal.
13. For code work, implement only the smallest safe slice and keep compatibility
    wrappers when behavior preservation requires them.
14. Materialize subagent, worker, or coordinator findings into the required
    evidence artifacts before fan-in uses them as completion evidence.
15. After dispatch, apply the
    [Session Execution Supervision Hook](../../hooks/session-execution-supervision.md)
    at rolling waits and completion boundaries. Prefer event waits to
    sleep/poll loops, and reuse, retain, or release each completed worker before
    waiting again.
16. Persist usage and cost observations at existing session checkpoints; allow
    at most one bounded escalation for the same failure fingerprint.
17. Update the appropriate loop document: operating/current/next/checklist/work-order/roadmap/proposal.
18. Before a completion claim, normalize public worktree, Run, session,
    worker, gate, projection, delivery and activation reads with the Runtime
    Operation Convergence Contract. Keep findings report-only unless the rule
    has completed lifecycle hardening.
19. When work integrates several commits or worktrees, resolves conflicts, or
    claims an older contribution is already present in stronger form, follow
    [references/semantic-integration-protocol.md](references/semantic-integration-protocol.md)
    and retain invariant-to-target evidence before delivery.
20. Run validation when code changed; for documentation-only work, state that code tests were not run.

## Scripts And Hooks

- Use `scripts/loop_inventory.py <plan-dir>` before status audits, continuation, or next-slice planning to classify markdown loop documents and detect duplicate role documents.
- Use `scripts/check_git_operation.py --base origin/main` before edits to report
  branch, worktree, dirty-checkout, and remote-base status. Before integration,
  push, or pull-request delivery, also pass the frozen base and push remotes,
  expected base commit, head identity, PR target, and `--all-worktrees` from the
  delivery target contract.
- Use [references/operation-hooks.md](references/operation-hooks.md) as checkpoint hooks before context loading, edits, validation, and post-slice reporting.
- Use [references/agent-composition-resolution.md](references/agent-composition-resolution.md)
  before role-based execution or when a user selects a concrete agent runtime.
- Use [AI Execution Governance](../../core/ai-execution-governance.md) before
  mode, capability, evidence, or session-control decisions.
- Use the
  [Prompt Engineering Contract](../../package/prompt-engineering-contract/README.md)
  before material instruction generation or dynamic specialization.
- Use the
  [Session Execution Supervision Hook](../../hooks/session-execution-supervision.md)
  after dispatch to classify productive work, declared waits, settlement,
  blocked work, stalls, and orphaned lifecycle state.
- Use the [Phase Acceptance Gate Hook](../../hooks/phase-acceptance-gate.md)
  after candidate delivery; worker completion alone must not open a successor.
- Use [Model Cost Routing Governance](../../core/model-cost-routing-governance.md)
  and the versioned provider catalog before model-backed dispatch.
- Use [Runtime Operation Convergence Contract](../../package/runtime-operation-convergence-contract.md)
  and `scripts/check_runtime_operation_convergence.py` before session or
  worktree completion when public runtime snapshots are available.
- Use [references/semantic-integration-protocol.md](references/semantic-integration-protocol.md)
  and `scripts/check_semantic_contribution_reconciliation.py` before a
  multi-contribution pull request is promoted from draft.
- Treat script output as planning evidence, not as automatic permission to edit; if it conflicts with user instructions or source files, inspect the source files.

## Validation

- Use the validation commands defined by the loop documents.
- Prefer focused tests first, then typecheck/build, then broader tests when the slice crosses public behavior or shared architecture.
- Use search checks for governance rules such as forbidden imports, public facade leaks, duplicate plans, stale references, or forbidden directory shapes.
- If validation cannot run, record why and keep the slice incomplete or explicitly risky.
- For role-based execution, validation should name selected execution surface,
  role artifacts, fan-in execution matrix, provenance checks, and missing or
  deferred roles.
- For model-backed execution, report the selected policy decision, price
  snapshot, usage completeness, escalation count, and estimated or actual cost
  per successful task without exposing provider secrets.

## Avoid

- Do not create another `*-plan.md` when an existing operating/current/next/checklist/work-order/proposal document fits the update.
- Do not treat broad file movement as progress unless it protects the loop's stated collaboration or architecture goal.
- Do not weaken stop conditions to continue implementation.
- Do not use older plans to override the current user request or the loop's source-of-truth boundary document.
- Do not silently change public contracts, ownership boundaries, or validation expectations.
- Do not require `.svg` or other non-markdown planning artifacts unless explicitly requested.
- Do not treat subagent completion text, worker status, or validation success as
  a substitute for required role artifacts and fan-in synthesis.
