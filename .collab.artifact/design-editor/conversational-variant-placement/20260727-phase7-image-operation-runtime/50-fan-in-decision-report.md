# Phase 7 Image Operation Runtime Fan-In

## accepted

1. `image-generation-operations.json` is the authority for billable dispatch
   reservation and terminal replay.
2. The operation request fingerprint excludes the operation ID but pins request,
   target, directions, candidate IDs, prompt hashes, sizes, and plan.
3. A replayed queued/generating operation never calls the provider.
4. A terminal operation returns durable reference-only image metadata without
   retaining provider receipts or staging paths.
5. Only partial, failed, cancelled, or unavailable predecessors can be retried,
   and a retry must keep the exact request fingerprint.
6. Local quota capability is checked before dispatch and every operation remains
   bounded to at most 12 candidates.
7. Materialized assets are content-addressed; exact duplicate content hashes are
   omitted and recorded as retryable missing slots.

## deferred

- a standalone progressive cancel command that can abort an operation from a
  second browser request
- provider-account quota telemetry rather than local capability/budget limits
- perceptual near-duplicate detection and bounded regeneration of only missing
  directions
- production credential smoke in an approved paid environment

## decision

The runtime composition slice passes. The overall loop remains active because
the deferred image hardening and full completion matrix are not yet proven.
