# Component Slot Taxonomy

Information slots describe what kind of content appears in a component. They do not lock exact runtime values.

| Slot Role | Meaning | Value Policy |
|---|---|---|
| `identity` | Name, title, module id, or entity label | dynamic or static-label |
| `classification` | Severity, priority, status, or category | derived |
| `metric` | Numeric value, percent, count, or rate | dynamic |
| `metric-label` | Label explaining a metric | static-label |
| `metadata` | Path, timestamp, owner, source, or scope | dynamic |
| `action` | Button or interactive command | static-label or derived |
| `evidence` | Trace, reason, issue, or supporting fact | dynamic |
| `visualization` | Chart point, grid, bar, sparkline, or plotted item | dynamic with structural validation |
| `summary` | Human-readable recommendation or explanation | dynamic |

## Rules

- Compare slot presence, hierarchy, and clipping separately from exact values.
- Mask dynamic values in visual parity when the target uses mock data.
- Preserve reading order in component contracts.

