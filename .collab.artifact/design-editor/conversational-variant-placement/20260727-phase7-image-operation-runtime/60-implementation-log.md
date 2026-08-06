# Phase 7 Image Operation Runtime Implementation

- added versioned image operation contracts and atomic store
- added begin/start/finalize, stale revision rejection, idempotency conflict,
  terminal replay, and predecessor-pinned retry
- added application orchestration for capability/quota gating, provider event
  reduction, binary materialization, partial failure, and terminal operation
  persistence
- connected configured OpenAI image generation to
  `generateDesignVariants`
- persisted full safe image metadata in the operation for crash recovery while
  excluding base64 and temporary receipts
- added concept-set `imageOperationRef` and preserved the exact generation plan
  for retry
- added gallery image retry for partial/failed/cancelled/unavailable operations
- made durable image files content-addressed and removed exact duplicate concepts
- updated the active plan's previously stale provider-unavailable status
