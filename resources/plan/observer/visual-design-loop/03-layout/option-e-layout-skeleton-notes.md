# Option E Layout Skeleton Notes

## Purpose

Build a desktop-first HTML skeleton that reflects the Option E application structure.

This is not yet a finished UI. It is a layout recomposition artifact that checks whether the extracted registry can be placed back into the target screen.

## Layout Regions

| Region | Component | Purpose |
|---|---|---|
| R0 | `AppShell` | Holds sidebar, top bar, and main canvas. |
| R1 | `TopControlBar` | Project/environment/live/search/current state controls. |
| R2 | `PageHeader` | Board title, subtitle, update metadata, refresh action. |
| R3 | `RuntimeRiskOverview` | First trust/risk decision row. |
| R4 | `ModulePriorityPanel` | Primary work surface. |
| R5 | `RuntimeStaticCorrelationPanel` | Runtime/static risk relationship. |
| R6 | `ArchitectureSignalsPanel` | Static architecture explanation. |
| R7 | `SelectedModuleDetailPanel` | Selected module evidence. |
| R8 | `EvidenceTimelinePanel` | Runtime/static event sequence. |
| R9 | `RefactorRecommendationsPanel` | Actionable recommendation queue. |
| R10 | `SystemStatusStrip` | Telemetry pipeline health. |

## Desktop Proportions

- Sidebar: fixed operational navigation, approximately `220px`.
- Top control bar: fixed height, full width except sidebar.
- Runtime overview: one horizontal card row.
- Intelligence grid:
  - module priority table takes the largest area;
  - correlation panel and architecture signals sit to the right.
- Investigation grid:
  - selected detail, evidence timeline, and recommendations are three related panels.
- System status strip:
  - bottom row with compact operational telemetry.

## Validation Criteria

- The first visible content after the top bar is runtime risk overview.
- The module priority table is visually dominant.
- Correlation and architecture signals explain priority without overtaking the table.
- Selected module detail and evidence timeline are visually linked.
- Recommendation queue is action-oriented but not louder than the table.
- System status is visible but secondary.
- No decorative status badges are introduced.
- Long module paths remain readable.
- No horizontal overflow at desktop viewport.

## Next Step

After this skeleton is accepted:

1. Replace each region with registry-backed component samples.
2. Add state variants from the design-system decisions.
3. Add tablet and mobile recomposition artifacts.
4. Validate in browser screenshots.

## Responsive Artifacts

- `option-e-responsive-layout-contract.md`
- `option-e-responsive-layout-workbench.html`

Responsive review keeps the desktop skeleton intact and defines how Option E recomposes for tablet and mobile. Mobile uses priority module cards rather than shrinking every table column.
