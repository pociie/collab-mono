# Plan Readiness Review Hook

## Purpose

Use this hook after a generated or updated plan has been materialized and its
document-level checks have run, and before agent composition, dispatch, or
implementation. It reviews whether the plan can be operated as a bounded,
observable, and cost-proportional slice.

## Generation Handoff

The plan-generation owner supplies:

- materialized plan ref and document role;
- source evidence refs used to generate or revise it;
- plan-format, link, package, or other document-validation refs;
- whether the plan is new, revised after readiness feedback, or unchanged;
- prior readiness review ref when this is a revision cycle.

Missing handoff evidence does not automatically invalidate the plan, but it
must be recorded as a warning or blocker before execution begins.

## Checkpoint

1. Verify the generation handoff and materialized plan ref.
2. Run the report-only analyzer for the written plan.
3. Select the review path:
   - `fast`: small, coordinator-owned, low-cost work with no unresolved public
     boundary, parallelism, external tool, or expensive validation signal;
   - `full`: multi-phase, cross-boundary, parallel, tool-dependent,
     validation-heavy, baseline-uncertain, or repeatedly revised work.
4. Separate the durable roadmap from the active executable slice.
5. Confirm one outcome, boundary owner, scope, non-scope, dependencies,
   compatibility impact, and stop condition.
6. Record the relevant context, coordination, validation, and evidence cost
   signals.
7. Define the preflight baseline and attribution policy for existing failures.
8. Define role-specific context capsules instead of propagating full history.
9. Select the validation ladder and correction retry boundary.
10. Select one canonical run ledger or evidence source and identify generated
    projections.
11. Smoke-test required tool and completion capabilities before dispatch.
12. Set advisory worker, revision, context, and evidence budgets when the slice
    is expensive.
13. Compare normalized narrowing fingerprints with the prior cycle. Move a
    repeated shared-contract finding to its reusable profile or checker instead
    of expanding the active-slice packet.
14. Record `ready`, `ready_with_warnings`, `rescope`, or `blocked` as a human or
    coordinator decision.

## Outcome Routing

- `ready`: reference the readiness artifact from the plan or active work order,
  then continue to workflow resolution or execution.
- `ready_with_warnings`: record warning owner, containment, and review trigger;
  then reference the readiness artifact before continuing.
- `rescope`: return accepted findings to plan generation, increment the review
  cycle, update the plan, rerun document validation and the analyzer, and review
  again.
- `blocked`: stop execution and record the condition that must change before a
  new review.

Do not enable an active execution slice while the latest decision is `rescope`
or `blocked`.

## Script Support

```sh
python3 artifacts/loop-architecture/scripts/review_plan_readiness.py <plan-path>
```

The script reports structural and cost signals only. It does not choose the
slice, select architecture, authorize tools, or make the readiness decision.

## Guardrails

- Do not require a large roadmap to become a small document; derive a compact
  active slice instead.
- Do not use line counts as proof that a plan is unsafe.
- Do not add workers merely to reduce elapsed time without checking duplicated
  context and fan-in cost.
- Do not make full-suite validation the only correction loop when narrower
  evidence can prove the change.
- Do not retrofit new provenance fields after dispatch; freeze the evidence
  contract before execution.
- Do not repeatedly run the full review when a revision affects only a bounded
  warning; use the fast path if the full-review triggers are no longer present.
- Permit one bounded document-correction cycle. A repeated finding or second
  common-contract omission triggers profile/checker extraction or re-scope, not
  another larger work order.
- After readiness acceptance, route directly to the activation checkpoint.
  Require more tracked preparation only for a newly observed material risk or
  boundary change.
- Keep live lifecycle state in the canonical ledger and source-controlled
  readiness at stable decisions; do not record pending future revision ids.

## Report

Record:

- active slice and roadmap reference;
- cost signals and advisory warnings;
- preflight and baseline result;
- context capsule refs;
- validation ladder and retry policy;
- evidence ledger and generated views;
- tool capability result and fallback;
- budgets;
- preparation revision count, normalized finding fingerprints, and any
  profile/checker extraction;
- readiness decision, owner, warnings, and blockers.
