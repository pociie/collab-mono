# Next Action Report

## Summary

| Field | Value |
|---|---|
| status | complete |
| validation | pass |
| preview review | accepted |
| source approval | approved |
| approval readiness | approved-apply-available |
| source apply guard | approval-allows-requested-mode |
| source apply work | pass |
| score delta comparison | unchanged |

## Actions

| Priority | Id | Status | Owner | Summary |
|---:|---|---|---|---|
| 1 | `manual-approval-decision` | follow-up | coordinator | Choose a manual source approval decision before destructive source writes. |
| 2 | `approved-source-apply-follow-up` | follow-up | design editor tool | Run bounded source apply only after approval explicitly allows the requested mode. |
| 3 | `post-apply-validation-follow-up` | follow-up | visual parity remediation loop | Refresh visual audit and score delta after approved source apply. |

## Details

### manual-approval-decision

Reason: Approval metadata has already been applied and source apply evidence is available.

Evidence:
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-approval-readiness-report.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-approval-decision-packet.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-approval-update-proposal.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-approval-update-apply-report.json`

Allowed commands:
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-source-approval-decision`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-source-approval-proposal`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-source-approval-proposal -- --decision keep-pending`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-source-approval-proposal -- --decision approve-apply`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-source-approval-proposal -- --decision approve-apply-and-revert`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-source-approval-proposal -- --decision reject`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-source-approval-proposal -- --decision block`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:apply-source-approval-proposal`

Blocked commands:
- `npm --prefix apps/web/agent-runtime-observer run design-editor:apply-source-plan -- --write-source --confirm-source-apply`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:apply-source-apply-work -- --write-source --confirm-source-apply`

### approved-source-apply-follow-up

Reason: Bounded source apply has completed for approved source work.

Evidence:
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-work-packets.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-work-report.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-work-revert-report.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-guard-report.json`

Allowed commands:
- `npm --prefix apps/web/agent-runtime-observer run design-editor:apply-source-apply-work`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:revert-source-apply-work`

Blocked commands:
- `npm --prefix apps/web/agent-runtime-observer run design-editor:apply-source-apply-work -- --write-source --confirm-source-apply`

### post-apply-validation-follow-up

Reason: Post-apply score comparison is available.

Evidence:
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/visual-audit-run.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/score-delta-summary.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/score-delta-comparison.json`

Allowed commands:
- `npm --prefix apps/web/agent-runtime-observer run design-editor:run-visual-audit`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-score-delta`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-score-comparison`

Blocked commands:
- none
