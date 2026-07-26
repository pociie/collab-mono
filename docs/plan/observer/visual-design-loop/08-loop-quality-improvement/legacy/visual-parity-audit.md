# Visual Parity Audit

## Purpose

Compare the selected `Option E. Refactor Intelligence Board` direction with the current `Agent Runtime Observer` app screenshot and identify the gaps that the design loop did not catch.

This audit is intentionally not pixel-perfect. It checks whether the implemented app preserves the first-viewport composition, shell placement, density, panel hierarchy, and module-table dominance that made Option E the selected direction.

## Compared Artifacts

- target direction: `../01-style-directions/option-e.png`
- current implementation screenshot: `../07-browser-review/agent-runtime-observer-desktop.png`
- quality plan: `visual-parity-loop-quality-plan.md`

## Summary

The current app implementation contains the expected Option E sections and passes functional browser validation, but it does not yet preserve the visual composition strongly enough.

The largest drift is first-viewport composition. In Option E, the sidebar, top control bar, board header, runtime overview, module priority table, correlation panel, architecture signals, investigation row, and system strip are composed as one dense operational dashboard. In the current app screenshot, large vertical whitespace appears before the operational shell, the topbar reads as a detached middle band, the header and runtime cards are taller, and the module table loses visual dominance.

Overall severity: `major`

Reason: the implemented app still communicates the product and exposes the required sections, but the selected direction's operational work-surface impression is weakened.

## Audit Findings

| Area | Severity | Observation | Correction | Acceptance |
|---|---|---|---|---|
| First viewport | major | The current screenshot shows a large blank upper region before the app shell becomes visually anchored. Option E begins as an immediate dashboard surface. | Remove unintended vertical prelude, keep shell at viewport top, and generate first-viewport screenshots in validation. | Sidebar and topbar are visible at the top of the desktop viewport; runtime overview and module table appear without excessive scroll. |
| Sidebar position | major | Option E sidebar starts at the viewport top and frames the whole screen. Current screenshot shows sidebar content lower in the full-page capture, making the shell feel detached. | Keep `.observer-shell` as the top-level viewport grid and ensure `.workspace-sidebar` starts at `y=0` on desktop. | Desktop measurement reports sidebar top near `0px`; active nav remains visible. |
| Top control bar | major | Option E topbar is compact and immediately adjacent to the main canvas. Current topbar appears as a wide band after the blank upper area and consumes more vertical attention than intended. | Keep closed topbar compact; reduce vertical padding; keep secondary import controls behind disclosure. | Topbar top is near viewport top in the main column and closed height stays within the compact threshold. |
| Page header | major | Current page header is report-like and visually louder than Option E's compact board title. | Reduce header font size, helper copy height, gap, and verdict block padding. | Header supports identity but does not push runtime overview/table down. |
| Runtime overview density | major | Current runtime cards are tall and spacious, delaying the module table. Option E runtime cards are compact decision cards. | Reduce card min-height, padding, sparkline height, metric size, and grid gap. | Runtime overview is scannable and its bottom appears early enough for module priority to enter the first viewport. |
| Module priority dominance | major | The table is present but not dominant in the first screen. Option E makes it the primary work surface. | Increase module panel grid share, reduce surrounding gaps, tighten row/cell density, and preserve selected row treatment. | Module priority panel has a larger area than each secondary analysis panel and is visible in the first viewport. |
| Analysis column hierarchy | minor | Correlation and architecture signals currently read as stacked independent cards. Option E treats them as secondary explanations for table priority. | Compact panel padding and chart height; keep signals aligned with selected module context. | Analysis column remains visible beside the table without overtaking it. |
| Investigation row relationship | major | Selected detail, evidence timeline, and recommendations start too far down, reducing the sense of a connected workflow. | Reduce vertical gap after intelligence grid and compact lower panel headers/cards. | Investigation row begins close enough to read as the next step after selecting a module. |
| Validation coverage | major | Existing validation verifies sections, data linkage, overflow, and responsive order, but not first-viewport visual composition. | Add first-viewport screenshots and composition invariants to app validation. | A future layout drift fails validation or is at least recorded as visual parity evidence. |

## Required Corrections

### Layout Shell

- Keep `observer-shell` as a desktop viewport grid.
- Keep `workspace-sidebar` pinned to the top-left of the viewport.
- Keep `top-control-bar` compact and directly above the dashboard canvas.
- Ensure the dashboard canvas starts immediately after the topbar.
- Avoid any centering or full-height behavior that creates blank space before the shell.

