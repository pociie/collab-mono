# Phase 3 — Shadow Pilot And Promotion Evaluation

- Phase ID: `local-worktree-shadow-pilot`
- Plan status: `planned`
- Plan ref: `docs/plan/agent-operation/local-worktree-operation/00-roadmap.md`
- Phase revision: `1`
- Owner: `owner:worktree-pilot-evaluation`
- Predecessor phase: `local-worktree-admission-settlement-projection`
- Successor phase: `none`
- Canonical state ref: `.collab/memory/plans/local-worktree-operation/phase-3.json`
- Active attempt limit: `1`
- Same-fingerprint retry limit: `2`
- Phase rejection limit: `3`

## Purpose

Evaluate the report and optional projection adapter on representative retained
and active worktree cases without enforcing dispatch, integration, cleanup, or
retirement.

## Entry Gate

- Phase 2 is accepted, integrated, and settled;
- pilot population, privacy boundary, reviewer independence, and success/stop
  thresholds are authorized;
- every sampled worktree has an opaque source namespace and exact local
  envelope; no peer memory is merged;
- cleanup and hard-gate effects remain disabled.

## Inputs And Evidence

Use the accepted Phase 2 transition/integration, authorized pilot population
and privacy policy, exact tool/report/adapter revisions, independent reviewer
eligibility, opaque sample refs, and settlement evidence.

## Execution Readiness

- Active slice: bounded shadow evaluation only; currently not selected.
- Owner: pilot synthesis owner; sample reviewers, lifecycle owners, and any
  promotion authority remain distinct.
- Non-scope: dispatch enforcement, cleanup, retirement effects, control
  activation, product UI, and authority creation.
- Dependencies: accepted Phase 2 transition, authorized population/privacy
  policy, independent reviewer, and settled sample resources.
- Preflight baseline: freeze each opaque sample namespace, governing digests,
  expected decision, tool revisions, and no-effect policy.
- Context budget: per-sample capsule plus a canonical pilot ledger; do not load
  all peer worktree memory or raw terminal history.
- Evidence strategy: one canonical sample ledger generates metrics and review
  views while retaining source namespace and unknowns.
- Tool readiness: smoke-test report generation, optional Orca projection in
  its permitted mode, independent review collection, and settlement evidence.
- Retry policy: one changed-evidence correction; repeated false-safe, provider
  limitation, or unsettled resource stops the phase.
- Completion criteria: use the completion contract below; a promotion
  recommendation is report-only and never activates control.

## Owned Scope

- sanitized pilot manifests, observation summaries, false-safe/false-block and
  unknown-state analysis, and promotion recommendation;
- report-only use of current active, dirty, wrong-base, review-wait, retained,
  lifecycle-divergent, and retirement-ready cases;
- no source cleanup or control activation.

## Non-Scope

Exclude dispatch enforcement, cleanup, retirement effects, control activation,
product UI, authority creation, and agent-architecture changes.

## Allowed Task Kinds

Allow bounded read-only sample collection, independent expected/observed review,
metric synthesis, and one report-only promotion evaluation.

## Execution Contract

1. Sample bounded representative cases and freeze their source revisions.
2. Compare tool output with independent lifecycle/source-control review.
3. Measure false-safe, false-block, unknown, stale-projection, and review effort.
4. Exercise recovery from adapter absence and read-back divergence.
5. Produce one `retain_report_only`, `revise`, or `promotion_candidate`
   recommendation with residual risks and required authority.

Every sample/attempt binds this phase ID/revision, opaque namespace, expected
decision, source/tool revisions, stable fingerprint, no-effect policy, reviewer,
and settlement. No worker receives cleanup or promotion authority.

## Observation

Capture expected/observed decision, false-safe/false-block/unknown category,
freshness, privacy disposition, reviewer, blocker, report digest, resources,
and any mutation attempt or divergence.

## Completion Contract

- every sample has attributable source, revision, expected decision, observed
  result, reviewer, and privacy disposition;
- no false-safe result is unresolved;
- promotion criteria and remaining gaps are explicit;
- all sampled resources are settled and no worktree is removed by the pilot;
- a separate authority decision is required for any hard gate or cleanup
  automation.

## Stop Conditions

Stop for false-safe results, privacy breach, unavailable independent review,
unsettled sample resource, effect attempt, stale contract, or repeated unchanged
provider limitation.

## HITL Conditions

Require HITL for promotion, enforcement, cleanup, retirement, changed pilot
thresholds, accepted residual false-safe risk, or broader data access.

## Worker Settlement

Every sample collector/reviewer is released, explicitly retained with owner and
wake condition, or reconciled. Peer memory remains source-namespaced; stale or
unknown runtime metadata blocks phase-owned settlement.

## Validation

The validation ladder for this phase is:

```sh
python3 -m unittest discover \
  -s artifacts/agent-loop/operation/shared-worktree-coordination/scripts \
  -p 'test_*.py'
python3 artifacts/loop-architecture/scripts/check_loop_architecture.py
npm run fitness
git diff --check
```

## Retry And Replan

One bounded pilot correction is allowed only when the evidence or
implementation fingerprint changes. An unchanged provider limitation, repeated
false-safe, unavailable independent reviewer, or unsettled sampled resource
stops for replan/HITL.

## Blocked External Policy

The provider/runtime/reviewer owner owns unavailable evidence. Missing evidence
remains unknown and wakes only on a changed source fingerprint; terminal, card,
Git, or conversation state cannot substitute it.

## Transition And Successor

This phase has no automatic successor. The transition owner records completion
or a report-only recommendation; any promotion requires a new authorized
roadmap and digest-bound human/governance decision.

## Rollback

Stop pilot collection, retain sanitized immutable evidence, and revert optional
projection behavior without deleting worktrees or branches.

## Evidence

Preserve pilot manifest, expected/observed matrix, independent reviews,
false-safe/false-block analysis, privacy validation, settlement, and final
recommendation.

## Outputs

Produce sanitized pilot/metric/review evidence, a settlement receipt, final
recommendation, and completion transition. Readiness remains in the [plan readiness record](../../../../../.collab/artifacts/plan-readiness/local-worktree-operation/review.md).
