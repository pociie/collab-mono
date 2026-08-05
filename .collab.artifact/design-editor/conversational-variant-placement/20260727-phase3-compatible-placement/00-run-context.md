# Phase 3 Compatible Placement Run Context

## selected_slice

Implement Phase 3 of
`docs/plan/design/design-editor-conversational-variant-placement-loop-plan.md`:
registered drop zones, iframe hit testing, revision-guarded drag placement, and
reversible style preview without source mutation.

## execution

- execution mode: `codex_subagent` with coordinator fan-in
- coordinator: `/root`
- workers:
  - `/root/placement_protocol`
  - `/root/observer_drop_zones`
  - `/root/editor_placement_model`
- source apply allowed: `false`

## frozen_invariants

- only host-registered selectors participate in hit testing
- capabilities are target scoped
- pointer coordinates use the preview viewport coordinate space
- layout revision is frozen at drag start and stale layout is rejected
- style placement is `replace` plus reversible preview only
- structural placement remains proposal-only
- no source approval or source mutation is reachable from drag placement
