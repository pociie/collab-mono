# Phase 37 Validation Report

## Browser evidence

- React authenticated launch: provider `codex`, model `gpt-5.6-sol`, pinned
  account catalog revision, opaque connection reference, dedicated tool origin,
  token-free address bar, tab-scoped binding, authenticated session visible,
  and zero unexpected console errors.
- Gallery/placement smoke: focus starts inside the modal, Shift+Tab is trapped,
  Escape restores opener focus, 390x844 fit and no horizontal overflow pass,
  all 33 theme/font combinations pass, and direct style preview individual
  revert passes.
- Edit-mode smoke: image target selection, asset replacement, left-history
  individual revert, move/resize/delete proposal, Escape reset, display
  preference sync, and source-intent export all pass.

Evidence is stored under
`resources/artifacts/design-editor/runs/20260805-phase37-react-launch-modal-revert/`.

## Package validation

- Design Preview typecheck and build passed.
- Design Preview: 16 files / 48 tests passed, including the new semantic image
  target test.
- Design Editor typecheck and build passed.
- Design Editor: 64 files / 246 tests passed outside the restricted sandbox.
  The first sandboxed run failed only because loopback test servers could not
  bind `127.0.0.1` (`EPERM`).

## Repository validation

- Focused Prettier and `git diff --check` passed.
- Root `npm run typecheck` passed.
- Root `npm run fitness` passed: governance, strict module documentation,
  plugin runtime contract, and Turbo orchestration all completed successfully.
