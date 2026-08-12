# GitHub Work-Item Standardization Roadmap

- Plan status: `active`

## Plan Contract

- Objective: make GitHub labels express exactly one work category while typed
  Fields, native relationships, executable bodies, and append-only receipts
  carry planning and execution detail across issues and pull requests.
- Owner: `owner:github-work-item-planning` with organization, Project,
  repository, Orca coordination, and integration owners at their existing
  authority boundaries.
- Accepted base: `b7fe8c15aca1ebba58beede03af9fdfa1084f421` from
  `refs/remotes/origin/main`.
- Execution worktree: isolated child `github-work-item-standardization`; the
  changing dirty integration checkout is outside this plan's write scope.
- Control strength: report-only until a selected phase explicitly receives the
  required provider or repository mutation authority.
- Runtime state: attempts, Tasks, Dispatches, provider receipts, workers,
  checkpoints, blockers, and transitions belong under
  `.collab/memory/plans/github-work-item-standardization/**` or the owning
  runtime ledger, never this roadmap.

## Target Outcome

- Every issue and pull request has exactly one category label from `Feature`,
  `Task`, `Docs`, and `Bug`.
- Every issue has the matching native Issue Type after `Docs` is provisioned.
- Status, priority, work-item role, lane, contribution, authority, promotion,
  plan binding, reconciliation time, and terminal disposition use typed Fields.
- Native parent/sub-issue and dependency relationships remain graph authority.
- Bodies remain durable execution contracts; comments remain changing evidence.
- Repeatable lifecycle checks are bound as provider-neutral `PreHook` and
  `PostHook` contracts with explicit timing, order, failure, authority, and
  reconstructable receipts.
- GitHub intent, Orca execution, Git contribution, and runtime effects are
  reconciled without collapsing their independent truth axes.

## Phase Ordering

1. [Baseline and contract](phases/10-baseline-and-contract.md) — accepted
   reference, inventory, target model, and phased adoption contract.
2. [Provider metadata foundation](phases/20-provider-metadata-foundation.md) —
   completed; provider identities, Fields, workflows, and read-back receipts
   are available.
3. [Repository enforcement and migration](phases/30-repository-enforcement-and-migration.md) —
   selected; provider item migration is settled and the repository contract,
   source-backed report-only hook model, GitHub planning bindings, and
   fail-closed shadow-pilot execution machinery are awaiting review and
   integration in PR #75. The current pre-entry record is valid but not
   executable.
4. [Shadow pilot and promotion](phases/40-shadow-pilot-and-promotion.md) — one
   bounded issue-to-effect pilot including lifecycle-hook receipts, followed by
   an explicit adoption decision;
   issue #77 is a pre-entry report-only trace, not phase completion.

Each executable phase owns an individual digest-bound plan. A selected phase
does not imply its entry gate has passed. A successor starts only from an
accepted transition record after provider writes, repository workers,
worktrees, contributions, integration, and effects settle independently.

## Global Stop Conditions

- Project absence inferred from a token that cannot read Projects;
- `Docs` or Field options referenced by repository forms before provisioning;
- stale body text or labels silently winning a recorded conflict;
- deleting old labels before every affected value has a mapped Field receipt;
- bulk rewriting 53 historical pull requests without an accepted disposition;
- treating issue closure, PR merge, terminal exit, or Orca card status as proof
  of the other completion axes;
- writing in the dirty integration checkout or inferring Git base, push remote,
  or PR target from Orca lineage;
- redispatching an unchanged failed phase fingerprint.
- loading the project hook manifest into a provider runtime without a separate
  adapter, trust review, failure test, rollback, and promotion decision.

## Validation Ladder

Run phase-plan shape, reference-knowledge fitness, GitHub issue operations
fitness, loop links/fitness, changed-document formatting, and `git diff
--check`. Provider phases additionally require fresh read-back, item-by-item
diffs, idempotency, and independently reviewed receipts.

## Completion Contract

Completion requires a four-category provider vocabulary, readable typed
Fields, repository templates and checks aligned to the same model, reconciled
dispositions for all 21 baseline issues and all 53 baseline pull requests, one
representative shadow pilot with reconstructable pre/post lifecycle receipts,
no unresolved worker/worktree/provider resources,
and an explicit promotion or rejection decision. Activity counts alone are not
acceptance.

## Selection Boundary

The selected phase document identifies the only executable contract. Mutable
attempts, partial provider receipts, blockers, repository candidates, worker
settlement, and transition decisions remain in canonical runtime evidence.
Their presence in GitHub or a worktree never advances this roadmap by itself.
