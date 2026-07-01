---
name: behavior-preserving-test-design
description: Use when Codex must write, review, or update tests for behavior-preserving refactors, DDD/hexagonal module changes, public contract preservation, domain collaboration extraction, application use-case thinning, injected collaborator seams, immutable snapshots, compatibility wrappers, or validation ladders. Trigger when adding tests around refactors in `features/agent-runtime` or any similar module where current behavior must stay stable while internals move between domain, application, adapters, or composition.
---

# Behavior-Preserving Test Design

Use this skill to keep refactor tests focused on preserved behavior, domain meaning, and collaboration boundaries rather than implementation churn.

## Core Rules

- Start from the behavior or public contract being preserved, not from the file being edited.
- Add focused tests before or with the smallest refactor slice.
- Test domain decisions through domain-named value objects, snapshots, refs, decisions, and aggregate methods.
- Test application use-cases through inbound contracts and injected collaborators, not concrete adapters.
- Cover compatibility wrappers when old primitive helpers or public outputs remain.
- Cover mutation isolation when snapshots, arrays, nested objects, or reports cross boundaries.
- Keep provider, filesystem, SDK, CLI, and framework behavior behind ports/adapters unless the test explicitly targets an adapter.
- Run focused tests first, then typecheck, then broader tests.

## Workflow

1. Identify the refactor slice and the behavior that must remain stable.
2. Classify the test level with [references/test-patterns.md](references/test-patterns.md).
3. Write the smallest test that proves the preserved behavior or new domain collaboration.
4. Add edge cases for insufficiency, missing material, compatibility wrappers, and mutation isolation when relevant.
5. Verify injected collaborator seams for application use-cases.
6. Run validation using [references/validation-ladder.md](references/validation-ladder.md).
7. Report what behavior is protected and which validation commands passed or could not run.

## Scripts And Hooks

- Use `scripts/test_ladder.py --package <package> --focused <test-file>` to print repeatable validation commands for a refactor slice.
- Add `--execute` only when ready to run the validation ladder; otherwise use the printed commands in the work report or plan.
- Use [references/test-hooks.md](references/test-hooks.md) before test writing, refactor edits, and post-refactor validation.

## Validation

- Prefer `npm --prefix <package> test -- <focused-test-file>`.
- Run `npm --prefix <package> run typecheck` after TypeScript test or export changes.
- Run the full package test suite when the slice changes public behavior, shared domain objects, or common use-case collaborators.
- State clearly when only documentation changed or when validation could not run.

## Avoid

- Do not assert private fields, private methods, or incidental helper names.
- Do not snapshot-test large outputs when a small domain assertion explains the behavior better.
- Do not mock the domain object under test.
- Do not test concrete adapters from application use-case tests.
- Do not add broad tests that hide which behavior a refactor protects.
- Do not mark a refactor complete without a focused test or an explicit reason why no test was added.
