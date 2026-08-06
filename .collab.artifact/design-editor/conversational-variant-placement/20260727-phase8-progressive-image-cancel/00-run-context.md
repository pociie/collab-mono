# Phase 8 Progressive Image Cancellation Context

## objective

Allow a second Design Editor browser request to cancel an image generation that
is already waiting on the provider, while preserving durable operation state,
executable results, and the source-apply boundary.

## selected_write_scope

- browser-assigned image operation identity
- persistent MCP bridge process and concurrent tool calls
- active operation controller registry and bounded pre-registration cancel intent
- cancel MCP/API/gallery controls
- cancellation race, terminal convergence, UI, and bridge smoke evidence

## safety

- cancellation never creates source intent or source writes
- unknown pre-registration intents expire after five minutes and are capped at 128
- a queued/generating operation owned by another runtime is reported as not active
- a cancellation observed before dispatch commits `cancelled` without a provider call
- no paid image request is used by this validation
