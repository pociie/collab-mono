---
name: loop-plan-generation
description: Use when Codex needs to create or update repeatable loop planning documents for iterative refactors, architecture work, behavior-preserving migrations, or governance-driven implementation cycles. Use when a plan must be regenerated from current project evidence, preserve public contracts, include stop conditions, validation commands, execution phases, and reusable plan-document structure instead of one-off notes.
---

# Loop Plan Generation

Generate planning documents that can guide repeated implementation loops, not one-off task notes.

## Core Rules

- Start from current evidence: inspect referenced plans, source structure, public facades, tests, and governance rules before writing.
- When a plan needs agent architecture, parallel execution, root-cause discovery, or token/speed improvement, resolve workflow architecture from evidence before writing phase execution details.
- Classify work purpose and a high-level AI execution-mode candidate before
  binding capabilities, coordinator authority, architecture patterns, or an
  execution surface. Record capability requests and evidence requirements
  separately; a mode is not permission.
- Before an expensive or multi-phase plan becomes executable, derive one active
  slice and review baseline, context capsules, validation retry scope, evidence
  strategy, tool readiness, and advisory budgets.
- Treat the materialized plan as a draft until post-generation readiness review
  returns `ready` or `ready_with_warnings` and its artifact is referenced.
- When a plan selects role-based or parallel execution, include execution surface,
  dispatch waves, provenance requirements, fan-in execution matrix, and artifact
  materialization rules.
- When a plan selects roles, include an authority-bounded agent composition:
  responsibility and profile sources, coordinator mode, output, delegation,
  validator, commit boundary, escalation and human gates.
- For model-backed phases, define provider-neutral model quality bounds,
  reasoning bounds, service class, pricing reference, cost envelope, usage
  observations, and escalation/HITL rules. Do not hard-code a model from mode
  or role alone.
- When a plan creates material instructions for a reusable component,
  generated loop, or dynamic agent, select prompt methods from observed
  failure classes and bind `prompt-engineering-contract/v1`. Keep instruction
  bodies runtime-private and name method prerequisites, evaluation, privacy,
  budgets, repeated-fingerprint behavior, and stopping.
- When a plan selects primary, nested, context-defined, or inferred agent
  architectures, bind every layer to a delivery adapter and name aggregation,
  decision and commit authority, partial completion, recovery, and metric rules.
- Separate module role, external use cases, collaboration boundaries, execution phases, stop conditions, validation, and completion criteria.
- Preserve current public contracts unless the plan explicitly says to stop and propose a model change.
- Name plans after the loop they govern, for example `agent-runtime-application-structure-refactor-plan.md`.
- Prefer behavior-preserving slices with focused tests over broad rewrites.
- Record what must not be owned by the module.
- Include governance and fitness rules when structure is meant to stay stable.
- Do not write only a file-move list; explain why each phase exists and which collaboration it protects.

## Workflow

1. Load the directly referenced plan/source files and any named skill.
2. Capture module role and non-responsibilities.
3. List external use cases as capabilities, not current class names.
4. Group work into reusable loops: responsibility boundary, domain collaboration, behavior preservation, application structure, execution roadmap, governance, validation, or next-step continuation.
5. Include contract placement and ownership rules when the plan governs domain values, ports, public facades, or cross-module collaboration.
6. Write the current pressure and target state.
7. Add an `Agent Workflow Architecture` section when the plan needs agent roles, parallel work, or explicit improvement dimensions.
8. Record work purpose, AI execution-mode candidate, capability requests,
   evidence tier, owner policy refs, and rejected or degraded alternatives.
9. Resolve selected roles through the framework catalog, project authority map,
   loop-local profiles and permitted user runtime selection. Record the
   composition and binding contract before dispatch details.
10. If the plan selects `fan_out_fan_in`, `supervisor`, or role-based review,
    add:

- execution surface;
- required evidence artifact paths;
- dispatch wave plan;
- role finding packet provenance fields;
- fan-in execution matrix;
- completion provenance criteria.

11. For model-backed phases, add one model-cost policy block using the common
    contract and provider catalog. Keep it inside the phase contract rather
    than creating a separate readiness document.
12. If the phase materially generates or specializes model instructions, bind
    the Prompt Engineering Contract after objective, authority, Projection,
    output, and capability resolution; do not stack techniques by default.
13. Define phased slices, stop conditions, validation commands, and completion
    criteria.
14. Create or update the draft plan under the repository-selected plan
    location.
15. Run the available document-level validation and record its refs.
16. Hand off the materialized plan ref, document role, source evidence refs,
    validation refs, and prior review ref to the Plan Readiness Review Hook.
