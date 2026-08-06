# Phase 17 Image Integrity And Cancel Convergence Context

## objective

Revalidate a materialized image artifact immediately before vision critique and
make cancellation win over generator, materializer, and critic errors.

## selected_write_scope

- shared PNG artifact integrity helper
- OpenAI Responses vision critic adapter
- image generation orchestration cancellation precedence
- generator and critic provider composition tests
- cancellation bridge and gallery browser evidence

## safety

- integrity failure stops before the vision provider request
- the helper compares actual bytes with concept MIME, dimensions, and SHA-256
- cancellation skips bounded regeneration and does not increment critic-failure
  metrics
- provider adapters remain explicit opt-in and require separate model settings
- no real provider credential or paid request was used
