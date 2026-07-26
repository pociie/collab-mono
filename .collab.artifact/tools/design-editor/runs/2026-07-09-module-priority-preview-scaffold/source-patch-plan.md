# Source Patch Plan

Status: `scaffolded`

This run added preview metadata, preview controls, and an in-app source patch plan generator for accepted preview settings across the first pilot component group.

The machine-readable source plan packet for this run is `source-patch-plan.json`.
The coordinator approval packet for this run is `source-apply-approval.json`.
The dry-run source apply evidence is `source-apply-report.json`.
The dry-run source revert evidence is `source-revert-report.json`.
The pending-approval destructive command guard evidence is `source-apply-guard-report.json`.

## Required Next Work

1. Store accepted preview settings as a run artifact.
2. Review `source-apply-report.json` changed operations before applying bounded `apps/web/agent-runtime-observer/src/styles.css` write scope.
3. Require explicit review before applying code edits.
4. Review `source-revert-report.json` before destructive apply so captured previous values can be restored.
5. Review `source-apply-guard-report.json` to confirm pending approval blocks destructive apply/revert command shapes.
6. Set `source-apply-approval.json` to approved for the requested mode before destructive apply or revert is allowed.
7. Add coordinator-approved destructive apply and destructive revert modes after dry-run review.
8. Require validation after source apply.

## Current Write Scopes

- `apps/web/agent-runtime-observer/src/contracts/editableDesignModel.ts`
- `apps/web/agent-runtime-observer/src/components/design-editor/DesignPreviewProvider.tsx`
- `apps/web/agent-runtime-observer/src/components/design-editor/sourcePatchPlan.ts`
- `apps/web/agent-runtime-observer/src/styles.css`

## Implemented Plan Shape

The preview panel now generates a markdown plan with:

- accepted preview JSON;
- CSS variable operations;
- write scopes;
- validation gates;
- notes that dynamic module values, metric values, event text, chart points, and runtime data are excluded.

The export script now generates a JSON plan with:

- accepted preview patch ids;
- bounded write scopes;
- CSS variable operations for the current target defaults;
- required validation commands;
- dynamic-data exclusion notes.

The dry-run source apply script now generates a JSON report with:

- source patch plan id;
- target files;
- current value and planned value per CSS variable;
- changed-operation count;
- explicit dry-run mode so source files remain unchanged.

The dry-run source revert script now generates a JSON report with:

- source patch plan id;
- target files;
- current value and captured previous value per CSS variable;
- changed-operation count for revert readiness;
- explicit revert dry-run mode so source files remain unchanged.

The approval guard now reads a JSON packet with:

- source patch plan id;
- coordinator review status;
- approved modes;
- reviewed artifacts;
- explicit pending status that keeps destructive apply/revert blocked.

The source apply guard assertion now generates a JSON report with:

- destructive apply and revert command shapes;
- exit codes for both blocked attempts;
- approval guard message matching;
- explicit proof that pending coordinator approval blocks source writes.

## Supported Scaffold Nodes

- `module-priority-table`
- `runtime-static-correlation`
- `selected-module-detail`
- `evidence-timeline`
- `runtime-risk-overview`
- `system-status-strip`
