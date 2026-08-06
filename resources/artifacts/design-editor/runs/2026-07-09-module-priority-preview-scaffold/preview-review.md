# Preview Review Report

Run: `2026-07-09-module-priority-preview-scaffold`
Source patch plan: `source-plan-initial-preview-scaffold`
Source approval: `source-apply-approval-initial-preview-scaffold` (approved)

| Field | Value |
|---|---:|
| previews | 6 |
| accepted | 6 |
| pending | 0 |
| rejected | 0 |
| reversible | 6 |
| source planned | 0 |
| source apply blocked | 0 |

## Decisions

| Preview | Node | Review | Source Apply | Ops | Data Policy |
|---|---|---|---|---:|---|
| preview-module-table-density | module-priority-table | accepted | ready-for-apply | 6 | preserve-runtime-values |
| preview-runtime-static-correlation-chart | runtime-static-correlation | accepted | ready-for-apply | 4 | preserve-runtime-values |
| preview-selected-module-detail-density | selected-module-detail | accepted | ready-for-apply | 3 | preserve-runtime-values |
| preview-evidence-timeline-density | evidence-timeline | accepted | ready-for-apply | 4 | preserve-runtime-values |
| preview-runtime-risk-overview-density | runtime-risk-overview | accepted | ready-for-apply | 4 | preserve-runtime-values |
| preview-system-status-strip-density | system-status-strip | accepted | ready-for-apply | 4 | preserve-runtime-values |

## Assertions

- allPreviewPatchesReviewed: pass
- allAcceptedPreviewsReferenceSourcePlan: pass
- allSourcePlanAcceptedPreviewsReviewed: pass
- allPreviewPatchesReversible: pass
- sourceApplyRemainsApprovalGated: fail
- dynamicDataPreserved: pass
