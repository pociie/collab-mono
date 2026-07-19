# Option E Design Token Map

## Purpose

Connect extracted components to selected design-system decisions.

## Selected Design Decisions

- Typography: `Technical Inspector`
- Color theme: `High Clarity`
- Density and spacing: `Evidence Expanded`
- Style effects: `Evidence Inset`
- Status tone: `Row Treatment`
- Badge policy: avoid decorative status badges and pills

## Global Token Roles

| Token Role | Use |
|---|---|
| `surface.canvas` | main page background |
| `surface.panel` | section panels |
| `surface.inset` | raw trace, detail wells, source references |
| `surface.selected` | selected table row, selected detail relationship |
| `border.default` | panel and table borders |
| `border.subtle` | internal row and card dividers |
| `focus.ring` | keyboard focus only |
| `status.success` | sufficient/live/healthy |
| `status.warning` | stale/partial/at-risk |
| `status.danger` | critical/blocked/high risk |
| `status.info` | source/info events |
| `text.body` | primary readable text |
| `text.muted` | secondary metadata |
| `text.code` | code/path/module identifiers |
| `text.metric` | numeric metric values |
| `control.height.sm` | compact controls in topbar, filter groups, and table actions |
| `table.row.height` | module priority table rows |
| `timeline.row.minHeight` | evidence timeline event rows |
| `divider.vertical` | system status strip and dense panel dividers |
| `chart.point.status` | correlation point status colors |
| `sparkline.semantic` | runtime metric trend lines |

## Component Token Mapping

| Component | Typography | Color/Status | Spacing | Effect |
|---|---|---|---|---|
| `WorkspaceSidebar` | label, nav item | dark/nav selected | compact | selected rail |
| `SidebarItem` | nav item | active selected state | compact nav row | selected rail |
| `TopControlBar` | label, control text | neutral + live state | compact controls | subtle border |
| `ProjectSelector` | control text | neutral | `control.height.sm` | control border |
| `EnvironmentSelector` | control text | neutral | `control.height.sm` | control border |
| `LiveStateIndicator` | label | `status.success`, `status.warning`, `status.danger` | compact | marker + text |
| `GlobalSearchInput` | control text, helper | neutral | compact input | focus ring |
| `PageHeader` | page title, helper | neutral | section gap `16px` | none |
| `PanelHeader` | section title, label | neutral/status optional | panel padding `20px` | divider |
| `RuntimeRiskSummaryCard` | metric value, helper | danger/warning/success | compact card | row/card rail when high |
| `SparklineMetricCard` | metric value, label | semantic line color | compact card | subtle chart line |
| `CoordinationBlockerCard` | metric value, helper | warning/danger | compact card | restrained rail |
| `RecentImpactCard` | metric value, helper | warning | compact card | subtle panel fill |
| `ModulePriorityTable` | table header, code/path, label | status text + row treatment | row `44px`, cell `16px` | selected/critical rail |
| `ModulePriorityRow` | body, code/path | row status | row `44px` | row treatment |
| `ModuleIdentityCell` | code/path, helper | neutral | cell padding `16px` | none |
| `RuntimeRiskCell` | label | status text | compact | no pill |
| `ContextReadinessCell` | metric + marker | success/warning/danger | compact | marker text |
| `ConfidenceCell` | metric | danger when below threshold | compact | inline threshold hint |
| `TestRatioCell` | metric + mini bar | success/warning/danger | compact | mini progress line |
| `ModuleActionCell` | action label | neutral/primary | compact control | button border |
| `RuntimeStaticCorrelationPanel` | label, helper | semantic point colors | panel `20px` | restrained chart |
| `CorrelationScatterPlot` | axis label, helper | semantic point colors | chart padding | restrained grid |
| `CorrelationTooltip` | label, helper, code/path | status text | compact tooltip | light surface + border |
| `ArchitectureSignalCard` | metric value, label | warning/danger for thresholds | compact card | subtle border |
| `SelectedModuleDetailPanel` | section title, body, code/path | selected + critical text | panel `20px` | evidence inset |
| `ModuleDetailTabs` | label | active selected | compact tab row | underline or selected fill |
| `ModuleFactList` | label/value, code/path | warning/danger for key facts | compact list | inset dividers |
| `ModuleRiskIssueItem` | body, label | marker + severity text | compact issue row | no decorative pill |
| `EvidenceEventRow` | event title, evidence body, time, source code | marker + text | event row `44-62px` | left rail for critical events |
| `TimelineFilterControls` | control text | functional active state | compact controls | control border |
| `EventSeverityMarker` | accessible label | semantic marker | marker size token | no color-only state |
| `EventSourceReference` | code/path | muted/info | compact | source link border |
| `RecommendationCard` | title, rationale body, action label | impact/effort text | panel `20px` | selected recommendation rail |
| `RecommendationImpactEffort` | label/value | danger/warning/success text | compact pair | no badge |
| `RecommendationActionButton` | action label | primary action | `control.height.sm` | focus ring |
| `SystemStatusStrip` | label, metric value | live/stale/disconnected | compact strip | divider rhythm |
| `DataSourceStatus` | label/value | live/stale/disconnected | compact | marker + text |
| `TraceStorageStatus` | label/value | warning when near full | compact | progress line |
| `ActiveAlertsSummary` | count + label | danger/warning/info | compact | icon+text, no decorative badge |

## Low-Badge Mapping

Status should be expressed through:

- inline status text;
- marker dot or rail;
- table columns;
- row treatment;
- panel hierarchy;
- detail copy.

Do not use decorative badge/chip/pill containers as primary status UI.

Functional filter controls may still use compact button-like shapes.

## Vibe-Coding Token Safety

When tuning a component:

1. Identify token roles first.
2. Avoid one-off colors in component CSS.
3. Preserve focus token separately from severity color.
4. Preserve row treatment semantics for selected/critical states.
5. Update this map if a component needs a new token role.
