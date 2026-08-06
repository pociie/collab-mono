# Phase 9 Image Critique And Bounded Regeneration Implementation

- added a bounded PNG scanline decoder and dHash64 implementation
- added perceptual Hamming distance and semantic direction similarity
- added `design-editor/image-concept-critic/v1` provenance
- persisted perceptual and semantic fingerprints on accepted image concepts
- replaced exact-only duplicate handling with exact, perceptual, and semantic checks
- regenerated only retryable missing candidate IDs with a divergence constraint
- enforced total candidate and capability quota headroom before regeneration
- persisted initial, regenerated, round, and total provider candidate metrics
- removed rejected near-duplicate image files from durable artifacts
- exposed bounded regeneration counts in the concept gallery status
- added valid-PNG adapter composition E2E with four initial responses, three
  perceptual duplicates, three regenerated responses, four accepted concepts,
  and at-most-once replay
- extended placement browser smoke to verify regeneration status visibility
