# Option E Color Roles

## Purpose

Cache color-role decisions for Option E parity work.

Use these as semantic roles. Exact pixel colors are not strict requirements unless a future validation explicitly adopts color sampling.

## Dominant Roles

| Role | Reference impression | Current implementation risk | Parity direction |
|---|---|---|---|
| `shell.sidebar` | dark teal/navy operational surface | current sidebar is light | move sidebar toward dark teal if not accepted as deviation |
| `shell.sidebarSelected` | translucent teal selected row | current selected nav is pale teal on light surface | selected nav should read as active inside dark shell |
| `shell.topbar` | light product command bar | current topbar is functional but developer-heavy | preserve light topbar, change hierarchy and labels |
| `surface.canvas` | pale blue-gray app canvas | current canvas is close | keep calm operational background |
| `surface.panel` | white cards with subtle border | current panels are close | keep restrained panel styling |
| `surface.inset` | pale nested evidence/detail areas | current detail/evidence insets are close | preserve for trace/detail content |
| `surface.selected` | low-saturation selected row/card surface | current selected table row is visible | align selected table and detail relationship |
| `border.default` | soft blue-gray panel lines | current lines are close | avoid heavy shadows |
| `text.primary` | dark blue-gray | current text is close | keep high readability |
| `text.muted` | blue-gray metadata | current muted text is close | keep metadata compact |

## Status Roles

| Role | Reference use | Parity direction |
|---|---|---|
| `status.success` | live, connected, healthy, sufficient context | marker/text/sparkline, not decorative chips |
| `status.warning` | degraded, medium risk, workflow issues | row/card rail and text emphasis |
| `status.danger` | critical risk, low confidence, blockers | selected/critical row rail, metric text, subtle danger fill |
| `status.info` | source/detail event references | muted blue information treatment |
| `status.neutral` | inactive labels and low-priority actions | low-contrast text/border |

## Palette Guidance

Suggested implementation tokens may continue using existing names, but shell parity should introduce or remap dark shell tokens:

| Suggested token | Use |
|---|---|
| `--sidebar-bg` | dark teal/navy sidebar background |
| `--sidebar-bg-elevated` | active/nav hover surface |
| `--sidebar-text` | high-contrast sidebar labels |
| `--sidebar-muted` | group labels and secondary text |
| `--sidebar-line` | subtle dark-shell dividers |
| `--command-bg` | light topbar background |
| `--panel` | white content panels |
| `--canvas` | pale operational background |

## Guardrails

- Do not turn the entire app into a dark UI; Option E uses a dark shell with light work surfaces.
- Do not use color-only severity; pair color with labels, numbers, row rails, or markers.
- Do not make decorative status badges the primary severity language.
- Preserve focus ring contrast separately from severity colors.
- If the light sidebar is retained, record it as an accepted deviation because it changes the first-viewport impression.
