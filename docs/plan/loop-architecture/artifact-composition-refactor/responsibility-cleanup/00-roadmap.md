# Loop Architecture Responsibility Cleanup Roadmap

## Selection

This roadmap is the active continuation of the bounded composition foundation.
The six-mode decision is `loop`: the objective is one bounded refactor owned by
the local coordinator, but its six ordered migration phases have dependency,
compatibility, regeneration, and stop boundaries that cannot be collapsed into
one safe mutation.

- work purpose: `refactor`;
- effect intent: `local_mutation`;
- output shape: `validated_candidate`;
- temporal shape: `multi_phase`;
- contribution shape: `one_owner`;
- primary architecture: `pipeline`;
- execution surface: `local_coordinator_only`;
- authority effect: `none`.

No parallel writer, child worktree, runtime activation, external effect, or
independent acceptance is selected. The current dirty tree belongs to the same
user-selected composition objective; unrelated paths remain out of scope.

## Objective

Remove false reusable responsibility identities and duplicated semantics while
preserving exact compatibility for live consumers. A path is deleted only when
its semantic owner and consumer migration are both closed. Otherwise the path
is reduced to a compatibility router and excluded from reusable ownership.

## Phase Order

1. [Plan history and projection classification](phases/10-plan-history-and-projections.md)
2. [Hook responsibility reclassification](phases/20-hook-responsibility-reclassification.md)
3. [Lifecycle responsibility split](phases/30-lifecycle-responsibility-split.md)
4. [Phase Workflow candidate supersession](phases/40-phase-workflow-candidate-supersession.md)
5. [Router and governance reduction](phases/50-router-and-governance-reduction.md)
6. [Regeneration and validation](phases/60-regeneration-and-validation.md)

Each phase owns one executable migration boundary. A later phase starts only
after the preceding phase's focused checks pass.

## Completion Contract

- plan history no longer resides in or enters the reusable artifact inventory;
- generated registry projections, root routers, compatibility indexes, and
  non-Hook procedure shims have no independent reusable responsibility ID;
- Hook selection is Loop/Workflow-local and no universal 30-step sequence
  remains;
- `loop-lifecycle.md` owns only reusable Loop package lifecycle;
- the monolithic phase candidate semantics are replaced by a small ref-based
  composition contract while the old path is a bounded compatibility router;
- root, core, package, and registry documents each keep their distinct owner
  role without repeating full semantic catalogs;
- central Loop Architecture, inventory, documentation, targeted contract,
  typecheck, formatting, and repository fitness checks pass.

## Stop And Rollback

Stop when a consumer cannot accept the replacement identity, an invariant has
no exact new owner, a generated output cannot be reproduced, or a compatibility
path is required by runtime behavior not represented in repository evidence.
Rollback is phase-local: restore the prior source path or body and its exact
consumer refs; never retain two semantic owners.