17. Run the readiness analyzer for every generated plan. Use the fast review
    for small, low-cost, single-owner work and the full review for multi-phase,
    cross-boundary, parallel, tool-dependent, validation-heavy,
    baseline-uncertain, or repeatedly revised work.
18. Apply the readiness decision:
    - `ready`: reference the review artifact and activate the accepted slice;
    - `ready_with_warnings`: record owners and containment, reference the review
      artifact, and activate the accepted slice;
    - `rescope`: revise the plan, rerun document validation and readiness, and
      do not activate execution;
    - `blocked`: stop and record the condition required for another review.
19. Treat the plan as executable only after the latest accepted readiness
    artifact is linked from the plan or active work-order record.

## Scripts And Hooks

- Use `scripts/loop_plan_skeleton.py --title "<title>" [--area <area>]` when a repeatable loop plan needs a consistent starting structure.
- Use [references/plan-hooks.md](references/plan-hooks.md) before writing or updating a plan to avoid duplicate loop documents and missing stop conditions.
- Use [references/plan-document-template.md](references/plan-document-template.md) for contract placement, ownership, validation, and governance sections.
- Use [references/pre-route-workflow-plan-section.md](references/pre-route-workflow-plan-section.md) when a plan must select agent architecture patterns, define parallel fan-in, or state token/speed/root-cause improvements.
- Use [Plan Execution Efficiency Governance](../../core/plan-execution-efficiency-governance.md),
  the [Plan Readiness Review Hook](../../hooks/plan-readiness-review.md), and
  `../../scripts/review_plan_readiness.py` before expensive execution.
- Use
  [AI Execution Governance](../../core/ai-execution-governance.md) when a plan
  needs mode, capability, evidence, or session-control selection.
- Use
  [Model Cost Routing Governance](../../core/model-cost-routing-governance.md)
  and the [Model Execution Cost Policy Contract](../../package/model-execution-cost-policy-contract.md)
  for model-backed phases.
- Use the
  [Prompt Engineering Contract](../../package/prompt-engineering-contract/README.md)
  for material reusable, loop-generated, or dynamic-agent instructions.
- Use
  [Execution Provenance Governance](../../core/execution-provenance-governance.md)
  when a plan needs Codex subagents, Orca orchestration, dispatch waves,
  execution matrices, or provenance-backed completion claims.
- Generated skeletons are drafts; fill them from current source evidence and referenced plan documents.
- A written plan remains a draft execution contract until the post-generation
  readiness handoff is accepted.

## Plan Types

- Responsibility boundary: define ownership and non-ownership.
- Domain collaboration refactor: move procedural judgment into aggregates, policies, domain services, and value objects.
- Behavior-preserving refactor: protect public contracts while changing internals.
- Application structure refactor: align folders with use-case capabilities and public facades.
- Execution roadmap: order slices with focused tests and stop conditions.
- Next plan: summarize the immediate next loop from current evidence.

## Validation

- Include concrete commands such as focused tests, typecheck, full tests, and fitness checks.
- Include search/governance checks when relevant, such as forbidden imports, root-level file bans, or public facade import checks.
- For role-based execution, include validation that maps execution surface,
  provenance refs, required artifacts, and fan-in execution matrix to completion
  criteria.
- For model-backed execution, include policy-decision parity, price-snapshot
  freshness, usage completeness, bounded escalation, rollback, and
  cost-per-success checks.
- State when validation was not run because only documentation changed.
- Validate the plan artifact before readiness review, then record the readiness
  artifact and decision separately from document-format success.

## Avoid

- Do not create a plan that is just a TODO list or file-move table.
- Do not infer completion from prior conversation; inspect current files.
- Do not weaken stop conditions to make implementation easier.
- Do not expose internal application paths as public contracts.
- Do not claim agent architecture will be used without naming execution surface,
  role artifacts, and fan-in evidence.
- Do not use work purpose, AI execution mode, workstream, coordinator mode,
  architecture pattern, or execution surface as authority evidence.
- Do not treat a full roadmap as one branch or work order without a bounded
  active-slice decision.
- Do not require all workers to load the full plan or historical evidence by
  default.
- Do not infer readiness from plan creation or analyzer output alone.
- Do not continue to implementation while the latest readiness decision is
  `rescope` or `blocked`.
- Do not duplicate long templates in `SKILL.md`; read the reference template when needed.

## Reference

For a reusable plan document outline and section checklist, read [references/plan-document-template.md](references/plan-document-template.md).
For agent workflow architecture and parallel execution sections, read [references/pre-route-workflow-plan-section.md](references/pre-route-workflow-plan-section.md).
