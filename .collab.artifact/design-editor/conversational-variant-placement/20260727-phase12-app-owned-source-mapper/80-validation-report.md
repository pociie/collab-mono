# Phase 12 App-Owned Source Mapper Validation

## result

`passed_with_residual_risk`

## matrix

| Capability | Evidence | Result | Residual risk |
| --- | --- | --- | --- |
| exact app-owned mapping | mapper unit tests | passed | only runtime-correlation is registered |
| stale identity rejection | mapper negative tests | passed | future registries need their own mapper |
| closed prop validation | mapper negative test | passed | schema evolution requires revision bump |
| operation integrity | candidate hash recomputation test | passed | writer not implemented |
| durable projection | source candidate/plan tests | passed | structural operation remains blocked |
| source-owned baseline | preview-store tests | passed | source default currently remains scatter |
| safe browser tool | router tests | passed | mapping is read-only |
| placement integration | browser smoke | passed | fixture MCP transport |
| source boundary | browser smoke | passed | no structural writer or approval action |
| architecture | repository typecheck and fitness | passed | none |

## counts

- collab-agent-mcp: 26 files / 130 tests
- Design Editor: 36 files / 147 tests
- Agent Runtime Observer: 19 files / 69 tests

## browser report

- `resources/artifacts/design-editor/runs/20260727-phase12-app-owned-source-mapper/tools-design-editor-variant-placement-smoke.json`

## browser assertions

- `sourceMappingRecorded: true`
- `recipeSourceCandidateVisible: true`
- `sourceMutationToolAbsent: true`
- `sourceApprovalActionAbsent: true`
- `unexpectedConsoleErrorCount: 0`

## repository

- collab-agent-mcp build/test: pass
- Design Editor typecheck/test/build: pass
- Agent Runtime Observer typecheck/test/build: pass
- placement browser smoke: pass
- `npm run typecheck`: pass
- `npm run fitness`: pass
- `git diff --check`: pass
