# Design Token Taxonomy

Use this taxonomy when converting visual differences into editable properties.

| Token Family | Purpose | Editable Scope |
|---|---|---|
| `color.surface.*` | Panel, row, toolbar, and app background tones | component or global, serialize global edits |
| `color.text.*` | Text hierarchy and severity emphasis | component or global |
| `color.border.*` | Divider, card, table, and selected-state borders | component or global |
| `color.intent.*` | Severity and workflow signals | component, preserve semantic meaning |
| `typography.role.*` | Title, label, metric, metadata, and table text roles | component or global |
| `space.*` | Padding, gaps, row rhythm, panel spacing | component or layout region |
| `radius.*` | Panel, input, chip, and card corner behavior | component or global |
| `shadow.*` | Elevation and focus separation | component only unless promoted |
| `chart.*` | Grid, axis, point, tooltip, and insight card styling | chart component |
| `timeline.*` | Row height, marker size, source width, summary line clamp | timeline component |

## Rules

- Use semantic token names before numeric aliases.
- Serialize global token edits in the batch planner.
- Do not create a token from a one-off screenshot artifact.
- Preserve runtime severity semantics when editing colors.

