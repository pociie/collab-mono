# Skill Draft Template

Use this compact shape unless the skill clearly needs another structure.

```markdown
---
name: short-skill-name
description: Use when Codex must ... Trigger for ...
---

# Skill Name

One sentence describing the reusable behavior.

## Core Rules

- ...

## Workflow

1. ...
2. ...
3. ...

## Scripts And Hooks

- Use `scripts/...` when ...
- Read `references/<topic>.md` when ...

## Validation

- ...

## Avoid

- ...
```

## Naming Rules

- Use lowercase letters, numbers, and hyphens.
- Keep the folder name equal to the frontmatter `name`.
- Prefer action or capability names over project incident names.

## Description Rules

- Put trigger conditions in the frontmatter description.
- Mention artifact types, task types, or failure modes that should activate the skill.
- Do not rely on a `When To Use` body section for triggering.

## Reference Rules

- Link references directly from `SKILL.md`.
- Keep references one level deep.
- Avoid duplicating the same checklist in both `SKILL.md` and references.
