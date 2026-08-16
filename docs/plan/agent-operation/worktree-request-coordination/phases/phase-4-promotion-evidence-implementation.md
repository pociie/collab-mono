# Phase 4 — Promotion Evidence Implementation

Document role: `phase_execution_contract`.

Durable state: `corrected-implementation-complete-awaiting-independent-validation`.

This phase remains selected. The commit `5f121d61c2f58a7c30b4088d9a8d47e1a3c4a2b0`
is retained as the predecessor implementation candidate. New evidence showed
that its boolean reviewer relationship and scalar control-strength model are
insufficient, so a bounded correction candidate is required. Implementation-
owner validation does not satisfy its independent completion gate.

## Assurance Correction Revision

The correction is selected by the 2026-08-16 user request and is limited to the
promotion-assurance boundary. It must:

1. publish reusable source-backed knowledge for independent assurance,
   governance authorization and progressive control activation;
2. replace self-asserted reviewer independence with explicit eligibility,
   disqualifier, correlation and exact-subject evidence;
3. bind reviews to candidate, policy and input-evidence digests;
4. require a current authority source and bounded maximum control profile for a
   governance decision;
5. model enforcement, exposure and failure behavior independently;
6. keep activation as a distinct desired/installed/observed-state transition
   with rollback and expiry, not as an effect of acceptance;
7. preserve the v1 packet only as historical/replay evidence and prevent it
   from proving the corrected promotion gate.
8. add a v2 knowledge-verification record that binds the exact knowledge
   content, source-set, policy and candidate digests before reviewer
   eligibility or review can advance.
9. bind the verifier, eligibility issuer, safety reviewer, architecture
   reviewer and bounded governance delegate to reusable project profiles and
   externally rooted authority evidence;
10. keep Orca coordination and `worker_done` lifecycle evidence separate from
    qualification issuance, validation verdict, phase acceptance and risk
    acceptance.

The selected implementation detail is
[Work Coordination Assurance Agent Authority Implementation Plan](../work-coordination-assurance-agent-authority-implementation-plan.md).

## Branch Operation Contract

- Base repository: `pociie/collab-mono`
- Base remote and URL: `origin` / `https://github.com/pociie/collab-mono.git`
- Base source and frozen commit: retained corrected assurance predecessor /
  `60ca683ebdb379fa5eeaa65bc89b932fbd01ba4f`
- Observed recovery condition: the integration checkout contained unrelated
  untracked Six-mode/runtime artifacts, so settlement required an isolated child
  rather than mutation in that checkout.
- Current correction branch: `judangs/work-coordination-agent-authority`
- Predecessor branch/worktree: `judangs/work-coordination-assurance-closure` at
  the frozen predecessor commit; its unsettled generated evidence required a
  new isolated child and supplies no current writer or acceptance evidence.
- Source-control mode: `isolated_child_from_exact_local_candidate`
- Worktree policy: one writer in the clean child; no second shared-checkout
  writer; run settlement before candidate freeze and any integration attempt.
- Branch scope: work-coordination request, graph, tool-boundary and promotion
  evidence artifacts only; `apps/components/core-domain/agent-runtime` excluded.
- Push remote and URL: unresolved; no push is authorized by this phase.
- PR repository and base: unresolved; if later selected, ordinary delivery must
  target `pociie/collab-mono:integration` after duplicate/provider reread.
- Update policy: merge the newly frozen accepted remote integration ref into a
  published branch; no rebase or force push without explicit approval.
- Commit policy: one reviewable correction candidate commit after validation;
  bind its exact commit/tree in successor generated evidence and keep generated
  drill outputs outside tracked source.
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
- implement a provider-neutral assurance and control-transition contract with
  deterministic eligibility, decision and activation-state validation;
- validate an independent knowledge-verification predecessor without treating
  its verifier identity or receipt as reviewer eligibility, governance approval
  or runtime authority;
- add negative fixtures for self-eligibility, shared reviewer correlation,
  stale policy/evidence digests, unproven governance authority, state drift and
  unsafe failure-mode promotion;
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
- reviewer eligibility must fail closed on authorship, candidate mutation,
  unresolved conflicts of interest, unknown material correlation or stale
  candidate/policy bindings;
- only an explicit exact-candidate governance decision with current authority
  evidence can accept a requested control profile;
- missing, self-authored, stale, quarantined or revise knowledge verification
  prevents reviewer-eligibility and review readiness;
- enforcement, exposure and failure behavior remain independent axes;
- an accepted profile is only a maximum permission; desired, installed and
  observed activation state must converge through a separate receipt;
- every checker has `authorityEffect: none` and performs no activation effect.

## Validation

```sh
python3 -m unittest discover \
  -s artifacts/agent-loop/operation/active-work-change-impact/scripts \
  -p 'test_*.py'
python3 -m unittest discover \
  -s artifacts/loop-architecture/package/assurance-control-transition-contract/scripts \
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
- a distinct knowledge verifier accepts the exact knowledge/source/policy
  digests or records limitations that every successor retains;
- an independent validator accepts the exact committed candidate/tree;
- worktree settlement has no unresolved owner, effect or descendant.

The predecessor implementation satisfies the original deterministic checks but
not the corrected assurance contract, independent exact-commit or final
settlement conditions. The corrected implementation passes its focused and
repository validation and may only restore an implementation-candidate state;
it cannot independently complete this phase.

Implementation-owner focused evidence: 9 canonical snapshot-adapter, 15
promotion-review, 9 collector-manifest and 9 deterministic recovery-drill tests
pass. The operation-wide and repository validation counts are recorded in the
solution ledger. These results do not advance the phase independently.

The additive assurance-agent authority correction also passes 15 focused
admission tests plus strict package, loop, knowledge, agent-composition and
repository fitness. It registers the roles needed to request external receipts,
but does not itself produce an independent verifier, eligibility issuer,
reviewer or governance-owner decision.

## Retry, External Blocker And Replan

One correction retry is allowed per changed finding fingerprint. Two identical
rejections, three total rejections, private-data leakage, known false negative or
unchanged missing independent reviewer stops equivalent retries. An unavailable
reviewer is an external blocker and does not authorize self-acceptance.

## Successor And Rollback

Only an accepted exact-candidate transition selects Phase 5. Rollback removes the
additive adapter/review PoC and loop bindings while retaining reusable knowledge,
recovery guidance and the predecessor report-only graph/tool contracts.
