# Option E Responsive Layout Contract

## Purpose

Define how the Option E observability dashboard recomposes from desktop to tablet and mobile.

This is Phase 6 of `../03-option-e-component-extraction/option-e-implementation-sequence.md`. It uses the completed section implementations, repeated component families, and state contract as inputs.

## Source Inputs

- `option-e-layout-skeleton.html`
- `option-e-layout-skeleton-notes.md`
- `../04-components/option-e-repeated-components.md`
- `../04-components/option-e-state-interaction-contract.md`
- `../03-option-e-component-extraction/option-e-component-registry.md`
- `../03-option-e-component-extraction/option-e-design-token-map.md`

## Breakpoints

| Mode | Width | Intent |
|---|---:|---|
| Desktop | `>= 1200px` | Preserve the Option E three-column operational dashboard. |
| Tablet | `768px - 1199px` | Keep the primary triage flow, stack secondary analysis panels. |
| Mobile | `< 768px` | Present one decision path at a time with no unreadable table squeeze. |

## Information Priority

The responsive order must preserve this decision sequence:

1. live/stale/disconnected state;
2. runtime risk overview;
3. filters and scope controls;
4. priority modules;
5. selected module detail;
6. refactor recommendations;
7. evidence timeline;
8. system status.

## Desktop Layout

- Sidebar remains fixed on the left.
- Top control bar remains full width above the main canvas.
- Runtime overview remains a horizontal card row.
- Module priority is the largest working surface.
- Correlation and architecture signals remain to the right of the module table.
- Selected detail, evidence timeline, and recommendations form the investigation row.
- System status remains a secondary bottom strip.

## Tablet Layout

- Sidebar collapses to a compact rail or top section label.
- Top control bar wraps non-critical controls after project/environment/live/search.
- Runtime overview uses a two-column card grid.
- Module priority remains above correlation and architecture signals.
- Correlation and architecture signals become a two-column analysis row.
- Selected detail and recommendations stack before evidence timeline when vertical space is constrained.
- System status wraps into two rows but remains visually secondary.

## Mobile Layout

- No horizontal page overflow.
- Sidebar becomes a compact workspace header/menu affordance.
- Top control bar prioritizes live state, project, search, and refresh.
- Runtime overview becomes stacked compact cards.
- Module priority table becomes priority cards or a controlled horizontal table scroller.
- Selected module detail appears immediately after priority modules.
- Recommendations appear before evidence timeline because they answer "what can I do next?"
- Evidence timeline remains readable as event rows.
- System status becomes a compact list at the end.

## Table Rule

For mobile, do not shrink all columns until unreadable.

Use one of these patterns:

- priority card list with rank, module, risk, confidence, test ratio, and action;
- horizontal scroller only if the column set is intentionally preserved;
- details-on-demand for secondary static metrics.

The responsive workbench uses priority cards for mobile because they better preserve decision speed.

## State Rule

- Stale/disconnected must be visible before runtime cards.
- Focus styles must remain visible at all breakpoints.
- Selected row/card relationship to selected detail must remain adjacent enough to understand.
- Loading and empty states should preserve layout rhythm and avoid large jumps.

## Validation

- Render `option-e-responsive-layout-workbench.html` at desktop, tablet, and mobile viewport widths.
- Verify no horizontal overflow at `390px`, `820px`, and `1360px`.
- Verify mobile content order follows the priority sequence.
- Verify long module paths truncate or wrap intentionally.
- Verify system status does not become visually louder than primary triage content.

## Workbench

- `option-e-responsive-layout-workbench.html`
  - HTML-only review surface for desktop, tablet, and mobile recomposition.
