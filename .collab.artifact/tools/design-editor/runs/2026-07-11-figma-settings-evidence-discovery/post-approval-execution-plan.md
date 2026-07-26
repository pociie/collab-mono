# Post Approval Execution Plan

## Summary

| Field | Value |
|---|---|
| run | `2026-07-11-figma-settings-evidence-discovery` |
| status | complete |
| validation | current-approval-decision-validated |
| source approval | approved |
| approval readiness | post-apply-complete |
| source apply work | pass |
| source apply guard | approval-allows-requested-mode |
| score delta comparison | regressed |

## Approval Decisions

| Decision | Allowed | Resulting status | Approved modes |
|---|---|---|---|
| `keep-pending` | yes | pending | none |
| `approve-apply` | no | approved | apply |
| `approve-apply-and-revert` | no | approved | apply, revert |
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
- current-source-apply-approval-decision-validation-report.json has no failed evidence
- current-source-apply-approval-decision-packet.json exposes allowed decisions
- destructive source writes remain blocked before decision

Evidence:
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/post-apply-visual-validation-readiness.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/post-apply-visual-validation-readiness.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/current-source-apply-approval-decision-packet.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/current-source-apply-approval-decision-validation-report.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/source-approval-update-proposal.json`

Commands:
- `npm --prefix tools/agent-runtime-observer run design-editor:export-current-source-apply-approval-decision -- 2026-07-11-figma-settings-evidence-discovery --decision keep-pending --with-proposal`
- `npm --prefix tools/agent-runtime-observer run design-editor:export-current-source-apply-approval-decision -- 2026-07-11-figma-settings-evidence-discovery --decision reject --with-proposal`
- `npm --prefix tools/agent-runtime-observer run design-editor:export-current-source-apply-approval-decision -- 2026-07-11-figma-settings-evidence-discovery --decision block --with-proposal`

Blocked commands:
- none

### apply-approval-metadata

Status: `complete`

Required before:
- selected source-approval-update-proposal.json matches the intended decision
- source-approval-update-apply-report.json passes in dry-run mode
- coordinator explicitly accepts approval metadata mutation

Evidence:
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/source-approval-update-proposal.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/source-approval-update-apply-report.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/source-apply-approval.json`

Commands:
- `npm --prefix tools/agent-runtime-observer run design-editor:apply-source-approval-proposal -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/agent-runtime-observer run design-editor:apply-source-approval-proposal -- 2026-07-11-figma-settings-evidence-discovery --apply --confirm-source-approval-update`

Blocked commands:
- none

### bounded-source-apply

Status: `complete`

Required before:
- source-apply-approval.json status is approved
- approvedModes includes apply
- source-apply-work-packets.json and dry-run source-apply-work-report.json pass

Evidence:
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/source-apply-work-packets.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/source-apply-work-report.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/source-apply-guard-report.json`

Commands:
- `npm --prefix tools/agent-runtime-observer run design-editor:apply-source-apply-work -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/agent-runtime-observer run design-editor:apply-source-apply-work -- 2026-07-11-figma-settings-evidence-discovery --apply --confirm-source-apply-work`

Blocked commands:
- none

### post-apply-validation

Status: `complete`

Required before:
- bounded source apply has completed
- source files and generated run artifacts are refreshed
- score delta baseline remains available for comparison

Evidence:
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/visual-audit-run.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/score-delta-baseline.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/score-delta-summary.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/score-delta-comparison.json`
- `.collab.artifact/tools/design-editor/runs/2026-07-11-figma-settings-evidence-discovery/validation-result.json`

Commands:
- `npm --prefix tools/agent-runtime-observer run design-editor:run-visual-audit -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/agent-runtime-observer run design-editor:export-score-delta -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/agent-runtime-observer run design-editor:export-score-comparison -- 2026-07-11-figma-settings-evidence-discovery`
- `npm --prefix tools/agent-runtime-observer run design-editor:refresh-run -- 2026-07-11-figma-settings-evidence-discovery --run-visual-audit`

Blocked commands:
- none

## Notes

- This plan is an execution guide only; exporting it does not mutate approval metadata or source files.
- Approval metadata mutation still requires --apply --confirm-source-approval-update.
- Destructive source writes still require source-apply-approval.json to approve the requested mode plus explicit source apply confirmation flags.
- Current source apply work packet count: 1.
