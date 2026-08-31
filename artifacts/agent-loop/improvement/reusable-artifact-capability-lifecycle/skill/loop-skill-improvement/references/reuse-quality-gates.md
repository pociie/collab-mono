# Reuse Quality Gates

This is a bundled reference of the reusable-artifact lifecycle Skill.

Use these gates before declaring that an improved skill can support future same-purpose loops.

## Trigger Gate

- The frontmatter description states when to use the skill.
- The trigger mentions task type, artifact type, or failure mode.
- The skill does not claim unrelated work.
- Positive, negative, and ambiguous requests select the expected Skill behavior.
- Coexistence with adjacent active Skills does not create material overlap or recall loss.

## Behavior Gate

- The skill changes future action, not just future understanding.
- The workflow starts from source evidence rather than prior conversation memory.
- The skill explains what to do before editing, before validation, and after reporting when relevant.
- Inputs, outputs, stop/failure/fallback behavior, and authority non-effect are observable.
- The procedure supports its owning Loop or Agent context without copying policy, topology, lifecycle, Gate, Hook, Tool, external, or runtime meaning.

## Context Gate

- `SKILL.md` contains only essential rules and workflow.
- Long checklists and examples live in `references/`.
- References are directly linked from `SKILL.md`.
- Reference chains stay shallow and conditional detail is loaded only when needed.
- When multiple copies of a skill exist, the ready report names the canonical source and states whether mirrors were intentionally left unchanged.

## Script Gate

- Scripts exist only when they improve deterministic repeatability.
- Scripts are executable.
- Scripts have a smoke-test command.
- Script output is treated as evidence, not automatic permission to edit.
- Bundled code has proportionate tests, failure messages, dependency checks, filesystem/network bounds, and rollback.

## Validation Gate

- Shape checks pass.
- Link checks pass.
- New or changed scripts run.
- Representative behavior cases validate observable outputs and non-compensatory failures.
- Security review covers bundled files, external URLs, network/filesystem effects, MCP/tools, credentials, and runtime-private material.
- Official validation is run when dependencies are available.
- Missing validator dependencies are reported separately from skill content problems.

## Loop Reuse Gate

- The skill still applies if the original module or loop name changes.
- It avoids embedding current slice status, historical decisions, or temporary migration order.
- It protects same-purpose loops from the observed failure.
- It does not depend on hidden conversation memory to know which skill copy or reference path is authoritative.

## Lifecycle Gate

- Purpose, owner, intended consumers, dependencies, evaluation status, review triggers, compatibility, rollback, and retirement path are explicit or typed unresolved.
- Installation or generated-registry presence is not treated as adoption.
- A material update is promoted only after the exact candidate passes evaluation and a separate lifecycle owner accepts it.
- Deprecation or retirement includes consumer closure, successor identity, migration, retained history, and rollback.
