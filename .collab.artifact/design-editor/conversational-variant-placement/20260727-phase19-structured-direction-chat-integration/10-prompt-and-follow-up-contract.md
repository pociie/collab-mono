# Phase 19 Prompt And Follow-Up Contract

- Profile: `design-editor/direction-planner/v1`
- Input: normalized ideation brief plus an exact 4-12 candidate target
- Output: bare JSON only; no Markdown, code, HTML, commentary, or extra wrapper
- Required direction fields include family, feasibility, axes, user-goal
  hypothesis, design hypothesis, prompt intent, visual grammars, preservation
  contract, risks, exact candidate allocation, and difference rationale.
- IDs must be unique, enums must be allowlisted, allocations must be positive
  and sum exactly to the requested count, and semantic duplicates are rejected.
- `more-from-concept` always returns to the deterministic immutable selected
  direction projection.
- `more-directions` rejects any provider plan that reintroduces an excluded
  direction.
- Provider success or deterministic fallback provenance is frozen into the same
  enqueue and generation plan.
