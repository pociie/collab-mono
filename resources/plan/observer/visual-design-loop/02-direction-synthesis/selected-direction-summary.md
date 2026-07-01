# Selected Direction Summary

## Selected Direction

Primary direction: Option E. Refactor Intelligence Board

The next design iteration uses Option E as the base direction because it best connects agent runtime quality with static architecture quality and refactor priority. The application should still read as `Agent Runtime Observer`, not as a generic code quality dashboard.

## Product Framing

The screen should answer two linked questions:

1. Can the current or recent AI execution be trusted enough to continue?
2. Which module, workflow, or agent configuration should be improved first?

Runtime signals are the diagnostic layer. Static module quality is the prioritization layer. Recommendations are the action layer.

## Keep

- Dense operational dashboard structure.
- Left workspace navigation with grouped domains.
- Module priority table as the primary work surface.
- Runtime and static risk correlation chart.
- Selected module detail with evidence and action context.
- Evidence timeline combining runtime events and static analysis signals.
- Recommendation queue with clear impact, effort, rationale, and action.
- Text-labeled status badges for every risk state.

## Mix In

- From Option C: live status strip, blocker urgency, confidence/approval visibility.
- From Option D: stronger evidence detail pane, raw detail drawer entry, audit trail clarity.
- From Option A: compact toolbar, table scanning, dense row hierarchy.
- From Option B: calmer surfaces, restrained border contrast, readable spacing.

## Reduce

- Architecture-only framing that hides agent runtime decisions.
- Too many equal-weight metric cards.
- Decorative charts that do not support triage or prioritization.
- Raw JSON in the main canvas.
- Unlabeled severity color.

## Layout Direction

Top layer:

- Global command bar: project, environment, live/stale state, confidence decision, search, refresh.
- Runtime decision strip: context health, confidence threshold, coordination blockers, workflow warning, trace freshness.

Middle layer:

- Primary module priority table with filters and result count.
- Runtime/static correlation panel.
- Architecture signal summary.

Lower layer:

- Selected module detail.
- Evidence timeline.
- Refactor recommendation queue.

Progressive disclosure:

- Raw trace, source references, and JSON detail should open in drawer or detail panel.
- Mobile should show status, filters, priority rows, selected detail, then evidence.

## Design System Implications

- Use semantic status tones: success, warning, danger, info, neutral.
- Keep the base palette calm and operational, with color reserved for status and decision.
- Prefer borders, subtle surface contrast, and compact spacing over heavy shadows.
- Table, badges, detail panes, timelines, and action queues need shared state vocabulary.
- Component states must include default, hover, focus, selected, disabled, loading, empty, error, stale, and disconnected.

## Second Iteration Goal

Generate 1-2 synthesized PNG mockups that keep Option E's refactor intelligence structure while making the runtime observer identity stronger. The next review should decide:

- Whether the first 5 seconds of the screen prioritize runtime trust correctly.
- Whether refactor priority feels like the natural result of runtime/static evidence.
- Whether the density is comfortable for repeated operational use.
- Whether the chosen visual language can be turned into tokens and reusable components.

## Generated Second-Pass Artifacts

- `synth-e1-runtime-led-refactor-intelligence.png`
- `synth-e2-evidence-first-refactor-workbench.png`
- `synthesis-contact-sheet.png`

## Current Recommendation

Use `Synth E1. Runtime-Led Refactor Intelligence` as the primary first-screen direction.

Why:

- It keeps `Agent Runtime Observer` as the main product identity.
- Runtime trust signals appear before module refactor details.
- The module table, correlation panel, architecture signals, selected detail, evidence timeline, and recommendation queue still preserve the selected Option E strengths.
- It is easier to translate into a dashboard information architecture and design system tokens.

Use `Synth E2. Evidence-First Refactor Workbench` as the detail/workbench reference.

Why:

- The selected module detail area is stronger.
- Evidence timeline, source references, raw trace preview, and approval gate concepts are clearer.
- It is better suited for a drill-down workspace after the user selects a risky module or recommendation.

## Next Design Step

Proceed to the design system board with this split:

- Main overview screen: based on Synth E1.
- Module investigation workspace: based on Synth E2.
- Shared foundations: calm operational palette, dense table rhythm, text-labeled status, strong selected-row/detail relationship, evidence-first recommendation rationale.
