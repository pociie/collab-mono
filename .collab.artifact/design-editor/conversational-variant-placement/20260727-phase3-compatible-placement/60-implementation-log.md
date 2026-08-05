# Phase 3 Implementation Log

## design-preview

- additive drop-zone and hit-test read models
- `preview-viewport` coordinate contract
- layout revision guard
- DOM drop-zone measurement adapter
- Browser and React host composition
- deterministic registered-zone geometry key

## observer

- explicit root drop-zone projection for:
  - `module-priority-table`
  - `runtime-static-correlation`
- target-scoped style capabilities
- `replace` only

## design editor

- parent-to-preview coordinate normalization
- pure placement decision and state models
- modal `드래그해 배치` action
- drag ghost, drop indicator, compatible/incompatible feedback, Escape cancel
- fresh handshake at drag start
- exact validation-selector and capability checks
- reversible preview transaction after a compatible drop

## browser evidence

`resources/artifacts/design-editor/runs/20260727-conversational-variant-placement/`

- `tools-design-editor-variant-placement-smoke.json`
- `tools-design-editor-variant-placement-smoke.png`
- `tools-design-editor-conversation-gallery-smoke.json`
- `tools-design-editor-conversation-gallery-smoke.png`
- `tools-design-editor-conversation-gallery-mobile-smoke.png`
- `tools-design-editor-shell-smoke.json`
