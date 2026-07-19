# Post Approval Execution Plan

## Summary

| Field | Value |
|---|---|
| run | `2026-07-09-module-priority-preview-scaffold` |
| status | complete |
| validation | pass |
| source approval | approved |
| approval readiness | approved-apply-available |
| source apply work | pass |
| source apply guard | approval-allows-requested-mode |
| score delta comparison | unchanged |

## Approval Decisions

| Decision | Allowed | Resulting status | Approved modes |
|---|---|---|---|
| `keep-pending` | yes | pending | none |
| `approve-apply` | yes | approved | apply |
| `approve-apply-and-revert` | yes | approved | apply, revert |
| `reject` | yes | rejected | none |
| `block` | yes | blocked | none |

## Execution Stages

| Order | Stage | Status | Owner | Purpose |
|---:|---|---|---|---|
| 1 | `select-approval-decision` | blocked | coordinator | Choose whether to keep pending, approve apply, approve apply and revert, reject, or block the source apply request. |
| 2 | `apply-approval-metadata` | complete | coordinator | Apply the selected approval metadata only after the coordinator has reviewed the non-mutating proposal and dry-run report. |
| 3 | `bounded-source-apply` | complete | design editor tool | Run bounded source apply for queue-promoted work packets only after approval allows apply mode. |
| 4 | `post-apply-validation` | complete | visual parity remediation loop | Refresh visual audit and score movement after approved source apply so the loop can prove design movement or regression. |

## Stage Details

### select-approval-decision

Status: `blocked`

Required before:
- source-approval-readiness-report.json has no failed evidence
- source-approval-decision-packet.json exposes allowed decisions
- destructive source writes remain blocked before decision

Evidence:
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/next-action-report.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-approval-readiness-report.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-approval-decision-packet.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-approval-update-proposal.json`

Commands:
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-source-approval-proposal -- --decision keep-pending`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-source-approval-proposal -- --decision approve-apply`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-source-approval-proposal -- --decision approve-apply-and-revert`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-source-approval-proposal -- --decision reject`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-source-approval-proposal -- --decision block`

Blocked commands:
- `npm --prefix apps/web/agent-runtime-observer run design-editor:apply-source-plan -- --write-source --confirm-source-apply`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:apply-source-apply-work -- --write-source --confirm-source-apply`

### apply-approval-metadata

Status: `complete`

Required before:
- selected source-approval-update-proposal.json matches the intended decision
- source-approval-update-apply-report.json passes in dry-run mode
- coordinator explicitly accepts approval metadata mutation

Evidence:
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-approval-update-proposal.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-approval-update-apply-report.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-approval.json`

Commands:
- `npm --prefix apps/web/agent-runtime-observer run design-editor:apply-source-approval-proposal`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:apply-source-approval-proposal -- --apply --confirm-source-approval-update`

Blocked commands:
- none

### bounded-source-apply

Status: `complete`

Required before:
- source-apply-approval.json status is approved
- approvedModes includes apply
- source-apply-work-packets.json and dry-run source-apply-work-report.json pass

Evidence:
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-work-packets.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-work-report.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-work-revert-report.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-guard-report.json`

Commands:
- `npm --prefix apps/web/agent-runtime-observer run design-editor:apply-source-apply-work`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:apply-source-apply-work -- --write-source --confirm-source-apply`

Blocked commands:
- `npm --prefix apps/web/agent-runtime-observer run design-editor:apply-source-apply-work -- --write-source --confirm-source-apply`

### post-apply-validation

Status: `complete`

Required before:
- bounded source apply has completed
- source files and generated run artifacts are refreshed
- score delta baseline remains available for comparison

Evidence:
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/visual-audit-run.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/score-delta-baseline.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/score-delta-summary.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/score-delta-comparison.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/validation-result.json`

Commands:
- `npm --prefix apps/web/agent-runtime-observer run design-editor:run-visual-audit`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-score-delta`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:export-score-comparison`
- `npm --prefix apps/web/agent-runtime-observer run design-editor:refresh-run -- --run-visual-audit`

Blocked commands:
- none

## Notes

- This plan is an execution guide only; exporting it does not mutate approval metadata or source files.
- Approval metadata mutation still requires --apply --confirm-source-approval-update.
- Destructive source writes still require source-apply-approval.json to approve the requested mode plus explicit source apply confirmation flags.
- Current source apply work packet count: undefined.
