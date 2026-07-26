# Queue And Batch Scaffold

## Summary

This run now includes an in-app queue and batch planner scaffold for the dev-only design editor.

The implementation lives in:

- `apps/web/agent-runtime-observer/src/components/design-editor/designQueueModel.ts`
- `apps/web/agent-runtime-observer/src/components/design-editor/DesignPreviewProvider.tsx`
- `apps/web/agent-runtime-observer/scripts/export-source-patch-plan.mjs`
- `apps/web/agent-runtime-observer/scripts/smoke-design-editor-overlay.mjs`
- `apps/web/agent-runtime-observer/scripts/export-design-editor-run.mjs`

## Supported Flow

1. Open the observer app with `?designEditor=1`.
2. Select a component in the design editor panel.
3. Enter a design edit request.
4. Queue the selected component.
5. Select repeated editable property target overlays with modifier-click.
6. Queue selected overlay targets.
7. Review the generated request, task decomposition, batch summary, and `live-queue-snapshot.json`.

## Current Behavior

- Requests use `design-edit-request/v1`.
- Tasks use `design-edit-task/v1`.
- Batches use `design-edit-batch/v1`.
- Run manifests use `design-editor-run-manifest/v1`.
- Each selected component request decomposes into a component task using its editable properties and write scopes.
- Selected overlay target group requests preserve target property ids, overlay ids, and selectors in live queue requests and tasks.
- Queue requests persist in dev-only localStorage under `agent-runtime-observer:design-editor:queue:v1`.
- Tasks touching shared preview infrastructure, source patch planning, or `styles.css` are serialized.
- The source plan export script writes `source-patch-plan.json` and verifies CSS variable write-scope coverage.
- The overlay smoke script writes `live-queue-snapshot.json` from browser queue state and verifies persisted storage contains the selected target group request.
- The export script verifies request/task/batch/preview/live queue cross-references and writes `run-manifest.json`.

## Not Yet Implemented

- Dispatch-queue-aware parallel grouping.
- Applying accepted source patch plans.
- Live visual audit execution and score movement display inside the editor panel.
