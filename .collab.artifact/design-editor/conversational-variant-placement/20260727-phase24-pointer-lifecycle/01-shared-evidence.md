# Phase 24 Shared Evidence

## before

- Gallery placement forwarded only `clientX` and `clientY`.
- The placement layer listened to any window `pointerup` or `pointercancel`.
- Its first move captured whichever pointer reached the layer.
- No listener existed while recipe compilation, preview reset, and handshake
  completed.
- Pointer placement focused the layer even though pointer input did not require
  keyboard focus.
- One post-reset handshake could race the preview host's mutation/resize layout
  revision update.

## after contract

- Gallery accepts only primary button-zero pointer starts and forwards exact
  identity plus coordinates.
- A pending listener is installed synchronously before the first asynchronous
  operation.
- Early initiating release/cancel is durable until preparation observes it.
- The layer installs its filtered listeners before the pending listener is
  released.
- Pointer move/up/cancel and pointer capture require the initiating identity.
- Keyboard invocation keeps its existing three-argument callback shape.
- Cancellation reopens and focuses the gallery; success focuses the live status.
- Placement begins only after two consecutive snapshot reads observe the same
  layout revision within four bounded reads.

## safety

All placement results remain reversible preview operations. Browser evidence
asserts no source mutation or source approval action.
