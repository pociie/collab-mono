---
name: skill-extraction
description: Extracts bounded Agent Skills from operating evidence. Use when creating or updating `SKILL.md`, deciding whether a procedure belongs in `artifacts/**/skill/`, separating Skill procedure from Loop, Workflow, Agent, Gate, Tool, MCP, or knowledge ownership, or adding focused resources and evaluations.
---

# Skill Extraction

Extract reusable execution guidance from repeated work without turning temporary plans, policy meaning, or runtime state into bloated skills.

This Skill is owned by the reusable-artifact capability lifecycle; it does not
define Loop Architecture framework semantics.

## Core Rules

- Treat a skill as reusable behavior, not a copy of project history.
- Create a Skill only for a bounded repeatable human/agent procedure with explicit inputs, outputs, stop conditions, and failure behavior. A Skill supports an owning Loop or Agent context; it does not become the semantic owner of lifecycle, policy, topology, authority, or acceptance.
- Before drafting, classify the requested responsibility against the artifact families in [references/artifact-skill-boundary.md](references/artifact-skill-boundary.md). Prefer an existing owner, composition, or bounded improvement over a new Skill.
- Extract only when the practice has repeated judgment, procedure, failure risk, validation, or transferable local context.
- Make `name` and `description` precise enough for selection before the body is loaded. Front-load what the Skill does and when it applies; include exclusions only when they prevent likely misrouting.
- Keep `SKILL.md` short: trigger, essential rules, workflow, validation, avoid rules, and direct references only. Use [references/agent-skill-authoring.md](references/agent-skill-authoring.md) for the portable authoring and evaluation baseline.
- Move detailed checklists, examples, hook protocols, and long explanations into `references/`.
- Add `scripts/` only for deterministic checks or operations that would otherwise be rewritten repeatedly.
- Keep policy bodies, schemas owned by another artifact family, prompt bodies, private reasoning, transcripts, credentials, mutable handles, assignments, and run evidence out of the Skill.
- Preserve plan documents as historical or loop state; do not move one-off status, bug records, or volatile implementation detail into the skill.
- Treat `agents/openai.yaml` as optional host metadata. Preserve its invocation policy and dependencies when updating it.
- Validate structure, trigger behavior, task behavior, bundled code, coexistence, and security signals before reporting completion.

## Workflow

1. Identify the repeated behavior or repeated failure from current source, accepted operating evidence, plans, and user instructions. Preserve missing or conflicting facts.
2. Inventory existing native artifact owners and similar Skills. Apply the disposition order `reuse_as_is` -> `compose_existing` -> `improve_existing` -> qualified external capability -> new report-only candidate -> `retain_task_specific` or `require_context`.
3. Classify the responsibility with [references/artifact-skill-boundary.md](references/artifact-skill-boundary.md). Stop Skill extraction when the residual gap is actually Loop lifecycle, Workflow topology, Agent responsibility, Gate meaning, Hook timing, deterministic Tool behavior, MCP capability, external facts, or knowledge.
4. Evaluate the remaining Skill candidate with [references/extraction-checklist.md](references/extraction-checklist.md).
5. Define the Skill contract: intended requests and exclusions, inputs, outputs, ordered procedure, stop/failure/fallback behavior, owning Loop or Agent context, supporting capability refs, authority non-effect, and lifecycle owner.
6. Choose the canonical source when evidence includes duplicate, mirrored, legacy, or migrated skill shapes. Do not create a second semantic owner merely to improve discovery.
7. Choose bundled resources with [references/loop-skill-extraction.md](references/loop-skill-extraction.md) when the source is a Loop or long-running refactor.
8. Create or update the Skill under its semantic consumer: `artifacts/agent-loop/<domain>/<loop>/skill/<skill-name>/` or `artifacts/agents/<context>/skill/<skill-name>/`. Framework authoring procedures belong to the functional Loop that performs that work; do not create `artifacts/loop-architecture/skill/**`.
9. Write `SKILL.md` from [references/skill-draft-template.md](references/skill-draft-template.md). Add focused references, scripts, assets, or host metadata only when they directly improve repeatability.
10. Define representative trigger-positive, trigger-negative, and ambiguous prompts plus typical, edge, and adversarial behavior cases. Use [references/selection-evaluation-cases.md](references/selection-evaluation-cases.md) as the current collection baseline and bind expected observable outcomes rather than exact prose.
11. Validate locally, run bundled script tests, run an Agent Skills specification validator when available, and inspect the exact diff for private/runtime material or copied semantic ownership.

## Scripts And Hooks

- Use `scripts/check_skill_shape.py <skill-dir>` to check the portable frontmatter baseline, progressive-disclosure links, resource discoverability, script executability, secret indicators, and optional `agents/openai.yaml` prompt consistency.
- Use `scripts/check_skill_shape.py <skill-collection> --collection` to audit a
  direct-child Skill collection without treating a generated registry as an
  owner.
- Use `scripts/check_loop_skills.py <artifact-package>` to check all local
  Skills embedded in one reusable artifact package.
- Run `python3 scripts/test_check_skill_shape.py` after changing the checker.
- For loop-derived skills, require at least one operational checkpoint, validation hook, or deterministic helper when repeated quality depends on it.
- If the script reports warnings, fix the skill or explain why the warning is intentionally accepted.

## Validation

- Run the shape check for the new or changed Skill and the containing collection when trigger overlap is plausible.
- Run script smoke tests for any executable added under `scripts/`.
- Evaluate at least one positive, negative, and ambiguous trigger case; evaluate observable task outcomes on representative and failure cases.
- Re-run the collection cases in [references/selection-evaluation-cases.md](references/selection-evaluation-cases.md) when a description or responsibility boundary changes.
- Audit bundled scripts, external URLs, MCP/tool references, filesystem scope, network access, and credential handling in proportion to their effects.
- Run the official OpenAI/Codex validator and the open Agent Skills `skills-ref` validator when available and applicable.
- If official validation cannot run because local dependencies are missing, report that separately from skill content validation.

## Avoid

- Do not create a skill for a one-time plan, one bug fix, or an unstable implementation detail.
- Do not use a Skill to own a functional requirement, Loop lifecycle, Workflow graph, Agent Architecture, Gate policy, Hook lifecycle timing, Tool implementation, MCP trust policy, or external provider fact.
- Do not paste a long process document into `SKILL.md`.
- Do not include stale loop status or module-specific history unless it is generalized into a reusable rule.
- Do not add scripts that are never run.
- Do not require every Skill to contain scripts, `agents/openai.yaml`, or host-specific metadata.
- Do not leave scaffold TODOs, broken reference links, or stale `agents/openai.yaml` metadata.
