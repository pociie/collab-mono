# Plan Readiness Review Hook

## Purpose

Use this hook at phase entry. Ordinary bounded phases use one minimal decision;
only guarded triggers require the full readiness packet and review below.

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

1. Verify phase ref/generation, plan ref/digest, predecessor delivery, owner,
   owned paths, authority, focused validation, stop conditions, commit owner,
   and declared successor in one bounded pass.
2. If these are sufficient, record `minimal-phase-entry/v1` with
   `decision: execute_now` and start execution. Do not materialize the remaining
   full-review sections.
3. If a missing user choice changes behavior, scope, compatibility, authority,
   acceptance, or successor selection, record `decision: ask_human`, publish one
   consolidated request, and pause without additional discovery.
4. Select the guarded path only for public/schema/authority/hard-safety,
   irreversible external effects, cross-boundary change, overlapping parallel
   writes, new execution surface, or an unattributable baseline.
5. For guarded readiness, verify the generation handoff, run the report-only
   analyzer, and continue with the remaining checkpoints.
6. Separate the durable roadmap from the active executable slice.
7. Confirm one outcome, boundary owner, scope, non-scope, dependencies,
   compatibility impact, and stop condition.
8. Record the relevant context, coordination, validation, and evidence cost
   signals.
9. Define the preflight baseline and attribution policy for existing failures.
10. Define role-specific context capsules instead of propagating full history.
11. Select the validation ladder and correction retry boundary.
12. Select one canonical run ledger or evidence source and identify generated
    projections.
13. Smoke-test required tool and completion capabilities before dispatch.
14. Set advisory worker, revision, context, and evidence budgets when the slice
    is expensive.
15. Compare normalized narrowing fingerprints with the prior cycle. Move a
    repeated shared-contract finding to its reusable profile or checker instead
    of expanding the active-slice packet.
16. Record `ready`, `ready_with_warnings`, `rescope`, or `blocked` as a human or
    coordinator decision.

## Outcome Routing

- `ready`: reference the readiness artifact from the plan or active work order,
  then continue to workflow resolution or execution.
- `ready_with_warnings`: record warning owner, containment, and review trigger;
  then reference the readiness artifact before continuing.
- `rescope`: apply one bounded deterministic correction. When rescope changes
  user intent, scope, compatibility, authority, acceptance, or the successor,
  route to `ask_human` instead of another automatic review.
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
- Do not run successor audits when the accepted roadmap declares the next
  phase. A repeated selection attempt requires material invalidation or a human
  decision.
- Do not use E4 as a reason to expand a compact delta into a full narrative;
  evidence strength and packet size are independent.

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
