---
name: skill-extraction
description: Use when Codex must extract a reusable skill from repeated loop work, architecture/refactor practice, testing practice, governance rules, or project-specific operating knowledge. Trigger when the user asks to turn repeated behavior into a skill, create a skill from planning documents, preserve the same quality across future loops, add hooks/scripts/references to a skill, or decide whether a recurring workflow belongs in an `artifacts/**/skill/` package instead of `docs/plan/`, docs, or memo.
---

# Skill Extraction

Extract reusable execution guidance from repeated work without turning temporary plans into bloated skills.

## Core Rules

- Treat a skill as reusable behavior, not a copy of project history.
- Extract only when the practice has repeated judgment, procedure, failure risk, validation, or transferable local context.
- Keep `SKILL.md` short: trigger, core rules, workflow, validation, avoid rules, and direct references only.
- Move detailed checklists, examples, hook protocols, and long explanations into `references/`.
- Add `scripts/` only for deterministic checks or operations that would otherwise be rewritten repeatedly.
- Preserve plan documents as historical or loop state; do not move one-off status, bug records, or volatile implementation detail into the skill.
- Validate the skill shape and linked resources before reporting completion.

## Workflow

1. Identify the repeated behavior or repeated failure from the current loop, source files, plans, and user instructions.
2. Evaluate the candidate with [references/extraction-checklist.md](references/extraction-checklist.md).
3. Define the skill boundary: when it triggers, what it does, what it refuses, and which artifacts remain in `docs/plan/`, docs, memo, or references.
4. Choose the canonical source when the evidence includes duplicate, mirrored, legacy, or migrated skill shapes.
5. Choose bundled resources with [references/loop-skill-extraction.md](references/loop-skill-extraction.md) when the source is a loop or long-running refactor.
6. Create or update the skill folder under the owning artifact package, for example `artifacts/agents/<context>/skill/<skill-name>/` or `artifacts/loop-architecture/skill/<skill-name>/`.
7. Write `SKILL.md` from the compact template in [references/skill-draft-template.md](references/skill-draft-template.md).
8. Add focused references, hooks, scripts, or assets only when they directly improve repeatability.
9. Validate with `scripts/check_skill_shape.py <skill-dir>` and the official `quick_validate.py` when its dependencies are available.

## Scripts And Hooks

- Use `scripts/check_skill_shape.py <skill-dir>` to check frontmatter, unresolved TODOs, linked references, script executability, and `agents/openai.yaml` prompt consistency.
- For loop-derived skills, require at least one operational checkpoint, validation hook, or deterministic helper when repeated quality depends on it.
- If the script reports warnings, fix the skill or explain why the warning is intentionally accepted.

## Validation

- Run the shape check for the new or changed skill.
- Run script smoke tests for any executable added under `scripts/`.
- Run official skill validation when possible.
- If official validation cannot run because local dependencies are missing, report that separately from skill content validation.

## Avoid

- Do not create a skill for a one-time plan, one bug fix, or an unstable implementation detail.
- Do not paste a long process document into `SKILL.md`.
- Do not include stale loop status or module-specific history unless it is generalized into a reusable rule.
- Do not add scripts that are never run.
- Do not leave scaffold TODOs, broken reference links, or stale `agents/openai.yaml` metadata.
