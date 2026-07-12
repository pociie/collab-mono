# Design Editor Artifacts

This directory stores generated evidence for the frontend design editor loop.

Source-managed plans, schemas, and pilot maps live under `resources/plan/design/`. Runtime outputs from concrete design editor runs live here so tools can inspect the current loop state without treating generated evidence as permanent design truth.

## Entry Points

| Artifact | Role |
|---|---|
| [run-index.json](run-index.json) | Machine-readable index of available design editor runs, active run, gate status, key counts, evidence links, missing artifacts, stale manifest inputs, and compatible run comparison policy |
| [run-comparison-report.json](run-comparison-report.json) | Machine-readable execution of the run comparison policy; currently records that no compatible comparison run exists while preserving preview review, live preview review, responsibility, lifecycle, source operation, and validation count deltas |
| [run-comparison-report.md](run-comparison-report.md) | Human-readable run comparison or blocker summary with the same count delta policy |
| [runs/2026-07-09-module-priority-preview-scaffold/run-manifest.json](runs/2026-07-09-module-priority-preview-scaffold/run-manifest.json) | Full cross-reference manifest for the current scaffold run |
| [runs/2026-07-09-module-priority-preview-scaffold/refresh-report.json](runs/2026-07-09-module-priority-preview-scaffold/refresh-report.json) | Machine-readable artifact refresh orchestration report |
| [runs/2026-07-09-module-priority-preview-scaffold/refresh-report.md](runs/2026-07-09-module-priority-preview-scaffold/refresh-report.md) | Human-readable refresh step summary |
| [runs/2026-07-09-module-priority-preview-scaffold/next-action-report.json](runs/2026-07-09-module-priority-preview-scaffold/next-action-report.json) | Machine-readable prioritized next-action queue for approval and follow-up work |
| [runs/2026-07-09-module-priority-preview-scaffold/next-action-report.md](runs/2026-07-09-module-priority-preview-scaffold/next-action-report.md) | Human-readable next-action queue |
| [runs/2026-07-09-module-priority-preview-scaffold/post-approval-execution-plan.json](runs/2026-07-09-module-priority-preview-scaffold/post-approval-execution-plan.json) | Machine-readable ordered plan for manual approval, bounded source apply, and post-apply validation |
| [runs/2026-07-09-module-priority-preview-scaffold/post-approval-execution-plan.md](runs/2026-07-09-module-priority-preview-scaffold/post-approval-execution-plan.md) | Human-readable post-approval execution runbook |
| [runs/2026-07-09-module-priority-preview-scaffold/plan-completion-audit.json](runs/2026-07-09-module-priority-preview-scaffold/plan-completion-audit.json) | Machine-readable Completion Criteria audit with achieved, pending, and blocked statuses |
| [runs/2026-07-09-module-priority-preview-scaffold/plan-completion-audit.md](runs/2026-07-09-module-priority-preview-scaffold/plan-completion-audit.md) | Human-readable completion criteria audit and remaining work summary |
| [runs/2026-07-09-module-priority-preview-scaffold/completion-report.md](runs/2026-07-09-module-priority-preview-scaffold/completion-report.md) | Human-readable summary, validation evidence, and remaining work |
| [runs/2026-07-09-module-priority-preview-scaffold/preview-review-report.json](runs/2026-07-09-module-priority-preview-scaffold/preview-review-report.json) | Machine-readable preview accept/pending/reject decisions and source-plan linkage |
| [runs/2026-07-09-module-priority-preview-scaffold/preview-review.md](runs/2026-07-09-module-priority-preview-scaffold/preview-review.md) | Human-readable preview decision summary |
| [runs/2026-07-09-module-priority-preview-scaffold/live-preview-review-snapshot.json](runs/2026-07-09-module-priority-preview-scaffold/live-preview-review-snapshot.json) | Browser-captured preview review transition snapshot from the dev-only editor |
| [runs/2026-07-09-module-priority-preview-scaffold/schema-validation-report.json](runs/2026-07-09-module-priority-preview-scaffold/schema-validation-report.json) | Machine-readable local schema validation report for generated run artifacts, run index, and run comparison report |
| [runs/2026-07-09-module-priority-preview-scaffold/schema-validation-report.md](runs/2026-07-09-module-priority-preview-scaffold/schema-validation-report.md) | Human-readable schema validation summary |
| [runs/2026-07-09-module-priority-preview-scaffold/responsibility-extension-report.json](runs/2026-07-09-module-priority-preview-scaffold/responsibility-extension-report.json) | Machine-readable gap classification and loop owner assignment for the current run |
| [runs/2026-07-09-module-priority-preview-scaffold/responsibility-extension-log.md](runs/2026-07-09-module-priority-preview-scaffold/responsibility-extension-log.md) | Human-readable responsibility extension log |
| [runs/2026-07-09-module-priority-preview-scaffold/lifecycle-support-report.json](runs/2026-07-09-module-priority-preview-scaffold/lifecycle-support-report.json) | Machine-readable lifecycle state support matrix for editable nodes |
| [runs/2026-07-09-module-priority-preview-scaffold/lifecycle-support-report.md](runs/2026-07-09-module-priority-preview-scaffold/lifecycle-support-report.md) | Human-readable lifecycle state support matrix |

## Plan Links

