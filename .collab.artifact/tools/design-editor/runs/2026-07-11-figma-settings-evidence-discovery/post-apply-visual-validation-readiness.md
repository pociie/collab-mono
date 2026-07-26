# Post Apply Visual Validation Readiness

Status: `ready`

## Checks

| Id | Status | Reason | Evidence |
|---|---|---|---|
| `current-observer-package-path` | pass | Current workspace uses the tool package path for observer validation. | `tools/agent-runtime-observer/package.json` |
| `source-apply-work-packets-present` | pass | Source apply work packets exist and preserve dynamic data. | `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/source-apply-work-packets.json` |
| `source-apply-approval-approved` | pass | Source apply approval exists and allows apply. | `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/source-apply-approval.json` |
| `non-reverted-source-apply-recorded` | pass | A destructive apply report is recorded for the current run. | `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/source-apply-work-report.json` |
| `visual-audit-executed-after-apply` | pass | Visual audit was executed for the current run after source apply. | `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/visual-audit-run.json` |
| `score-movement-recorded` | pass | Score delta summary and comparison are source-applied and interpretable. | `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/score-delta-summary.json`<br>`.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/score-delta-comparison.json` |
| `validation-result-recorded` | pass | Validation result exists for the current run. | `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/validation-result.json` |
| `bridge-evidence-present` | pass | Bridge evidence exists for current UI/source execution linkage. | `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/post-apply-validation-bridge-smoke.json` |
| `current-source-apply-approval-decision-ready` | pass | Current-run source apply approval decision packet records completed post-apply evidence. | `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/current-source-apply-approval-decision-packet.json` |
| `current-source-apply-approval-decision-validation-passed` | pass | Current-run source apply approval decision artifacts validate and remain non-mutating. | `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/current-source-apply-approval-decision-validation-report.json` |
| `post-approval-execution-plan-validation-passed` | pass | Post-approval execution plan is scoped to this run, keeps destructive source apply blocked before approval, and remains non-mutating. | `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/post-approval-execution-plan-validation-report.json` |

## Missing Artifacts

- none

## Ready Commands

- `npm --prefix tools/design-editor run audit:figma-settings-plan-completion -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/design-editor run audit:post-apply-visual-validation-readiness -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/agent-runtime-observer run design-editor:export-current-source-apply-approval-decision -- 2026-07-11-figma-settings-evidence-discovery --decision approve-apply --with-proposal`
- `npm --prefix tools/agent-runtime-observer run design-editor:validate-current-source-apply-approval-decision -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/agent-runtime-observer run design-editor:export-post-approval-plan -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/agent-runtime-observer run design-editor:validate-post-approval-plan -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/agent-runtime-observer run typecheck`

## Blocked Commands

- none

## Next Actions

- none

## Notes

- This readiness audit is intentionally read-only and does not mutate source, queue, approval, or visual audit artifacts.
- It exists to make the remaining completion-audit gap executable in the next loop without weakening the source apply gate.
- A live post-apply visual audit should not be claimed from the bridge smoke alone; it requires current-run non-reverted source apply evidence.
