---
name: loop-plan-generation
description: Use when Codex needs to create or update repeatable loop planning documents for iterative refactors, architecture work, behavior-preserving migrations, or governance-driven implementation cycles. Use when a plan must be regenerated from current project evidence, preserve public contracts, include stop conditions, validation commands, execution phases, and reusable plan-document structure instead of one-off notes.
---

# Loop Plan Generation

Generate planning documents that can guide repeated implementation loops, not one-off task notes.

## Core Rules

- Start from current evidence: inspect referenced plans, source structure, public facades, tests, and governance rules before writing.
- When a plan needs agent architecture, parallel execution, root-cause discovery, or token/speed improvement, resolve workflow architecture from evidence before writing phase execution details.
- When a plan selects role-based or parallel execution, include execution mode,
  dispatch waves, provenance requirements, fan-in execution matrix, and artifact
  materialization rules.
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
8. If the plan selects `fan_out_fan_in`, `supervisor`, or role-based review,
   add:
   - execution mode;
   - required evidence artifact paths;
   - dispatch wave plan;
   - role finding packet provenance fields;
   - fan-in execution matrix;
   - completion provenance criteria.
9. Define phased slices, stop conditions, validation commands, and completion
   criteria.
10. Create or update the plan under `resources/plan/<area>/`.
11. Run validation when applicable; for documentation-only work, state that code tests were not run.

## Scripts And Hooks

- Use `scripts/loop_plan_skeleton.py --title "<title>" [--area <area>]` when a repeatable loop plan needs a consistent starting structure.
- Use [references/plan-hooks.md](references/plan-hooks.md) before writing or updating a plan to avoid duplicate loop documents and missing stop conditions.
- Use [references/plan-document-template.md](references/plan-document-template.md) for contract placement, ownership, validation, and governance sections.
- Use [references/pre-route-workflow-plan-section.md](references/pre-route-workflow-plan-section.md) when a plan must select agent architecture patterns, define parallel fan-in, or state token/speed/root-cause improvements.
- Use
  [Execution Provenance Governance](../../core/execution-provenance-governance.md)
  when a plan needs Codex subagents, Orca orchestration, dispatch waves,
  execution matrices, or provenance-backed completion claims.
- Generated skeletons are drafts; fill them from current source evidence and referenced plan documents.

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
- For role-based execution, include validation that maps execution mode,
  provenance refs, required artifacts, and fan-in execution matrix to completion
  criteria.
- State when validation was not run because only documentation changed.

## Avoid

- Do not create a plan that is just a TODO list or file-move table.
- Do not infer completion from prior conversation; inspect current files.
- Do not weaken stop conditions to make implementation easier.
- Do not expose internal application paths as public contracts.
- Do not claim agent architecture will be used without naming execution mode,
  role artifacts, and fan-in evidence.
- Do not duplicate long templates in `SKILL.md`; read the reference template when needed.

## Reference

For a reusable plan document outline and section checklist, read [references/plan-document-template.md](references/plan-document-template.md).
For agent workflow architecture and parallel execution sections, read [references/pre-route-workflow-plan-section.md](references/pre-route-workflow-plan-section.md).
