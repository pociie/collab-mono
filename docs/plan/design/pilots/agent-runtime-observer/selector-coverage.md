# Selector Coverage

Selector coverage determines whether the design editor and visual parity loop can identify a rendered component or subpart.

## Component Selectors

| Component | Selector | Source Evidence |
|---|---|---|
| `module-priority-table` | `[data-component='module-priority-table']` | `tools/agent-runtime-observer/src/components/module-priority/ModulePriorityTable.tsx` |
| `runtime-risk-overview` | `[data-component='runtime-risk-overview']` | `tools/agent-runtime-observer/src/components/runtime/RuntimeRiskOverview.tsx` |
| `runtime-static-correlation` | `[data-component='runtime-static-correlation']` | `tools/agent-runtime-observer/src/components/analysis/RuntimeStaticCorrelation.tsx` |
| `selected-module-detail` | `[data-component='selected-module-detail']` | `tools/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx` |
| `evidence-timeline` | `[data-component='evidence-timeline']` | `tools/agent-runtime-observer/src/components/investigation/EvidenceTimeline.tsx` |
| `system-status-strip` | `[data-component='system-status-strip']` | `tools/agent-runtime-observer/src/components/status/SystemStatusStrip.tsx` |
| `harness-monitor` | `[data-component='harness-monitor']` | `tools/agent-runtime-observer/src/components/harness/HarnessMonitor.tsx` |

## Required Selector Rules

- Preserve existing `data-component` attributes.
- Add `data-slot` attributes only when a real information slot needs editor or masking support.
- Do not change selector ids during visual remediation without updating the registry and pilot maps.
- If a visible subpart cannot be selected, classify it as `selector-gap`.

## Next Coverage Checks

1. Confirm all pilot components exist in `optionEComponentRegistry.ts`.
2. Confirm each pilot component has subparts in `optionEAnatomySchema.ts`.
3. Confirm dynamic text and metric slots are represented in `optionEValueMasking.ts`.
4. Add missing `data-slot` coverage for tab panels, table cells, chart tooltip fields, and timeline summaries.

