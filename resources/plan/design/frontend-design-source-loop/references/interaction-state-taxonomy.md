# Interaction State Taxonomy

The editor should expose state contracts before editing state-specific design.

| State | Meaning | Required Tool Support |
|---|---|---|
| `default` | Normal rendered state | inspect, preview |
| `hover` | Pointer hover affordance | preview if component is interactive |
| `focus` | Keyboard focus and accessibility outline | preview and validate contrast |
| `selected` | Active row, tab, chart point, or module | inspect, preview, validate |
| `disabled` | Non-actionable control | inspect, preserve accessibility |
| `loading` | Awaiting data or report generation | inspect if app supports loading state |
| `empty` | No data available | inspect if app supports empty state |
| `error` | Error or degraded state | inspect, preserve severity semantics |

## Rules

- Do not remove accessibility-visible focus states.
- Do not infer state styles from a static screenshot unless the state is documented.
- Editing a state shared across components should be serialized.
