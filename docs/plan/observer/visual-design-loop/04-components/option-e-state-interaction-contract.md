# Option E State And Interaction Contract

## Purpose

Define Phase 5 state and interaction rules for the Option E component families.

This contract follows `option-e-repeated-components.md` and must be settled before responsive layout and implementation handoff. The goal is to keep severity, selection, focus, stale/disconnected, loading, and empty states distinct enough that users can understand what happened and what to do next.

## Source Inputs

- `option-e-repeated-components.md`
- `option-e-repeated-components-workbench.html`
- `option-e-component-contracts.md`
- `../03-option-e-component-extraction/option-e-design-token-map.md`
- `../../skills/design/frontend-accessibility-ui-review/SKILL.md`
- `../../skills/design/frontend-app-design-system-contract/SKILL.md`

## State Vocabulary

| State | Meaning | Visual Treatment | Must Not Mean |
|---|---|---|---|
| `default` | normal readable state | neutral surface, text, border | healthy/success by default |
| `hover` | pointer is exploring an actionable item | subtle surface lift or border change | selected or critical |
| `focus` | keyboard focus target | explicit focus ring using `focus.ring` | severity, selection, hover |
| `selected` | user-selected entity or active relation | selected rail, selected surface, active text | danger/critical |
| `critical` | blocked/high-risk signal | danger text, marker, rail, row treatment | focus or selection |
| `warning` | at-risk but not blocked | warning text/marker plus explicit label | disconnected |
| `success` | healthy/sufficient/connected | success text/marker plus explicit label | selected |
| `loading` | data is being fetched or recalculated | skeleton/placeholder with loading label | empty or failed |
| `empty` | no matching data exists | neutral empty copy and recovery action | loading |
| `stale` | data exists but is old | warning marker + stale label + timestamp | runtime failure |
| `disconnected` | live source is unavailable | danger/neutral disconnected label + recovery action | critical module risk |
| `blocked` | progress requires user or policy action | danger text + required action | generic error |
| `disabled` | action unavailable | muted control + nearby reason | loading without explanation |

## Global Rules

- Focus must be independent from severity and selection.
- Do not remove native focus outlines unless replacing them with `focus.ring`.
- Color must never be the only state carrier.
- Stale/disconnected are data pipeline states, not module quality states.
- Loading must say what is loading when the area is large enough.
- Empty must explain the missing data and how to recover.
- Disabled actions need a reason nearby or in accessible description.
- Decorative badges/pills are still avoided; functional controls and compact inline labels are allowed.

## Family State Matrix

| Family | Required States | Interaction | State Notes |
|---|---|---|---|
| `MetricCard` | default, success, warning, critical, loading, stale | focus/click to drill down | stale must show timestamp or stale copy; critical uses text and metric color |
| `CompactFilterControl` | default, hover, focus, active, disabled | button toggle/filter | active is not severity; disabled must explain why elsewhere |
| `DataTableRow` | default, hover, focus, selected, critical, loading, empty | row select, action trigger | selected rail and critical row treatment can coexist but must be visually distinct |
| `MetricCell` | neutral, success, warning, danger, selected | supports row state | value text must stay readable in selected row |
| `InsetFactRow` | neutral, warning, danger, loading, empty | optional source open/copy | code/path truncation must be intentional |
| `IssueRow` | info, warning, danger, selected, focus | open issue/evidence | marker plus severity text/copy; not color-only |
| `SourceReference` | inline, focus, openable, truncated, disabled | open source/evidence | use code text and accessible name when truncated |
| `SignalCard` | neutral, warning, danger, featured, loading | open static signal | featured is hierarchy, not severity |
| `RecommendationCard` | default, hover, focus, selected, ready, requires-approval, loading | generate/open task | AI proposal should not overpower evidence panels |
| `StatusStripItem` | healthy, warning, critical, stale, disconnected | open telemetry detail | disconnected requires recovery action or clear next step |
| `ProgressLine` | success, warning, danger, loading | read-only or drilldown | value must be shown as text next to the bar |

## Interaction Rules

### Keyboard

- Interactive cards, rows, filters, tabs, and buttons must be reachable in visual order.
- Pressing `Enter` or `Space` should activate button-like controls.
- Row selection should not require pointer-only interaction.
- Focus ring must remain visible on dense rows and compact controls.

### Pointer

- Hover may reveal affordance but must not be the only way to discover an action.
- Hover treatment should be subtler than selected and critical treatment.

### Selection

- Selected row, selected scatter point, and selected module detail must share one module id.
- Selection should use rail/surface/active text; critical should use severity text/marker.

### Loading And Empty

- Section-level loading may use skeleton rows/cards.
- Component-level loading may use muted placeholders.
- Empty states should preserve panel height when possible to avoid layout jumps.
- Empty copy should name the missing data and offer a next action when useful.

### Stale And Disconnected

- Stale: show existing data with warning label and timestamp.
- Disconnected: show source unavailable and a recovery or reconnect action.
- Do not make stale data look like current critical runtime failure.

## Validation

- Browser-render `option-e-state-interaction-workbench.html`.
- Verify no horizontal overflow at desktop width.
- Verify every interactive sample has a visible focus representation.
- Verify severity and selection are not represented by the same visual cue.
- Verify stale and disconnected labels are explicit text, not color-only.
- Confirm no PNG/PDF artifacts are generated for this phase by default.

## Workbench

- `option-e-state-interaction-workbench.html`
  - HTML-only review surface for state vocabulary and repeated-family variants.
