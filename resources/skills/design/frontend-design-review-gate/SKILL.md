---
name: frontend-design-review-gate
description: >-
  Use before shipping or merging frontend UI work, after a page or app screen exists, to perform a senior-designer review gate. Audits hierarchy, typography, layout rhythm, color discipline, component consistency, state coverage, accessibility, responsiveness, anti-AI-slop signals, and implementation risks, then prioritizes concrete fixes.
---

# Frontend Design Review Gate

Use this skill after an interface exists. Do not restart the design from scratch; inspect the current artifact, identify the highest-impact issues, and propose or implement focused fixes.

## Review Dimensions

Score each relevant dimension from `0` to `10` when doing a formal review.

- Purpose clarity: users can tell what the screen is for.
- Information hierarchy: the most important state and next action are visually dominant.
- Layout rhythm: spacing, alignment, and density support scanning.
- Typography: scale, weight, line-height, labels, and long text are readable.
- Color discipline: palette is semantic, restrained, and not one-note.
- Component consistency: repeated controls share variants and states.
- Interaction states: hover, focus, selected, disabled, loading, empty, error, stale.
- Accessibility: keyboard, contrast, semantics, labels, status text.
- Responsiveness: desktop, tablet, and mobile preserve priority without clipping.
- Implementation fit: code follows local patterns and avoids fragile layout assumptions.

## Workflow

1. Inspect before judging.
   - Read the relevant code and CSS.
   - Run or open the UI.
   - Capture screenshots for at least desktop and mobile when possible.

2. Identify the screen type.
   - Operational dashboards should be calm, dense, and task-oriented.
   - Marketing pages may be more expressive but still need clear conversion flow.
   - App tools should privilege repeated use, controls, and state clarity.

3. Find high-signal issues.
   - Text overlap, clipping, horizontal overflow, broken controls.
   - Missing empty/error/loading/disconnected states.
   - Confusing hierarchy or hidden primary action.
   - Inconsistent status colors, badges, buttons, or row states.
   - Generic AI patterns: decorative gradients, meaningless card grids, vague copy, inflated hero scale, arbitrary glow.

4. Prioritize fixes.
   - First: broken layout, unreadable text, inaccessible controls.
   - Second: hierarchy, state coverage, control placement.
   - Third: typography, color, spacing, and polish.
   - Fourth: restrained motion and optional visual refinement.

5. Verify after changes.
   - Run relevant static checks.
   - Reopen the UI in browser.
   - Compare before/after screenshots if available.
   - Confirm no new overflow, clipping, or state regression.

## Output Shape

When reviewing without editing, lead with findings:

- Severity
- Location
- Problem
- Why it matters
- Concrete fix

When editing, keep the final summary short and include verification commands and screenshot paths.

## Avoid

- Reviewing only from code without looking at the rendered UI.
- Replacing the product structure just to make it prettier.
- Optimizing for novelty over usability.
- Applying marketing hero patterns to dense internal tools.
- Adding broad visual churn when two targeted fixes would solve the issue.
- Calling work complete without checking responsive behavior.
