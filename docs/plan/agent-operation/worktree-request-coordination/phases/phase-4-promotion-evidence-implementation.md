# Phase 4 — Promotion Evidence Implementation

Document role: `phase_execution_contract`.

Durable state: `implementation-complete-awaiting-independent-validation`.

This phase remains selected. Implementation-owner validation does not satisfy its
independent completion gate.

## Branch Operation Contract

- Base repository: `pociie/collab-mono`
- Base remote and URL: `origin` / `https://github.com/pociie/collab-mono.git`
- Base ref and frozen commit: `origin/integration` /
  `e7e34143fb1c16ae6224a160085926b082e29a37`
- Observed recovery condition: the current dirty `main` checkout has the same
  commit as `origin/integration`; the work must move to a policy-conforming work
  branch without changing file contents or rewriting history.
- Work branch: `agent/work-coordination-promotion-readiness`
- Source-control mode: `adopt_current_dirty_slice_at_identical_frozen_base`
- Worktree policy: one current writer; no second shared-checkout writer; run
  settlement before the ref change and again before candidate freeze.
- Branch scope: work-coordination request, graph, tool-boundary and promotion
  evidence artifacts only; `apps/components/core-domain/agent-runtime` excluded.
- Push remote and URL: unresolved; no push is authorized by this phase.
- PR repository and base: unresolved; if later selected, ordinary delivery must
  target `pociie/collab-mono:integration` after duplicate/provider reread.
- Update policy: merge the newly frozen accepted remote integration ref into a
  published branch; no rebase or force push without explicit approval.
- Commit policy: one reviewable exact-candidate commit after validation; keep
  generated drill outputs outside tracked source.
- Required checks: operation unit/schema, strict loop package/link/architecture,
  knowledge fitness, repository fitness, formatting and diff checks.
- Merge policy: PR merge only; no direct push to `main` or `integration`.

## Candidate Stabilization Sequence

1. Capture current Orca worktree/terminal projection and exact Git dirty digest.
2. Assign every dirty path to the current bounded slice or stop for ownership
   resolution.
3. Record and settle generated filesystem effects before changing refs.
4. Create/switch to the named work branch at the identical frozen base without
   touching file contents.
5. Add collector-manifest validation, sanitized shadow-corpus evaluation and
   executable recovery-drill receipts.
6. Run the full validation contract and commit the exact candidate.
7. Materialize a candidate-bound review packet outside tracked source; do not
   fabricate independent or governance decisions.

## Entry Gate

- The graph and tool-boundary PoCs are reproducible and report-only.
- Worktree settlement returns `allow_current_writer` for the exact owned slice.
- No provider-specific runtime or product-module change is in scope.
- The selected graph/tool contracts and target HEAD are recorded.

## Owned Scope

- define and implement a pure canonical source-bundle adapter;
- define and implement a pure collector-manifest admission checker with exactly
  one owner per required collection;
- require complete-or-explicitly-unknown node, precedence, conflict,
  propagation and convergence collections;
- enforce node, edge, conflict-group, group-member and pairwise-projection
  overflow limits before graph analysis;
- publish a recovery runbook with owner, evidence, retry and settlement rules;
- inject all seven recovery scenarios through a deterministic component drill
  while retaining the production-recovery non-claim;
- implement deterministic shadow false-negative and false-completion review;
- implement exact-candidate independent-review and governance-acceptance packet
  validation;
- update loop metadata, knowledge and the problem/solution ledger.

Provider SDKs, live collectors, source mutation, dispatch, candidate promotion,
runtime enforcement and independent acceptance are excluded.

## Hard Gates

- adapter and checker modules import no filesystem, process, network, clock,
  environment or provider SDK;
- required collection status other than `complete`, missing coverage or a
  declared missing node yields no graph snapshot;
- overflow yields no graph snapshot or candidate wave;
- snapshot/source permutations preserve semantic output and digest;
- known observed conflicts absent from predictions are hard false negatives;
- predicted completion contradicted by observation is a hard false completion;
- unknown shadow labels cannot pass;
- safety and architecture reviews must be independent, distinct and bound to the
  exact candidate commit/tree;
- only an explicit exact-candidate governance decision can accept a requested
  control strength, and the checker performs no activation effect.

## Validation

```sh
python3 -m unittest discover \
  -s artifacts/agent-loop/operation/active-work-change-impact/scripts \
  -p 'test_*.py'
node governance/documentation/artifact-knowledge-fitness.mjs
python3 artifacts/loop-architecture/scripts/check_loop_package.py \
  artifacts/agent-loop/operation/active-work-change-impact --strict
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
npm run fitness
git diff --check
```

## Completion Contract

- all hard gates and focused/repository validation pass;
- schemas, fixtures, contracts, runbooks, knowledge and report links resolve;
- the report ledger records false-negative counts and residual unknowns;
- no runtime or governance activation is claimed;
- an independent validator accepts the exact committed candidate/tree;
- worktree settlement has no unresolved owner, effect or descendant.

The current implementation satisfies the first four conditions but not the
independent exact-commit or final settlement conditions.

Implementation-owner focused evidence: 9 canonical snapshot-adapter, 15
promotion-review, 9 collector-manifest and 9 deterministic recovery-drill tests
pass. The operation-wide and repository validation counts are recorded in the
solution ledger. These results do not advance the phase independently.

## Retry, External Blocker And Replan

One correction retry is allowed per changed finding fingerprint. Two identical
rejections, three total rejections, private-data leakage, known false negative or
unchanged missing independent reviewer stops equivalent retries. An unavailable
reviewer is an external blocker and does not authorize self-acceptance.

## Successor And Rollback

Only an accepted exact-candidate transition selects Phase 5. Rollback removes the
additive adapter/review PoC and loop bindings while retaining reusable knowledge,
recovery guidance and the predecessor report-only graph/tool contracts.
