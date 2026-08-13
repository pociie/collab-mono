# Option O2: Runtime-Private Execution Envelope Store

## Status And Selection Trigger

- Status: `not-selected; owner-decisions-required`.
- Target level: L3.
- Select when automatic just-in-time binding or cross-process resumption needs
  exact local targets, current auth/permission state, provider revisions,
  mutable handles, idempotency material or raw receipts.

## Outcome

Create a retention-scoped private envelope bound to a portable context digest,
objective, target revision and authority reference. The envelope supplies live
execution facts without publishing them in Git, knowledge, reference, plan or
report documents.

## Entry Gate And Owners

- data classification and threat model accepted;
- storage, encryption/key, access-control, retention/deletion and incident
  owners named;
- writer/readers and purpose limitation explicit;
- TTL, refresh, revocation, recovery and audit behavior defined;
- no replayable approval or credential is stored unless separately approved.

## Implementation Slices

1. Define an envelope schema with portable-context digest, exact owner-system
   target, observation/provider revision, authority ref, expiry and field-level
   classification.
2. Implement storage and access ports separately from concrete secure storage.
3. Bind write/read to task/run identity and least-privilege consumers.
4. Expire or invalidate on target, auth, navigation, capability, provider or
   context revision change.
5. Add redacted audit events and deletion/retention jobs.
6. Add recovery that distinguishes missing, expired, revoked, corrupt and
   inaccessible envelopes; none implies permission to reconstruct secrets.

## Acceptance And Telemetry

- round-trip, expiry, revocation, corruption, concurrent update and recovery
  tests;
- negative tests proving portable artifacts never contain private fields;
- least-privilege and audit review;
- metrics for stale-use rejection, access denial, refresh, deletion failure,
  envelope age and orphaned state;
- independent security/data-owner acceptance at an exact candidate digest.

## Rollback, Settlement And Replan

Stop new envelope creation, revoke access, safely expire/delete retained data
under the approved policy, and preserve only sanitized audit evidence. Rollback
must not destroy facts needed to reconcile an unknown external effect. Replan
on a repeated retention/access blocker or a changed data classification.

## Non-Scope And Successor Decision

The store does not grant authority, validate portable semantics, block an
effect, or guarantee provider atomicity. It can remain a JIT support service or
be selected as a prerequisite for O3/O4/O5.
