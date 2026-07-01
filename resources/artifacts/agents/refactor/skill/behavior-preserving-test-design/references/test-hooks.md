# Behavior-Preserving Test Hooks

These hooks keep refactor tests focused on preserved behavior instead of incidental implementation details.

## Pre-Test Hook

- Name the public behavior, domain invariant, or collaboration being preserved.
- Choose the narrowest test level from `test-patterns.md`.
- If behavior is currently untested, add characterization coverage before or with the refactor.

## Pre-Refactor Hook

- Identify compatibility wrappers, public facades, snapshots, and injected collaborators affected by the slice.
- Add mutation-isolation tests when snapshots or nested collections cross boundaries.
- Avoid asserting private fields or helper names that the refactor is meant to change.

## Post-Refactor Hook

- Run focused tests before broader validation.
- Add typecheck when exports, public contracts, or TypeScript types changed.
- Add full package tests when shared domain objects, public behavior, or common collaborators changed.

## Evidence Hook

- Report which behavior is protected.
- Report exact commands run and whether they passed.
- If a validation command could not run, record the reason and residual risk.
