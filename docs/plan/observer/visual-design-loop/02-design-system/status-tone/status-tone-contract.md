# Status Tone Contract Draft

This draft defines status semantics for implementation.

Selected status-tone strategy: `Row Treatment`.

Use row surface and left rail treatment for high-priority, critical, and selected rows. Keep explicit inline status text in every status-bearing component.

## Primitive Components

- `StateIndicator`: small marker and accessible label.
- `InlineStatusText`: explicit status text in table cells, metrics, and timeline rows.
- `StatusRowTreatment`: optional row background or left rail for selected or high-priority rows.
- `StatusDetailCopy`: short explanatory text for detail panes and recommendations.

Avoid a default `StatusPill` primitive. Badge-like elements are reserved for functional controls.

## Semantic Status Dictionary

| Status | Means | Does Not Mean | Preferred Treatment |
|---|---|---|---|
| `live` | Source is current and connected. | Workflow is healthy. | Inline text with stable marker. |
| `stale` | Data age may affect judgment. | Runtime has failed. | Muted warning text plus timestamp. |
| `disconnected` | Source is unavailable. | The module itself is broken. | Neutral/error marker plus reconnect copy. |
| `sufficient` | Context is enough to proceed. | No risk exists. | Positive inline text. |
| `partial` | Useful context exists but gaps remain. | Execution is blocked. | Warning marker plus missing area. |
| `insufficient` | Context gap makes judgment risky. | Tooling failed. | Strong warning text plus requested context. |
| `continue` | Execution can proceed. | Outcome is guaranteed. | Neutral or positive inline text. |
| `degraded` | Proceeding is possible with risk. | Blocked. | Warning marker plus risk note. |
| `blocked` | Execution cannot proceed without input or approval. | Merely high risk. | Strong text, row treatment, required action. |
| `open` | Coordination item is available. | Waiting on user. | Neutral text. |
| `pending` | Waiting for response or process completion. | Failed. | Neutral motion-free waiting text. |
| `approved` | Required gate is satisfied. | No further work remains. | Positive inline text. |
| `required` | Approval or action is needed. | Already blocked. | Explicit action text. |
| `healthy` | Workflow signal is within expected range. | Perfect quality. | Positive inline text. |
| `critical` | Immediate attention is required. | Execution is necessarily blocked. | Strong marker, row treatment, detail copy. |
| `good` | Static quality is acceptable. | No future refactor needed. | Positive inline text. |
| `needs-work` | Refactor or test attention is useful. | Urgent failure. | Warning text. |
| `at-risk` | Structural signals are deteriorating. | Already critical. | Strong warning text and rationale. |
| `ignored` | Generated or intentionally ignored file is excluded. | Missing evidence. | Muted inline note. |
| `deprecated` | Alias or API is planned for removal. | Broken now. | Warning text with migration target. |
| `wrapper` | Compatibility layer exists. | Technical debt is always bad. | Neutral/warning depending on count. |
| `generated` | Artifact is generated and should not drive manual review. | Invalid data. | Muted inline note. |

## Recommended Composition

- Table status cell: `StateIndicator` + `InlineStatusText`
- Timeline event: `StateIndicator` + short event label
- Selected risk row: `StatusRowTreatment` + accessible row label
- Detail panel: `StatusDetailCopy` + next recommended action
- Metric card: text-first status summary, not a badge

## Token Roles

- `status.live`
- `status.stale`
- `status.disconnected`
- `status.sufficient`
- `status.partial`
- `status.insufficient`
- `status.continue`
- `status.degraded`
- `status.blocked`
- `status.required`
- `status.critical`
- `status.muted`

Each token role should define text color, marker color, optional row rail color, and optional surface background. It should not imply a pill shape.
