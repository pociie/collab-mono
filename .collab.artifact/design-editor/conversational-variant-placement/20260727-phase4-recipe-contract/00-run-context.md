# Phase 4 Component Recipe Contract Run Context

## selected_slice

Freeze and implement the report-only foundation for Phase 4 before any graph
recipe can mutate preview state.

## review_agents

- `/root/placement_protocol`: generic design-preview contract
- `/root/observer_drop_zones`: observer registry and canonical data binding
- `/root/editor_placement_model`: Design Editor, MCP, gallery, image conversion,
  and source approval boundary

All initial reviews were read-only. Implementation is split into disjoint
design-preview, observer, and MCP-local scopes.

## hard_invariants

- existing `AiDesignVariant` and `ai-design-variants/v1` remain style-only
- graph definitions and runtime data stay observer-owned
- provider output can select only supplied recipe IDs and typed props
- image references never become executable without an explicit conversion
  command and a new validated artifact
- report-only success has `mutationApplied: false`
- every candidate and recipe binds ID, revision, hash, target capability, and
  data binding
- no raw HTML, JSX, JavaScript, selector, renderer key, or runtime data is
  provider-authored
- source apply remains false
