# Option O7: External Product Implementation

## Status And Selection Trigger

- Status: `inactive; not-selected; external-entry-data-absent`.
- Target level: L7 product-owned guarantee.
- Select only when changing external product behavior is the requested outcome
  or a proven required guarantee cannot be supplied by documented public
  surfaces and a safe project-owned wrapper.

## Outcome

Change the product-owned source/API/runtime so the required capability has a
versioned contract, implementation, tests, telemetry, activation, rollback and
delivery path. This is not ordinary external-tool consumer work.

## Entry Gate And Owners

The selection record must identify all of the following before source edits:

- product source repository, accessible local checkout and exact commit that
  corresponds to the selected deployed/versioned product;
- API/service/module that owns target selection, context/instruction binding,
  start, completion, acknowledgement or other requested guarantee;
- canonical store, idempotency/lease/transaction semantics and privacy owner;
- test/build/package/release commands and supported compatibility matrix;
- telemetry, feature flag, activation, migration, rollback and incident owners;
- exact Git base, push repository/remote and PR/review/release target.

## Implementation Slices

1. Reproduce the gap against the selected product revision and public contract.
2. Write the owner-level API/receipt contract and adversarial guarantee tests.
3. Implement in the product's architecture boundary; do not add a report-only
   parallel adapter in Collab-mono and claim product adoption.
4. Add persistence/transaction, recovery and compatibility migration only as
   required by the accepted property.
5. Add telemetry, disabled-by-default activation and rollback.
6. Validate the actual product build/package and integration surfaces.
7. Deliver through the explicitly selected product PR/release owner.
8. Update consumer profiles/reference only after the released capability is
   officially documented or version-observed.

## Acceptance And Telemetry

- exact product candidate digest and independent owner review;
- race, crash, timeout, duplicate, stale target/context, compatibility,
  migration and rollback fixtures appropriate to the guarantee;
- canary telemetry for success, rejection, unknown outcome, recovery, latency
  and rollback;
- provider/product documentation and version mapping updated.

## Rollback, Settlement And Replan

Disable through the product flag, apply the owned migration rollback strategy,
and reconcile all pending/unknown state. Do not revert consumer knowledge to a
false guarantee. An unchanged missing repository/API owner/delivery target is
an external blocker; repeated equivalent tasks stop under phase replan policy.

## Non-Scope And Successor Decision

This plan does not authorize obtaining private source, infer a build commit
from a version string, or choose a branch/remote/PR target from Orca lineage.
Until every entry item is supplied, consumer L1 operation remains valid only
within its documented limitations and O7 remains inactive.
