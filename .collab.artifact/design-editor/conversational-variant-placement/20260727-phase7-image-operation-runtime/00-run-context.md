# Phase 7 Image Operation Runtime Context

## objective

Connect the default-disabled production image adapter to the real Design Editor
generation command without allowing duplicate paid dispatch, provider binary
leakage, unbounded batches, or image-to-source promotion.

## selected_write_scope

- durable image operation contracts/store
- image generation orchestration and materialization composition
- concept-set operation provenance
- MCP retry input and gallery retry action
- tests, browser smoke, plan status, and validation evidence

## safety

- provider dispatch is reserved before the first network call
- the provider remains disabled without explicit environment configuration
- provider base64 and staging paths are not durable operation data
- all generated images remain reference-only and source-disabled
- this validation uses an injected test provider; no paid request is made
