---
name: dashboard-ui-design-guidelines
description: Use when designing or improving an operational dashboard, observer page, metrics command center, design system foundation, layout hierarchy, data-heavy UI, or app interface such as metrix-observer.
---

# Dashboard UI Design Guidelines

Use this skill when improving a product UI that must help users inspect system state, compare signals, find risk, and act quickly. It is especially useful for observer tools, metrics dashboards, command centers, and internal operational apps.

Do not treat these screens like marketing pages. The first screen should be the actual working interface.

## Core Intent

Design the UI so that a user can answer these questions quickly:

- What is happening now?
- What changed or regressed?
- Which signals need attention?
- What evidence supports that judgment?
- What action should I take next?

The interface should feel calm, dense, legible, and operational. Visual polish should clarify hierarchy, not decorate around weak information design.

## Design System Foundation

Start with tokens before styling individual components.

- Define semantic colors: `background`, `surface`, `surface-muted`, `text`, `muted`, `border`, `accent`, `success`, `warning`, `danger`, `info`.
- Keep status colors stable across the app. A warning badge, chart segment, row marker, and filter option should mean the same thing.
- Use neutral surfaces for most UI. Reserve accent colors for selected state, primary action, or important data emphasis.
- Avoid one-note palettes dominated by a single hue family. Add neutral contrast and distinct status colors.
- Keep border radius restrained for operational UI. Prefer `6px` to `8px` for cards, tables, panels, controls, and rows unless an existing system already uses a different standard.
- Use shadows sparingly. Prefer borders, spacing, and subtle surface contrast to separate regions.
- Define spacing steps such as `4`, `8`, `12`, `16`, `24`, `32`. Use them consistently.
- Use typography roles instead of ad hoc sizes: page title, section title, metric value, body, label, helper, code/path.
- Do not use viewport-scaled font sizes for app UI. Use responsive layout, not responsive typography tricks.

## Information Architecture

Organize the page by decision flow, not by raw data source.

1. Global status: health, freshness, active risk, and run state.
2. Primary scan: key metrics, failing areas, warnings, and recent movement.
3. Investigation surface: tables, lists, evidence, dependency paths, traces, or diffs.
4. Action surface: filters, commands, exports, refresh, drill-down, and remediation guidance.
5. Detail surface: selected module, selected hotspot, selected evidence item, or selected run.

Prefer progressive disclosure:

- Show summary first.
- Let users filter and sort.
- Open details only when a row, card, or item is selected.
- Keep raw JSON, long text, and verbose evidence behind expandable sections or detail panes.

## Layout Rules

Use layout to make scanning predictable.

- Use a stable app shell with navigation, top status, main content, and optional detail pane.
- Keep repeated dashboard sections aligned to a shared grid.
- Put global controls near the data they affect.
- Keep filters sticky or easy to recover when the page is long.
- Avoid cards inside cards. Use page bands, panels, tables, split panes, and rows.
- Do not make every section a floating card. Reserve cards for repeated entities or focused summary units.
- Use stable dimensions for metric tiles, toolbar controls, charts, and table rows so data changes do not shift the layout.
- Prefer dense but breathable spacing. Operational screens should not feel like a landing page with oversized hero composition.
- On mobile, stack by priority: global status, filters, primary risks, then detail lists. Hide secondary columns behind drill-down instead of shrinking everything until unreadable.

## Component Rules

Choose controls that match the user's intent.

- Use tabs for major views.
- Use segmented controls for mode changes.
- Use select menus for option sets.
- Use checkboxes or toggles for binary filters.
- Use sliders, steppers, or inputs for numeric thresholds.
- Use icon buttons for familiar commands such as refresh, download, search, filter, close, expand, collapse, copy, and external link.
- Use text buttons for commands that need explicit wording.
- Add tooltips for icon-only controls whose meaning is not immediately obvious.
- Keep button labels short and action-oriented.
- Give loading, empty, error, stale, and disconnected states first-class designs.
- Make selected, hover, focus, disabled, warning, and destructive states visually distinct.

## Data Display

Represent data in the form that supports the decision.

- Use metric tiles for small sets of headline numbers.
- Use tables when users compare many entities by the same fields.
- Use ranked lists for top risks, hotspots, regressions, or next actions.
- Use timelines for sequences, run history, stale negotiations, or recent events.
- Use charts only when shape, trend, proportion, or distribution matters.
- Put units, thresholds, and generated timestamps close to the values they explain.
- For large numbers, prefer compact readable formatting while preserving exact values in tooltips or details.
- Pair status with text. Do not rely on color alone.
- Show evidence links, source paths, or trace ids where the user needs trust and reproducibility.

## Visual Hierarchy

Every screen should have a clear reading order.

- Page title names the tool or current view.
- The strongest visual weight belongs to current state and highest-risk signals.
- Section titles should be smaller and tighter than page titles.
- Metric values can be prominent, but labels and deltas must remain close enough to interpret them.
- Secondary text should be readable, not decorative low-contrast text.
- Long paths, ids, and code-like content should use a monospace style with wrapping rules.
- Avoid negative letter spacing in compact panels, controls, and dashboard text.

## Interaction Model

Design for repeated operational use.

- Preserve user context when filters change.
- Make refresh state explicit: live, stale, loading, failed, or last updated.
- Keep drill-down navigation reversible.
- Let users copy important ids, paths, commands, and evidence references.
- Avoid surprising layout changes after polling or refresh.
- When a command has risk, require a clear confirmation or show a preview of impact.
- For long-running actions, show progress, partial completion, and failure recovery.

## App Implementation Workflow

Follow this order when redesigning an existing dashboard.

1. Inventory the current data types, statuses, commands, and user decisions.
2. Audit existing CSS variables, colors, spacing, radii, typography, and component classes.
3. Define or refine semantic design tokens.
4. Sketch the information architecture: summary, scan, investigation, action, detail.
5. Choose layout primitives: shell, toolbar, grid, table, list, detail pane, modal.
6. Refactor components around user decisions, not around raw API objects.
7. Apply states for loading, empty, error, stale, selected, disabled, and overflow.
8. Verify responsiveness at desktop, tablet, and mobile widths.
9. Run the app and inspect screenshots before calling the work complete.

## Validation Checklist

Before finishing UI work, check:

- Can a new user identify the current overall state within 5 seconds?
- Are the highest-risk signals visible without scrolling on desktop?
- Are filters, search, sort, refresh, and detail actions easy to find?
- Are status colors and labels consistent across components?
- Does text fit inside buttons, tiles, rows, and panels at narrow widths?
- Does the mobile layout preserve priority instead of merely shrinking desktop UI?
- Are empty, loading, error, stale, and disconnected states handled?
- Are charts and tables legible without relying on color alone?
- Is the app free of overlapping text, clipped controls, and layout shift during data changes?
- Did you run the relevant typecheck/build and inspect the page visually?

## Avoid

- Building a hero or landing page when the user asked for a working app screen.
- Using decorative gradients, oversized cards, or atmospheric backgrounds as the main design idea.
- Hiding operational controls behind vague labels.
- Showing raw JSON as the primary experience when structured views are possible.
- Using many unrelated badge styles for the same status concept.
- Making every metric visually loud.
- Letting charts replace the table or evidence users need to act.
- Adding broad visual refactors that do not improve scanning, comparison, or action.
