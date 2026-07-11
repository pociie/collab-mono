# Skill Improvement Hook

## Purpose

Use this hook when repeated loop evidence shows a skill should change.

## Trigger Evidence

Consider skill improvement when there are:

- repeated skipped validation steps;
- repeated user corrections;
- stale references;
- missing hook protocols;
- scripts repeatedly recreated by hand;
- same-purpose loops producing inconsistent quality;
- unclear trigger descriptions in `SKILL.md`.

## Checkpoint

1. Identify the repeated evidence.
2. Decide whether the behavior belongs in a skill, package document, or current plan.
3. Keep one-off task status out of skills.
4. Keep long examples in `references/`.
5. Add or update deterministic scripts only when repeatability improves.
6. Smoke-test changed scripts.

## Script Support

Use local skill scripts when available.
For loop architecture skills, start with:

```sh
python3 resources/artifacts/loop-architecture/skill/skill-extraction/scripts/check_skill_shape.py <skill-path>
python3 resources/artifacts/loop-architecture/skill/loop-skill-improvement/scripts/loop_skill_audit.py <skill-path>
```
