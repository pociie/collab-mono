# Source Apply Map

Source apply converts accepted preview changes into bounded source patch plans and verifies them with dry-run apply/revert reports plus coordinator approval before destructive code edits are trusted.

## Write Scope Rules

| Scope | Files | Batch Rule |
|---|---|---|
| component styles | `tools/agent-runtime-observer/src/styles.css` | serialize when selectors or shared tokens overlap |
| component implementation | `tools/agent-runtime-observer/src/components/**` | serialize per component file |
| registry contracts | `tools/agent-runtime-observer/src/contracts/**` | always serial |
| validation scripts | visual parity scripts or artifacts | serial with validation owner |

## Component Source Map

| Component | Component Files | Style Scope | Source Apply Status |
|---|---|---|---|
| `module-priority-table` | `tools/agent-runtime-observer/src/components/module-priority/ModulePriorityTable.tsx` | table, row, cell, overflow styles | approved apply validated |
| `runtime-static-correlation` | `tools/agent-runtime-observer/src/components/analysis/RuntimeStaticCorrelation.tsx` | chart, tooltip, insight card styles | approved apply validated |
| `selected-module-detail` | `tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx` | tabs, fact grid, issue rows | approved apply validated |
| `evidence-timeline` | `tools/agent-runtime-observer/src/components/investigation/EvidenceTimeline.tsx` | timeline toolbar, list, row styles | approved apply validated |
| `runtime-risk-overview` | `tools/agent-runtime-observer/src/components/runtime/RuntimeRiskOverview.tsx` | metric cards and sparklines | approved apply validated |
| `system-status-strip` | `tools/agent-runtime-observer/src/components/status/SystemStatusStrip.tsx` | strip items, progress bar, alert chips | approved apply validated |

## Source Apply Gate

Source apply is blocked when:

- the preview property has no source mapping;
- the write scope overlaps another running batch;
- the change would replace live runtime data with static target data;
- `source-apply-approval.json` is not approved for the requested apply or revert mode;
- validation cannot report improvement or regression.

## Current Preview Scaffold Status

The first six pilot components have preview metadata, scoped CSS variable support, in-app generated source patch plan previews, selected overlay target group queue requests, source-apply-aware task metadata for selected target groups, queue-promoted source apply work packets, apply evidence that compares current source values against planned CSS variable values, a dry-run revert report that confirms captured previous values can be restored, an apply-approved coordinator approval artifact, a readiness report, a manual decision packet, a non-mutating approval update proposal, approval update apply evidence, and a guard report that proves destructive apply/revert command shapes are blocked while approval is pending. The current active run has completed approved apply-mode source apply and post-apply visual validation.

Next source apply work:

1. Review `plan-completion-audit.json` before claiming the active run is complete.
2. Keep `source-apply-approval.json` as the single authority for future apply/revert modes.
3. Use `source-revert-report.json` and `source-apply-work-revert-report.json` as recovery review evidence before enabling a future destructive revert mode.
4. Run `design-editor:refresh-run -- --post-apply --run-visual-audit` after future approved source changes.
5. Add a second compatible run before relying on `run-comparison-report.json` for cross-run score or evidence deltas.

## Implemented Source Plan Scaffold

| Item | Path | Notes |
|---|---|---|
| source patch plan generator | `tools/agent-runtime-observer/src/components/design-editor/sourcePatchPlan.ts` | Converts accepted preview state into CSS variable operations and validation gates |
| source patch plan export script | `tools/agent-runtime-observer/scripts/export-source-patch-plan.mjs` | Exports `source-patch-plan.json` and verifies every CSS variable operation targets a declared write scope |
| source apply script | `tools/agent-runtime-observer/scripts/apply-source-patch-plan.mjs` | Exports `source-apply-report.json` by default without modifying source files; with approval and explicit confirmation, reports approved apply evidence per CSS variable |
| source revert dry-run script | `tools/agent-runtime-observer/scripts/apply-source-patch-plan.mjs --revert` | Exports `source-revert-report.json` without modifying source files; reports whether the current source can return to values captured in `source-apply-report.json` |
| source approval guard script | `tools/agent-runtime-observer/scripts/check-source-apply-approval.mjs` | Reports whether `source-apply-approval.json` currently allows destructive apply or revert |
| source approval readiness script | `tools/agent-runtime-observer/scripts/export-source-approval-readiness-report.mjs` | Exports `source-approval-readiness-report.json` / `.md` after checking preview review, dry-run apply/revert, guard, source work packets, dispatch, visual audit, score delta, and destructive-write gating evidence |
| source approval decision packet script | `tools/agent-runtime-observer/scripts/export-source-approval-decision-packet.mjs` | Exports `source-approval-decision-packet.json` / `.md` with manual coordinator options while keeping approval state unchanged |
| source approval update proposal script | `tools/agent-runtime-observer/scripts/export-source-approval-update-proposal.mjs` | Exports `source-approval-update-proposal.json` / `.md` for the selected decision without mutating approval state or source files; pass `-- --decision <id>` or `-- --decision=<id>` to preview coordinator choices |
| source approval update dry-run apply script | `tools/agent-runtime-observer/scripts/apply-source-approval-update-proposal.mjs` | Exports `source-approval-update-apply-report.json` and requires explicit confirmation before changing `source-apply-approval.json` |
| post approval execution plan script | `tools/agent-runtime-observer/scripts/export-post-approval-execution-plan.mjs` | Exports `post-approval-execution-plan.json` / `.md` from next actions, approval decisions, source apply work packets, and score comparison evidence without mutating approval state or source files |
| source guard assertion script | `tools/agent-runtime-observer/scripts/assert-source-apply-guard.mjs` | Exports `source-apply-guard-report.json` after proving destructive apply and revert command shapes fail while coordinator approval is pending |
| source apply work packet export | `tools/agent-runtime-observer/scripts/export-source-apply-work-packets.mjs` | Promotes live queue tasks into `source-apply-work-packets.json`, maps selected target groups to bounded CSS variable operations, preserves dynamic data, and records the current approval state |
| source apply work report script | `tools/agent-runtime-observer/scripts/apply-source-apply-work-packets.mjs` | Exports packet-level apply and revert reports for queue-promoted work, comparing current source values against planned CSS variables while preserving dynamic data and approval gating |
| source patch plan test | `tools/agent-runtime-observer/src/components/design-editor/sourcePatchPlan.test.ts` | Verifies bounded variable operations for table, chart, selected detail, timeline, runtime risk, and system status preview plans |
| preview panel accept action | `tools/agent-runtime-observer/src/components/design-editor/DesignPreviewProvider.tsx` | Accept preview to show generated source patch plan text for selected node |
| selected target group queue | `tools/agent-runtime-observer/src/components/design-editor/DesignPreviewProvider.tsx` | Queues selected overlay target groups as requests with property ids, overlay ids, and selectors so later source-apply adapters can distinguish a whole component request from a selected repeated-target group request |
