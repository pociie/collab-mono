# Phase 8 Progressive Image Cancellation Implementation

- added client-supplied `imageOperationId` to app, MCP, and browser contracts
- changed the Design Editor MCP HTTP bridge from one child per request to one
  lazily connected child per server session
- added an active `AbortController` registry keyed by workspace, run, and operation
- added bounded TTL pre-registration cancellation intent handling
- added `designEditor.cancelDesignImageGeneration`
- added Design Editor API wiring and progressive gallery cancel/pending controls
- made pre-aborted orchestration commit `cancelled` before provider capability
- retained executable results when the image channel is cancelled
- added active cancel, pre-registration race, late-event, gallery control, safe
  router, and separate-HTTP-request bridge coverage
- added `smoke:image-cancel-bridge` to the Design Editor task router
- updated the active plan checkpoint and evidence counts
