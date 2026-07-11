# Motion Interaction Board

Visual artifact: `motion-interaction-board.png`

## Intent

Define motion as an interaction and state-comprehension layer for `Agent Runtime Observer`.

Motion should help users understand what changed, where detail came from, and which state now requires attention. It should not be used as decoration.

## Motion Roles

### Productive Motion

Use for frequent operational interactions:

- row selection to detail pane
- filter result count update
- drawer open/close
- collapsible evidence groups
- hover/focus micro feedback
- loading skeleton completion

### Attention Motion

Use sparingly for meaningful state changes:

- live update received
- stale state detected
- disconnected state
- risk severity increased
- approval now required

## Suggested Token Roles

- `motion-duration-instant`
- `motion-duration-fast`
- `motion-duration-standard`
- `motion-duration-slow`
- `motion-ease-standard`
- `motion-ease-emphasized`
- `motion-ease-exit`
- `motion-distance-small`
- `motion-distance-medium`

## Reduced Motion

- Respect `prefers-reduced-motion`.
- Replace movement with opacity, color, text, or static state changes.
- Do not hide critical information when animation is reduced.
- Do not rely on motion alone to communicate status.

## Review Questions

- Does motion clarify cause and effect?
- Does it keep repeated operations fast?
- Is every motion tied to a user action or meaningful system state?
- Does reduced motion preserve equivalent information?
