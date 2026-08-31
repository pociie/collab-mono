# Phase 1 — Native Checker Ownership And Compatibility Cleanup

## Status

- Plan status: `completed`
- Execution scope: one bounded ownership-transfer phase
- Authority effect: none
- Runtime effect: none

## Objective

Make `artifacts/loop-architecture/core`, `hooks`, and `scripts` reflect the
responsibility model in
`docs/architecture/loop-architecture-artifact-composition.md` without
breaking existing Checker commands or deleting unique governance rules.

## Selected Slice

This phase transfers deterministic functional Checker implementations and
tests to their native reusable artifact owners. It also clarifies core and
Hook routing. It does not migrate every remaining core governance document,
refresh generated inventories, or delete compatibility paths.

## Ownership Decisions

| Existing responsibility                      | Native owner                                            |
| -------------------------------------------- | ------------------------------------------------------- |
| plan readiness                               | `agent-loop/document/plan-execution-readiness`          |
| portable documentation                       | `agent-loop/document/documentation-surface`             |
| Git operation readiness                      | `agent-loop/work/shared-worktree-coordination`          |
| runtime convergence                          | `agent-loop/observation/post-completion-reconciliation` |
| semantic contribution reconciliation         | `agent-loop/work/semantic-contribution-reconciliation`  |
| completion/successor reconciliation          | `agent-loop/work/successor-activation`                  |
| work-history/checkpoint/recovery consistency | `agent-loop/work/session-handoff-resume`                |
| ubiquitous-language consistency              | `agent-loop/management/loop-governance-management`      |
| Agent Composition                            | `agents/spec`                                           |

Root `loop-architecture/scripts` retains thin compatibility commands and
framework-wide shape/link/package/Skill fitness support. Hook files marked
`Compatibility router` remain aliases, while seven actual timing protocols
remain reusable Hooks. Core documents containing unique requirements remain
until exact native parity and consumer closure are proven.

## Implemented Changes

1. Moved each selected Checker implementation and test under its native owner.
2. Added `toolBindings` or `checkerBindings` to native Loop descriptors where
   the descriptor shape supports the responsibility.
3. Added `_compat.py` and kept prior Python/CJS commands as import/CLI
   compatibility surfaces.
4. Rebound work-history validation from the removed
   `loop-architecture/package/**` path to the existing session-handoff policy,
   contract, and actual session-checkpoint Hook.
5. Updated selected active consumers to use native Agent Composition and
   runtime-convergence paths.
6. Added `core/README.md` as a responsibility router and corrected Hook
   compatibility owners.
7. Corrected the architecture document so partial migration is not reported
   as full core-document completion.

## Validation Contract

Run both native and compatibility test paths for every moved implementation.
Then run reusable artifact schema/fitness checks, link checks, TypeScript
typecheck, and repository fitness. A repository-wide failure is attributable
to this phase only when its failing path or rule intersects this selected
slice.

## Completion Criteria

- native Checker tests pass;
- old Checker paths remain callable and import-compatible;
- no selected native Checker reads `loop-architecture/package/**`;
- native Loop/Agent descriptors reference the new owner paths;
- core and Hook routing documents distinguish retain, migrate, compatibility,
  and removal states; and
- no unique core requirement document is deleted without parity evidence.

## Validation Result

- all native and compatibility tests for the nine transferred Checkers passed;
- reusable Agent specification and Agent Composition tests passed;
- all 13 native Agent Loop v2 descriptors and their binding tests passed;
- focused core, Hook, document Loop, session-handoff, and architecture-document
  link checks passed;
- selected-file formatting and `git diff --check` passed; and
- repository TypeScript typecheck passed.

Repository-wide fitness remains red for pre-existing reorganization drift,
including removed harness package refs in historical plan packets, stale
`operation/**` paths in harness tests, wrong `artifacts/artifacts/**` fixture
roots, loop-scope registry coverage, and reusable-artifact fixture integrity.
The common Loop Architecture check also reaches the existing long-running
package-migration composed check and does not terminate in the focused time
window. None of these failing targets is one of the Checkers transferred by
this phase.

## Follow-up Boundary

The next slice should choose one remaining core concern group, build a
requirement-by-requirement parity table against its native owner, migrate
active consumers, refresh generated projections, and only then reduce that
single core document. Engineering evaluation or plan readiness are reasonable
candidates; a bulk core deletion is not.
