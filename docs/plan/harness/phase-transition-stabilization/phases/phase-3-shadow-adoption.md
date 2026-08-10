# Phase 3: Shadow Adoption And Promotion Decision

- Phase ID: `phase-3-shadow-adoption`
- Plan status: `planned`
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

## Execution Contract

The observing owner consumes immutable snapshots and publishes report-only
decisions to the Run coordinator. The coordinator remains the sole consumer and
may accept or reject a recommendation explicitly. Sample selection must include
unchanged and changed external blockers plus repeated rejection fingerprints.

## Completion Contract

Shadow evidence covers every decision branch, known mismatches are classified,
operator overrides are retained, and an independent decision explicitly keeps,
revises, rejects, or proposes promotion of the model.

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
