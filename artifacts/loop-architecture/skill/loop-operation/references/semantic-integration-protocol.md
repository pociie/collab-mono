# Semantic Integration Protocol

Use this protocol with `integrate_accepted_contributions` when Git history alone
cannot prove that every accepted work item reached the target.

## 1. Freeze Discovery Scope

Capture the base commit, integration head, pull-request target, active worktree
lineage, same-issue or same-plan worktrees outside lineage, dirty manifests,
retained commits, and semantic conflict domains.

Do not assume that a workspace-manager parent identifies the Git base or that a
missing parent makes a contribution unrelated.

## 2. Build Intent Packets

For each contribution, inspect the user or issue requirement, source commit and
blob, tests introduced by the contribution, accepted plan or contract, worker
artifact, and validation evidence. Record observable invariants and non-goals;
do not reconstruct private reasoning.

## 3. Compare Semantics

Use ancestry and patch equivalence to find candidates, then compare every
invariant with the current implementation. Classify it as absent, equivalent,
strengthened, weakened, incompatible, or unverifiable.

## 4. Resolve Conflicts

- union independent responsibilities;
- preserve current module boundaries and stronger validation;
- port absent or weakened behavior to the current APIs;
- preserve source evidence before replacing an old structure;
- keep partial or unverifiable mappings visible instead of calling them skip.

## 5. Validate And Record

Run invariant-bound tests and the affected package checks. Produce a
`semantic-contribution-reconciliation/v1` packet with source commits, target
commits, paths, symbols, tests, decisions, differences, and residual risk.

## 6. Deliver

Before the pull request becomes ready, require a terminal disposition for every
discovered contribution. Add the source-to-target matrix and checker result to
the pull-request projection. Retain the structured packet as canonical evidence.

For a refactor, append a new packet revision that keeps invariant ids and maps
them to the replacement symbols and tests.
