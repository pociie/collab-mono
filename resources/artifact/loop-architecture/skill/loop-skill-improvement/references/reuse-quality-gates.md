# Reuse Quality Gates

Use these gates before declaring that an improved skill can support future same-purpose loops.

## Trigger Gate

- The frontmatter description states when to use the skill.
- The trigger mentions task type, artifact type, or failure mode.
- The skill does not claim unrelated work.

## Behavior Gate

- The skill changes future action, not just future understanding.
- The workflow starts from source evidence rather than prior conversation memory.
- The skill explains what to do before editing, before validation, and after reporting when relevant.

## Context Gate

- `SKILL.md` contains only essential rules and workflow.
- Long checklists and examples live in `references/`.
- References are directly linked from `SKILL.md`.
- When multiple copies of a skill exist, the ready report names the canonical source and states whether mirrors were intentionally left unchanged.

## Script Gate

- Scripts exist only when they improve deterministic repeatability.
- Scripts are executable.
- Scripts have a smoke-test command.
- Script output is treated as evidence, not automatic permission to edit.

## Validation Gate

- Shape checks pass.
- Link checks pass.
- New or changed scripts run.
- Official validation is run when dependencies are available.
- Missing validator dependencies are reported separately from skill content problems.

## Loop Reuse Gate

- The skill still applies if the original module or loop name changes.
- It avoids embedding current slice status, historical decisions, or temporary migration order.
- It protects same-purpose loops from the observed failure.
- It does not depend on hidden conversation memory to know which skill copy or reference path is authoritative.
