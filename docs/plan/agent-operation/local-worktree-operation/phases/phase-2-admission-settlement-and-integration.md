# Phase 2 — Admission, Settlement, And Projection Integration

- Phase ID: `local-worktree-admission-settlement-projection`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/local-worktree-operation/00-roadmap.md`
- Phase revision: `2`
- Owner: `owner:shared-worktree-composition`
- Predecessor phase: `local-worktree-lifecycle-report`
- Successor phase: `local-worktree-shadow-pilot`
- Canonical state ref: `.collab/memory/plans/local-worktree-operation/phase-2.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Compose the read-only report with existing preflight and settlement decisions,
the bounded repository-local atomic claim adapter, and an explicit, reversible
adapter for approved Orca comment/card projection updates. Preserve all existing
authority boundaries.

## Entry Gate

- Phase 1 is independently accepted and integrated;
- report schema/digest and existing preflight/settlement revisions are frozen;
- exact Orca adapter capability and target reread are available;
- a human or owning lifecycle decision authorizes any projection write;
- no hard-gate or automatic cleanup behavior is selected.

## Inputs And Evidence

Use accepted Phase 1 transition/integration evidence, frozen report and owner
contract digests, exact Orca capability/target observations, lifecycle decision,
and current preflight/settlement results.

## Execution Readiness

- Active slice: report/preflight/settlement composition and optional Orca
  projection adapter; currently not selected.
- Owner: shared-worktree composition owner; lifecycle decision owner,
  independent reviewer, and integration owner remain distinct.
- Non-scope: source/delivery branch or index mutation, GitHub mutation,
  hard-gate promotion, automatic cleanup, product UI, and product-level
  atomicity claims. The local coordination ref is the one bounded Git effect.
- Dependencies: accepted Phase 1 integration, frozen report and owner-contract
  digests, approved adapter capability, and exact lifecycle decision.
- Preflight baseline: capture exact target worktree, HEAD/tree, current
  projection, desired projection, capability, and reread policy.
- Context budget: phase, adapter contract, exact report/decision refs, and local
  target envelope only.
- Evidence strategy: canonical lifecycle/preflight/settlement evidence with
  separate desired, command-receipt, and reread projections.
- Tool readiness: smoke-test exact Orca observation and mutation capabilities;
  unavailable mutation selects the read-only report fallback.
- Retry policy: retry one changed adapter/check fingerprint; repeated target or
  reread divergence stops effects.
- Completion criteria: use the completion contract below and require exact
  validation, independent review, integration, and settlement.

## Owned Scope

- composition and documentation in the shared-worktree operation package;
- report-only cross-checks against preflight/settlement outputs;
- repository-local atomic claim adapter, schema, policy, and deterministic
  concurrency fixtures;
- optional Orca projection request/receipt adapter and tests;
- no source/delivery ref, index, or worktree mutation and no GitHub mutation.

## Non-Scope

Exclude source/delivery Git and GitHub mutation, hard-gate promotion, automatic
cleanup, product UI, new runtime control beyond the bounded local claim, and
product-level atomicity guarantees.

## Allowed Task Kinds

Allow one composition/adapter implementation Task, focused capability/fixture
validation, and read-only independent review before scoped integration.

## Execution Contract

1. Map report classifications to existing preflight/settlement inputs and
   preserve typed disagreements.
2. Reference the immutable preflight input and digest, rerun it against current
   Git, then acquire with an expected-old update of
   `refs/collab/worktree-claims/v1`; a losing writer rereads and stops. Claim v1
   compares all overlaps in the common directory regardless of family labels.
3. Exclude fan-in-only indexes from worker claims and include their desired
   updates as integration-owner intents in the bounded commit handoff.
4. After accepted review, release the worker claim only with its owner token and
   a review-settlement ref plus SHA-256 digest. Acquire a distinct
   integration-owner claim in the target worktree before target mutation.
5. Release the integration claim only after widened validation and integration
   settlement. Admission binds the full checked-out ref, target HEAD, task-root
   selector receipt, and physical path; release proves the target ref advanced
   to the settled HEAD. A competing claim during either acquisition fences the
   lane.
6. Require fresh exact-target evidence before any Orca projection request.
7. Keep desired comment/status, command receipt, and post-effect reread as
   separate records.
8. Test concurrent acquisition, linked-worktree visibility, owner-token
   mismatch, fan-in rejection, stale target, changed HEAD, partial effect,
   and reread divergence.
9. Document operator fallback to local report output when Orca mutation is not
   available or allowed.

Every attempt binds this phase ID/revision, exact target, desired projection,
capability evidence, stable work/retry fingerprint, effect policy, validation,
and post-effect reread. Worker presence or command success is not settlement.

## Observation

Capture report/preflight/settlement digests, exact target and HEAD/tree, desired
projection, command and reread receipts, divergence, changed paths, validation,
blocker, candidate, and per-resource settlement.

## Completion Contract

- no report or adapter output bypasses preflight, settlement, or lifecycle
  authority;
- all Orca projection writes are exact-target, idempotency-bound, and reread;
- overlapping claim acquisition has exactly one winner, and accepted release
  is settlement-bound;
- divergence is visible and fences successor automation;
- source/delivery Git and GitHub state is not mutated;
- exact tests and repository fitness pass.

## Stop Conditions

Stop for stale target, changed HEAD/contract, missing lifecycle authority,
partial effect, reread divergence, ownership overlap, or requested hard gate.

## HITL Conditions

Require HITL for authority widening, public/product guarantees, destructive
cleanup, unresolved effect divergence, or changed acceptance semantics.

## Worker Settlement

Transition requires terminal attempts plus release/retention/reconciliation for
every phase resource. An external terminal, stale row, or unknown effect remains
separate and blocks settlement when phase-owned.

## Validation

The validation ladder for this phase is:

```sh
python3 -m unittest discover \
  -s artifacts/agent-loop/operation/shared-worktree-coordination/scripts \
  -p 'test_*.py'
python3 artifacts/loop-architecture/scripts/check_loop_package.py \
  artifacts/agent-loop/operation/shared-worktree-coordination --strict
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
npm run fitness
git diff --check
```

## Retry And Replan

Retry one changed adapter/check failure. A repeated target/reread fingerprint,
unsupported capability, or lifecycle disagreement stops effects and routes to
replan/HITL while the read-only report remains the fallback.

## Blocked External Policy

The Orca capability/runtime owner owns unavailable or divergent projection
effects. Wake only on changed capability/target evidence; do not retry an
unchanged fingerprint or substitute Git/card/terminal state.

## Transition And Successor

After independent acceptance, integration, and settlement, the transition
owner may select `local-worktree-shadow-pilot`.

## Rollback

Disable/remove the optional projection adapter and retain read-only report plus
immutable receipts. Do not clean worktrees or alter Git/GitHub state.

## Evidence

Preserve capability probe, exact request, effect receipt, provider reread,
divergence fixtures, validation, review, integration, and settlement.

## Outputs

Produce accepted composition/adapter artifacts, deterministic divergence
fixtures, exact effect/readback evidence, candidate/integration receipts, and a
transition record. Readiness remains in the [plan readiness record](../../../../../.collab/artifacts/plan-readiness/local-worktree-operation/review.md).
