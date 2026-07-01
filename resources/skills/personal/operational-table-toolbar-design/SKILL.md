---
name: operational-table-toolbar-design
description: Use when designing or improving search, filter, sort, reset, result-count, selected-row, empty-state, or table-toolbar interactions for data-heavy operational dashboards, observer pages, admin tables, validation lists, module metrics, evidence tables, and other repeated investigation surfaces.
---

# Operational Table Toolbar Design

Use this skill to make dashboard tables faster to scan, narrow, and recover from. It is especially useful when a table or dense list supports investigation, validation, evidence review, module triage, or operational follow-up.

## Core Rules

- Put controls directly above the table or list they affect.
- Include search when rows have names, commands, paths, ids, labels, or source text.
- Include filters only for decision-making dimensions, such as status, layer, owner, severity, freshness, or fitness.
- Include sorting when the user needs to answer "what should I inspect first?"
- Show a visible result count as `visible/total`.
- Provide one reset action that clears search, filters, and custom sort back to the operational default.
- Preserve selected-row context when controls change; if the selected row disappears, select the first visible row or show an empty detail state.
- Pair every zero-result state with a useful empty message that names how to recover.
- Keep toolbar controls stable at mobile widths by stacking fields instead of shrinking labels or overflowing the table.

## Workflow

1. Identify the table's primary user decision.
   - Risk triage usually sorts by risk, severity, or lowest score.
   - Verification work usually filters by failing status first.
   - Evidence work usually searches by path, source, requirement, or id.

2. Define the controlled projection.
   - Start from the already filtered source rows.
   - Apply toolbar search.
   - Apply toolbar filters.
   - Apply toolbar sort.
   - Derive selected row/detail from the visible projection.

3. Design the toolbar.
   - Search first when text lookup is common.
   - Put status/severity filters before secondary filters.
   - Put sort near filters, not in a distant header control.
   - Keep reset close to the controls.
   - Put `visible/total` at the trailing edge.

4. Design empty and disabled states.
   - No source data: explain which report, run, or fixture is missing.
   - No filtered results: explain which controls to reset or adjust.
   - Disabled action: keep the action visible and explain readiness through surrounding status text.

5. Verify the rendered UI.
   - Check desktop, tablet, and mobile.
   - Confirm no horizontal page overflow.
   - Confirm toolbar fields, reset, result count, selected row, and empty state are visible.
   - Exercise at least one search/filter and reset cycle in the browser.

## Avoid

- Hiding search, filters, or reset far from the table they affect.
- Sorting by implementation order when operational risk order is available.
- Showing only a blank table for zero results.
- Letting selected detail show stale data after the selected row is filtered away.
- Adding many filters that do not map to a concrete user decision.
