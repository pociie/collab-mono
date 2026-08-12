# Phase 3: Validation And Adoption

- Phase ID: `phase-3-validation-and-adoption`
- Plan status: `completed`
- Plan ref: `docs/plan/knowledge/knowledge-context-architecture/knowledge-context-architecture-roadmap.md`
- Phase revision: `1`
- Owner: `knowledge-architecture-validation-owner`
- Predecessor phase: `phase-2-contextual-reference-and-contract-evolution`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/knowledge-context-architecture/phase-3/`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Independently validate the complete candidate, reconcile plan and worker state,
and record whether the architecture is adopted with explicit limitations.

## Entry Gate

Phase 2 has an accepted exact-tree candidate, no pending integration, and a
digest-bound transition record; all prior phase resources are settled.

## Inputs And Evidence

Use the full candidate diff, plan/phase digests, source and publication
receipts, contract compatibility evidence, validation reports, current Git and
Orca state, and unresolved risks.

## Owned Scope

- Read-only architecture, source, contract, link, and safety review.
- Bounded corrections routed back to the owning phase when required.
- Final plan status, durable validation summary, and adoption limitations.

## Non-Scope

No new feature scope, hard-gate promotion, production deployment, PR delivery,
runtime worker cleanup outside this Run, or unrelated documentation cleanup.

## Allowed Task Kinds

Independent validation, bounded correction through the owning writer,
revalidation, settlement, and `transition_only`.

## Execution Contract

The independent validator does not edit. The publication owner may make only a
bounded correction tied to a rejected fingerprint, after which the validator
reviews the new exact candidate.

## Observation

Capture candidate commit/tree/status, changed paths, plan/phase revisions,
every validation command/result, reviewer independence, unresolved findings,
worker/dispatch settlement, and adoption decision.

## Completion Contract

All required validation passes, no material contradiction or owner ambiguity
remains, resources settle, every phase is completed or superseded, the roadmap
has no selected phase, and residual limitations are recorded.

## Stop Conditions

Stop on validation rejection without retry budget, changed base/contract,
unsafe content, unauthorized mutation by a reviewer, unresolved lifecycle
events, or a material architecture conflict.

## HITL Conditions

Require human acceptance for a remaining high-impact limitation, hard-gate
promotion request, policy conflict, or exhausted/repeated rejection.

## Worker Settlement

Every plan-owned dispatch is completed/failed with no pending question or
escalation. Terminal presence and release state are reconciled before the final
transition; no raw Run totals substitute for phase-bound resources.

## Validation

Execute the full ladder from the roadmap, inspect Git diff/status, run the
phase-plan checker in completed form, and obtain independent read-only review
of the exact final tree.

## Retry And Replan

Each failure fingerprint permits at most two bounded corrections and three
total rejections. An unchanged external blocker or repeated fingerprint closes
equivalent work and requires replan/HITL.

## Blocked External Policy

Record the blocker owner, current digest, wake condition, and required
reassessment. Do not claim completion while a required external check is
unknown.

## Transition And Successor

The transition owner completes the plan only from an accepted snapshot and
transition record. There is no successor; any new scope requires a new plan.

## Rollback

Preserve the candidate and validation evidence, supersede the rejected
revision, and revert only accepted plan-owned paths through a separate bounded
decision if needed.

## Evidence

Retain exact final tree, validation receipts, independent review result,
settlement summary, residual risk, and completion transition reference.

## Outputs

Produce the accepted architecture bundle, final validation/adoption record,
completed plan documents, and a concise handoff of remaining limitations.
