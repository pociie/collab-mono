# Phase 28 Validation Report

## Passed

- `npm --prefix apps/tools/design-editor run typecheck`
- focused gallery component test: 1 file / 8 tests
- Design Editor full test: 59 files / 228 tests
- `npm --prefix apps/tools/design-editor run build`
- `git diff --check`
- focused browser smoke:
  `resources/artifacts/design-editor/runs/20260805-frozen-baseline-focused/tools-design-editor-variant-placement-smoke.json`

## Browser evidence

- frozen target baseline visible: true
- immutable terminal comparison set visible: true
- active preview enables baseline restore: true
- baseline restore keeps the modal open: true
- actual recipe preview resets to the source-owned scatter baseline: true
- runtime data preserved: true
- source mutation tools absent: true
- theme/font matrix cases: 33
- unexpected console errors: 0

The browser run used the existing Design Editor runtime at `127.0.0.1:5280`
and a temporary Agent Runtime Observer at `127.0.0.1:5276`. The temporary
Observer was stopped immediately after validation; the existing Design Editor
runtime was left running.

The first non-escalated full test attempt was invalid because the filesystem
sandbox rejected local test-server binds with `listen EPERM 127.0.0.1`. The
same unchanged test command passed outside that network sandbox, so the failure
is recorded as an execution-environment limitation rather than a product test
failure.

## Residual risk

- The modal now identifies the active live preview and can restore it, but the
  actual iframe remains in the canvas behind the modal. A docked/minimized
  comparison tray is still needed for direct visual inspection of the live
  canvas without treating preview retention as acceptance.
- Actual paid provider receipt and decoded non-placeholder gallery image remain
  blocked on operator credential and cost policy.
