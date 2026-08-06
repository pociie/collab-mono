# Phase 24 Pointer Lifecycle Context

## selected finding

Phase 21 interaction audit P0:
pointer placement did not pin the initiating `pointerId`, `pointerType`, and
`isPrimary` before asynchronous preview reset and placement snapshot work.
Consequently an early release could be lost and a secondary pointer could end
the wrong placement.

## bounded slice

- Pin one primary initiating pointer at gallery `pointerdown`.
- Observe its release or cancellation before the placement layer mounts.
- Ignore secondary and identity-mismatched pointer events.
- Transfer termination ownership without a listener gap when the layer mounts.
- Terminate exactly once.
- Return focus to the gallery after cancellation and to final status after a
  successful placement.
- Require a stable post-reset layout revision before beginning placement.

## non-scope

- physical-device touch evidence;
- manual screen-reader evidence;
- source apply;
- preview protocol changes;
- provider or image-generation behavior.

## stop conditions

- an early release can create a preview;
- a non-initiating pointer can commit or cancel;
- reset and snapshot can pin an unstable layout revision;
- cancellation or success leaves focus in a closed dialog or removed layer;
- repeated smoke mutates source.
