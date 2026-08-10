# Session Resume Acceptance Hook

## Purpose

Use this hook in the new session before consuming a Resume Capsule. Receipt of
the capsule is not acceptance and acceptance is not yet resume.

## Accept Or Reject

1. Verify the capsule schema, canonical digest, seal state, and expiry.
2. Bind a distinct target session and coordinator to the exact digest.
3. Re-read checkpoint, canonical cursor, state digest, workspace, source
   revision, lifecycle, external outcome, and human-gate evidence.
4. Verify that settled outputs remain immutable and pending attempts remain
   eligible for a successor attempt.
5. Accept every declared claim disposition or reject the whole capsule.
6. Persist one idempotent acceptance or rejection record.
7. On rejection, use closed codes and request a fresh capsule when appropriate.

## Transfer And Resume

1. Create a read-only resume plan with a newer recovery epoch.
2. Revalidate the plan immediately before each operation.
3. Settle source release or transfer authorization.
4. Reacquire exact target claims and reject digest drift.
5. Reconcile provider, Orca, and other external control-plane evidence with the
   canonical lifecycle ledger.
6. Create the target run/attempt lineage without duplicating accepted work.
7. Persist receipts for all required readiness checks and operations.
8. Resume dispatch only when the checker returns `ready_to_resume`.

## Report

Record target session and run, accepted capsule digest, observed freshness,
claim settlement, retry lineage, lifecycle reconciliation, new recovery epoch,
validation, residual risk, and the final resume decision.
