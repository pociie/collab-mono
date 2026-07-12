# Status Tone Board

Primary artifacts:

- `status-tone/status-tone-options.html`
- `status-tone/status-tone-options.png`
- `status-tone/status-tone-matrix.html`
- `status-tone/status-tone-matrix.png`
- `status-tone/status-tone-criteria.md`
- `status-tone/status-tone-contract.md`

## Intent

Define consistent semantic status treatment across rows, metric cards, timeline items, recommendation states, and detail panels without relying on badge-heavy UI.

## Required Status Groups

- system connection: live, stale, disconnected
- context readiness: sufficient, partial, insufficient
- execution decision: continue, degraded, blocked
- coordination: open, pending, approved, required, blocked
- workflow health: healthy, degraded, critical
- static quality: good, needs work, at risk, critical
- code maintenance: ignored, deprecated, wrapper, generated

## Rules

- Every status must have text, not color alone.
- Avoid badges, chips, and pill-like labels as the default status treatment.
- Use table columns, inline text, small icons, row treatment, panel hierarchy, and detail copy first.
- Use badge-like visuals only when they are functional controls such as filters or segmented selectors.
- Critical runtime failure and stale/disconnected state must be visually distinct.
- Warning should indicate attention, not immediate failure.
- Info should support trace/import/recommendation context, not compete with primary actions.

## Review Questions

- Are status meanings understandable without a legend?
- Are colors consistent across components?
- Is the severity scale too noisy?
- Are stale/disconnected states clear without looking like critical errors?
- Can the UI remain understandable with badges removed?

## Candidate Strategies

1. `Text-First Severity`
   - Precise inline wording carries the primary signal.
   - Useful for metric summaries, reports, and detail headings.

2. `Marker + Text`
   - Small marker plus explicit text keeps tables and timelines scannable.
   - Useful for repeated operational rows.

3. `Row Treatment`
   - Row background, left rail, and selected-state treatment show priority.
   - Useful for selected critical rows and focus recovery.

4. `Contextual Copy`
   - Detail panels explain meaning and next action.
   - Useful for recommendations, approvals, and investigation panes.

## Recommended Composition To Review

Selected primary strategy: `Row Treatment`.

- Table cells: `Marker + Text`
- Timeline events: `Marker + Text`
- Metric summaries: `Text-First Severity`
- Critical and selected rows: `Row Treatment`
- Detail panes and recommendations: `Contextual Copy`

The goal is to use `Row Treatment` as the primary table/focus strategy while retaining text, marker, and copy support where they clarify the state.
