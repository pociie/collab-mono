# Phase 9 Image Critique And Bounded Regeneration Context

## objective

Prevent binary-different but visually or semantically duplicate image concepts
from appearing as normal choices, then regenerate only retryable missing slots
without exceeding the frozen provider candidate budget.

## selected_write_scope

- bounded PNG perceptual fingerprint adapter
- versioned concept critic and semantic direction comparison
- duplicate isolation and rejected-asset cleanup
- one-round missing-slot regeneration
- durable cost/regeneration metrics and gallery status
- test-provider E2E, browser smoke, plan status, and evidence

## safety

- PNG inflation is limited to expected decoded bytes and 16,777,216 pixels
- unsupported/interlaced PNGs receive no guessed perceptual hash
- `maxCandidates` is the total initial plus regenerated provider candidate cap
- regeneration remains at most one round
- generated and regenerated concepts remain reference-only and source-disabled
- no paid provider request is used by this validation
