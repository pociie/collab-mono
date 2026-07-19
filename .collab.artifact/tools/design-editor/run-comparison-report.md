# Design Editor Run Comparison Report

## Summary

| Field | Value |
|---|---|
| status | blocked |
| strategy | active-run-to-latest-compatible-reviewed-run |
| policy status | insufficient-runs |
| baseline run | 2026-07-09-module-priority-preview-scaffold |
| comparison run | none |

## Blockers

- no-other-compatible-run: No other run exists for the same app and pilot, so only active-run health can be reported.

## Count Deltas

| Metric | Baseline | Comparison | Delta |
|---|---:|---:|---:|
| requests | 1 | n/a | n/a |
| tasks | 6 | n/a | n/a |
| batches | 1 | n/a | n/a |
| editableNodes | 6 | n/a | n/a |
| previewPatches | 6 | n/a | n/a |
| previewReviewAccepted | 6 | n/a | n/a |
| livePreviewReviewSnapshots | 1 | n/a | n/a |
| sourcePatchOperations | 51 | n/a | n/a |
| responsibilityExtensionRecords | 11 | n/a | n/a |
| lifecycleSupportedNodes | 6 | n/a | n/a |
| validationChecks | 31 | n/a | n/a |

## Gate Comparison

| Gate | Baseline | Comparison | Changed |
|---|---|---|---|
| validation | pass | n/a | no |
| sourceApproval | approved | n/a | no |
| approvalReadiness | ready-for-review | n/a | no |
| sourceApplyGuard | blocked-by-approval | n/a | no |
| sourceApplyWork | partially-unblocked | n/a | no |
| visualAudit | pass | n/a | no |
| scoreDeltaComparison | unchanged | n/a | no |

## Score Comparison

| Metric | Value |
|---|---:|
| baseline status | unchanged |
| comparison status | n/a |
| average current score delta | n/a |
| average masked visual similarity delta | n/a |
| average diff percent delta | n/a |

## Evidence

| Artifact | Path |
|---|---|
| run index | .collab.artifact/tools/design-editor/run-index.json |
| baseline manifest | .collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/run-manifest.json |
| comparison manifest | n/a |
| baseline score delta comparison | .collab.artifact/tools/design-editor/runs/2026-07-09-module-priority-preview-scaffold/score-delta-comparison.json |
| comparison score delta comparison | n/a |
