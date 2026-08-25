# Loop Architecture Artifact Realization Optimization

- Plan status: `selected`
- Plan revision: `1`
- Owner: `loop-architecture-governance-owner`
- Execution mode: `single_task`
- Execution surface: `local_coordinator_only`
- Parent plan: `docs/plan/agent-operation/loop-architecture-artifact-governance-refactor/`
- Historical evidence root: `.collab/artifacts/loop-architecture-artifact-governance-refactor/`
- Base commit: `2d9881eb090e02b31b45b170de1d9f5c60e6a796`
- Delivery target: direct-parent worktree only; no external delivery from this child

## Purpose

Convert the completed governance refactor's optimization findings into reusable,
report-only contracts without rewriting its historical plan or local evidence.
The slice adds a digest-preserving legacy-evidence bridge, a bounded property and
execution optimization profile, and comparable artifact-governance observations.

## Routing And Authority

The six-mode result is `single_task`: one bounded multi-file contract slice has
an explicit output and validation contract and does not require worker fan-out.
The dirty shared parent requires this isolated child. All generated decisions
remain report-only and grant no phase, approval, acceptance, runtime, Git,
delivery, or settlement effect.

## Owned Scope

- `artifacts/loop-architecture/core/artifact-realization-optimization-governance.md`
- `artifacts/loop-architecture/package/runtime-artifact-bundle-contract/**`
- `artifacts/loop-architecture/package/engineering-optimization-contract/**`
- `artifacts/loop-architecture/package/operational-observability-contract/**`
- `artifacts/loop-architecture/README.md`
- this plan document

## Implementation Contract

1. Add a legacy-evidence reconciliation manifest that binds a repository-
   relative source root, deterministic file-set digest, phase summaries,
   sanitization findings, target bundle identity, and bitemporal qualification.
2. Provide a standard-library inspector and checker. Inspection is streaming,
   excludes file contents from output, and never rewrites the historical root.
3. Add an optimization profile for reverse-closure selection, bounded parallel
   execution, safe cache exclusions, full-run canaries, no-write checks, and
   property-size/cardinality budgets.
4. Provide a deterministic execution planner that selects dependency closure,
   forms conflict-free batches, and explains why cache reuse is allowed or
   denied without executing a checker or mutating state.
5. Add an artifact-governance observation profile for realization, currentness,
   bundle, sanitation, execution, cache, and property-overhead metrics. Keep
   identifiers out of metric dimensions and preserve unavailable values.
6. Document the source-of-truth flow and reuse boundaries so authored plans,
   semantic architecture, generated evidence, and operational state do not
   become competing authorities.

## Branch Operation Contract

- Base repository: `pociie/collab-mono`
- Base remote and URL: `origin` / `https://github.com/pociie/collab-mono.git`
- Base ref and frozen commit: `judangs/loop-architecture-governance-refactor` / `2d9881eb090e02b31b45b170de1d9f5c60e6a796`
- Work branch: `judangs/artifact-governance-optimization`
- Source-control mode: `continue_current_branch` through an isolated child
- Integration policy: commit-preserving vertical integration into the exact
  direct parent only after validation and parent revalidation
- External effects: prohibited from the child
- Commit policy: one reviewable contract slice

## Validation

- legacy reconciliation inspector/checker tests;
- optimization profile and execution-planner tests;
- artifact-governance observation profile tests;
- existing package tests for all three touched package owners;
- documentation link and formatting checks for touched files;
- `npm run fitness` after focused checks;
- `git diff --check` and no unexpected generated writes.

## Stop And Replan Conditions

Stop if the slice would need to copy private `.collab` contents into tracked
artifacts, rewrite completed phase evidence, change runtime authority, add a
dependency, or modify the concurrent parent overlay.

## Completion

Completion requires deterministic examples and adversarial fixtures to prove
portable paths, digest change detection, sanitation fences, dependency-closed
selection, cache exclusion, bounded batches, unavailable-value preservation,
and authority separation. Integration remains a separate parent-owner action.
