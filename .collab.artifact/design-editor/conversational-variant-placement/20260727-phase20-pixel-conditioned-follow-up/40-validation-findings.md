# Phase 20 Validation Findings

| Check                                                | Result                                        |
| ---------------------------------------------------- | --------------------------------------------- |
| OpenAI adapter and prompt/composition targeted tests | 3 files / 17 tests passed                     |
| MCP full suite                                       | 33 files / 175 tests passed                   |
| MCP TypeScript build                                 | passed                                        |
| Design Editor full suite                             | 40 files / 167 tests passed                   |
| Design Editor production build                       | passed with existing >500 kB warning          |
| repository `npm run typecheck`                       | passed                                        |
| repository `npm run fitness`                         | passed; existing zero-task Turbo warning      |
| first browser regression attempt                     | timed out at pointer recipe commit completion |
| identical browser retry                              | passed                                        |
| browser smoke after pointer capture hardening        | 3 consecutive runs passed                     |

Passing browser reports:
`resources/artifacts/design-editor/runs/20260727-phase20-pixel-conditioned-follow-up-retry/tools-design-editor-variant-placement-smoke.json`

- `resources/artifacts/design-editor/runs/20260727-phase20-pointer-capture-repeat-1/tools-design-editor-variant-placement-smoke.json`
- `resources/artifacts/design-editor/runs/20260727-phase20-pointer-capture-repeat-2/tools-design-editor-variant-placement-smoke.json`
- `resources/artifacts/design-editor/runs/20260727-phase20-pointer-capture-repeat-3/tools-design-editor-variant-placement-smoke.json`

Each repeated report records `status: pass`, selected-image causality and frozen
follow-up preservation, scrolled iframe hit-testing, recipe preview/reset,
runtime-data preservation, no source mutation, and zero unexpected console
errors.
