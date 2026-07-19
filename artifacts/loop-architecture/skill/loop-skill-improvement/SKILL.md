---
name: loop-skill-improvement
description: Use when Codex must improve an existing reusable skill from evidence produced by repeated loop operation, refactor loops, planning loops, test loops, governance loops, or skill reuse failures. Trigger when the user asks to keep skills improving across loop reuse, update a skill after using it in a loop, compare loop evidence against a skill, add missing hooks/scripts/references, or preserve consistent quality for same-purpose future loops.
---

# Loop Skill Improvement

Improve reusable skills from real loop evidence without turning temporary loop state into permanent rules.

## Core Rules

- Start from evidence produced by actual loop use: skipped steps, repeated mistakes, stale references, validation gaps, or duplicated explanations.
- Improve the skill only when the change will help the same-purpose loop run better next time.
- Keep loop state in plans; extract only stable guidance, hooks, scripts, or reference material into the skill.
- Prefer tightening trigger descriptions, core rules, hooks, validation, and scripts over adding long background.
- Preserve the skill's existing purpose unless the evidence proves the skill boundary is wrong.
- Record accepted warnings when a skill intentionally remains broad or migration-friendly.

## Workflow

1. Identify the skill being improved and the loop evidence that motivated the change.
2. Identify the canonical skill directory when duplicate or mirrored copies exist.
3. Audit the skill with `scripts/loop_skill_audit.py <skill-dir> [--loop-dir <plan-dir>]`.
4. Classify findings with [references/improvement-protocol.md](references/improvement-protocol.md).
5. Decide whether to update `SKILL.md`, add or revise `references/`, add or revise `scripts/`, or leave the evidence in plans.
6. Apply the smallest skill improvement that changes future behavior.
7. Validate with the local audit script and the `skill-extraction` shape check when available.
8. Report the evidence used, skill files changed, validation result, canonical source, mirror status, and remaining improvement candidates.

## Scripts And Hooks

- Use `scripts/loop_skill_audit.py` before editing a skill that has already been used in a loop.
- Use [references/reuse-quality-gates.md](references/reuse-quality-gates.md) before marking an improved skill ready for future loops.
- Use [references/improvement-protocol.md](references/improvement-protocol.md) to decide whether evidence belongs in `SKILL.md`, `references/`, `scripts/`, or plan documents.

## Validation

- Run the audit script on the changed skill.
- Run any new or changed skill scripts with a representative smoke test.
- Run `artifacts/loop-architecture/skill/skill-extraction/scripts/check_skill_shape.py <skill-dir>` when available.
- Run official `quick_validate.py` when local dependencies are available; otherwise report the missing dependency separately.

## Avoid

- Do not promote one-loop status or exact implementation history into a skill.
- Do not expand `SKILL.md` when a reference file or script would preserve context better.
- Do not add hooks that are not tied to a repeated failure or quality gate.
- Do not change a skill's trigger boundary just to cover unrelated work.
- Do not mark a skill improved without validating links, scripts, and metadata.