### Density

- Reduce `PageHeader` height and font scale.
- Reduce `RuntimeRiskOverview` card min-height and padding.
- Tighten `ModulePriorityPanel` filter and table row rhythm.
- Compact `analysis-column` panel padding and chart height.
- Reduce the gap before `investigation-grid`.

### Validation

- Generate first-viewport screenshots in addition to full-page screenshots.
- Check approximate sidebar/topbar position.
- Check page header and topbar closed height thresholds.
- Check runtime overview and module table top positions.
- Check module priority panel is larger than secondary analysis panels.

## Accepted Deviations

- The implementation may keep `Agent Runtime Observer` as the H1 instead of `Refactor Intelligence Board`, because the selected direction summary explicitly requires the app identity to remain runtime-led.
- The app may use real functional controls instead of the exact generated topbar labels.
- Mobile may use priority cards instead of the desktop table, as defined in the responsive contract.
- Exact chart point coordinates, generated text labels, and pixel colors are not treated as parity requirements.

## After-Tuning Review Questions

- Does the first viewport read as an operational observer app immediately?
- Can the user decide whether execution is trustworthy within 5 seconds?
- Is module priority visibly the main work surface?
- Do runtime/static correlation and architecture signals explain the table rather than compete with it?
- Does selected detail to evidence to recommendation feel like one investigation workflow?
- Did the design loop gain a check that would have caught the previous drift?

## 2026-07-07 Implementation Result

Status: `pass`

Applied corrections:

- app source was restored into the current branch under `apps/web/agent-runtime-observer`;
- first-viewport screenshots were added to app browser validation;
- visual composition invariants were added for shell anchoring, compact header/topbar, first-viewport hierarchy, and investigation continuity;
- screenshot capture now scrolls to the top before taking desktop/mobile screenshots, preventing sticky shell screenshot drift after keyboard checks;
- desktop topbar was compacted and long action copy was shortened;
- page header, runtime cards, table rows, filters, chart, signal rows, investigation panels, and status strip were tightened;
- desktop intelligence layout now uses Option E's three-column work-surface structure:
  - module priority;
  - runtime/static correlation;
  - architecture signals;
- tablet/mobile retain stacked responsive behavior;
- architecture signal rows now wrap within the narrow third column without causing document-level horizontal overflow.

Generated screenshots:

