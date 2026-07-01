---
name: frontend-accessibility-ui-review
description: >-
  Use when reviewing or implementing frontend UI accessibility for web apps, dashboards, admin tools, forms, tables, dialogs, navigation, or interactive components. Covers WCAG-oriented checks for keyboard access, focus visibility, semantic HTML, labels, contrast, status text, target size, reduced motion, responsive readability, and accessible empty/loading/error states.
---

# Frontend Accessibility UI Review

Use this skill as an accessibility pass during UI implementation or before design approval. It focuses on practical frontend checks that can be verified in code and browser behavior.

## Core Rules

- Make the UI perceivable, operable, understandable, and robust.
- Never rely on color alone for status.
- Keep focus visible for every interactive control.
- Prefer semantic HTML before adding ARIA.
- Pair visual hierarchy with readable text and labels.
- Verify keyboard behavior in the browser, not just by inspecting code.

## Workflow

1. Inventory interactive surfaces.
   - Navigation links, buttons, icon buttons, inputs, selects, tabs, accordions, dialogs, drawers, tables, rows, details, and custom controls.

2. Check semantics and names.
   - Use `button` for actions and `a` for navigation.
   - Give inputs visible labels or programmatic labels.
   - Give icon-only controls an accessible name.
   - Use headings in a logical order.
   - Use `aria-live` only for meaningful dynamic status updates.

3. Check keyboard operation.
   - Tab through the page.
   - Confirm focus order follows visual order.
   - Confirm controls can be operated with keyboard.
   - Confirm modals/drawers trap or restore focus when relevant.
   - Confirm selected rows or panels do not require pointer-only access.

4. Check visual accessibility.
   - Confirm contrast for text, secondary text, badges, borders, and focus rings.
   - Keep status text next to status color.
   - Keep target sizes comfortable on touch screens.
   - Avoid clipped labels and tiny table text at mobile widths.

5. Check states.
   - Loading: describe what is loading.
   - Empty: explain what is missing and how to recover.
   - Error: state what failed and what to do next.
   - Disabled: make the reason clear nearby.
   - Stale/disconnected: label the state explicitly.

6. Check motion and responsive behavior.
   - Avoid motion that blocks task completion.
   - Respect reduced-motion preferences when adding animation.
   - Confirm no horizontal page overflow unless an inner data table intentionally scrolls.

## Validation

- Run typecheck/build when code changed.
- Use browser inspection or Playwright to verify rendered states.
- Check at least desktop and mobile viewports.
- Tab through core workflows and verify visible focus.
- Confirm no important status is communicated by color alone.
- Confirm empty, loading, error, disconnected, selected, disabled, hover, and focus states exist where relevant.

## Avoid

- Adding ARIA to compensate for incorrect HTML.
- Removing outlines without replacing them with a visible focus style.
- Using placeholder text as the only input label.
- Showing icon-only controls without an accessible name.
- Hiding recovery instructions in raw JSON or console logs.
- Treating accessibility as a final cosmetic pass after layout is frozen.
