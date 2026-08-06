# Phase 35 Validation Report

## Automated validation

- Design Preview: typecheck and 15 files / 47 tests passed.
- Design Editor focused placement/source/gallery: 6 files / 42 tests passed.
- Design Editor full suite outside the loopback-restricted sandbox: 64 files /
  246 tests passed.
- Design Editor typecheck and production build passed. The build retained only
  the existing chunk-size warning.
- `node --check` for the placement smoke and `git diff --check` passed.

## Browser evidence

Placement-only smoke passed against temporary current-worktree overlays:

- Design Editor `:5281`;
- Agent Runtime Observer `:5277`.

Report:

`resources/artifacts/design-editor/runs/20260805-phase35-placement-provenance-final7/tools-design-editor-variant-placement-smoke.json`

The report records `stylePlacementProvenanceVisible=true`,
`proposalPlacementDidNotMutateRuntime=true`,
`proposalPlacementCandidateVisible=true`,
`proposalPlacementHistoryVisible=true`, reversible style/recipe apply, source
mutation absence, source approval action absence, keyboard and pointer
cancellation coverage, reduced-motion behavior, and the complete theme/font
matrix.

The run used `--placement-only`. The unrelated
`baselineRestoreKeptComparisonTrayOpen=false` diagnostic is therefore not a
Phase 35 gate; exact baseline capture/restore was separately closed by the
passing Phase 34 evidence.

Both temporary services were stopped. Existing `:5176`, `:5280`, `:3101`,
`:3103`, and `:5273` remained reachable.
