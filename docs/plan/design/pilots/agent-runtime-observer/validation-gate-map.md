# Validation Gate Map

Validation gates connect source-applied changes back to evidence.

## Required Gates

| Gate | Command Or Artifact | Purpose |
|---|---|---|
| typecheck | `npm --prefix tools/agent-runtime-observer run typecheck` | Ensure source changes compile |
| visual audit | `npm run --silent observer:visual-audit` | Regenerate or compare component-level visual evidence |
| visual audit run summary | `resources/artifacts/design-editor/runs/<run-id>/visual-audit-run.json` | Persist whether the audit was executed or existing artifacts were read, plus scorecard/preflight freshness |
| dispatch integration | `resources/artifacts/design-editor/runs/<run-id>/design-dispatch-integration.json` | Prove editable tasks are matched to visual parity dispatch items while editor write-scope safety remains authoritative for serial batching |
| source apply guard report | `resources/artifacts/design-editor/runs/<run-id>/source-apply-guard-report.json` | Prove pending coordinator approval blocks destructive apply/revert command shapes before source writes |
| design editor overlay smoke | `resources/artifacts/design-editor/runs/<run-id>/design-editor-overlay-smoke.json` | Prove the selected root component overlay and inspector tabs render against the running app |
| artifact schema validation | `resources/artifacts/design-editor/runs/<run-id>/schema-validation-report.json` | Prove generated run artifacts, run index, and run comparison report conform to local design editor schemas |
| scorecard review | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-scorecard.json` | Compare score movement |
| score delta summary | `resources/artifacts/design-editor/runs/<run-id>/score-delta-summary.json` | Persist machine-readable baseline or post-apply score movement for editable components |
| score delta comparison | `resources/artifacts/design-editor/runs/<run-id>/score-delta-comparison.json` | Compare current score movement against the captured baseline |
| subpart review | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-subpart-matrix.json` | Confirm selector and anatomy coverage |
| run report | `resources/artifacts/design-editor/runs/<run-id>/validation-result.json` | Persist editor-specific validation result |

## Component Validation Focus

| Component | Validation Focus | Dynamic Values Ignored |
|---|---|---|
| `module-priority-table` | no right clipping, readable row density, visible columns or scroll affordance | module names, risk counts, percentages |
| `runtime-static-correlation` | chart frame, grid style, axis labels, point treatment, tooltip density | exact point position and metric values |
| `selected-module-detail` | tab readability, fact grid hierarchy, issue row layout | module name, paths, issue text |
| `evidence-timeline` | visible row count, marker hierarchy, source label width, summary clipping | timestamps and event text |
| `runtime-risk-overview` | card rhythm, severity color semantics, sparkline weight | metric values and timestamps |
| `system-status-strip` | strip height, progress bar style, alert chip grouping | status counts and live rates |

## Validation Result Rule

Each source apply should write a validation result that records:

- commands run;
- visual audit run mode, status, and failed check count;
- dispatch queue matching and any editor write-scope serial override;
- source apply guard status before destructive approval changes;
- browser smoke status for selected-component overlay and inspector tabs;
- artifact schema validation status for generated JSON outputs;
- visual parity evidence inspected;
- score movement in `score-delta-summary.json` or reason it cannot be measured;
- baseline comparison in `score-delta-comparison.json`;
- dynamic data differences accepted;
- remaining gaps by gap classification.
