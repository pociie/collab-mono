# Option E Component Subagent Remediation Plan

## Purpose

Use this plan to move `apps/web/agent-runtime-observer/` from a layout-close implementation toward the component design system shown in `resources/plan/observer/visual-design-loop/01-style-directions/option-e.png`.

The current render is close enough in broad regions to compare, but still differs in:

- component-level design system rules;
- typography weight, size, casing, and mixed Korean/English rhythm;
- which information categories are shown inside each component;
- where each information slot appears within a component;
- density and overflow behavior inside fixed-height panels;
- local-analysis state versus target production/live state semantics.

This plan is intended for iterative work with bounded subagents. Each subagent owns one component packet, reads the tool-generated crop/scorecard/remediation evidence, produces a patch or audit result, and the main agent integrates and validates.

The plan must treat `option-e.png` as a component design-system reference, not as a mock-data fixture. Exact metric values, module counts, timestamps, and scatter positions may differ when the app is rendering real local workspace metrics. The remediation target is the component contract: information categories, slot hierarchy, visual density, typography roles, surface treatment, and local/live state semantics.

## Inputs

| Input | Path / State |
|---|---|
| target image | `resources/plan/observer/visual-design-loop/01-style-directions/option-e.png` |
| current user screenshot | `/Users/judangs/Documents/screen/스크린샷 2026-07-08 오후 3.39.11.png` |
| app source | `apps/web/agent-runtime-observer/` |
| component audit | `resources/plan/observer/visual-design-loop/02-design-system/component-foundation/option-e-component-information-audit.md` |
| information/typography contract | `resources/plan/observer/visual-design-loop/02-design-system/component-foundation/option-e-information-and-typography-contract.md` |
| validation script | `resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs` |
| component registry | `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-comparison-registry.json` |
| generated scorecard | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-scorecard.json` and `.md` |
| generated anatomy | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-anatomy.json` |
| generated subpart matrix | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-subpart-matrix.json` and `.md` |
| generated dispatch queue | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-dispatch-queue.json` and `.md` |
| generated packets | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-remediation-packets/*.json` and `.md` |
| latest read-only review | `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-read-only-subagent-review.md` |
| completion audit | `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-remediation-completion-audit.md` |
| generated crops | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/{current,target,target-masked}/*.png` |
| final visual parity audit | `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-final-visual-parity-audit.md` |

## Capture Contract

Before any comparison, the main agent must capture or confirm:

| Field | Required Current-State Value |
|---|---|
| URL | `http://127.0.0.1:5177/` or validation script assigned port |
| viewport | desktop comparison `1536 x 1024`; secondary `1440 x 900`; responsive tablet/mobile |
| workspace path | `/Users/judangs/project/personal/front/collab-mono` |
| data state | local workspace analysis unless live socket task explicitly requires live state |
| pre-capture action | open settings, set workspace path, run `Analyze Workspace`, close settings, blur focus, scroll top |
| selected entity | selected module row and selected chart point visible |
| target state note | target is production-like live state; value mismatches may be accepted when current values are live/local metrics |

The canonical workspace render for this plan is:

```text
workspace path: /Users/judangs/project/personal/front/collab-mono
mode: Local Analysis
app: apps/web/agent-runtime-observer
validation command: npm run --silent observer:visual-audit
```

The component comparison artifacts must be generated immediately after the local workspace analysis capture, before any fixture import, production static report import, live socket session, reconnect check, or responsive/mobile session mutates the page state. If a current crop shows `Standby`, `Idle`, imported snapshot data, or fixture modules while the canonical render expects `Local Analysis`, classify the mismatch as `capture-state` and fix the validation script before assigning a component lane.

The local workspace render must not depend on chat socket success. Socket connection, reconnect, and live-stream semantics are validated separately from local analysis readiness.

Do not route a mismatch until it is classified as one of:

- design-token drift;
- component-anatomy drift;
- information-slot drift;
- layout/geometry drift;
- capture-state drift;
- accepted local-mode deviation.

## Comparison Source Of Truth

Use the generated comparison artifacts as the source of truth for subagent assignment and follow-up requests.

| Step | Artifact / Command | Purpose |
|---|---|---|
| 1 | `option-e-component-comparison-registry.json` | declares component ids, selectors, target crop boxes, dynamic value slots, and packet routes |
| 2 | `npm run --silent observer:visual-audit` | renders the app with the canonical local workspace state and regenerates visual comparison artifacts |
| 3 | `component-scorecard.json` / `.md` | ranks component drift with structural and masked visual similarity scores |
| 4 | `component-subpart-matrix.json` / `.md` | flattens every registered subpart selector, primary style contract, relative rect, visibility state, and sample text so subagents can review component internals without opening every packet first |
| 5 | `component-dispatch-queue.json` / `.md` | classifies each component as `serial-first`, `parallel-safe`, `read-only-review`, or `monitor` and lists candidate subparts for the next loop |
| 6 | `component-remediation-packets/*.json` / `.md` | gives each subagent a bounded component task, owner route, write scope, failing dimensions, and validation commands |
| 7 | `current/*.png`, `target/*.png`, `target-masked/*.png` | provides component-level visual evidence for before/target comparison |
| 8 | `component-anatomy.json` | provides measured component geometry and slot metadata for tool review |

Subagents should never infer their work queue from the full-page screenshot alone. The full-page screenshot is useful for human review, but packet assignment must come from the registry, scorecard, packet manifest, and component crops.

### Component-Contract-First Comparison Rule

`option-e.png` contains mock/static values while the application renders real local workspace monitoring values. The comparison loop must therefore evaluate the component contract before visual value equality.

The tool and subagents should compare:

- component existence and region placement;
- required information categories and `data-slot` presence;
- typography role, hierarchy, casing, and mixed Korean/English rhythm;
- surface, border, chip, badge, and tone grammar;
- internal slot order and density;
- clipping, overlap, scroll exposure, and first-viewport readability.

The tool and subagents should not compare as parity failures:

- exact metric numbers;
- exact module names or counts;
- exact timestamps;
- exact production/live socket values when the current state is Local Analysis;
- exact chart point coordinates derived from mock data.

When a component has live/local values in the same visual area where the target has mock values, the registry must represent that area through `dynamicSlots` and/or `targetValueMasks`. Registry changes are serial integration work, not parallel component-lane work, because a masking change can alter score interpretation across the next subagent batch.

Current registry example:

- `evidence-timeline` treats `event-title`, `event-summary`, and `event-time` as dynamic value slots. This allows the timeline crop to judge row anatomy, rhythm, source taxonomy, and surface treatment while ignoring local event text that naturally differs from the target mock data.

### Normal Remediation And Polish Mode

The current tooling can mark all components as low priority when structural contracts pass and masked visual similarity is above the normal remediation threshold. That is useful for regression safety, but it is not strict enough for Option E design-system convergence.

Use two modes:

| Mode | Trigger | Purpose |
|---|---|---|
| normal remediation | structural score below `100`, missing slot, clipping, overflow, or masked visual similarity below `90` | fix blocking component contract drift |
| polish mode | masked visual similarity below `95`, or visible target/current drift in typography, density, slot placement, surface treatment, or state grammar | continue visual-system convergence even when all packets are technically low priority |

In polish mode, sort components by lowest `scoreDimensions.maskedVisualSimilarity.score` and assign the lowest-scoring components first. Do not change live/local metric values only to raise visual similarity.

### Tool Quality Metrics For The Next Loop

The next loop should add tool-facing quality metrics before assigning more UI polish work. These metrics make it possible to tell whether a low or improved score came from real component design movement, a crop/mask correction, a stale artifact, or an accepted local-data difference.

| Metric | Why It Matters | Source | Flag Rule | Next Action |
|---|---|---|---|---|
| `artifactFreshness` | prevents subagents from working from old crops after an interrupted audit or source edit | scorecard `generatedAt`, registry hash, source hash, command exit status | generated artifacts predate source/registry changes, or audit did not finish cleanly | rerun `npm run --silent observer:visual-audit` before routing |
| `captureFingerprint` | proves the current crop is the canonical `/Users/judangs/project/personal/front/collab-mono` Local Analysis state | command bar slots, workspace path, mode label, selected module, scroll/focus state | crop shows `Standby`, `Idle`, fixture data, open drawer, wrong workspace, or wrong selected row | fix capture setup before component work |
| `cropBoundaryConfidence` | separates target/current crop mistakes from true UI differences | registry `targetCrop`, current component rect, panel edge detection, crop dimensions | target crop includes a neighbor panel, clips an action edge, or current/target aspect differs unexpectedly | serial registry review, then rerun audit |
| `maskCoverageRatio` | prevents a high score from hiding too much of the component design | target crop area and `targetValueMasks` area | coverage above `50%`, or below expected when dynamic values dominate | review masking before treating score as design truth |
| `dynamicSlotCoverage` | ensures real local values are ignored only where they are declared as dynamic | `dynamicSlots`, required slots, DOM slot counts, target masks | a dynamic DOM slot has no corresponding mask, or a mask covers text with no declared slot | serial registry/masking update |
| `scoreDeltaLedger` | explains whether a batch improved, regressed, or only changed measurement rules | previous and current scorecards plus change reason | score changes without a linked UI, registry, or capture-state change | classify the delta before assigning subagents |
| `regressionBudget` | keeps small polish experiments from slowly degrading other components | previous and current masked diff by component | structural score drops, or masked pixel diff worsens by more than `0.25%` without an accepted reason | revert or re-request the responsible lane |
| `parallelWriteRisk` | keeps parallel subagents from editing the same selectors/tokens | packet write scopes, changed files, CSS selector map | two lanes need the same CSS section, registry, validation script, or contract file | serialize those lanes under the main agent |

Add these higher-resolution advisory metrics before the next polish dispatch. They help the custom tool explain visible differences that are obvious to a reviewer but too coarse for masked pixel similarity alone.

| Metric | Why It Matters | Source | Flag Rule | Next Action |
|---|---|---|---|---|
| `slotGeometryDelta` | checks whether the same information slot appears in the target-like position, even when values differ | DOM `data-slot` rects, target crop slot map, current crop slot map | a required slot moves to a different region, expands past its target band, or changes order | assign the owning component lane with a slot-placement task |
| `densityProfile` | captures row/card/control rhythm beyond total crop similarity | measured row heights, card heights, visible row count, padding, gap | visible rows/cards differ from target by more than the accepted component tolerance | assign component density work or a shared spacing token review |
| `typographyRoleDelta` | separates text hierarchy drift from data-value drift | computed font size, weight, line height, text transform, casing | labels, helpers, values, or badges use a heavier/larger role than the target role | run design-token lane if repeated, otherwise component-local type tuning |
| `surfaceTokenDelta` | makes border/background/severity-tone drift measurable | computed background, border color, radius, shadow, severity class | repeated cards or alerts read more saturated, heavier, or rounder than target | prefer serial token tuning before parallel component work |
| `overflowExposure` | catches clipped lower panels even when structural slots exist | bounding boxes, scroll height, crop edge visibility | facts, actions, chips, or rows are cut off inside the component crop | assign density/geometry work before further color or copy polish |
| `viewportExposure` | verifies first-viewport availability of the target work surfaces | full-page screenshot, component rects, viewport dimensions | a primary target component is pushed below the first viewport or clipped by sticky chrome | adjust layout grid or component height before micro-polish |
| `interactionStateCoverage` | ensures selected/active/focus states are captured intentionally | captured state metadata, active row, selected module, focused element | screenshot includes unintended focus/open state, or lacks the target selected state | fix capture setup, then rerun audit |
| `acceptedDataDeltaRatio` | prevents dynamic-value masking from hiding the design being judged | dynamic slot area, mask area, component crop area | accepted data/mask area dominates the component or hides controls/chrome | split masks into value-level slots or add manual crop review |
| `visualRegionDelta` | identifies where current and target crops differ most when DOM/slot checks pass | normalized current/target crop pixels, changed bounds, vertical diff bands | a component has a high masked pixel diff but no structural or data-slot failure | route the owning lane with hotspot bands and avoid broad CSS experiments |

Current snapshot from the latest scorecard and registry:

| Component | Mask Coverage | Dynamic Slots | Current Risk |
|---|---:|---:|---|
| Sidebar Navigation | `0%` | `0` | no dynamic masking; remaining score movement is likely true sidebar density/icon/brand drift |
| Global Command Bar | `46.0%` | `5` | high mask coverage; inspect control sizing/icon rhythm manually after score review |
| Runtime Risk Overview | `41.4%` | `2` | acceptable for value-heavy cards, but card anatomy should remain visible |
| Module Priority Table | `21.7%` | `15` | cell-level masking is now granular enough for table density/header/row review |
| Runtime + Static Correlation | `17.7%` | `0` | chart score may still be affected by mock/local point placement; inspect chart anatomy before changing data |
| Architecture Signals | `15.8%` | `2` | right-rail crop and masks are stable; remaining drift is likely row density/surface tone |
| Selected Module Detail | `32.4%` | `7` | value-level masks are narrower; latest score improved, but score delta still records a measurement-rule change |
| Evidence Timeline | `47.3%` | `4` | high but below review threshold; row anatomy and filter/header treatment need geometry review |
| Refactor Recommendations | `19.2%` | `3` | dynamic title/rationale masks are narrow enough to judge action-card anatomy |
| System Status Strip | `47.9%` | `2` | high mask coverage; status slot grammar should be checked separately from values |

These metrics should be emitted into scorecard JSON first as advisory fields. After two stable loops, promote the fields that consistently predict real drift into blocking checks.

### Detail Contract Expansion For Layout, Chart, And Bar Drift

The next loop must not treat `Runtime + Static Correlation`, `Runtime Risk Overview`, or `System Status Strip` as single opaque crops. The visible drift called out by review comes from subcomponent anatomy: panel ratio, chart plot structure, sparkline placement, progress bar treatment, and alert chip grouping.

The registry and validation script now support `detailSelectors` and `visualContracts` so the tool can report these differences as structured advisory fields before they become blocking score checks.

| Contract Field | Emitted In | Purpose | First Components |
|---|---|---|---|
| `layoutRatioContract` | `component-scorecard.json > scoreDimensions` and `component-anatomy.json > advisoryMetrics` | compares current aspect ratio and viewport share against the target crop contract | all registered visual regions |
| `componentIdentityCoverage` | `component-scorecard.json > scoreDimensions` | verifies that required registered subparts are visible through stable `data-component` / `data-slot` markers; optional responsive selectors do not reduce coverage | all tool-managed regions |
| `registeredVisualContracts` | `component-scorecard.json > scoreDimensions` and `component-scorecard.md > Visual Contracts` | exposes every registered visual contract type, including `navigationStyle`, `commandStyle`, `tableStyle`, `signalStyle`, `detailStyle`, `timelineStyle`, and `recommendationStyle`, so the next loop can route by component grammar instead of generic crop names | all tool-managed regions |
| `chartStyleContract` | `component-scorecard.json > scoreDimensions` | records the expected grid, axis, point, tooltip, and insight-card anatomy for chart-specific remediation | runtime/static correlation |
| `barStyleContract` | `component-scorecard.json > scoreDimensions` | records the expected sparkline/progress-bar anatomy without comparing exact live values | runtime overview, status strip |

Current detail selector coverage is:

| Component | Required Detail Selectors |
|---|---|
| `shell-sidebar` | `brand`, `brand-mark`, `brand-copy`, `nav`, `nav-groups`, `nav-group-labels`, `nav-links`, `active-nav-link`, `nav-icons`, `nav-children`, `nav-child-links`, `settings-note`, `settings-icon`, `settings-copy` |
| `shell-command-bar` | `project-control`, `environment-control`, `live-state`, `refresh-control`, `refresh-toggle`, `search`, `action-cluster`, `help-action`, `notification-action`, `user-avatar`, `advanced-drawer` |
| `runtime-risk-overview` | `card-grid`, `metric-cards`, `card-copy`, `card-support`, optional `sparklines`, optional `sparkline-paths` |
| `module-priority-table` | `filter-row`, `filter-buttons`, `table-viewport`, `table-grid`, `table-head`, `table-body`, `table-rows`, `selected-row`, `identity-cells`, optional responsive card selectors |
| `runtime-static-correlation` | `chart-viewport`, `chart-grid-layer`, `chart-axis-layer`, `chart-point-layer`, `chart-points`, `selected-point`, optional `selected-label`, `chart-tooltip`, `insight-grid`, `insight-cards` |
| `architecture-signals` | `signal-rows`, `signal-labels`, `signal-values`, `signal-helpers` |
| `selected-module-detail` | `identity-block`, `overflow-action`, `tabs`, `fact-grid`, `facts`, `issue-list`, `issue-rows` |
| `evidence-timeline` | `timeline-header`, `toolbar`, `filter-button`, `filter-toggles`, `evidence-list`, `evidence-rows`, `row-markers`, `row-main`, `row-title-line` |
| `refactor-recommendations` | `panel-header`, `recommendation-list`, `recommendation-cards`, `card-head`, `card-icon`, `title-block`, `card-body`, `impact-effort-meta` |
| `system-status-strip` | `status-items`, `status-body`, `trace-progress`, `progress-track`, `progress-fill`, `alert-copy`, `alert-chip-group`, `alert-chips` |

Subagents working on these components must preserve the registered selectors. If a selector is missing, classify the packet as `component-identity drift` before attempting color, spacing, or copy polish. If selectors are present but `layoutRatioContract.aspectDelta` is high, route the packet to the layout lane before chart/bar micro-polish.

### Component Subpart Review Matrix

The comparison tool now writes a generated subpart matrix next to the scorecard:

```text
resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-subpart-matrix.json
resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-subpart-matrix.md
```

Use this matrix as the first read-only routing surface after the scorecard. The scorecard answers which component is drifting; the matrix answers which registered subpart within that component should be inspected or assigned. This matters when the full component technically passes but a reviewer can still see target/current drift in layout ratio, bar-graph treatment, chart grammar, row density, or information placement.

Matrix-driven routing order:

1. Read the component summary row and confirm `Visual Contracts`, `Identity`, `Layout Delta`, `Pixel Diff`, and `Top Diff Bands`.
2. Read the matching `Registered Subparts` rows and find the subpart whose selector, relative rect, or sample text corresponds to the visible drift.
3. If any subpart has `Status = review`, route a selector/identity fix before visual polish.
4. If all subparts pass, route only the narrow visual grammar implied by the primary contract:
   - `navigationStyle`: brand, nav group, active link, child link, settings note.
   - `commandStyle`: project/environment controls, live state, search, action cluster, advanced drawer.
   - `barStyle`: metric card support/sparkline, progress track/fill, alert chips.
   - `tableStyle`: filter row, table head/body, selected row, identity cells.
   - `chartStyle`: grid, axis labels, points, selected label, tooltip, insight cards.
   - `signalStyle`: row surface, label/value/helper rhythm.
   - `detailStyle`: identity, tabs, facts, issue rows.
   - `timelineStyle`: header, toolbar, row marker, row main, title line.
   - `recommendationStyle`: card head, icon, title block, body, impact/effort meta.
5. Include the exact matrix row in the subagent dispatch packet. Do not ask a subagent to patch a component if the matrix shows only accepted data-value differences.

Latest generated matrix baseline:

| Field | Value |
|---|---|
| matrix generated at | `2026-07-08T14:48:38.561Z` |
| component rows | `10` |
| registered subparts | `88` |
| review subparts | `0` |

Because `review subparts = 0`, the next loop should not spend parallel worker time repairing selectors. It should use the matrix for targeted read-only comparison or for narrow polish work on the exact subpart named by the visible mismatch.

### Component Dispatch Queue

The comparison tool also writes a generated dispatch queue:

```text
resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-dispatch-queue.json
resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-dispatch-queue.md
```

Use this queue after the scorecard and subpart matrix. It combines scorecard rows, preflight rows, remediation packet metadata, top diff bands, and matrix candidate subparts into one routing decision per component.

Dispatch classifications:

| Classification | Meaning | Action |
|---|---|---|
| `serial-first` | measurement, selector, capture, registry, mask, or preflight issue must be repaired before UI changes | main agent fixes serial tool/contract work, then reruns audit |
| `parallel-safe` | component is below active threshold or has normal-remediation priority with component-local write scope | assign lane subagent if no shared CSS/token conflict exists |
| `read-only-review` | component is above threshold but still has useful hotspot bands and candidate subparts | inspect listed subparts and crops before deciding whether to request a narrow polish patch |
| `monitor` | component is above threshold with no selector/preflight blocker and no high hotspot pressure | do not patch unless a stricter threshold or new screenshot exposes concrete drift |

Latest generated dispatch queue baseline:

| Field | Value |
|---|---|
| queue generated at | `2026-07-08T14:48:38.576Z` |
| total components | `10` |
| serial-first | `0` |
| parallel-safe | `0` |
| read-only-review | `8` |
| monitor | `2` |

Current interpretation: the tool does not recommend an immediate write batch under the active threshold. The next useful parallel work is read-only review across disjoint lanes, using the candidate subpart rows from `component-dispatch-queue.md`. Only convert a read-only item into a write request when the crop evidence shows a concrete design-system drift that is not accepted live/local data.

### Latest Detail-Contract Reading

The latest audit confirms that the new detail selectors are visible and that the tool can now separate broad crop similarity from the more specific layout and style-contract concerns that are visible in human review. The markdown scorecard now includes a `Visual Contracts` column so subagents can immediately see whether a lane is governed by `navigationStyle`, `commandStyle`, `tableStyle`, `chartStyle`, `signalStyle`, `detailStyle`, `timelineStyle`, `recommendationStyle`, or `barStyle`.

| Component | Identity Coverage | Detail Contract | Latest Signal | Routing Decision |
|---|---:|---|---|---|
| `shell-sidebar` | `100%` | navigation/brand/settings contract | `layoutRatioContract.delta = 0`; brand lockup, nav groups, active nav links, icons, children, and settings note are visible. A small icon-weight experiment regressed pixel diff (`4.61%` to `4.64%`) and was reverted | shell lane is now tool-managed; future sidebar work should target one subpart at a time and keep regression budget strict |
| `shell-command-bar` | `100%` | command-control contract | `layoutRatioContract.delta = 0`; project/environment controls, live state, refresh control, search, action cluster, notification, avatar, and advanced drawer summary are visible | command lane is stable; future work should target control rhythm/search dominance only if crop review confirms drift |
| `runtime-risk-overview` | `100%` | `barStyleContract` | `layoutRatioContract.delta = 0.002`; sparkline placement now uses the target-like lower support slot and masked diff improved to `2.42%` | runtime lane is stable; future runtime work should be read-only crop review unless stricter card typography/detail polish is requested |
| `module-priority-table` | `100%` | table/filter/row contract | `layoutRatioContract.delta = 0.030`; filter row, table viewport/grid/head/body/rows, selected row, and identity cells are visible. Optional responsive card selectors are excluded from desktop coverage scoring | module lane is stable for broad contract; future work should target table density/header typography only after crop review |
| `runtime-static-correlation` | `100%` | `chartStyleContract` | `layoutRatioContract.delta = 0.020`; chart structure is measurable, with grid/axis/point/tooltip/insight details visible. Latest polish adjusted risk-label tone, point radius, and grid line grammar toward Option E; masked diff changed only within regression budget | keep in analysis lane; future requests should target chart plot grammar rather than changing live point values |
| `architecture-signals` | `100%` | signal row surface/value hierarchy | `layoutRatioContract.delta = 0`; signal rows, labels, values, and helpers are now visible to the comparison tool. Value-column hierarchy was normalized toward target and masked diff is `3.77%` | analysis lane is stable; future work should be read-only crop review unless right-rail row density visibly drifts |
| `selected-module-detail` | `100%` | detail identity/action/fact/issue contract | `layoutRatioContract.delta = 0`; identity, overflow action, tabs, fact grid, fact rows, issue list, and issue rows are visible. Dynamic module identity and issue copy remain masked | investigation lane can now route specific drift to identity, overflow action, tab, fact, or issue subparts instead of treating the panel as one crop |
| `evidence-timeline` | `100%` | timeline toolbar/row contract | `layoutRatioContract.delta = 0.020`; header, toolbar controls, list, row marker, row main, and title-line structure are visible. Event values remain masked | future evidence work should target toolbar rhythm or row density only when crop review shows visible drift |
| `refactor-recommendations` | `100%` | recommendation-card contract | `layoutRatioContract.delta = 0`; panel header, list, three card shells, card heads, icons, title blocks, bodies, and meta groups are visible. Dynamic title/rationale/evidence count remain masked | recommendation lane is stable for structure; future work can target card density/action rhythm if visual review requires it |
| `system-status-strip` | `100%` | `barStyleContract` | `layoutRatioContract.delta = 0.002`; target crop width was corrected to the full work-surface span, then progress/alert-chip polish improved masked diff to `1.92%` | layout/crop-boundary is no longer the first blocker; future status work can focus on value typography and item rhythm only if crop review confirms drift |

Interpret the `system-status-strip` result carefully. The masked similarity is now `98%`, masked pixel diff is `1.92%`, and the viewport-share layout delta is stable (`0.002`) after correcting the target crop from `1192px` to `1292px` and polishing progress/alert-chip treatment. The older high `aspectDelta` was a measurement artifact caused by applying raw aspect-ratio difference to a very wide, shallow strip; keep `aspectDelta` visible for diagnostics, but use `layoutRatioContract.delta` / `viewportShareDelta.max` for routing decisions.

For the next pass, apply this routing order:

1. If `componentIdentityCoverage` is below `100%`, fix missing `data-component` / `data-slot` selectors first.
2. If `layoutRatioContract.delta` is above `0.05`, classify the task as `density-geometry` or `cropBoundaryConfidence` before assigning chart/bar styling. For very wide components, inspect `aspectDelta` only as supporting evidence.
3. If identity and layout are stable, assign chart/bar polish by `visualContracts`:
   - `runtime-static-correlation`: grid density, axis label placement, point radius/stroke, selected tooltip, insight-card height.
   - `runtime-risk-overview`: seven-card rhythm, card copy/support split, sparkline stroke/position.
   - `system-status-strip`: progress track/fill style, alert chip rhythm, status label/value/helper order.

### Parallel Execution Pattern For Detail Contracts

Use this pattern when the next loop includes both visual design changes and tool improvements:

1. Main agent owns shared files: registry, validation script, generated scorecard, generated packets, and plan updates.
2. Runtime worker may edit only `src/components/runtime/RuntimeRiskOverview.tsx` plus runtime-local CSS selectors when assigned.
3. Analysis worker may edit only `src/components/analysis/RuntimeStaticCorrelation.tsx` plus analysis-local CSS selectors when assigned.
4. Status worker may edit only `src/components/status/SystemStatusStrip.tsx` plus status-local CSS selectors when assigned.
5. Shared CSS variables, grid tracks, score thresholds, and registry masks are serial integration work.
6. After each batch, run typecheck first, then visual audit. Do not dispatch a second component batch from stale crops.

This lets component identity and local presentation changes run in parallel while the main agent prevents shared selector or scoring-rule conflicts.

### Latest Verified Snapshot

Use this section as the current routing baseline. If a later audit changes any value here, update this table before assigning subagents.

| Field | Value |
|---|---|
| audit command | `npm run --silent observer:visual-audit` |
| scorecard generated at | `2026-07-08T14:48:38.557Z` |
| subpart matrix generated at | `2026-07-08T14:48:38.561Z` |
| dispatch queue generated at | `2026-07-08T14:48:38.576Z` |
| preflight status | `pass` |
| artifact freshness | `pass` |
| capture fingerprint | `pass` |
| parallel write risk | `pass` |
| registered subparts | `88 total`, `0 review` |
| dispatch queue | `0 serial-first`, `0 parallel-safe`, `8 read-only-review`, `2 monitor` |
| workspace state | `/Users/judangs/project/personal/front/collab-mono` in Local Analysis |

| Component | Structural | Masked Similarity | Pixel Diff | Layout Share Delta | Identity Coverage | Current Action |
|---|---:|---:|---:|---:|---:|---|
| Sidebar Navigation | `100%` | `95%` | `4.61%` | `0` | `100%` | monitor; shell subparts are now tool-managed and icon-weight experiment was reverted after tiny regression |
| Global Command Bar | `100%` | `96%` | `3.64%` | `0` | `100%` | monitor; command controls/search/actions are now tool-managed |
| Runtime Risk Overview | `100%` | `98%` | `2.42%` | `0.002` | `100%` | sparkline/card support polish applied; monitor unless stricter runtime-card review is requested |
| Module Priority Table | `100%` | `96%` | `3.80%` | `0.030` | `100%` | monitor; table/filter/row/identity subparts are now tool-managed |
| Runtime + Static Correlation | `100%` | `96%` | `4.46%` | `0.020` | `100%` | chart grammar polish applied; continue future work through grid/axis/point/tooltip detail selectors |
| Architecture Signals | `100%` | `96%` | `3.77%` | `0` | `100%` | right-rail value/helper subparts are now tool-managed; monitor unless stricter signal-row review is requested |
| Selected Module Detail | `100%` | `96%` | `3.97%` | `0` | `100%` | identity/overflow action/tabs/facts/issues are now tool-managed; monitor unless crop review confirms drift |
| Evidence Timeline | `100%` | `96%` | `3.96%` | `0.020` | `100%` | header/toolbar/row subparts are now tool-managed; row density/filter polish only if crop review confirms |
| Refactor Recommendations | `100%` | `96%` | `4.04%` | `0` | `100%` | visible `작업 생성` action grammar restored; pixel diff movement remains within regression budget; monitor |
| System Status Strip | `100%` | `98%` | `1.92%` | `0.002` | `100%` | layout/crop-boundary resolved; progress-bar and alert-chip polish applied |

## Target Component Inventory

The target is composed of the following component groups:

| ID | Component Group | Primary Purpose |
|---|---|---|
| C01 | Global Command Bar | project/env/live/search/help/alert/user/refresh controls |
| C02 | Sidebar Navigation | grouped runtime, architecture, AI, data navigation |
| C03 | Runtime Risk Overview | seven compact decision cards |
| C04 | Module Priority Table | primary dense refactor-ranking work surface |
| C05 | Runtime + Static Correlation | scatter chart, selected tooltip, two insight cards |
| C06 | Architecture Signals | five signal rows plus dashboard action |
| C07 | Selected Module Detail | selected module identity, facts, key issues, action context |
| C08 | Evidence Timeline | mixed runtime/static/test/coordination evidence stream |
| C09 | Refactor Recommendations | three compact action cards |
| C10 | System Status Strip | operational data source, ingestion, storage, inspection, alerts |

## Parallel Subagent Lane Matrix

Use these lanes when assigning subagents. A lane may contain more than one component when those components share a local layout grammar and can be repaired together without crossing ownership boundaries.

| Lane | Component IDs | Primary Files | Packet Evidence | Focus |
|---|---|---|---|---|
| shell lane | `shell-sidebar`, `shell-command-bar` | `src/components/shell/WorkspaceSidebar.tsx`, `src/components/shell/GlobalCommandBar.tsx` | `component-remediation-packets/shell-*.md`, shell crops | brand lockup, grouped nav, command controls, local status, search/action cluster |
| runtime lane | `runtime-risk-overview` | `src/components/runtime/RuntimeRiskOverview.tsx` | `component-remediation-packets/runtime-risk-overview.md`, runtime crops | seven-card rhythm, label/value/helper/sparkline hierarchy, calm severity surfaces |
| module-priority lane | `module-priority-table` | `src/components/module-priority/ModulePriorityTable.tsx` | `component-remediation-packets/module-priority-table.md`, table crops | dense work surface, table header/body rhythm, selected row, badges, filters |
| analysis lane | `runtime-static-correlation`, `architecture-signals` | `src/components/analysis/RuntimeStaticCorrelation.tsx`, `src/components/analysis/ArchitectureSignals.tsx` | analysis packet files and crops | scatter/chart hierarchy, insight cards, right-rail signal density |
| investigation lane | `selected-module-detail`, `evidence-timeline`, `refactor-recommendations` | `src/components/investigation/*.tsx`, `src/components/investigation/investigationUtils.tsx` | investigation packet files and crops | selected module anatomy, evidence rows, recommendation cards |
| status lane | `system-status-strip` | `src/components/status/SystemStatusStrip.tsx` | `component-remediation-packets/system-status-strip.md`, status crops | bottom strip density, status labels, alert chips, local/live wording |
| design-token lane | shared primitives only | `src/styles.css` | scorecard plus all crops | global type, spacing, border, surface, chip, and focus primitives |

Parallel work is safe for component lanes when each subagent edits only its lane files. Shared CSS, registry, validation script, anatomy schema, and score thresholds require a serial integration step because small global changes can improve one crop while regressing another.

### Batch Strategy

Run each iteration as a batch:

1. Run the visual audit and read the scorecard.
2. Decide whether the loop is in normal remediation or polish mode.
3. Apply at most one design-token lane change before component work if global type/surface primitives are causing repeated drift.
4. Dispatch disjoint component lanes in parallel.
5. Integrate and review shared CSS changes serially.
6. Re-run typecheck and visual audit.
7. Re-request only the lanes whose score, crop, or anatomy regressed or remained below the active threshold.

## Tool-Managed Comparison Handoff

This remediation plan records completed component repair packets and now consumes the tool-managed comparison outputs directly. The detailed tool implementation plan for custom-tool-managed component splitting, target/current crops, anatomy snapshots, scorecards, pixel-diff scoring, and tool-generated remediation packets is defined separately in:

- `option-e-tool-managed-component-comparison-plan.md`

Keep low-level registry schema and tool implementation phases in that document. Keep execution policy, subagent routing, acceptance thresholds, feedback format, and remediation status in this document.

## Tool-Orchestrated Remediation Flow

The next remediation work should be driven by a repeatable tool loop rather than by one-off full-page visual judgment. The main agent is responsible for running the tool loop, selecting component packets, dispatching subagents, integrating patches, and recording the result back into this plan.

The loop must use the actual local workspace render as the current-state baseline:

```text
workspace path: /Users/judangs/project/personal/front/collab-mono
URL: http://127.0.0.1:5177/ or validation-assigned local port
mode: Local Analysis
comparison target: option-e.png component crops
command: npm run --silent observer:visual-audit
```

The tool-managed workflow now runs as serial gates around parallelizable read-only review and component-lane work.

| Order | Stage | Parallel? | Owner | Output |
|---|---:|---|---|---|
| 1 | Capture canonical current render and regenerate artifacts | no | main agent/tool | fresh full screenshots, component crops, anatomy, scorecard, packets |
| 2 | Run tool-quality preflight | yes for read-only component metrics, no for final gate | main agent/tool | artifact freshness, capture fingerprint, crop boundary, mask coverage, score delta, write-risk report |
| 3 | Build subpart review queue from `component-subpart-matrix` | yes, read-only by component | custom tool or component-review subagents | style-contract-specific subpart rows, review selectors, and hotspot bands |
| 4 | Generate `component-dispatch-queue` | no | main agent/tool | `serial-first`, `parallel-safe`, `read-only-review`, and `monitor` routing with candidate subparts |
| 5 | Classify differences by component, subpart, and drift type | yes, read-only by component | component-review subagents or custom tool | per-component drift notes tied to scorecard, matrix, and dispatch queue entries |
| 6 | Select a batch of non-overlapping lanes | no | main agent | dispatch list with write scopes and active thresholds |
| 7 | Implement component-lane patches | yes, if write scopes are disjoint | lane subagents | candidate patches and lane reports |
| 8 | Integrate shared CSS/token changes | no | main agent | conflict-free merged patch |
| 9 | Validate and compare before/after artifacts | no | main agent/tool | typecheck/build/audit result plus score delta |
| 10 | Re-request unresolved or regressed lanes | yes, scoped by lane | same or new subagents | second-pass patch or accepted-deviation note |

The main agent must not ask a subagent to "make the whole app look like Option E." Every request must be bound to one component id or one lane from the lane matrix, with generated evidence attached.

### Next Loop Preflight Gate

Before the next component patch batch, the main agent or custom tool should generate a preflight report. This report should decide whether the batch is ready for subagents or must be handled serially by the main agent first.

Preflight checks:

1. Confirm `artifactFreshness`: latest `component-scorecard.json`, crops, anatomy, and packets were generated by a completed audit after the last relevant source/registry edit.
2. Confirm `captureFingerprint`: command bar, status strip, selected module, viewport, scroll position, and workspace path match the canonical Local Analysis state.
3. Confirm `cropBoundaryConfidence`: every target crop isolates its component without neighboring panel content or clipped action areas.
4. Confirm `maskCoverageRatio`: high mask coverage is intentional and does not hide the exact design feature the lane is supposed to improve.
5. Confirm `dynamicSlotCoverage`: every accepted live/local value area has both a `dynamicSlot` declaration and an appropriate target/current mask strategy.
6. Compare against the previous successful scorecard and write a `scoreDeltaLedger` entry for each changed component.
7. Split the queue into serial `registry/capture/mask` fixes and parallel component UI fixes. Run serial fixes first.

Preflight output should be saved as a generated artifact, for example:

```text
resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/preflight-report.json
resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/preflight-report.md
```

The report should be included in every subsequent subagent request. A component with failed freshness, capture, crop-boundary, or mask-coverage checks should not be assigned to a UI subagent until the serial measurement issue is fixed.

## Component Difference Classification

Every visible mismatch must be classified before implementation. This keeps real metric values from being treated as design drift and makes the comparison easier for a custom tool to manage.

| Drift Class | Meaning | Example | Action |
|---|---|---|---|
| `component-anatomy` | required visual parts exist but are ordered, grouped, or nested differently | recommendation card action appears as a pill cluster instead of a right action button | assign owning component lane |
| `information-slot` | the component shows a different category of information, even if values are dynamic | selected detail lacks compact issue/fact grouping expected by target | assign owning component lane and preserve `data-slot` markers |
| `typography-role` | font size, weight, casing, or Korean/English rhythm differs from target role | helper text reads too bold or uppercase compared with target | prefer design-token lane, then component lane if local |
| `surface-token` | border, background, tone, alert color, or elevation differs | right rail cards are more saturated than target | prefer design-token lane if repeated |
| `density-geometry` | row/card/control height, internal spacing, or viewport occupancy differs | timeline rows are too tall and reduce visible events | component lane |
| `state-semantics` | visual state incorrectly claims live/socket behavior or hides local-analysis readiness | local monitor looks disconnected because chat socket failed | state/status or shell lane |
| `accepted-data-delta` | target mock values differ from real local workspace values | cycles, fan-in, risk counts, timestamps, module names | document only; do not patch values for parity |
| `capture-state` | mismatch caused by wrong workspace, scroll, selected row, focus, or open drawer | settings drawer remains open during screenshot | fix capture setup and rerun audit |

Subagent requests should include only the drift classes relevant to the assigned lane. If a lane discovers a different drift class, it should report it as follow-up instead of expanding its write scope.

## Subagent Dispatch And Feedback Pattern

Use a fixed dispatch packet so parallel subagents receive comparable inputs and return comparable reports.

Dispatch template:

```text
Component ids:
Lane:
Current workspace baseline:
Artifact freshness:
Capture fingerprint:
Target crop paths:
Current crop paths:
Masked target/current evidence:
Scorecard entry:
Score delta from previous successful loop:
Anatomy entry:
Subpart matrix component row:
Subpart matrix rows to inspect:
Dispatch queue entry:
Visual contracts:
Primary style contract:
Registered subparts:
Crop boundary confidence:
Mask coverage ratio:
Dynamic slot coverage:
Relevant contract sections:
Accepted dynamic values:
Drift classes to address:
Allowed write scope:
Forbidden files:
Parallel write risk:
Validation commands:
Return format:
```

Subagent return template:

```text
Component ids:
Files changed:
Implemented drift classes:
Preserved slots/selectors:
Preserved registered subparts:
Subpart matrix rows addressed:
Primary style contract addressed:
Value changes intentionally avoided:
Before score:
After score, if available:
Score delta explanation:
Preflight metrics affected:
Expected visual movement:
Remaining drift:
Risks or shared-token follow-up:
Validation run:
```

Feedback loop rule:

- If a component regresses structurally, re-request that same lane before starting new polish work.
- If a component remains below polish threshold but improved, keep it in the next candidate queue with a narrower drift class.
- If the only remaining drift is real workspace data, mark it `accepted-data-delta` and do not re-request.
- If two or more components report the same typography or surface problem, stop parallel component work and run a serial design-token lane.

### Re-Request Pattern For The Current Option E Loop

The main agent should run each request cycle as a scorecard-driven feedback loop:

1. Run `npm run --silent observer:visual-audit`.
2. Read `component-scorecard.md` and the relevant `component-remediation-packets/*.md`.
3. Split work into parallel lanes only when their allowed write scopes are disjoint.
4. Ask each lane subagent to address one or two explicit drift classes, not broad visual parity.
5. Integrate patches, then run the audit again.
6. Compare before/after score movement and crop evidence.
7. Re-request only the lane whose score remains below threshold or whose crop still shows a specific visible mismatch.

For the next loop, the main agent should attach these fields to every subagent request:

- current scorecard row;
- component subpart matrix summary row;
- relevant subpart matrix rows and relative rects;
- component dispatch queue entry and classification;
- preflight report row;
- artifact freshness result;
- capture fingerprint result;
- current crop path and target crop path;
- masked target crop path;
- crop boundary confidence;
- mask coverage ratio;
- dynamic slot coverage;
- slot geometry delta;
- density profile delta;
- typography role delta;
- surface token delta;
- overflow and viewport exposure;
- interaction-state coverage;
- accepted data delta ratio;
- visual region delta;
- previous successful score and current score;
- accepted dynamic slots for that component;
- drift classes to address;
- allowed write scope;
- forbidden shared files;
- parallel write risk;
- expected score movement or accepted-deviation rule.

The response from each subagent should be treated as a candidate patch, not as final truth. The main agent remains responsible for serial CSS/token conflict review and for deciding whether a registry or masking update is a better fix than a component visual change.

## Parallel Batch Rules

Parallel work should speed up the loop without making CSS and contract changes hard to merge.

Safe to run in parallel:

- shell lane with runtime lane when neither edits shared token definitions;
- module-priority lane with status lane when table and strip CSS selectors are isolated;
- analysis lane with investigation lane when both use existing component-local classes;
- read-only drift review for all components after `observer:visual-audit`.

Do not run in parallel:

- two lanes that both edit the same `src/styles.css` section;
- any lane with design-token lane unless the token change is applied and validated first;
- registry, anatomy schema, masking, validation-script, or score-threshold edits;
- multiple lanes that rename shared `data-component` or `data-slot` contracts.

### Parallel Dispatch Gate

Before assigning parallel subagents, classify each candidate as `parallel-safe`, `serial-first`, or `read-only-review`.

| Classification | Conditions | Example |
|---|---|---|
| `parallel-safe` | preflight passes; write scope is component-local; no registry/mask/capture work; no shared token edits; drift class is component anatomy, density, local typography, or information-slot placement | runtime card component file plus component-local CSS selectors |
| `serial-first` | candidate needs `styles.css` primitive tokens, registry masks, validation script, crop boundary changes, score thresholds, or shared `data-slot` contract edits | sidebar plus investigation both needing global sidebar/body type tokens |
| `read-only-review` | score is above polish threshold or diff likely comes from accepted local data; lane should inspect crops and return a drift note before patching | chart point placement or target mock copy mismatch |

Dispatch rules:

1. Run serial measurement fixes before UI work when `artifactFreshness`, `captureFingerprint`, `cropBoundaryConfidence`, `maskCoverageRatio`, or `dynamicSlotCoverage` is not `pass`.
2. Do not parallelize lanes that both require `src/styles.css` unless the main agent has split the exact selector ranges and confirmed no overlap.
3. If two lanes report the same `typographyRoleDelta` or `surfaceTokenDelta`, pause component patches and run one design-token lane.
4. If a lane only has `accepted-data-delta` or mock/local chart-point differences, mark it `read-only-review` and do not patch values.
5. After merging any candidate patch, rerun the audit once and classify score movement through `scoreDeltaLedger` before another dispatch.

Recommended execution pattern:

1. Read the fresh scorecard and choose up to three component lanes.
2. Prefer lanes with disjoint component files and no shared CSS dependency.
3. Ask each subagent for a narrow patch plus a report, not broad refactoring.
4. Integrate component files first.
5. Integrate CSS edits second, manually checking selector overlap.
6. Run full validation once after merge.
7. Re-run only failed or still-visible lanes with the new artifact paths.

### Current Scorecard-Driven Batch Queue

The latest component comparison currently has structural score `100` for every component and every component is at or above the active `95` polish threshold. That means the next work is no longer a required write batch; use read-only crop review or a deliberately stricter threshold before assigning more CSS changes.

| Component | Current Masked Similarity | Current Pixel Diff | Suggested Route | Interpretation |
|---|---:|---:|---|---|
| Sidebar Navigation | `95%` | `4.61%` | monitor or read-only shell review | shell subparts are now measurable; a small icon-weight change regressed to `4.64%` and was reverted, so remaining drift should be routed by brand/nav/active/settings subpart evidence |
| Architecture Signals | `96%` | `3.77%` | monitor | value-column polish aligned the right-rail numeric hierarchy; patch only if row surface/density drift is visible after crop review |
| Runtime + Static Correlation | `96%` | `4.46%` | read-only review or targeted chart polish | chart contract is stable; latest polish aligned risk label tone, point size, and grid grammar; remaining differences may be mock/local point placement |
| Selected Module Detail | `96%` | `3.97%` | monitor | top-right overflow affordance is now registered as `overflow-action`; no longer a first-priority investigation lane |
| Evidence Timeline | `96%` | `3.96%` | monitor or row-density review | row values are masked consistently; patch only if density/filter/header drift is visible |
| Refactor Recommendations | `96%` | `4.04%` | monitor | visible `작업 생성` action button restored; target crop and dynamic title/rationale masking remain stable |
| Module Priority Table | `96%` | `3.80%` | monitor | cell-level masks allow table anatomy review; avoid table changes without a concrete crop mismatch |
| Global Command Bar | `96%` | `3.64%` | monitor | command value slots and visible controls are now covered by detail selectors; only targeted control-rhythm polish remains |
| System Status Strip | `98%` | `1.92%` | monitor | state semantics, strip contract, progress bar, and alert-chip treatment are stable |
| Runtime Risk Overview | `98%` | `2.42%` | monitor | sparkline/card support polish restored the target-like lower support slot; do not assign unless a regression appears or stricter runtime-card review is requested |

Recommended next parallel batch:

| Batch | Parallel Lanes | Why These Can Run Together |
|---|---|---|
| next polish batch | no required write lane under the active threshold | every component is now at or above `95`; run read-only review before deciding whether to raise the threshold |
| optional parallel review | analysis lane, investigation lane | use read-only crop/anatomy review to identify concrete drift without changing files |
| serial integration | design-token lane, registry/masking changes | any shared token or masking change can alter all crop scores and must be reviewed after component patches |

Do not ask subagents to match exact target numbers in this batch. Their task is to move each component closer to the target's component system: slots, hierarchy, density, typography role, and surface grammar.

## Current Screenshot Differences To Route

These are the visible differences from the current screenshot that should drive the next work packets.

| ID | Component | Difference | Type | Initial Route |
|---|---|---|---|---|
| D01 | Global Command Bar | Command controls, search, and actions are now tool-managed; remaining drift should be confirmed at control-rhythm/search-dominance subpart level before patching. | component anatomy + state semantics | read-only shell review or C01 targeted polish |
| D02 | Sidebar Navigation | Sidebar subparts are now tool-managed; icon-weight polish regressed slightly and was reverted, so future work should target brand/nav/active/settings evidence rather than broad icon CSS. | design token + nav anatomy | read-only shell review or C02 targeted polish |
| D03 | Runtime Cards | Card labels wrap awkwardly; value/helper/detail placement differs; several cards feel taller and stronger than target. | typography + information slot | C03 subagent |
| D04 | Module Table | Table is too visually heavy; module secondary text differs from target path/description style; headers and badges are oversized relative to row density. | table anatomy + typography | C04 subagent |
| D05 | Correlation Chart | Chart area is close but labels, tooltip, point spread, and insight cards do not yet match target hierarchy. | chart component contract | C05 subagent |
| D06 | Architecture Signals | Signal value-column hierarchy has been aligned closer to target; remaining drift should be confirmed by crop review before any row surface/density changes. | read-only row-density/surface review | monitor or targeted analysis polish |
| D07 | Selected Detail | Detail panel overflows/cuts lower facts; target shows compact facts/key issues with cleaner tab and raw/detail affordance. | information slot + density | C07 subagent |
| D08 | Evidence Timeline | Timeline rows are chunkier and event taxonomy/metadata placement differ from target; filters occupy more visual attention. | component anatomy + information slot | C08 subagent |
| D09 | Recommendations | Cards are too tall and clipped; target has three fully readable cards with compact impact/effort/action rhythm. | density + action anatomy | C09 subagent |
| D10 | Status Strip | Strip is functionally close but current local values and visual weight differ from target connected/socket/status grammar. | state semantics + anatomy | C10 subagent |
| D11 | Global Typography | Many labels are too bold/heavy; mixed Korean/English rhythm is less calm than target. | design token | typography subagent |
| D12 | Surface/Color Roles | Danger/warning surfaces are more saturated and larger than target, especially right rail and lower panels. | design token | token subagent |

## Subagent Work Packets

Each subagent should receive one packet at a time. Subagents must not overlap writes unless the main agent explicitly sequences them.

### Packet A. Typography And Primitive Tokens

Owner: design-system subagent

Write scope:

- `apps/web/agent-runtime-observer/src/styles.css`
- optionally one short section in a design-system tuning note if created later

Tasks:

- align `--type-*` tokens to the target reading rhythm;
- reduce excessive uppercase weight where target reads quieter;
- tune badge, button, input, panel border, and focus primitives;
- preserve existing `data-slot` contract.

Acceptance:

- all existing browser validations pass;
- current screenshot reads less bold/heavy;
- runtime cards, table, sidebar, and lower panels use shared typography roles rather than local one-off font values.

### Packet B. Global Command Bar And Sidebar

Owner: shell/navigation subagent

Write scope:

- `apps/web/agent-runtime-observer/src/components/shell/GlobalCommandBar.tsx`
- `apps/web/agent-runtime-observer/src/components/shell/WorkspaceSidebar.tsx`
- `apps/web/agent-runtime-observer/src/styles.css`

Tasks:

- match target command anatomy: project selector, env selector, live/local state, auto refresh, search, help, alert, user, settings;
- make local-analysis state visually equivalent to target live state without claiming socket connection;
- refine sidebar active state, icon boxes, group spacing, brand lockup, bottom settings note;
- avoid exposing drawer/open/focus state in comparison captures.

Acceptance:

- command bar remains compact at desktop and responsive;
- local workspace analysis still avoids socket connection;
- sidebar has the same grouped navigation contract as target;
- no horizontal overflow in desktop/tablet/mobile validation.

### Packet C. Runtime Risk Overview

Owner: runtime-card subagent

Write scope:

- `apps/web/agent-runtime-observer/src/components/runtime/RuntimeRiskOverview.tsx`
- `apps/web/agent-runtime-observer/src/styles.css`

Tasks:

- ensure seven cards map to target information categories;
- rework internal grid so label, value, helper, and sparkline/detail occupy target-like locations;
- reduce label wrapping and helper overlap;
- tune tone border/background to target calmness.

Acceptance:

- seven cards expose `metric-label`, `metric-value`, `metric-helper`, and `metric-detail` or `metric-sparkline`;
- card content does not overlap at 1536px and 1440px;
- values may differ, but the displayed information category and hierarchy match target.

### Packet D. Module Priority Table

Owner: table subagent

Write scope:

- `apps/web/agent-runtime-observer/src/components/module-priority/ModulePriorityTable.tsx`
- `apps/web/agent-runtime-observer/src/styles.css`

Tasks:

- align dense table row height, header size, selected row state, severity badges, action chips;
- refine module identity secondary line to target-like `package/path + brief role/status`;
- add or simulate target-like toolbar affordances if required: search/filter/sort/reset/result count;
- keep mobile card fallback contract.

Acceptance:

- table remains the dominant first-viewport work surface;
- selected row remains linked to chart/detail/timeline;
- `module-primary` and `module-secondary` slots exist and do not expose absolute `/Users/` paths;
- static report import and mobile card validations pass.

### Packet E. Correlation Chart And Architecture Signals

Owner: analysis-panel subagent

Write scope:

- `apps/web/agent-runtime-observer/src/components/analysis/RuntimeStaticCorrelation.tsx`
- `apps/web/agent-runtime-observer/src/components/analysis/ArchitectureSignals.tsx`
- `apps/web/agent-runtime-observer/src/styles.css`

Tasks:

- tune scatter chart labels, grid intensity, selected tooltip, and point sizes;
- keep two insight cards below chart;
- tune architecture rows to target density and value/helper placement;
- keep actual local/live architecture values, but normalize signal labels and helper vocabulary.

Acceptance:

- chart has selected tooltip and insight cards;
- architecture panel has five target signal categories and bottom action;
- right rail no longer visually overpowers table/chart.
- chart subparts satisfy the `runtime-static-correlation` `detailSelectors` contract, including viewport, grid, axis, point layer, selected point/label, tooltip, and insight cards;
- chart polish changes do not rewrite live/local metric values or force target mock coordinates;
- architecture signal value-column hierarchy remains target-like, and further changes require crop evidence that row surface or density still visibly drifts.

### Packet F. Investigation Panels

Owner: investigation-panel subagent

Write scope:

- `apps/web/agent-runtime-observer/src/components/investigation/SelectedModuleDetail.tsx`
- `apps/web/agent-runtime-observer/src/components/investigation/EvidenceTimeline.tsx`
- `apps/web/agent-runtime-observer/src/components/investigation/RefactorRecommendations.tsx`
- `apps/web/agent-runtime-observer/src/components/investigation/investigationUtils.tsx`
- `apps/web/agent-runtime-observer/src/styles.css`

Tasks:

- align selected detail anatomy: identity, tabs, facts, key issues, proposed action;
- prevent fact grid clipping in the first viewport;
- align evidence row layout: source, title, summary, time;
- reduce filter visual weight;
- align recommendation card anatomy so three cards are readable where data exists.

Acceptance:

- selected detail exposes identity/tabs/verdict/action/facts/issues slots;
- evidence rows expose source/title/summary/time slots;
- recommendation cards expose label/title/impact/effort/rationale/action/evidence-count slots;
- lower panels fit without awkward clipping at target desktop viewport.

### Packet G. Status Strip And State Semantics

Owner: state-strip subagent

Write scope:

- `apps/web/agent-runtime-observer/src/components/status/SystemStatusStrip.tsx`
- `apps/web/agent-runtime-observer/src/styles.css`
- validation script if new state invariant is required

Tasks:

- keep local monitor state semantically separate from live socket state;
- align strip slots with target grammar: data source, ingestion rate, trace storage, inspection status, active alerts;
- tune progress/alert chip visual weight;
- ensure disconnected/reconnected states remain explicit in live validation.

Acceptance:

- local analysis does not create socket connections;
- live socket connect/disconnect/reconnect validations pass;
- exactly five status slots are present.

## Subagent Rules

Subagents must follow these rules:

- read the target image, relevant contract file, generated component packet, generated scorecard entry, and current/target/target-masked crops before proposing changes;
- operate on only the assigned write scope;
- do not change validation thresholds unless the packet explicitly allows it;
- do not accept data-value mismatches as visual fixes;
- do not remove `data-slot` markers without replacing the validation contract;
- do not edit shared CSS unless the packet explicitly grants the design-token lane or the main agent sequences the CSS change;
- return a concise report: changed files, component slots touched, before/after score if available, expected visual movement, remaining drift, tests run.

Each implementation handoff must include:

| Field | Required Content |
|---|---|
| component id | registry id such as `runtime-risk-overview` |
| assigned lane | one lane from the lane matrix |
| packet files | generated `.json` and `.md` packet paths |
| subpart matrix rows | component summary row plus the registered subpart rows being inspected |
| crop evidence | current, target, and target-masked crop paths |
| allowed writes | explicit file list |
| active threshold | normal remediation or polish mode threshold |
| validation commands | typecheck plus visual audit unless narrowed by the main agent |

Each subagent response must use this shape:

```text
Component:
Changed files:
Before score:
After score:
What changed:
Remaining visual drift:
Needs follow-up:
Validation:
```

The main agent must:

- assign only one packet per subagent;
- avoid parallel writes to `styles.css`, registry files, contract files, and validation scripts unless patches are strictly disjoint and reviewed before integration;
- run the full validation script after integration;
- compare the updated scorecard and crops against the previous scorecard and crops;
- record unresolved mismatches back into this plan or a follow-up queue.

## Iteration Loop

Each loop should follow this sequence:

1. Run `npm run --silent observer:visual-audit` against the canonical local workspace state.
2. Read `component-scorecard.json`, `component-scorecard.md`, `component-subpart-matrix.json`, `component-subpart-matrix.md`, `component-dispatch-queue.json`, `component-dispatch-queue.md`, and `component-remediation-packets/packet-manifest.json`.
3. Read component crops and anatomy for the lowest-scoring or most-visible components.
4. Use the subpart matrix to identify the exact registered subpart rows whose geometry, density, typography role, surface treatment, or information placement corresponds to the visible mismatch.
5. Classify each mismatch using the drift classes in `Component Difference Classification`.
6. Select normal remediation mode if any component has structural, slot, clipping, or severe masked-visual drift.
7. Otherwise select polish mode and sort components by lowest masked visual similarity.
8. Use `component-dispatch-queue` to separate `serial-first`, `parallel-safe`, `read-only-review`, and `monitor` components.
9. Choose a batch of non-overlapping lanes. Prefer two to four component lanes in parallel only when the queue marks them `parallel-safe`, or run read-only subagents when the queue marks them `read-only-review`.
10. Assign each subagent using the dispatch packet in `Subagent Dispatch And Feedback Pattern`.
11. Integrate component patches. Review shared CSS changes serially.
12. Run:
   - `npm run typecheck --prefix apps/web/agent-runtime-observer`
   - `npm run build --prefix apps/web/agent-runtime-observer`
   - `npm run --silent observer:visual-audit`
13. Compare generated artifacts:
   - `resources/plan/observer/visual-design-loop/07-browser-review/agent-runtime-observer-local-workspace-parity.png`
   - `resources/plan/observer/visual-design-loop/07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
   - `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-scorecard.md`
   - `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/*.png`
14. Mark each mismatch as:
   - `matched`;
   - `improved`;
   - `unchanged`;
   - `regressed`;
   - `accepted local-mode deviation`;
   - `data-blocked`.
15. Re-request only components that regressed, remained below threshold, or still have visible target/current drift not explained by real workspace values.
16. Record the batch result, score movement, dispatch queue movement, and accepted deviations in `Execution Status`.
17. Choose the next packet batch based on remaining highest-impact visual drift.

## Validation Additions Needed

The current validation checks structure and slot presence. Add targeted visual/information checks as packets mature:

| Validation | Purpose |
|---|---|
| typography-token inventory | detect ad hoc font-size/font-weight values reintroduced in component styles |
| first-viewport clipping check | ensure selected detail/recommendation cards are not awkwardly clipped |
| target-like card anatomy check | ensure metric labels/values/helpers occupy stable quadrants |
| table density check | ensure row count and row height remain target-like |
| right-rail dominance check | ensure architecture panel does not overpower chart/table |
| local/live state equivalence check | ensure local monitor looks operational without claiming socket connection |
| artifact freshness check | ensure generated crops/scorecards are newer than source and registry edits and came from a completed audit |
| capture fingerprint check | ensure component artifacts represent the canonical Local Analysis workspace state |
| crop boundary confidence check | detect target crops that include neighboring panels or clip component controls |
| mask coverage and dynamic slot coverage check | ensure masking ignores local values without hiding the component design system |
| score delta ledger check | explain score movement as UI patch, registry/mask change, capture-state fix, or accepted local-data deviation |
| parallel write-risk check | prevent concurrent lanes from editing the same shared CSS, registry, or validation contract |
| layout ratio and viewport-share check | protect Option E panel proportions without over-routing raw aspect-ratio artifacts on very wide strips |
| component identity coverage check | ensure every tool-managed component exposes stable `data-component` / `data-slot` selectors for subpart review |
| component subpart matrix check | ensure every registered detail selector is flattened into a dispatchable matrix row with primary style contract, visibility status, relative rect, and sample text |
| component dispatch queue check | ensure scorecard, preflight, packet manifest, and subpart matrix evidence produce a routing queue with `serial-first`, `parallel-safe`, `read-only-review`, or `monitor` classification for every component |
| registered visual contracts check | ensure the scorecard exposes the active style contract type for each component so routing can target `navigationStyle`, `tableStyle`, `timelineStyle`, and similar contracts directly |
| chart style contract check | evaluate scatter-plot grid, axis labels, point layer, selected tooltip, and insight-card anatomy separately from live point values |
| bar style contract check | evaluate runtime sparklines, status progress bars, and alert-chip grouping without comparing exact metric values |

## Pre-Writable Test Strategy

The target image uses mock data, while the app uses live/local workspace metrics. Therefore tests must not assert exact metric values such as `cycles 7`, `high fan-in 18`, `context 92%`, or specific module counts from the target. Tests should assert component design-system contracts, information categories, geometry, density, and internal slot placement.

Use two tiers:

| Tier | Purpose | Failure Policy |
|---|---|---|
| blocking contract tests | protect current working behavior and non-negotiable Option E structure | must pass in every loop |
| target-parity probes | measure how close the UI is to Option E before a component packet is fixed | may initially fail or report warnings until its packet is completed |

Do not add strict target-parity probes to the main validation pass until the relevant packet has been implemented. Instead, record the probe result and move it to blocking validation when the component packet is accepted.

## Tests That Can Be Written Before Component Fixes

These tests can be written before UI changes because they assert value-independent contracts.

### T01. Component Inventory Test

Purpose: confirm the app renders the same high-level component groups as Option E.

Assert:

- one global command bar;
- one sidebar;
- one runtime risk overview;
- seven runtime metric cards;
- one module priority table;
- one runtime/static correlation panel;
- one architecture signal panel;
- one selected module detail panel;
- one evidence timeline;
- one recommendation queue;
- one five-slot status strip.

Do not assert:

- exact metric values;
- exact module names;
- target mock row counts.

Candidate location:

- extend `inspectInformationContract()` in `resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`.

Current implementation:

- implemented as `inspectComponentInventory(page)`;
- blocking check: `component inventory matches option-e structure`.

### T02. Information Slot Test

Purpose: verify each component exposes the same information categories as the target.

Assert:

- runtime cards expose `metric-label`, `metric-value`, `metric-helper`, and `metric-detail` or `metric-sparkline`;
- module cells expose `module-primary` and `module-secondary`;
- selected detail exposes `selected-identity`, `detail-tabs`, `selected-verdict`, `proposed-action`, `fact-grid`, and `key-issues`;
- evidence rows expose `event-source`, `event-title`, `event-summary`, and `event-time`;
- recommendation cards expose `recommendation-label`, `recommendation-title`, `recommendation-impact`, `recommendation-effort`, `recommendation-rationale`, `recommendation-action`, and `recommendation-evidence-count`;
- status strip exposes `status-label`, `status-value`, and `status-helper`.

Do not assert:

- text equality with target mock copy;
- exact percentages or counts.

Current status:

- partially implemented through `data-slot` markers and information-contract validation.

Current implementation:

- implemented as `inspectInformationContract(page)`;
- blocking checks cover runtime cards, module identity cells, selected detail, evidence rows, recommendation cards, and status strip slots.
- runtime card category/anatomy is additionally covered by `inspectRuntimeCardAnatomy(page)`, which checks seven target information categories and slot order without checking exact values.
- module table category/anatomy is additionally covered by `inspectModuleTableAnatomy(page)`, which checks headers, filters, selected row state, identity slots, compact controls, and path-leak prevention without checking exact row metric values.
- correlation and architecture panel anatomy is additionally covered by `inspectCorrelationArchitectureAnatomy(page)`, which checks selected chart point, tooltip, insight cards, five signal categories, signal slots, and right-rail ordering without checking exact metric values or scatter coordinates.
- investigation panel anatomy is additionally covered by `inspectInvestigationPanelsAnatomy(page)`, which checks selected detail slots, fact/key-issue visibility, evidence row ordering, and three readable recommendation cards without checking exact dynamic values.
- shell anatomy is additionally covered by `inspectShellAnatomy(page)`, which checks command bar controls, local/live state presentation, search, action icons, sidebar groups, active nav, and compact shell dimensions without checking exact metric values.
- status strip anatomy is additionally covered by `inspectStatusStripAnatomy(page)`, which checks five status labels, visible/screen-reader slots, trace progress, alert chips, and local/live state wording without checking exact counts.

### T03. Region Geometry Test

Purpose: protect Option E layout proportions without relying on dynamic values.

Assert at `1536 x 1024`:

- runtime overview is above the module/table/chart row;
- module table is the dominant first-viewport work surface;
- chart and architecture signals sit to the right of table;
- selected detail, evidence timeline, and recommendations form the lower three-column investigation row;
- status strip is fixed visually at the bottom of the first viewport region;
- no horizontal overflow.

Do not assert:

- pixel-perfect equality for all widths;
- exact chart point coordinates.

Current status:

- partially implemented through `inspectVisualComposition()` and local workspace geometry checks.

Current implementation:

- implemented through `inspectVisualComposition(page)`, `inspectLocalWorkspaceParity(page, liveGateway)`, viewport checks, and local 1536 region proportion checks;
- blocking checks protect first-viewport hierarchy and broad Option E region placement.
- detail contracts now add `layoutRatioContract` and `viewportShareDelta` so broad geometry can be separated from chart/bar micro-polish;
- for wide shallow components such as `system-status-strip`, route by `layoutRatioContract.delta` / `viewportShareDelta.max` first and keep raw `aspectDelta` as diagnostic evidence only.

### T03-a. Component Identity And Subpart Coverage Test

Purpose: make each visible page region manageable by a custom tool and subagent without relying on human crop interpretation.

Assert:

- every registered component has the expected root `data-component` marker;
- every tool-managed subpart listed in `detailSelectors` is visible or explicitly optional;
- missing markers are reported as `component-identity drift`, not as color, spacing, or copy drift;
- component identity coverage is written into `component-scorecard.json` so routing can prefer selector repair before visual polish.

Do not assert:

- exact dynamic text values;
- exact chart point coordinates;
- exact table row counts.

Current implementation:

- implemented through registry `detailSelectors`, component markers, and validation advisory fields;
- current coverage includes runtime, module-priority, correlation, architecture signals, selected detail, evidence timeline, refactor recommendations, and status strip;
- optional responsive selectors are recorded for tooling but excluded from required desktop identity coverage.

### T03-b. Chart And Bar Style Contract Probe

Purpose: compare graph-like UI pieces at the component-anatomy level instead of treating them as generic pixels.

Assert:

- `Runtime + Static Correlation` exposes a chart viewport, grid layer, axis labels, point layer, selected point/label, tooltip, and two insight cards;
- chart grid intensity, axis label placement, point radius/stroke, and tooltip footprint are reviewed as chart grammar, not as live metric values;
- `Runtime Risk Overview` exposes seven cards, card copy/support slots, and sparkline paths in the expected support region;
- `System Status Strip` exposes five status items, trace progress track/fill, alert copy, and alert chip group;
- progress and sparkline treatment can be checked without asserting the current percentage/count.

Do not assert:

- scatter coordinates from `option-e.png`;
- exact alert counts, trace count, or runtime metric values;
- mock severity distribution from the target image.

Current implementation:

- implemented as advisory `chartStyleContract` and `barStyleContract` fields in the scorecard;
- use these probes to choose between chart-grammar work, bar/sparkline work, or broader layout-density work;
- promote a contract from advisory to blocking only after the owning component packet has two stable passing audit loops.

### T04. Typography Role Test

Purpose: prevent regressions where local component CSS reintroduces arbitrary font sizes/weights.

Assert:

- key UI text resolves to design-system roles, either by class or computed styles:
  - page title;
  - section kicker;
  - panel title;
  - metric label/value/helper;
  - table header/body/secondary;
  - timeline source/title/summary;
  - recommendation title/meta;
  - status label/value;
- font sizes fall within configured role ranges;
- font weights do not exceed the role maximum for helper/secondary text.

Do not assert:

- exact browser font rendering pixels;
- exact Korean/English glyph widths.

Suggested implementation:

- add `inspectTypographyContract(page)` to the validation script;
- read computed styles for representative selectors;
- compare ranges, not exact values.

Example assertions:

```text
metric-value font-size is between 18px and 22px
metric-helper font-size is between 10px and 12px
table-header font-size is between 8px and 10px
helper/secondary text font-weight is not above 850
```

Current implementation:

- implemented as `inspectTypographyContract(page)`;
- currently runs as `probe typography role contract`;
- intended to become stricter after Packet A is accepted.

### T05. Component Density And Clipping Test

Purpose: catch the current class of issues where cards/panels are present but clipped or visually overloaded.

Assert:

- runtime card content stays within card bounds;
- selected detail fact grid does not overflow its panel bounds in the first viewport;
- at least three recommendation cards exist and their header/action slots are visible;
- evidence rows show source/title/summary/time without overlap;
- table row text does not spill outside cells.

Do not assert:

- exact line breaks;
- exact row text.

Suggested implementation:

- use `getBoundingClientRect()` for slot elements and parent components;
- verify child rects are inside parent rects with a small tolerance;
- verify key slots have non-zero visible area.

Current implementation:

- implemented as `inspectClippingAndSlotVisibility(page)`;
- currently checks runtime card slots, evidence rows, first three recommendation cards, and selected detail fact-grid visibility;
- fixed initial clipping found in runtime card 1 and selected detail fact grid.
- `inspectRuntimeCardAnatomy(page)` adds a runtime-card-specific overlap and vertical order guard for `metric-label`, `metric-value`, `metric-helper`, and supporting detail/sparkline slots.

### T06. Value-Insensitive Screenshot Probe

Purpose: provide a visual regression signal while ignoring dynamic metric values.

Approach:

- capture the dashboard after local workspace analysis;
- before screenshot, mask or normalize dynamic text slots:
  - `metric-value`;
  - table numeric cells;
  - status values;
  - timestamps;
  - alert counts;
- keep layout, panel surfaces, badges, labels, and component anatomy visible.

Do not use this as a blocking test until the component packet has stabilized.

Possible implementation options:

- DOM masking: inject CSS before screenshot that makes dynamic value text transparent while preserving dimensions;
- text replacement: replace dynamic slot text with fixed placeholders of similar length;
- region snapshot: capture individual component regions rather than full page.

Recommended first version:

```text
page.addStyleTag({
  content: `
    [data-slot='metric-value'],
    .module-table td:not(:nth-child(2)),
    [data-slot='status-value'],
    time {
      color: transparent !important;
      text-shadow: 0 0 0 rgba(80, 95, 120, .35);
    }
  `
})
```

This keeps text footprint and layout while reducing value-specific visual noise.

Current implementation:

- implemented as `captureValueInsensitiveScreenshot(page, "agent-runtime-observer-value-insensitive-desktop.png")`;
- generates a non-value-focused desktop artifact after the normal first-viewport screenshot.

### T07. Local/Live State Semantics Test

Purpose: ensure local workspace analysis looks operational without claiming target live socket data.

Assert:

- local analysis does not create socket connections;
- command bar shows local-analysis state as an operational state;
- status strip data source communicates local monitor or accepted equivalent;
- live socket tests still show connected/disconnected/reconnected states correctly.

Do not assert:

- target `Socket Connected` text in local mode;
- target ingestion value.

Current status:

- partially covered by existing local workspace and live reconnect checks.

Current implementation:

- blocking checks cover local workspace analysis avoiding socket connection, local state semantics, live socket rendering, disconnect state, and reconnect recovery.

## Test Implementation Order

Recommended order for writing tests:

1. T01 component inventory and T02 information slot tests as blocking checks.
2. T03 region geometry test as blocking with tolerances.
3. T05 clipping/visible-area test as blocking for first-viewport regressions.
4. T04 typography role test as initially warning/probe, then blocking after Packet A.
5. T06 value-insensitive screenshot probe as non-blocking until each component packet is accepted.
6. T07 state semantics as blocking for local/live behavior.

## Suggested Validation Script Shape

Keep the existing validation script as the main runner, but split checks into named inspectors:

```text
inspectComponentInventory(page)
inspectShellAnatomy(page)
inspectInformationContract(page)
inspectRuntimeCardAnatomy(page)
inspectModuleTableAnatomy(page)
inspectCorrelationArchitectureAnatomy(page)
inspectInvestigationPanelsAnatomy(page)
inspectStatusStripAnatomy(page)
inspectRegionGeometry(page)
inspectTypographyContract(page)
inspectClippingAndSlotVisibility(page)
inspectValueInsensitiveScreenshot(page)
inspectStateSemantics(page, liveGateway)
inspectArtifactFreshness()
inspectCaptureFingerprint(page)
inspectCropBoundaryConfidence(registry, anatomy)
inspectMaskCoverage(registry, anatomy)
inspectSlotGeometryDelta(registry, anatomy)
inspectDensityProfile(registry, anatomy)
inspectTypographyRoleDelta(page, registry)
inspectSurfaceTokenDelta(page, registry)
inspectOverflowExposure(page, registry)
inspectViewportExposure(page, registry)
inspectInteractionStateCoverage(page)
inspectAcceptedDataDeltaRatio(registry, anatomy)
inspectVisualRegionDelta(currentCrop, targetCrop)
writeScoreDeltaLedger(previousScorecard, currentScorecard)
inspectParallelWriteRisk(packetManifest)
captureComponentComparisonArtifacts(page, browser)
```

Each inspector should return JSON details that can be included in pass/fail output. This makes subagent work easier to review because a failed packet can point to the exact component contract that regressed.

`captureComponentComparisonArtifacts(page, browser)` reads the registry, masks dynamic values, captures current component crops, clips target crops from `option-e.png`, writes `component-anatomy.json`, and writes the JSON/Markdown scorecard consumed by custom tools.

The next loop should keep these new inspectors as advisory/reporting checks first. Promote them to blocking only after the preflight report has been stable for at least two successful audits.

## What Not To Test

These should remain out of parity tests unless the user explicitly asks for mock fixture parity:

- exact target numbers;
- exact target module ids;
- exact target alert counts;
- exact production timestamp;
- exact scatter point positions derived from mock data;
- exact architecture signal values;
- exact table count totals from `option-e.png`.

Instead, test:

- component count;
- information category;
- slot presence;
- slot visibility;
- relative region placement;
- density and clipping;
- status semantics.

## Batch Selection Order

Use scorecard-driven batching instead of a fixed packet order.

Recommended normal-remediation order:

1. Any component with structural score below `100`.
2. Any component with missing or hidden required slots.
3. Any component with clipping, overlap, or horizontal overflow.
4. Any component with masked visual similarity below `90`.
5. Any state-semantics issue where local analysis depends on chat socket success or live socket wording is misleading.

Recommended polish-mode order:

1. Lowest masked visual similarity score.
2. Highest first-viewport visual impact.
3. Components whose typography or surface drift repeats across multiple crops.
4. Components that can be assigned in parallel without shared CSS changes.

Suggested first polish batch after the completed foundation work:

| Batch | Parallel Lanes | Reason |
|---|---|---|
| polish batch 1 | no required write lane | Sidebar Navigation has reached the active `95` polish threshold; preserve the current tone unless a stricter threshold is selected |
| polish batch 2 | read-only analysis and investigation review | these lanes are now above threshold; inspect slot geometry, density, and surface deltas before patching |
| polish batch 3 | runtime lane, module-priority lane, status lane | these are structurally stable and should remain monitor-only unless regression or concrete crop drift appears |
| polish batch 4 | design-token lane only | run only if repeated typography, color, border, or spacing drift remains across multiple components |

Do not run the design-token lane in parallel with component lanes unless the main agent has already split CSS changes into non-overlapping sections.

## Execution Status

Use this table as the live handoff ledger for the iterative remediation loop.

| Packet | Status | Owner | Evidence |
|---|---|---|---|
| Test foundation | completed | main agent | `validate-agent-runtime-observer-app.cjs` includes component inventory, shell anatomy, information slot, runtime-card anatomy, module-table anatomy, correlation/architecture anatomy, investigation-panel anatomy, status-strip anatomy, typography probe, clipping/visibility probe, value-insensitive screenshot artifact generation, and registry-driven component crop/anatomy/scorecard generation |
| Tool-managed comparison artifacts | completed | main agent | `option-e-component-comparison-registry.json`, `component-anatomy.json`, `component-scorecard.json`, `component-scorecard.md`, component crops, masked target crops, and per-component remediation packets are generated by `npm run --silent observer:visual-audit` |
| Component file split | completed | main agent | Option E board is split into shell, runtime, module-priority, analysis, investigation, and status component files so lane-based subagents can work with bounded write scopes |
| Packet A. Typography And Primitive Tokens | completed | subagent `Hooke` | `styles.css` primitive/type tone tuning integrated; typecheck and browser validation passed after integration |
| Packet C. Runtime Risk Overview | completed | subagent `Heisenberg` | runtime card support area and responsive anatomy integrated; typecheck, build, and browser validation pass with value-insensitive category/order/overlap guard |
| Packet D. Module Priority Table | completed | subagent `Erdos` | table density, selected/hover distinction, compact badges/actions, short secondary path labels, and path-title sanitization integrated; typecheck, build, and browser validation pass with value-insensitive table header/filter/selected-row/density/path-leak guard |
| Packet E. Correlation Chart And Architecture Signals | completed | subagent `Ptolemy` | chart geometry, selected tooltip, two insight cards, five compact architecture signal rows, and dashboard action integrated; typecheck, build, and browser validation pass with value-insensitive chart/signal anatomy guard |
| Packet F. Investigation Panels | completed | subagent `Sartre` | selected detail, evidence rows, and three readable recommendation cards integrated; typecheck, build, and browser validation pass with value-insensitive lower-panel slot/order/visibility guard |
| Packet B. Global Command Bar And Sidebar | completed | subagent `Aquinas` | target-like command slots, separate auto-refresh control, local snapshot state, compact sidebar groups, active nav, and settings note integrated; typecheck, build, and browser validation pass with value-insensitive shell anatomy guard |
| Packet G. Status Strip And State Semantics | completed | subagent `Jason` | five-slot status strip, visible active-alert value/helper, trace progress, alert chips, and local/live state wording integrated; typecheck, build, and browser validation pass with status anatomy and local/live socket semantics |
| Tool-orchestrated comparison loop | completed | main agent + lane subagents | this plan now defines canonical local workspace capture, component-contract-first value handling, drift classification, fixed dispatch/response templates, scorecard-driven batch queues, parallel batch rules, serial merge gates, and re-request criteria for component-level Option E convergence |
| Polish-mode batch 1. Shell, Analysis, Investigation | completed | main agent + lane subagents | Shell sidebar now has nested Architecture Health navigation; command bar preserves local analysis semantics; analysis panels keep contract labels while visually presenting target-like Korean architecture labels; investigation panels use compact selected-detail facts/issues, five evidence rows, and target-like recommendation CTA placement. `npm run typecheck --prefix apps/web/agent-runtime-observer` and `npm run --silent observer:visual-audit` pass. |
| Polish-mode batch 2. Sidebar icons and recommendation cards | completed | main agent | Sidebar navigation keeps existing selectors and `.nav-icon` contract while replacing text glyphs with target-like line SVG icons. Refactor recommendation cards now remove the visible secondary heading, reduce category/action chrome, use compact icon actions, preserve required recommendation slots, and move closer to the target three-card rhythm. `npm run typecheck --prefix apps/web/agent-runtime-observer` and `npm run --silent observer:visual-audit` pass; `Refactor Recommendations` masked similarity improved from `92%` to `93%` and pixel diff improved from `8.26%` to `7.27%`. |
| Polish-mode batch 3. Evidence review and selected-detail issue stack | completed | main agent | Evidence Timeline `time-placement` and footer experiments were validated and then reverted because masked pixel diff regressed beyond the starting point. Selected Module Detail now presents key issues as a target-like `핵심 이슈` bullet stack instead of a fixed-width uppercase label/detail table, includes the selected module recommended action as a fifth real-data issue, and preserves `key-issues` plus issue row visibility. The selected-detail registry now masks `selected-identity`, `selected-secondary`, `fact-grid`, and `key-issues` so current live/local values are compared against the target's masked value regions rather than raw text. `npm run typecheck --prefix apps/web/agent-runtime-observer` and `npm run --silent observer:visual-audit` pass; `Selected Module Detail` improved to masked similarity `93%` with pixel diff `7.05%` from the previous `7.53%`. |
| Polish-mode batch 4. Evidence value masking contract | completed | main agent | Evidence Timeline registry now treats `event-title`, `event-summary`, and `event-time` as dynamic value slots so live/local event text is not scored against target mock text. `npm run --silent observer:visual-audit` passes; Evidence Timeline improved from masked similarity `92%` / pixel diff `7.62%` to masked similarity `94%` / pixel diff `6.15%`. |
| Polish-mode batch 5. Analysis and selected-detail surface polish | completed | main agent + read-only lane subagents | Shell, analysis, and investigation explorer subagents reviewed the current scorecard/crops. Sidebar and recommendation-card experiments were reverted because pixel diff regressed. Kept scoped improvements that passed the feedback rule: Architecture Signals uses calmer row spacing/surfaces and improved pixel diff from `7.45%` to `7.22%`; Selected Module Detail now uses a lighter tab bar, unboxed fact rows, and quieter issue stack treatment, improving from masked similarity `93%` / pixel diff `7.05%` to `94%` / `5.69%`. `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit` pass. |
| Polish-mode batch 6. Registry source sync and recommendation title masking | completed | main agent | `option-e-component-comparison-registry.json` and `apps/web/agent-runtime-observer/src/contracts/optionEComponentRegistry.ts` now agree on selected-detail and evidence dynamic slots. Refactor Recommendations also treats `recommendation-title` as dynamic so local recommendation wording is not scored against target mock copy while the required title slot remains validated. Sidebar brand typography was tightened so `Agent Runtime Observer` renders without ellipsis in the current crop. `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit` pass; Refactor Recommendations improved from pixel diff `7.27%` to `7.06%` with structural score still `100`. |
| Polish-mode batch 7. Local-analysis component capture gate | completed | main agent | `validate-agent-runtime-observer-app.cjs` now generates component comparison artifacts immediately after the canonical local workspace analysis capture, before fixture import, live socket, reconnect, production static report, or responsive/mobile sessions mutate the page. This fixes a capture-state drift where `shell-command-bar.png` showed `Standby`/`Idle` instead of `Local Analysis`/`Local`. `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit` pass; current crops now represent `/Users/judangs/project/personal/front/collab-mono` Local Analysis state. |
| Polish-mode batch 8. Command bar dynamic value contract | completed | main agent | `GlobalCommandBar.tsx` now exposes project, environment, live mode, live time, and search placeholder as command value slots. The JSON and TypeScript registries mask those dynamic command values so Local Analysis text is not scored against target Production mock text while the command controls remain structurally visible. `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit` pass; Global Command Bar improved from masked similarity `94%` / pixel diff `5.72%` to `95%` / `5.15%`. |
| Polish-mode batch 9. Architecture target crop correction | completed | main agent | Architecture Signals target crop previously included part of the Runtime + Static Correlation chart and clipped the right side of the architecture panel. The JSON and TypeScript registries now crop the actual `Architecture Signals` panel at `x=1276`, `width=228`, and use narrower target masks for signal helper/value text instead of whole row cards. `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit` pass; Architecture Signals improved from masked similarity `93%` / pixel diff `7.22%` to `95%` / `5.3%`. |
| Polish-mode batch 10. Evidence row value masking alignment | completed | main agent | Evidence Timeline now treats `event-source` as a dynamic value slot along with event title, summary, and time. Target masks now cover all five evidence rows consistently, including the first row, rather than masking only later row bodies. `npm --prefix apps/web/agent-runtime-observer run typecheck` passes. `npm run --silent observer:visual-audit` required local server/socket port permissions under the managed sandbox and then passed; Evidence Timeline improved from pixel diff `6.21%` to `6.05%` while structural score remained `100`. |
| Polish-mode batch 11. Recommendations target crop correction | completed | main agent | Refactor Recommendations target crop previously included part of the Evidence Timeline panel and omitted the right action area. The JSON and TypeScript registries now crop the actual recommendations panel at `x=1027`, `width=488`, and use narrower target masks for recommendation title/rationale text so impact, effort, and action affordances remain comparable. `npm --prefix apps/web/agent-runtime-observer run typecheck` passes. `npm run --silent observer:visual-audit` required local server/socket port permissions under the managed sandbox and then passed; Refactor Recommendations improved from masked similarity `93%` / pixel diff `6.96%` to `95%` / `4.6%`. |
| Next-loop tool quality metrics | completed | main agent/tool | `validate-agent-runtime-observer-app.cjs` now generates advisory `preflight-report.json` and `preflight-report.md` next to the component scorecard. The report covers `artifactFreshness`, `captureFingerprint`, `cropBoundaryConfidence`, `maskCoverageRatio`, `dynamicSlotCoverage`, `scoreDeltaLedger`, and `parallelWriteRisk`; generated component packets now include preflight status, mask coverage, crop boundary, dynamic slot coverage, and score delta. `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit` pass. Latest preflight: freshness `pass`, capture fingerprint `pass`, parallel write risk `pass`; review component count is `0`. |
| Next-loop mask contract refinement | completed | main agent/tool | Module Priority Table now exposes value-level `data-slot` markers for filter counts, rank, module identity, risk, context, confidence, coordination, fan-in/out, cycles, hotspot, test ratio, migration debt, and recommended action. The broad `.module-table td:not(:nth-child(2))` current-mask selector was removed and replaced by slot-driven masking. Module Priority Table target masks were split from one row-body mask covering `63.9%` of the crop into cell-level masks covering `21.7%`; Evidence Timeline row masks were narrowed to source/text blocks covering `47.3%`. Target mask overlays now use an opaque placeholder so target mock text is actually suppressed. `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit` pass; Module Priority Table is now masked similarity `96%` / pixel diff `3.8%`, Evidence Timeline is `96%` / `3.96%`, and both pass `maskCoverageRatio`/`dynamicSlotCoverage`. |
| Next-loop quality and speed planning | completed | main agent | This document now separates latest verified score state from historical execution status, adds higher-resolution advisory metrics (`slotGeometryDelta`, `densityProfile`, `typographyRoleDelta`, `surfaceTokenDelta`, `overflowExposure`, `viewportExposure`, `interactionStateCoverage`, and `acceptedDataDeltaRatio`), and defines a `parallel-safe` / `serial-first` / `read-only-review` dispatch gate so custom tools and subagents can avoid stale artifacts, shared CSS collisions, and value-only patching. |
| Next-loop advisory metrics implementation | completed | main agent/tool | `validate-agent-runtime-observer-app.cjs` now emits the higher-resolution advisory metrics into `component-anatomy.json`, `preflight-report.json`, `preflight-report.md`, and component remediation packets. The generated preflight now includes per-component `Slot Geometry`, `Density`, `Typography`, `Surface`, `Overflow`, `Viewport`, `Interaction`, and `Accepted Data` statuses. Sidebar visual polish experiments that regressed masked diff were reverted under the regression-budget rule. `node --check resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`, `npm --prefix apps/web/agent-runtime-observer run typecheck`, and `npm run --silent observer:visual-audit` pass; latest preflight status is `pass` with `0` review components. |
| Visual region hotspot metrics | completed | main agent/tool | The component crop comparison now emits `visualRegionDelta` with normalized current/target color summaries, changed coverage, changed bounds, and top vertical diff bands. The first hotspot pass kept blocking/advisory gates passing while flagging only Sidebar Navigation as visual-region review: changed coverage `0.121`, changed bounds `0,0 128x636`, top diff bands `0:12.06%`, `2:9.97%`, `1:9.24%`. This gave the shell-lane pass a narrower target: top brand/overview/runtime-quality bands rather than broad sidebar CSS experiments. |
| Polish-mode batch 12. Sidebar background tone convergence | completed | main agent | `workspace-sidebar` background tone was adjusted from the brighter green current crop toward the target's darker teal baseline. `npm --prefix apps/web/agent-runtime-observer run typecheck` and `npm run --silent observer:visual-audit` pass; Sidebar Navigation improved from `93%` / `7.38%` to `95%` / `4.61%`, `visualRegionDelta` moved from `review` to `pass`, changed coverage improved from `0.121` to `0.101`, and preflight reports no review components. |
| Subpart-aware remediation packet format | completed | main agent/tool | `validate-agent-runtime-observer-app.cjs` now writes each component packet with `Visual contracts`, `Primary style contract`, a `Style Contract` section, and a `Registered Subparts` table showing selector, expected state, visible count, pass/review status, and sample text. Packet JSON also includes `evidence.visualContracts`, `evidence.registeredSubparts`, component identity details, layout contract details, and advisory visual contracts. `node --check resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`, `npm --prefix apps/web/agent-runtime-observer run typecheck`, and `npm run --silent observer:visual-audit` pass. |
| Component subpart review matrix | completed | main agent/tool | `validate-agent-runtime-observer-app.cjs` now writes `component-subpart-matrix.json` and `.md` beside the scorecard. The matrix summarizes each component's primary style contract, visual contracts, top diff bands, identity coverage, and every registered subpart with selector, expected state, visible count, status, relative rect, and sample text. Latest generated matrix: `2026-07-08T14:48:38.561Z`, `10` components, `88` registered subparts, `0` review subparts. This lets the next loop route visible layout ratio, bar-graph, chart-style, row-density, and information-placement differences to exact subparts before assigning parallel lanes. |
| Component dispatch queue | completed | main agent/tool | `validate-agent-runtime-observer-app.cjs` now writes `component-dispatch-queue.json` and `.md` beside the scorecard. The queue combines scorecard, preflight, packet manifest, top diff bands, and subpart matrix evidence into per-component routing classifications. Latest generated queue: `2026-07-08T14:48:38.576Z`, `0` serial-first, `0` parallel-safe, `8` read-only-review, and `2` monitor. `node --check resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs`, `npm --prefix apps/web/agent-runtime-observer run typecheck`, `npm --prefix apps/web/agent-runtime-observer run build`, and `npm run --silent observer:visual-audit` pass. |
| Read-only subagent review batch | completed | shell/module/analysis/investigation explorer subagents + main agent | `option-e-read-only-subagent-review.md` records the queue-driven review. Shell, module-priority, and analysis lanes remain monitor/read-only. Investigation review converted only `evidence-timeline` toolbar rhythm and `refactor-recommendations` action treatment into narrow write tasks; the previously noted selected-detail top-right affordance is now registered as `overflow-action` and passes in the subpart matrix. |
| Investigation narrow write patch | completed | main agent | `EvidenceTimeline` toolbar filters now stay on one top rail without wrapping `Inspection`; `RefactorRecommendations` restores the visible bordered `작업 생성` action button while preserving `data-slot="recommendation-action"`. `npm --prefix apps/web/agent-runtime-observer run typecheck`, `npm --prefix apps/web/agent-runtime-observer run build`, and `npm run --silent observer:visual-audit` pass. Evidence Timeline remains `96%` / `3.96%`; Refactor Recommendations remains `96%` with pixel diff `4.04%`, a `+0.11%` movement within regression budget. Latest queue remains `0` serial-first, `0` parallel-safe, `8` read-only-review, `2` monitor. |
| Selected-detail overflow action registration | completed | main agent | `SelectedModuleDetail.tsx` now renders a top-right overflow affordance with `data-component="selected-detail-overflow-action"` and `data-slot="selected-overflow-action"`. The JSON and TypeScript component registries require the slot, and the JSON detail selector tracks it as `overflow-action`. `npm --prefix apps/web/agent-runtime-observer run typecheck`, `npm --prefix apps/web/agent-runtime-observer run build`, and `npm run --silent observer:visual-audit` pass; Selected Module Detail remains structural `100%`, masked similarity `96%`, pixel diff `3.97%`, identity coverage `100%`, and `overflow-action` is `1/1 pass`. |
| Remediation completion audit | completed | main agent | `option-e-remediation-completion-audit.md` verifies every completion criterion in this plan against the latest scorecard, preflight, subpart matrix, dispatch queue, packet manifest, screenshots, final audit, and validation commands. All criteria pass under the active `95%` polish threshold. |
| Final visual parity audit | completed | main agent | `option-e-final-visual-parity-audit.md` records the latest scorecard, preflight status, fixed component lanes, tooling/measurement fixes, accepted live/local data deviations, validation commands, and next-loop guidance. |
| Polish-mode remaining drift | accepted/deferred | main agent | latest scorecard keeps all components at structural `100` and every component is at or above the active `95` polish threshold. No required write lane remains under the current threshold. Further visual work is deferred until a stricter threshold is selected; remaining differences are monitor-only or accepted live/local data-state deviations. |

## Completion Criteria

This remediation plan is complete when:

- every packet is either completed, accepted, or explicitly deferred;
- browser validation passes;
- `npm run --silent observer:visual-audit` regenerates scorecard, crops, anatomy, and packets successfully;
- every component has structural score `100`;
- every priority component has masked visual similarity at or above the active mode threshold, or the remaining difference is documented as accepted local/live data-state deviation;
- the latest local workspace screenshot has no unresolved clipping or overlap;
- target/current differences are limited to accepted live/local data-state deviations or actual metric values;
- subagent reports are summarized into a final visual parity audit;
- the final audit records which differences were fixed by component lane, which were fixed by design-token lane, and which were accepted as live/local data deltas.