- `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- `../07-browser-review/agent-runtime-observer-first-viewport-mobile.png`
- `../07-browser-review/agent-runtime-observer-desktop.png`
- `../07-browser-review/agent-runtime-observer-mobile.png`
- `../07-browser-review/agent-runtime-observer-live.png`

Validation commands:

```bash
npm run typecheck --prefix apps/web/agent-runtime-observer
npm run build --prefix apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
```

Results:

- typecheck: pass
- build: pass
- app browser validation: pass
- visual parity shell anchored: pass
- visual parity compact header controls: pass
- visual parity first viewport hierarchy: pass
- visual parity investigation continuity: pass
- combined runtime/static desktop and mobile horizontal overflow: pass

Accepted remaining visual difference:

- The implementation remains `Agent Runtime Observer` first rather than using `Refactor Intelligence Board` as the primary H1. This follows the selected direction summary, which requires the app to read as a runtime observer rather than a generic code quality board.

## 2026-07-07 Loop 1 Shell Parity Result

Status: `pass`

Applied corrections:

- added Loop 0 baseline artifacts and an active iteration queue for the capped five-loop improvement phase;
- changed the app sidebar from a light flat nav to a dark grouped operational sidebar;
- added runtime, architecture, AI inspection, and data/integration sidebar groups;
- changed the closed topbar into a product command bar with project, environment, live state, search, source summary, refresh, alert, user, and operations affordances;
- moved socket URL, workspace path, connect/analyze/disconnect, and import JSON into an `Operations` disclosure so developer controls no longer dominate the first viewport;
- updated browser validation to open `Operations` before import and socket interactions.

Validation commands:

```bash
npm run typecheck --prefix apps/web/agent-runtime-observer
npm run build --prefix apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
```

Results:

- typecheck: pass
- build: pass
- app browser validation: pass
- visual parity shell anchored: pass
- visual parity compact header controls: pass
- visual parity first viewport hierarchy: pass
- visual parity investigation continuity: pass

Generated screenshot:

- `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`

Closed gaps:

- `GAP-SHELL-001`
- `GAP-SHELL-002`
- `GAP-SHELL-003` as accepted product-title deviation

Next loop:

- Loop 2 should address module priority work-surface dominance and richer table parity.

## 2026-07-07 Loop 2 Module Priority Result

Status: `pass`

Applied corrections:

- expanded the module priority validation fixture to 8 visible modules;
- remapped the table toward Option E-like decision columns:
  - runtime risk;
  - context readiness;
  - confidence;
  - blockers;
  - fan-in;
  - fan-out;
  - cycles;
  - hotspot;
  - test ratio;
  - migration debt;
  - action;
- added derived row-level signals so imported runtime/static data can support dense table presentation without broad backend contract changes;
- tightened module table font, padding, column widths, selected-row treatment, and single-line truncation;
- adjusted the intelligence grid so module priority is the dominant first-viewport work surface and secondary panels support the selected row.

Validation commands:

```bash
npm run typecheck --prefix apps/web/agent-runtime-observer
npm run build --prefix apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
```

Results:

- typecheck: pass
- build: pass
- app browser validation: pass
- first-viewport screenshot review: pass

Generated screenshot:

- `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`

Closed gaps:

- `GAP-TABLE-001`
- `GAP-TABLE-002`
- `GAP-ANALYSIS-001`

Next loop:

- Loop 3 should stop tuning table density and address the remaining `disconnected-workflow` problem across selected module detail, evidence timeline, and recommendations.

## 2026-07-07 Loop 3 Investigation Workflow Result

Status: `pass`

Applied corrections:

- added selected-module detail tabs to make the detail panel read closer to the Option E source component;
- added a selected-row workflow bridge so the chosen module visibly drives evidence and recommendations;
- added evidence filter chips and source labels to preserve runtime/static/inspection trace rhythm;
- reframed recommendation cards as an action queue with impact, effort, rationale, evidence references, and `작업 생성` actions;
- kept inspect/debug source detail inside the evidence timeline as a secondary affordance.

Validation commands:

```bash
npm run typecheck --prefix apps/web/agent-runtime-observer
npm run build --prefix apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
```

Results:

- typecheck: pass
- build: pass
- app browser validation: pass
- first-viewport screenshot review: pass

Generated screenshot:

- `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`

Closed gaps:

- `GAP-INVEST-001`
- `GAP-REC-001`

Next loop:

- Loop 4 should run one full milestone review, refresh screenshot evidence, and close or terminally classify remaining status/validation gaps without starting a sixth loop.

## 2026-07-07 Loop 4 Milestone Review Result

Status: `closed-with-blocked-external-gateway`

Milestone result:

- observer app visual parity validation: pass;
- Option E static browser validation: pass;
- loop package check: pass with 4 existing `00-brief.md` warnings;
- loop link check: pass;
- real-gateway validation: blocked before observer checks by `apps/components/chat-gateway` build errors.

Validation commands:

```bash
npm run typecheck --prefix apps/web/agent-runtime-observer
npm run build --prefix apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-option-e-browser.cjs
python3 resources/artifacts/loop-architecture/scripts/check_loop_package.py resources/plan/observer/visual-design-loop
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/observer/visual-design-loop
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs
```

Results:

- typecheck: pass;
- build: pass;
- app browser validation: pass;
- Option E browser validation: pass;
- package check: pass, warnings only;
- link check: pass;
- real-gateway validation: blocked by chat-gateway build errors, including missing `@collab/feature-*` modules and TypeScript `implicit any` errors.

Generated screenshots:

- `../07-browser-review/agent-runtime-observer-desktop.png`
- `../07-browser-review/agent-runtime-observer-mobile.png`
- `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`
- `../07-browser-review/agent-runtime-observer-first-viewport-mobile.png`

Closed or terminal gaps:

- `GAP-STATUS-001`: closed;
- `GAP-VALIDATION-001`: closed;
- `GAP-GATEWAY-001`: blocked external gateway contract/build issue.

Final five-loop assessment:

- The implemented UI now substantially matches Option E's selected direction at the shell, primary table, secondary analysis, and investigation/recommendation workflow levels.
- Remaining real-gateway proof is outside this visual parity phase because the gateway build fails before the observer app can connect.
- Do not start a sixth loop without explicit user approval and a revised plan.

## 2026-07-07 Region Polish Midpoint Review RP-01 Through RP-05

Status: `pass`

Scope:

- RP-01 topbar height / controls / spacing;
- RP-02 page title area;
- RP-03 runtime risk card rhythm;
- RP-04 module table header;
- RP-05 module table rows / column density.

Applied corrections:

- topbar now reads as compact product command rhythm with project, environment, live/time/auto-refresh, search, and right command cluster;
- board header restores `Refactor Intelligence Board` as visible framing while keeping `Agent Runtime Observer` as the validated H1;
- runtime overview now uses a denser seven-card decision strip;
- module table filters and headers now follow risk-level table semantics closer to Option E;
- module rows and action cells are more compact while preserving all 8 visible rows and selected-module linkage.

Validation commands:

```bash
npm run typecheck --prefix apps/web/agent-runtime-observer
npm run build --prefix apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
```

Results:

- typecheck: pass;
- build: pass;
- app browser validation: pass;
- screenshot evidence refreshed: `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`.

Remaining region polish focus:

- RP-06 should address runtime/static correlation chart sizing and axis labeling;
- RP-07 should address architecture signal card height;
- RP-08 and RP-09 should polish lower workflow panels;
- RP-10 should run the final full milestone review.

## 2026-07-07 Region Polish Final Review RP-06 Through RP-10

Status: `closed`

Scope:

- RP-06 runtime/static correlation chart size and axis labeling;
- RP-07 architecture signal card height;
- RP-08 selected module detail panel;
- RP-09 recommendation card metadata;
- RP-10 bottom status strip and milestone review.

Applied corrections:

- correlation chart gained stronger analytical presence, clearer axis labels, selected point emphasis, and less dominant insight rows;
- architecture signal cards now use compact label/value rows with shorter helper copy;
- selected module detail panel now uses denser tabs, verdict, fact grid, and issue rows;
- recommendation cards now read as action cards with the `작업 생성` button in the header row and compact metadata/evidence chips;
- bottom status strip now reads more like a compact telemetry bar instead of separate vertical mini-cards.

Validation commands:

```bash
npm run typecheck --prefix apps/web/agent-runtime-observer
npm run build --prefix apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/observer/visual-design-loop
```

Results:

- typecheck: pass;
- build: pass;
- app browser validation: pass;
- loop link check: pass;
- screenshot evidence refreshed:
  - `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`;
  - `../07-browser-review/agent-runtime-observer-first-viewport-mobile.png`;
  - `../07-browser-review/agent-runtime-observer-desktop.png`;
  - `../07-browser-review/agent-runtime-observer-mobile.png`.

Final region-polish assessment:

- `RP-01` through `RP-10` are terminal and summarized in this audit;
- no additional `RP-11` loop should start without explicit user approval and a revised plan;
- remaining Option E deviations are now smaller region-level visual/content differences rather than first-viewport shell or primary-workflow drift.

## 2026-07-07 PIV-02 Post-Information Visual Refresh

Status: `closed`

Scope:

- Step 1 information/output parity remained locked;
- Step 2 routed the remaining mismatch to layout, density, and implementation CSS;
- Step 3 used a single-owner CSS patch rather than React/data changes;
- Step 4 reviewed refreshed screenshots and validation output.

Applied corrections:

- reduced sidebar width from `236px` to `205px`;
- reduced closed topbar height from `56px` to `45px`;
- tightened dashboard gutters, page header, runtime card rhythm, table cell padding, chart height, signal rows, evidence rows, recommendation cards, and status cells;
- fixed desktop investigation panels to a `360px` scrollable work surface so the status strip appears in the first viewport like the Option E source composition.

Validation commands:

```bash
npm run typecheck --prefix apps/web/agent-runtime-observer
node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs
```

Results:

- typecheck: pass;
- app browser validation: pass;
- screenshot evidence refreshed:
  - `../07-browser-review/agent-runtime-observer-first-viewport-desktop.png`;
  - `../07-browser-review/agent-runtime-observer-desktop.png`.

Remaining accepted differences:

- `Agent Runtime Observer` remains the H1 with `Refactor Intelligence Board` as the board framing text;
- current fixture values remain product-specific equivalents rather than exact generated-image values;
- lower investigation panels scroll when content exceeds the fixed work-surface height.

## 2026-07-07 PIV-03 Phase Milestone

Status: `closed`

Validation commands:

```bash
npm run build --prefix apps/web/agent-runtime-observer
python3 resources/artifacts/loop-architecture/scripts/check_loop_links.py resources/plan/observer/visual-design-loop
```

Results:

- build: pass;
- loop link check: pass;
- no `PIV-04` should start without explicit approval and a revised cap.