| Plan | Purpose |
|---|---|
| [resources/plan/design/README.md](../../plan/design/README.md) | Source-managed design planning index |
| [resources/plan/design/frontend-design-loop-editor-development-plan.md](../../plan/design/frontend-design-loop-editor-development-plan.md) | Main design editor loop development plan |
| [resources/plan/design/design-loop-responsibility-extension-reference.md](../../plan/design/design-loop-responsibility-extension-reference.md) | Responsibility and capability-gap decision reference |
| [resources/plan/design/editor-model/design-editor-run-index.schema.json](../../plan/design/editor-model/design-editor-run-index.schema.json) | Schema for `run-index.json` |
| [resources/plan/design/editor-model/design-editor-run-comparison-report.schema.json](../../plan/design/editor-model/design-editor-run-comparison-report.schema.json) | Schema for `run-comparison-report.json` |
| [resources/plan/design/editor-model/preview-review-report.schema.json](../../plan/design/editor-model/preview-review-report.schema.json) | Schema for `preview-review-report.json` |
| [resources/plan/design/editor-model/live-preview-review-snapshot.schema.json](../../plan/design/editor-model/live-preview-review-snapshot.schema.json) | Schema for `live-preview-review-snapshot.json` |
| [resources/plan/design/editor-model/responsibility-extension-report.schema.json](../../plan/design/editor-model/responsibility-extension-report.schema.json) | Schema for `responsibility-extension-report.json` |
| [resources/plan/design/editor-model/lifecycle-support-report.schema.json](../../plan/design/editor-model/lifecycle-support-report.schema.json) | Schema for `lifecycle-support-report.json` |

## Current Active Run

| Field | Value |
|---|---|
| run id | `2026-07-09-module-priority-preview-scaffold` |
| app | `apps/web/agent-runtime-observer/` |
| status | `complete-post-apply-validation` |
| validation | `pass` |
| preview review | `accepted`; live browser snapshot captures accepted to pending to rejected transition |
| source approval | `approved` for `apply` |
| source apply guard | destructive writes remain governed by approval artifact and requested mode |
| plan completion audit | `complete`; 16/16 criteria achieved |
| schema validation | `pass`; 39 mapped artifacts validated against 37 schemas |

The active run currently proves that component contracts, live queue capture, live preview review transition capture, preview patches, preview review decisions, bounded source patch planning, approval readiness, guard reports, approved source apply, post-apply visual audit, score comparison, validation checks, artifact health checks, plan completion audit, and run comparison selection policy are connected. The comparison policy keeps preview review acceptance, live preview review snapshots, responsibility records, lifecycle support, source operations, and validation checks visible as count deltas. Dynamic metric values remain excluded from source-apply decisions.

## Refresh Commands

Run these from the repository root when artifacts or scripts change:

```bash
npm --prefix apps/web/agent-runtime-observer run design-editor:refresh-run
```

Use post-approval refresh after coordinator approval and bounded source apply are intentionally being validated:

```bash
npm --prefix apps/web/agent-runtime-observer run design-editor:refresh-run -- --post-apply --run-visual-audit
```

Use a browser-backed refresh when the live overlay, queue, or preview review snapshots also need to be captured:

```bash
npm --prefix apps/web/agent-runtime-observer run design-editor:refresh-run -- --with-smoke 'http://127.0.0.1:5178/?designEditor=1'
```

The refresh command replaces this lower-level sequence for ordinary artifact updates:

```bash
npm --prefix apps/web/agent-runtime-observer run design-editor:export-run
npm --prefix apps/web/agent-runtime-observer run design-editor:export-preview-review
npm --prefix apps/web/agent-runtime-observer run design-editor:export-responsibility-report
npm --prefix apps/web/agent-runtime-observer run design-editor:export-lifecycle-report
npm --prefix apps/web/agent-runtime-observer run design-editor:export-run-index
npm --prefix apps/web/agent-runtime-observer run design-editor:export-run-comparison
npm --prefix apps/web/agent-runtime-observer run design-editor:validate-artifact-schemas
```

Use the broader validation set when preparing a run for review:

```bash
npm --prefix apps/web/agent-runtime-observer run test
npm --prefix apps/web/agent-runtime-observer run typecheck
npm --prefix apps/web/agent-runtime-observer run build
```

## Tooling Rules

- Read [run-index.json](run-index.json) first when a tool needs the active run and high-level gates.
- Read the active run's `run-manifest.json` when a tool needs full cross-reference proof.
- Read [runs/2026-07-09-module-priority-preview-scaffold/preview-review-report.json](runs/2026-07-09-module-priority-preview-scaffold/preview-review-report.json) before interpreting accepted preview state or source patch candidates.
- Read [runs/2026-07-09-module-priority-preview-scaffold/next-action-report.json](runs/2026-07-09-module-priority-preview-scaffold/next-action-report.json) when a tool needs the prioritized approval/source-apply follow-up queue.
- Read [runs/2026-07-09-module-priority-preview-scaffold/post-approval-execution-plan.json](runs/2026-07-09-module-priority-preview-scaffold/post-approval-execution-plan.json) before executing approval metadata mutation, bounded source apply, or post-apply validation commands.
- Read [runs/2026-07-09-module-priority-preview-scaffold/plan-completion-audit.json](runs/2026-07-09-module-priority-preview-scaffold/plan-completion-audit.json) before claiming that the plan Completion Criteria are complete.
- Treat `artifactHealth.stale: true` as a signal to regenerate `run-manifest.json` before making loop decisions.
- Treat non-empty `artifactHealth.missingArtifacts` as a blocking run evidence gap.
- Treat `runComparisonPolicy.status: insufficient-runs` as a normal state for the first run; compare only when `selectedComparisonRunId` is non-null.
- Read [run-comparison-report.json](run-comparison-report.json) when a tool needs the executed comparison result or blocker explanation.
- Read component-specific artifacts only after the index or manifest points to them.
- Keep generated run evidence in this directory, not in `resources/plan/design/`.
- Keep destructive source apply/revert controlled by `source-apply-approval.json`; approval must explicitly allow the requested mode.
