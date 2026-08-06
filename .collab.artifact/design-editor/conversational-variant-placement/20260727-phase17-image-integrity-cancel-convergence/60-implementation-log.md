# Phase 17 Image Integrity And Cancel Convergence Implementation

- added a reusable PNG integrity verifier for signature, IHDR, MIME, dimensions,
  byte length, and SHA-256
- added real 1×1 PNG fixtures and mismatch tests
- changed the Responses critic to validate actual image bytes before building
  the data URL or calling the provider
- added abort checks before artifact read, after read, before each request
  attempt, and during retry delay
- changed orchestration so a signal abort wins over projection completion and
  critic exceptions
- discarded materialized concepts interrupted before acceptance
- prevented cancellation from incrementing quality failure metrics or starting
  bounded regeneration
- preserved the exact user cancellation reason in the durable operation
- added simultaneous generator/critic configuration coverage
- added timeout-and-grace restart reconciliation for durable queued/generating
  operations, excluding locally active owners
- projected authoritative image operation state into the concept-set read
  model so the existing retry flow can use the cancelled predecessor
- reran the persistent bridge cancellation smoke without a provider credential
