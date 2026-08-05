# Phase 17 Image Integrity And Cancel Convergence Fan-In

## accepted

1. Vision critique accepts only a contained run-relative file inside the
   configured artifact root.
2. Before provider dispatch, the adapter rechecks PNG signature, IHDR shape,
   positive dimensions, MIME, actual width/height, and SHA-256 content hash
   against concept metadata.
3. Cancellation is checked before materialization, after materialization,
   before critique, after critique, and before accepting a concept.
4. An abort observed during critic execution is a cancellation, not a
   retryable quality failure.
5. A cancelled candidate is discarded when the materializer supports discard,
   bounded regeneration is skipped, and the user cancellation reason is
   preserved.
6. Image generation and vision critique can be configured together with
   distinct explicit model IDs.
7. A durable queued/generating operation older than the runtime timeout plus
   grace is reconciled to cancelled after restart, while locally active
   operations are excluded.
8. The concept-set read model projects the authoritative operation revision,
   state, metrics, reason, and accepted concepts so the UI can offer a new
   predecessor-pinned retry.

## deferred

- real provider quota, cost, cancellation, and image-quality evidence
- operator observability for repeated artifact-integrity rejection

## decision

The artifact-integrity, critic-cancellation, and restart-reconciliation
reliability slice is accepted. No critic request can rely only on mutable
concept metadata, cancellation has terminal precedence over quality failures
and regeneration, and a stale operation no longer remains generating forever.
