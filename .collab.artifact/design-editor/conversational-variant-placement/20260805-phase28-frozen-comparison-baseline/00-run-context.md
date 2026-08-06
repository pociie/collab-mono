# Phase 28 Run Context

- Scope: Phase 2 frozen comparison baseline, immutable terminal concept set,
  and in-modal baseline restoration.
- Owner: `apps/tools/design-editor/`.
- Execution mode: `local_coordinator_only`.
- Parallel workers: none; the selected slice changes one modal, its parent
  wiring, its visual-system stylesheet, and the owning smoke test.
- Paid provider calls: none.
- Source apply: none.
- Stop condition: baseline restore failure must keep the modal and active state
  visible instead of claiming a clean reset.
