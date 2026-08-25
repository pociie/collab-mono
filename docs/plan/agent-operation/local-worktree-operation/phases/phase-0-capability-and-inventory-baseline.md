# Phase 0 — Capability And Inventory Baseline

- Phase ID: `local-worktree-capability-baseline`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/local-worktree-operation/00-roadmap.md`
- Phase revision: `1`
- Owner: `owner:shared-worktree-coordination`
- Predecessor phase: `none`
- Successor phase: `local-worktree-lifecycle-report`
- Canonical state ref: `.collab/memory/plans/local-worktree-operation/phase-0.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Freeze the terminology, evidence axes, installed-tool limitations, normalized
record fields, and representative fixture classes required for a worktree
inventory without implementing runtime effects.

## Entry Gate

- roadmap revision and this phase digest are selected together;
- parent delivery predecessor and accepted integration target are current;
- worktree settlement and shared-worktree preflight permit one writer;
- Git and Orca installed-version observations are fresh;
- exact owned paths and semantic domains have no active overlap.

## Inputs And Evidence

Use the roadmap and readiness digests, official Git/GitHub sources, installed
Git/Orca observations, current owner-contract digests, preflight receipt, and
the project knowledge/profile revisions named by the roadmap.

## Execution Readiness

- Active slice: this whole phase, only after a transition selects it; currently
  not selected.
- Owner: shared-worktree coordination documentation owner; independent review
  remains separate.
- Non-scope: reporter implementation, provider mutation, runtime control, UI,
  worktree cleanup, and agent-architecture changes.
- Dependencies: roadmap revision, predecessor delivery, accepted integration
  target, and fresh owner-contract digests.
- Preflight baseline: freeze branch, HEAD/tree, porcelain digest, exact
  worktree, owned paths, semantic domains, and installed tool observations.
- Context budget: phase document, worktree procedure, selected contract
  sections, and exact local envelope only.
- Evidence strategy: one canonical source/field ledger and generated fixture/
  documentation views.
- Tool readiness: installed Git help and Orca guide/status must be fresh;
  GitHub is not required for the documentation-only slice.
- Retry policy: rerun only failed document/link checks after one bounded
  correction; repeated semantic findings require replan.
- Completion criteria: use the completion contract below; analyzer output alone
  does not complete or select the phase.

## Owned Scope

- existing Git and Orca capability profiles;
- the project worktree operating projection;
- proposed inventory vocabulary/schema notes and fixture catalog in the
  shared-worktree coordination package;
- no source runtime, provider mutation, worktree cleanup, or UI work.

## Non-Scope

Exclude reporter implementation, provider mutation, runtime control, product
UI, worktree cleanup, six-mode, and agent-architecture changes.

## Allowed Task Kinds

Allow one serialized documentation/contract writer and one later read-only
independent review after this phase/revision is selected and admitted.

## Execution Contract

1. Inventory current owner contracts and reject duplicate ledger ownership.
2. Record Git/Orca/GitHub/lifecycle fields, provenance, freshness, and unknown
   rules.
3. Define next-action classifications and state-axis mappings.
4. Specify representative clean, dirty, wrong-base, stale-target, review-wait,
   retained, lifecycle-divergent, and retirement-ready fixtures.
5. Review the contract with source-control and lifecycle owners.

Every attempt binds this phase ID/revision, exact worktree/HEAD/tree, owned
paths, and a stable work or retry fingerprint. Worker presence and release are
captured in canonical runtime evidence, not this document.

## Observation

Capture source/tool revisions, worktree and target baseline, write/domain
claims, blocker digest, validation refs, generated effects, and per-resource
settlement without copying mutable handles or raw tool output here.

## Completion Contract

- every output field has one owner/source and a non-inference rule;
- installed-versus-online Git option drift is explicit;
- fixture classes cover false-safe ownership and retirement risks;
- the project runbook and knowledge profiles pass their documentation checks;
- a digest-bound transition accepts the baseline before Phase 1 selection.

## Stop Conditions

Stop for ownership overlap, target or contract drift, unavailable exact tool
identity, unsafe cleanup requests, or a false-safe field/fixture definition.

## HITL Conditions

Require a digest-bound human/owner decision for changed scope, public contract,
destructive recovery, authority widening, or unresolved ownership.

## Worker Settlement

Transition only after every phase-owned writer/reviewer resource is released,
explicitly retained with owner/wake condition, or reconciled. Terminal absence,
another phase's worker, and stale metadata are distinct observations.

## Validation

The validation ladder for this phase is:

```sh
node governance/documentation/artifact-knowledge-fitness.mjs
node governance/documentation/reference-knowledge-fitness.mjs
python3 artifacts/loop-architecture/scripts/check_loop_links.py \
  docs/reference/operations/local-worktree-parallel-operation.md
git diff --check
```

## Retry And Replan

One bounded correction is allowed for formatting, link, or incomplete-field
findings. Repeated source-ownership or field-semantics findings stop for replan
or HITL; rerun only the invalidated document/link checks after correction.

## Blocked External Policy

Unavailable GitHub/Orca evidence is owned by the relevant tool/provider owner.
Record its fingerprint and wake on changed capability/provider evidence; exact
identity gaps block the phase and do not trigger equivalent retries.

## Transition And Successor

The transition owner may select `local-worktree-lifecycle-report` only after
accepted completion, independent review, and resource settlement.

## Rollback

Remove only additive phase artifacts and revert profile/runbook additions;
preserve source observations and avoid runtime migration or cleanup.

## Evidence

Preserve source list, installed help/status observation, preflight receipt,
document validation, review decision, and transition record.

## Outputs

Produce accepted capability/profile and operating-page revisions, an inventory
field/fixture baseline, immutable validation/review refs, and a phase transition
record. Readiness remains in the [plan readiness record](../../../../../.collab/artifacts/plan-readiness/local-worktree-operation/review.md).
