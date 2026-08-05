# Phase 14 Exact Structural Approval Validation

## result

`passed_with_operational_and_prompting_evidence_deferred`

## matrix

| Capability                  | Evidence                                         | Result | Residual risk                                            |
| --------------------------- | ------------------------------------------------ | ------ | -------------------------------------------------------- |
| candidate/plan integrity    | shared validator and negative tests              | passed | new operation kinds require schema and validator changes |
| persisted plan integrity    | work-packet export tamper test                   | passed | only registered runtime-correlation is mapped            |
| merge approval metadata     | schema, authoritative validator, preflight tests | passed | approval issuance remains external                       |
| exact packet partition      | merge-integrity negative tests                   | passed | none for current contract                                |
| final provenance chain      | merge and writer negative tests                  | passed | no production apply executed                             |
| registered source transform | approved dry-run report                          | passed | source file was intentionally not changed                |
| placement/source separation | browser smoke                                    | passed | MCP provider result is a fixture                         |
| package regressions         | full package checks                              | passed | Design Editor bundle-size warning remains                |
| repository architecture     | root typecheck, fitness, diff check              | passed | no fitness tasks are registered in Turbo                 |

## counts

- collab-agent-mcp: 27 files / 140 tests
- Design Editor: 37 files / 152 tests
- Agent Runtime Observer: 21 files / 84 tests

## artifact validation

- candidate and plan custom validation: pass
- candidate and plan Draft 2020-12 schema validation: pass
- source work, proposal, merge approval, source-apply work, report, and approval
  Draft 2020-12 schema validation: pass
- exact work/proposal/approval chain validation: pass
- registered source writer dry-run: pass
- `destructiveWriteRequested: false`

## browser report

- `resources/artifacts/design-editor/runs/20260727-phase14-exact-structural-approval/tools-design-editor-variant-placement-smoke.json`
- registered source candidate remained approval-gated
- source mapping was recorded
- source mutation tool and source approval action were absent
- unexpected console error count was zero

## repository

- collab-agent-mcp build/test: pass
- Design Editor typecheck/test/build: pass
- Agent Runtime Observer typecheck/test/build: pass
- placement browser smoke: pass
- `npm run typecheck`: pass
- `npm run fitness`: pass
- `git diff --check`: pass

## not executed

- no production source apply
- no paid image-provider or vision-critic request
- no production credential, quota, cost, or cancel smoke
- no manual screen-reader traversal
- no fully adaptive direction-family planner evidence
