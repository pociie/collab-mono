# Loop Hooks

## Purpose

Hooks define repeatable checkpoints for operating loop packages.
They describe when to inspect context, package shape, execution scope, validation evidence, lifecycle state, and skill quality.

These hooks are not Git hooks.
They are operational protocols used by workers and may call scripts from [../scripts](../scripts/README.md).

## Hook Order

Use this order unless the latest user request narrows the work:

1. [Loop Start](./loop-start.md)
2. [Context Selection](./context-selection.md)
3. [Package Review](./package-review.md)
4. [Slice Execution](./slice-execution.md)
5. [Validation](./validation.md)
6. [Lifecycle Transition](./lifecycle-transition.md)
7. [Skill Improvement](./skill-improvement.md)

## Core Rules

- Load only the context needed for the current loop action.
- Keep common loop mechanics separate from context-specific guardrails.
- Treat source code, tests, active plans, and user requests as runtime evidence unless the loop package guarantees them.
- Apply source-control governance before file edits and during delivery when the loop will create commits, push, or open a pull request.
- Use scripts for repeatable checks, not for architecture judgement.
- Start automated checks as report-only.
- Promote checks to hard gates only through lifecycle hardening.

## Hook Report

When a hook is applied, record:

- selected loop package;
- current request classification;
- source evidence consulted;
- hook used;
- scripts run;
- warnings or blockers found;
- next slice or stop condition.
