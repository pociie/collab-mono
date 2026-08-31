---
name: loop-operation
description: Operates iterative engineering Loops and reusable artifacts from current evidence. Use when continuing current/next work, maintaining plans or work orders, executing a bounded slice, composing or migrating artifact families, proving consumer closure, or preserving public contracts. Ignore `.svg` unless diagrams are requested.
---

# Loop Operation

Operate a documented work loop from current markdown evidence so repeated iterations produce the same quality of planning, execution, validation, and status reporting.

## Core Rules

- Start from the loop's markdown plan directory, not from prior conversation memory.
- Identify the loop goal, stable boundaries, current status, next slice, validation rules, and stop conditions before touching code.
- When the request changes reusable `artifacts/**`, follow [references/artifact-composition-protocol.md](references/artifact-composition-protocol.md): select one native semantic owner, resolve reuse before construction, compose by reference, and treat generated registries as projections only.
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
4. If the request touches reusable artifacts, inventory the owning Loop, Workflow, Agent, Agent Architecture, Agent Swarm, Gate, Hook, Skill, Tool/MCP, external, knowledge, Pattern/Algorithm/Component, or Composition unit and select the smallest change disposition before editing.
   When authoring or revising a Loop composition, use
   [references/loop-composition-guide.md](references/loop-composition-guide.md)
   to separate semantic owners from composition order and procedure.
5. If the loop has module-specific rules, extract the public boundary, non-responsibilities, stop conditions, and validation commands from the loop documents.
6. For file edits or delivery work, follow [references/source-control-protocol.md](references/source-control-protocol.md) before editing and after validation.
7. Use the contract placement checks in [references/operation-hooks.md](references/operation-hooks.md) when the slice moves types, ports, facades, or cross-module collaboration shapes.
8. Resolve or verify the accepted execution-policy envelope. Stop or degrade
   when required context, authority, evidence, approval, or runtime parity is
   unresolved.
9. If the loop uses role-based execution, confirm or create shared evidence,
   role output artifact paths, execution surface, dispatch waves, and fan-in report
   expectations before implementation.
10. Resolve composition bindings with
    [references/agent-composition-resolution.md](references/agent-composition-resolution.md)
    and materialize selected bindings as session assignments before dispatch.
11. For model-backed execution, run the
    [Model Cost Selection Hook](../../../../../loop-architecture/components/execution-routing/policies/model-cost-routing-governance.md) once for the
    accepted slice. Ask the user directly when required facts or an approved
    cost envelope are missing; do not start another discovery/readiness loop.
12. When instructions are materially generated or specialized, resolve the
    prompt contract after objective, authority, Projection, output, and tool
    policy; stop on missing method prerequisites or unbounded retries.
13. Choose or update one slice that moves the loop toward its stated goal.
14. For code work, implement only the smallest safe slice and keep compatibility
    wrappers when behavior preservation requires them.
15. Materialize subagent, worker, or coordinator findings into the required
    evidence artifacts before fan-in uses them as completion evidence.
16. After dispatch, apply the
    [Session Execution Supervision Hook](../../../../observation/execution-supervision/execution-supervision-governance-structure.md)
    at rolling waits and completion boundaries. Prefer event waits to
    sleep/poll loops, and reuse, retain, or release each completed worker before
    waiting again.
17. Persist usage and cost observations at existing session checkpoints; allow
    at most one bounded escalation for the same failure fingerprint.
18. Update the appropriate loop document: operating/current/next/checklist/work-order/roadmap/proposal.
19. Before a completion claim, normalize public worktree, Run, session,
    worker, gate, projection, delivery and activation reads with the Runtime
    Operation Convergence Contract. Keep findings report-only unless the rule
    has completed lifecycle hardening.
20. When work integrates several commits or worktrees, resolves conflicts, or
    claims an older contribution is already present in stronger form, follow
    [references/semantic-integration-protocol.md](references/semantic-integration-protocol.md)
    and retain invariant-to-target evidence before delivery.
21. For reusable artifact changes, validate the native owner, negative cases, privacy boundary, exact consumers, and generated projections; require replacement and rollback evidence before migration/removal.
22. Run validation when code changed; for documentation-only work, state that code tests were not run.

## Scripts And Hooks

- Use `scripts/loop_inventory.py <plan-dir>` before status audits, continuation, or next-slice planning to classify markdown loop documents and detect duplicate role documents.
- Use [references/artifact-composition-protocol.md](references/artifact-composition-protocol.md) before creating, moving, composing, improving, or retiring reusable `artifacts/**` responsibilities.
- Use [references/loop-composition-guide.md](references/loop-composition-guide.md)
  when a Loop composition must bind several native artifacts without copying
  their policy or authority.
- Use `scripts/check_git_operation.py --base origin/main` before edits to report
  branch, worktree, dirty-checkout, and remote-base status. Before integration,
  push, or pull-request delivery, also pass the frozen base and push remotes,
  expected base commit, head identity, PR target, and `--all-worktrees` from the
  delivery target contract.
- Use [references/operation-hooks.md](references/operation-hooks.md) as checkpoint hooks before context loading, edits, validation, and post-slice reporting.
- Use [references/agent-composition-resolution.md](references/agent-composition-resolution.md)
  before role-based execution or when a user selects a concrete agent runtime.
- Use [AI Execution Governance](../../../../execution-preparation/ai-execution-governance.md) before
  mode, capability, evidence, or session-control decisions.
- Use the
  [Prompt Engineering Contract](../../../../execution-preparation/prompt-assistance/README.md)
  before material instruction generation or dynamic specialization.
- Use the
  [Session Execution Supervision Hook](../../../../observation/execution-supervision/execution-supervision-governance-structure.md)
  after dispatch to classify productive work, declared waits, settlement,
  blocked work, stalls, and orphaned lifecycle state.
- Use the [Phase Acceptance Gate Hook](../../../../../gates/phase-acceptance/phase-acceptance-gate-governance.md)
  after candidate delivery; worker completion alone must not open a successor.
- Use [Model Cost Routing Governance](../../../../../loop-architecture/components/execution-routing/policies/model-cost-routing-governance.md)
  and the versioned provider catalog before model-backed dispatch.
- Use [Runtime Operation Convergence Contract](../../../../observation/post-completion-reconciliation/runtime-operation-convergence-contract.md)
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
- For reusable artifacts, run the native family checker/tests before broader registry or governance fitness, and distinguish authored owner validation from generated-view parity.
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
- Do not make a Skill, generated registry, root router, or compatibility path the semantic owner of a functional requirement merely because it is easy to discover.
- Do not copy Loop, Workflow, Agent, Gate, Hook, Tool, external, or Component meaning into a central composition artifact; bind exact owner refs instead.
- Do not weaken stop conditions to continue implementation.
- Do not use older plans to override the current user request or the loop's source-of-truth boundary document.
- Do not silently change public contracts, ownership boundaries, or validation expectations.
- Do not require `.svg` or other non-markdown planning artifacts unless explicitly requested.
- Do not treat subagent completion text, worker status, or validation success as
  a substitute for required role artifacts and fan-in synthesis.
