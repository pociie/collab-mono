# Phase 9 Image Critique And Bounded Regeneration Fan-In

## accepted

1. Exact content hash remains the first duplicate check.
2. Common non-interlaced 8-bit grayscale/RGB/RGBA PNGs receive a dHash64
   perceptual fingerprint. Hamming distance six or less is duplicate.
3. Directions that differ only cosmetically are checked with normalized token
   Jaccard similarity; distinct axes and intents remain separate.
4. Accepted concepts persist versioned critic provenance and semantic/
   perceptual fingerprints.
5. Only retryable provider failures or duplicate slots are regenerated.
6. Regeneration reuses the frozen target/direction contract, adds an explicit
   anti-copy prompt, and runs at most once.
7. Initial plus regenerated candidate requests cannot exceed the operation's
   `maxCandidates` or reported provider quota.
8. Rejected near-duplicate files are removed; exact shared content-addressed
   files are not removed.

## deferred

- vision-model request-fit, legibility, accessibility, and data-fidelity scoring
- actual provider-account quota and cost telemetry
- production credential smoke in an approved paid environment
- palette/profile/interlaced PNG perceptual support beyond the current
  fail-closed fingerprint capability

## decision

The bounded image critique/deduplication/regeneration slice passes. The full
loop remains active because production provider evidence, vision-quality
critique, recovery, and the final accessibility/completion matrix remain.
