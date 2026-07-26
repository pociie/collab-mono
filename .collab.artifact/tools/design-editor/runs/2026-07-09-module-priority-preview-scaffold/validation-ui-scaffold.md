# Validation UI Scaffold

## Summary

This run now includes a dev-only validation summary panel in the design editor.

The implementation lives in:

- `apps/web/agent-runtime-observer/src/components/design-editor/designValidationModel.ts`
- `apps/web/agent-runtime-observer/src/components/design-editor/DesignPreviewProvider.tsx`

## Supported Flow

1. Open the observer app with `?designEditor=1`.
2. Review the `Validation` panel below the request queue.
3. Confirm current run status, check counts, individual check evidence, source-apply readiness, and score delta path.

## Current Behavior

- Validation data follows `validation-result/v1`.
- The current scaffold mirrors `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/validation-result.json`.
- Source apply review is marked ready only when the overall result and every check are `pass`.

## Not Yet Implemented

- Running `observer:visual-audit` from the editor.
- Loading updated validation results from generated run artifacts at runtime.
- Showing visual parity score movement inline.
- Blocking source apply from the UI when validation regresses.
