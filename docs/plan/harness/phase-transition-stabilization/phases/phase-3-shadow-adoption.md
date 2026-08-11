# Phase 3: Shadow Adoption And Promotion Decision

- Phase ID: `phase-3-shadow-adoption`
- Plan status: `completed`
- Plan ref: `docs/plan/harness/phase-transition-stabilization/phase-transition-stabilization-roadmap.md`
- Phase revision: `1`
- Owner: `phase-transition-observation-owner`
- Predecessor phase: `phase-2-workflow-publication`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/phase-transition-stabilization/phase-3/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Apply the checker in shadow mode to representative runs and decide whether to
retain report-only guidance, revise the model, or propose stronger enforcement.

## Entry Gate

Phase 2 is completed and integrated, the report-only boundary is visible to
operators, and sampled Run owners consent to non-authoritative observation.

## Inputs And Evidence

Use the accepted Phase 2 publication commit/tree, completion transition,
sanitized fixtures, consented immutable Run captures, and authoritative
operator decisions.

## Owned Scope

- Snapshot classification of executing, validating, blocked, integrating, and
  completed phases.
- False-positive/false-negative and operator-override evidence.
- A reviewed promotion, revision, or rejection decision.

## Non-Scope

- Direct Run mutation.
- Automatic Task dispatch, cancellation, acknowledgement, or worker release.
- Hidden enforcement presented as shadow observation.
- Promotion without independent lifecycle review.

## Allowed Task Kinds

Allow read-only `shadow_observation`, independent comparison, and
`transition_only`. Do not allow implementation, redispatch, stop, release, or
takeover Tasks against sampled Runs.

## Execution Contract

The observing owner consumes immutable snapshots and publishes report-only
decisions to the Run coordinator. The coordinator remains the sole consumer and
may accept or reject a recommendation explicitly. Sample selection must include
unchanged and changed external blockers plus repeated rejection fingerprints.

## Observation

Observe snapshot digests, exact phase/revision bindings, per-resource worker
classification, fingerprints, automatic recommendations, operator decisions,
HITL frequency, false positives/negatives, and proof of non-mutation.

## Completion Contract

Shadow evidence covers every decision branch, known mismatches are classified,
operator overrides are retained, and an independent decision explicitly keeps,
revises, rejects, or proposes promotion of the model.

## Stop Conditions

Stop sampling on missing consent, absent canonical evidence, observed mutation,
cross-phase contamination, repeated unchanged evidence, or exhausted mismatch
limits.

## HITL Conditions

Require HITL for contradictory operator/checker decisions, insufficient
evidence for phase completion, unsafe observations, or any hard-gate promotion.

## Worker Settlement

Shadow observers must terminate without touching sampled workers. Current-phase
observer resources must be settled; external and sampled-Run resources remain
under their original coordinators and are never released by this phase.

## Validation

Replay sanitized regression fixtures through the deterministic checker, compare
recommendations with authoritative coordinator decisions, and verify the
observer caused no state mutation.

## Retry And Replan

A repeated observation with the same snapshot digest is not new evidence.
Model mismatches use a closed fingerprint; two identical mismatches or three
phase-level rejections require revision/HITL rather than more sampling.

## Blocked External Policy

If a sampled run lacks a canonical snapshot or owner consent, record a typed
external blocker and choose a different already-consented sample only when that
does not conceal the missing-contract risk.

## Transition And Successor

This is the final phase. The completion transition records the promotion
decision and leaves no successor ready. A future hardening proposal must be a
new selected plan with its own phases.

## Rollback

Stop shadow publication, preserve observations, and retain the package as
report-only. Do not mutate or rewrite source Run history.

## Evidence

Record sanitized snapshot digests, checker decisions, authoritative owner
responses, mismatch fingerprints, non-mutation proof, and the final lifecycle
decision.

The completion evidence is retained under the canonical state ref. It binds the
shadow comparison, non-mutation proof, operation snapshot, deterministic
decision, and completion transition to candidate commit
`5531db06a7bb15876582eff7f5e624bfdccc8f4d` and tree
`d29fe3f6ce77c4b264a481e3ee76426a99d4803b`. The lifecycle decision is
`retain-shadow`; hard-gate promotion remains outside this phase's authority.

## Outputs

Produce sanitized shadow comparisons, mismatch fingerprints, non-mutation
evidence, worker settlement, and one `promote`, `retain-shadow`, `revise`, or
`reject` lifecycle decision.
