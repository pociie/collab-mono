# Skill Draft Template

This is a bundled reference of the reusable-artifact lifecycle Skill.

Use this compact shape unless the skill clearly needs another structure.

```markdown
---
name: short-skill-name
description: Performs ... Use when ...
---

# Skill Name

One sentence describing the reusable behavior.

Owning Loop or Agent context: `<portable-ref-or-unresolved>`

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

- Validate observable output and invariants with ...
- Exercise trigger-positive, trigger-negative, and ambiguous requests with ...

## Avoid

- ...
```

## Naming Rules

- Use lowercase letters, numbers, and hyphens.
- Use at most 64 characters; do not start/end with a hyphen or use consecutive hyphens.
- Keep the folder name equal to the frontmatter `name`.
- Prefer action or capability names over project incident names.

## Description Rules

- Put trigger conditions in the frontmatter description.
- State both what the Skill does and when to use it within 1,024 characters.
- Front-load artifact types, task types, or failure modes that should activate the Skill.
- Do not rely on a `When To Use` body section for triggering.

## Frontmatter Rules

- `name` and `description` are required.
- Portable optional fields include `license`, `compatibility`, and string-valued `metadata` when they materially help consumers.
- Treat `allowed-tools` as experimental and host-dependent.
- Keep host-specific interface, dependencies, and invocation policy in `agents/openai.yaml` rather than inventing portable frontmatter.

## Reference Rules

- Link references directly from `SKILL.md`.
- Keep references one level deep.
- Avoid duplicating the same checklist in both `SKILL.md` and references.

## Ownership Rules

- State or resolve the owning Loop or Agent context before promotion.
- Keep functional requirements, policy, topology, Gate meaning, Hook timing, deterministic Tool behavior, external facts, and mutable runtime evidence with their native owners.
- A Skill may guide use of a capability; it cannot grant that capability or its effects.
