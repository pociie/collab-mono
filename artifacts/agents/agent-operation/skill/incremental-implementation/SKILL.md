---
name: incremental-implementation
description: Use when executing a multi-file change, refactor, feature, or migration in loop slices so each increment remains scoped, verifiable, rollback-friendly, and behavior-preserving.
---

# Incremental Implementation

Use this skill to execute broad work one coherent increment at a time.

## Core Rules

- Implement one logical change per slice.
- Keep each increment buildable and testable.
- Prefer the simplest behavior-preserving change that satisfies the current
  acceptance criteria.
- Avoid adjacent cleanup unless it is required by the slice boundary.
- Use compatibility wrappers or staged exports when public consumers must stay
  stable.
- Record validation evidence or an explicit validation limitation before moving
  to the next slice.

## Workflow

1. Select the next slice from the active plan or request.
2. Reconfirm scope, files likely touched, public contracts, and validation.
3. Make the smallest implementation that completes the slice.
4. Run focused validation appropriate to the changed surface.
5. Report behavior preserved, tests run, skipped validation, and next slice.
6. Stop before combining unrelated refactors, contract changes, or broad file
   movement.

## Slicing Strategies

- Vertical slice: complete one end-to-end behavior path.
- Contract-first slice: stabilize types, facades, or route contracts before
  parallel implementation.
- Risk-first slice: prove the uncertain or brittle boundary before expanding.
- Compatibility slice: add re-exports or wrappers before moving public files.

## Detailed References

- Use [references/feature-implementation-workflow.md](references/feature-implementation-workflow.md) when executing a broad feature or refactor through phased implementation slices.

## Migration Record

This skill was converted from the former `incremental-implementation` agent
bundle. Use [references/legacy-source.md](references/legacy-source.md) when
migration rationale is needed.

## Reporting

Report:

- slice completed;
- files changed;
- behavior or contract preserved;
- validation evidence;
- validation limitation;
- next slice or blocker.
