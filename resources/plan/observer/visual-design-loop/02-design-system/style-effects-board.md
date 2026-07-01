# Style Effects Board

Visual artifact: `style-effects-board.png`

Decision artifacts:

- `style-effects-difference-matrix.png`
- `style-effects-state-sequence.png`

Primary review artifacts:

- `style-effects/style-effects-options.html`
- `style-effects/style-effects-options.png`
- `style-effects/style-effects-state-sequence.html`
- `style-effects/style-effects-state-sequence.png`
- `style-effects/style-effects-criteria.md`

## Intent

Define the visual styling layer that sits between foundation tokens and components.

This board should not introduce decorative themes. It should clarify how hierarchy, selection, focus, and technical evidence surfaces appear in the selected `Technical Inspector` plus `High Clarity` direction.

This is an adjustable design-system category. It should show how state and severity can be communicated without decorative badge or pill elements.

## Required Areas

- border strength
- surface layering
- restrained elevation
- selected row treatment
- focus ring
- hover state
- active/pressed state
- inset raw trace surface
- skeleton/loading surface
- chart line and point style
- icon stroke style
- divider rhythm
- inline status marker style
- severity emphasis without badges

## Rules

- Use effects to support hierarchy and state recognition.
- Prefer borders and surface contrast over heavy shadows.
- Keep focus rings highly visible.
- Avoid decorative gradients, glow, or background effects.
- Make selected, hover, and focus states distinct from severity states.
- Avoid chip, badge, and pill-like status visuals except for functional controls.

## Review Questions

- Does the UI feel polished without becoming decorative?
- Is selected row treatment obvious in dense tables?
- Does raw trace/code content feel inspectable?
- Are focus and hover states visible enough?
- Are effects implementable as tokens and primitive classes?
- Can status and severity be read clearly without badges?

## Improved Comparison Method

Use a difference matrix when reviewing this category.

The matrix must repeat the same UI sample and change only:

- border strength
- surface layering
- elevation
- selected row treatment
- focus ring
- hover/active treatment
- raw trace inset surface
- chart line style

Use `style-effects/style-effects-state-sequence.png` when a single frame is not enough to understand default, hover, selected, focus, active, and loading states.

If the decision depends on timing, create a GIF or motion capture in the later motion stage.
