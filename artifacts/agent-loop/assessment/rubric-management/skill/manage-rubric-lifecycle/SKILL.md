---
name: manage-rubric-lifecycle
description: Define, profile, apply, observe, and revise a rubric through revision-bound cross-domain contracts. Use when a task needs reusable rubric structure or an exact rubric operation record; do not use to invent domain criteria, authorize effects, or replace a deterministic rule with subjective scoring.
---

# Manage Rubric Lifecycle

Keep the domain owner responsible for criterion meaning and use this Skill to
apply the common management contract.

## Procedure

1. Decide whether semantic, multidimensional, or preference-sensitive judgment
   actually requires a rubric. Retain an exact rule, state machine, test, or
   Gate when it already closes the requirement.
2. Separate the stable `rubric-definition/v1` from the contextual
   `rubric-profile/v1`. Bind both by ref, revision, and digest.
3. Define each construct's observable boundary, criterion kind, evidence
   method, scale, anchors, missing/conflict behavior, and limitations. Keep
   mandatory and qualifying criteria weightless.
4. Put source selection, sampling, contextual thresholds, comparative weights,
   time/cost bounds, tie-breaks, output projection, and required role
   independence in the profile. A narrower layer may raise a protected floor
   but may not weaken it.
5. Before scoring, freeze the exact subject, population, evidence snapshot,
   provenance, definition, profile, evaluator protocol, tools, and observation
   window. Record the application as `rubric-operation/v1` under the runtime
   artifact boundary.
6. Apply protected criteria first. Run a declared comparative mechanism only
   for eligible subjects. Preserve unavailable, conflicting, not-applicable,
   counterevidence, dissent, and limitations.
7. Validate cross-record digests, scale arithmetic, coverage, independence,
   aggregation, and claim ceilings. Observe the rubric itself separately from
   scoring the subject.
8. Record material changes as `rubric-lineage/v1`; invalidate stale operations
   and keep prior results immutable. Promotion, acceptance, and effects require
   their separate owners.

## Required References

- Read [Rubric Management Governance](../../governance.md) for ownership,
  placement, lifecycle, and non-authority boundaries.
- Read [Cross-domain Rubric Management](../../../../../knowledge/architecture/cross-domain-rubric-management.md)
  when selecting evidence, scales, aggregation, provenance, or calibration
  fields.

## Stop Conditions

Stop when purpose, evaluand, domain owner, protected criteria, evidence source,
scale meaning, operation binding, independent validator, or required outcome
join is unavailable. Do not fill those gaps with a score, evaluator count,
model confidence, or inferred consensus.
