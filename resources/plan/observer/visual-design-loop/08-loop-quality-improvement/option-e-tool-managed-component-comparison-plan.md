# Option E Tool-Managed Component Comparison Plan

## Purpose

This plan defines how `apps/web/agent-runtime-observer/` should be reorganized so a custom tool can manage visual parity work against `resources/plan/observer/visual-design-loop/01-style-directions/option-e.png`.

The goal is not only to give humans clearer refactoring guidance. The goal is to make the app readable by tools as a set of stable, comparable component units. A tool should be able to:

- find each component in the DOM;
- capture its current visual crop;
- compare it to the target component crop;
- inspect its slots, geometry, density, typography, and state semantics;
- ignore dynamic metric values when values are not the target of the task;
- produce a component scorecard;
- route the next remediation task to the smallest useful component packet.

This plan intentionally separates tool-managed component comparison from the completed remediation packet plan in `option-e-component-subagent-remediation-plan.md`.

## Source Inputs

| Input | Path |
|---|---|
| Target image | `resources/plan/observer/visual-design-loop/01-style-directions/option-e.png` |
| Current app | `apps/web/agent-runtime-observer/` |
| Existing remediation plan | `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-subagent-remediation-plan.md` |
| Browser validation script | `resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-app.cjs` |
| Component audit | `resources/plan/observer/visual-design-loop/02-design-system/component-foundation/option-e-component-information-audit.md` |
| Information/typography contract | `resources/plan/observer/visual-design-loop/02-design-system/component-foundation/option-e-information-and-typography-contract.md` |

## Core Principle

Component boundaries should be chosen by tool-comparable units, not only by implementation ownership.

A good tool-managed component unit has:

- a target crop in `option-e.png`;
- a stable DOM selector in the current app;
- stable required `data-slot` markers;
- value masking rules for dynamic values;
- an anatomy snapshot schema;
- a scorecard entry;
- a remediation packet route.

If a proposed component cannot be cropped, selected, measured, and scored independently, it is not yet a useful unit for this workflow.

## Target Component Taxonomy

The target image should be split into the following comparison hierarchy.

```text
Option E Target
├─ Shell
│  ├─ Sidebar Navigation
│  └─ Global Command Bar
├─ Runtime Overview
│  └─ Runtime Metric Cards
├─ Intelligence Row
│  ├─ Module Priority Table
│  ├─ Runtime + Static Correlation
│  └─ Architecture Signals
├─ Investigation Row
│  ├─ Selected Module Detail
│  ├─ Evidence Timeline
│  └─ Refactor Recommendations
└─ System Status Strip
```

## Tool-Managed Component Registry

Create and maintain a registry that custom tools can read.

Recommended path:

- `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-comparison-registry.json`

The registry should describe each comparable unit.

Required fields:

| Field | Purpose |
|---|---|
| `id` | Stable component id used in scorecards and task routing |
| `group` | Top-level group such as `shell`, `runtime`, `analysis`, `investigation`, `status` |
| `label` | Human-readable component name |
| `selector` | Stable DOM selector in the current app |
| `targetCrop` | Pixel rectangle clipped from `option-e.png` |
| `requiredSlots` | Required `data-slot` markers inside the component |
| `dynamicSlots` | Slots whose values may change and should be masked for visual comparison |
| `comparison` | Optional list of comparison dimensions for future scoring |
| `packetRoute` | Optional remediation packet id or subagent route |

Example shape:

```json
{
  "id": "module-priority-table",
  "group": "module-priority",
  "label": "Module Priority Table",
  "selector": "[data-component='module-priority-table']",
  "targetCrop": { "x": 226, "y": 239, "width": 663, "height": 350 },
  "requiredSlots": ["module-primary", "module-secondary"],
  "dynamicSlots": ["module-secondary"],
  "comparison": ["geometry", "row-density", "badge-style", "selected-state"],
  "packetRoute": "Packet D"
}
```

## Required DOM Contract

The app must expose stable component roots.

| Component ID | Required Selector |
|---|---|
| `shell-sidebar` | `[data-component='shell-sidebar']` |
| `shell-command-bar` | `[data-component='shell-command-bar']` |
| `runtime-risk-overview` | `[data-component='runtime-risk-overview']` |
| `module-priority-table` | `[data-component='module-priority-table']` |
| `runtime-static-correlation` | `[data-component='runtime-static-correlation']` |
| `architecture-signals` | `[data-component='architecture-signals']` |
| `selected-module-detail` | `[data-component='selected-module-detail']` |
| `evidence-timeline` | `[data-component='evidence-timeline']` |
| `refactor-recommendations` | `[data-component='refactor-recommendations']` |
| `system-status-strip` | `[data-component='system-status-strip']` |

The app must also preserve existing slot markers used by the current validations:

- runtime cards: `metric-label`, `metric-value`, `metric-helper`, `metric-detail`, `metric-sparkline`;
- table: `module-primary`, `module-secondary`;
- architecture signals: `signal-label`, `signal-value`, `signal-helper`;
- selected detail: `selected-identity`, `selected-secondary`, `detail-tabs`, `selected-verdict`, `proposed-action`, `fact-grid`, `key-issues`;
- evidence timeline: `event-source`, `event-title`, `event-summary`, `event-time`;
- recommendations: `recommendation-label`, `recommendation-title`, `recommendation-impact`, `recommendation-effort`, `recommendation-rationale`, `recommendation-action`, `recommendation-evidence-count`;
- status strip: `status-label`, `status-value`, `status-helper`.

## Component File Separation Plan

The current UI can be made more tool-friendly by gradually splitting `OptionEBoard.tsx` into component folders. This should be done after selectors and registry are stable, because tool comparison relies on the DOM contract rather than file layout.

Recommended target structure:

```text
apps/web/agent-runtime-observer/src/
├─ components/
│  ├─ OptionEBoard.tsx
│  ├─ shell/
│  │  ├─ WorkspaceSidebar.tsx
│  │  └─ GlobalCommandBar.tsx
│  ├─ runtime/
│  │  ├─ RuntimeRiskOverview.tsx
│  │  └─ RuntimeMetricCard.tsx
│  ├─ module-priority/
│  │  └─ ModulePriorityTable.tsx
│  ├─ analysis/
│  │  ├─ RuntimeStaticCorrelation.tsx
│  │  └─ ArchitectureSignals.tsx
│  ├─ investigation/
│  │  ├─ SelectedModuleDetail.tsx
│  │  ├─ EvidenceTimeline.tsx
│  │  └─ RefactorRecommendations.tsx
│  └─ status/
│     └─ SystemStatusStrip.tsx
├─ contracts/
│  ├─ optionEComponentRegistry.ts
│  ├─ optionEValueMasking.ts
│  └─ optionEAnatomySchema.ts
└─ styles/
   ├─ tokens.css
   ├─ shell.css
   ├─ runtime.css
   ├─ module-priority.css
   ├─ analysis.css
   ├─ investigation.css
   └─ status.css
```

Split rule:

- first split pure presentational components with narrow props;
- keep view-model derivation and socket/local state behavior outside presentational components;
- do not change selectors or slots during file moves;
- run the component comparison scorecard after every split;
- if a file split changes a component crop, route that component to a focused comparison review before making styling changes.

## Target Crop Artifacts

Target crops should be generated from `option-e.png`, not hand-created.

Recommended generated path:

```text
resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/target/
├─ shell-sidebar.png
├─ shell-command-bar.png
├─ runtime-risk-overview.png
├─ module-priority-table.png
├─ runtime-static-correlation.png
├─ architecture-signals.png
├─ selected-module-detail.png
├─ evidence-timeline.png
├─ refactor-recommendations.png
└─ system-status-strip.png
```

Current app crops should be captured from registry selectors:

```text
resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/current/
├─ shell-sidebar.png
├─ shell-command-bar.png
├─ runtime-risk-overview.png
├─ module-priority-table.png
├─ runtime-static-correlation.png
├─ architecture-signals.png
├─ selected-module-detail.png
├─ evidence-timeline.png
├─ refactor-recommendations.png
└─ system-status-strip.png
```

## Value Masking Rules

The target uses mock values and the app can use live/local metrics. Comparison must ignore dynamic values unless the task explicitly asks for fixture parity.

Mask these kinds of values:

- metric values;
- percentages;
- timestamps;
- alert counts;
- table numeric cells;
- dynamic helper text derived from local/live data;
- evidence times;
- selected module counts when they are live/local.

Do not mask:

- component labels;
- required section titles;
- status category names;
- affordance labels such as search, settings, action creation;
- icon/button structure;
- layout, spacing, borders, and tone surfaces.

## Anatomy Snapshot Schema

The browser review should write an anatomy snapshot that a tool can inspect without reading screenshots.

Recommended artifact:

- `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-anatomy.json`

Minimum schema per component:

```json
{
  "id": "module-priority-table",
  "group": "module-priority",
  "selector": "[data-component='module-priority-table']",
  "exists": true,
  "visible": true,
  "rect": { "top": 239, "left": 227, "width": 710, "height": 350 },
  "slots": {
    "module-primary": { "count": 8, "visibleCount": 8 },
    "module-secondary": { "count": 8, "visibleCount": 8 }
  },
  "requiredSlotsPass": true,
  "typography": {
    "fontSize": "11px",
    "fontWeight": "400"
  }
}
```

Future schema additions:

- row heights;
- badge sizes;
- action button sizes;
- selected/hover/focus states;
- overflow and clipping;
- computed color tokens;
- crop diff percentage;
- typography role compliance.

## Component Scorecard

The scorecard is the primary handoff object for custom tools and subagents.

Recommended artifacts:

- `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-scorecard.json`
- `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-scorecard.md`

Initial score dimensions:

| Dimension | Meaning |
|---|---|
| Root | registry selector exists and is visible |
| Slots | required slots exist and are visible |
| Current Crop | current component crop was captured |
| Target Crop | target crop was generated from `option-e.png` |

Future score dimensions:

| Dimension | Meaning |
|---|---|
| Geometry | current crop bounds match expected region tolerance |
| Typography | computed typography matches role ranges |
| Density | row/card/control density is within contract |
| State | selected, hover, disabled, local/live semantics match contract |
| Pixel Diff | masked current crop is visually close to target crop |
| Routing Priority | high/medium/low remediation priority |

## Tool Execution Command

Provide a single command for tools and humans:

```bash
npm run observer:visual-audit
```

For JSON consumers, use:

```bash
npm run --silent observer:visual-audit
```

The command should:

1. run the app in a deterministic browser-review state;
2. set the expected workspace/data state;
3. capture full-page and first-viewport screenshots;
4. capture value-insensitive screenshot;
5. generate target component crops;
6. generate current component crops;
7. generate anatomy JSON;
8. generate scorecard JSON/Markdown;
9. fail if required component selectors, slots, or crops are missing.

## Custom Tool Workflow

A custom tool should execute this loop:

1. Read `option-e-component-comparison-registry.json`.
2. Run `npm run --silent observer:visual-audit`.
3. Read `component-scorecard.json`.
4. If any score is below `100%`, route that component to a structural remediation packet.
5. If all scores are `100%`, inspect current/target crops or future pixel diff output.
6. Classify each mismatch:
   - design-token drift;
   - component-anatomy drift;
   - information-slot drift;
   - layout/geometry drift;
   - capture-state drift;
   - accepted local-mode deviation.
7. Generate a focused work packet for one component group.
8. Re-run only the affected component capture when available, then run the full audit before closure.

## Parallel Execution Model

Parallel work should be organized around component groups and read-only artifacts. Shared contracts and final validation must remain serial so tools do not create conflicting selector, slot, or token definitions.

Good parallel candidates:

| Work Area | Parallel Unit | Why It Is Safe |
|---|---|---|
| Target crop extraction review | component id or component group | reads `option-e.png` and writes/reviews isolated crop metadata |
| Current crop capture | component id | each crop writes to a unique output path after selectors are stable |
| Anatomy snapshot inspection | component id | each inspector can measure slots, rects, typography, and density independently |
| File-level component separation | component group | shell, runtime, module-priority, analysis, investigation, and status can move into separate folders with disjoint write scopes |
| Pixel diff scoring | component id | masked diff reads generated crops and writes per-component score entries |
| Remediation packet generation | failing component group | packet generation can be parallel before final dedupe and priority ordering |
| Documentation evidence collection | artifact type | crop, anatomy, scorecard, and route evidence can be collected independently |

Required serial gates:

- freeze registry ids, selectors, required slots, and target crop coordinates before parallel component work begins;
- keep shared contracts such as `optionEComponentRegistry.ts`, `optionEValueMasking.ts`, `optionEAnatomySchema.ts`, and base design tokens under a single owner at a time;
- aggregate scorecards, packet priorities, and duplicated recommendations in one final pass;
- run the full `npm run --silent observer:visual-audit` command after all parallel lanes merge;
- validate local/live state semantics separately from visual parity after UI work lands.

Suggested lane map:

| Lane | Write Scope | Component Scope |
|---|---|---|
| Lane A: Shell | `components/shell/`, `styles/shell.css` | `shell-sidebar`, `shell-command-bar` |
| Lane B: Runtime | `components/runtime/`, `styles/runtime.css` | `runtime-risk-overview`, runtime metric cards |
| Lane C: Module Priority | `components/module-priority/`, `styles/module-priority.css` | `module-priority-table` |
| Lane D: Analysis | `components/analysis/`, `styles/analysis.css` | `runtime-static-correlation`, `architecture-signals` |
| Lane E: Investigation | `components/investigation/`, `styles/investigation.css` | `selected-module-detail`, `evidence-timeline`, `refactor-recommendations` |
| Lane F: Status | `components/status/`, `styles/status.css` | `system-status-strip` |

Every parallel work packet should include:

- component ids and target crop paths;
- allowed write scope;
- forbidden shared files;
- required slots and dynamic slots;
- expected artifact paths;
- local validation command;
- merge gate owner.

## Implementation Phases

### Phase 1. Registry And Stable Selectors

Deliverables:

- registry JSON;
- stable `data-component` roots;
- required slot contract documented;
- visual audit command.

Acceptance:

- all registered selectors exist;
- all required slots exist;
- `component-scorecard.md` is generated;
- browser validation passes.

### Phase 2. File-Level Component Separation

Deliverables:

- shell, runtime, module-priority, analysis, investigation, and status components split into folders;
- no selector or slot changes;
- no behavioral changes to socket/local/import data flow.

Acceptance:

- typecheck passes;
- browser validation passes;
- all current component crops are still generated;
- scorecard remains green.

### Phase 3. Contract Modules

Deliverables:

- app-local TypeScript contracts for registry ids, slot names, and masking rules;
- validation script reads generated or shared contract data where practical;
- documented mapping from component id to remediation packet.

Acceptance:

- custom tools can inspect the contract without parsing React source;
- registry ids and DOM selectors stay synchronized;
- missing or renamed slots fail validation.

### Phase 4. Pixel Diff And Similarity Scoring

Deliverables:

- masked current crop comparison against target crop;
- per-component diff percentage;
- warning thresholds before blocking thresholds;
- scorecard includes `visualDiff`, `priority`, and `suggestedRoute`.

Acceptance:

- dynamic values are masked before diffing;
- exact metric values do not affect diff score;
- scorecard can identify the highest-priority visual mismatch.

### Phase 5. Tool-Generated Remediation Packets

Deliverables:

- scorecard-to-packet generator;
- component-specific subagent prompt templates;
- output packet includes owner, write scope, target crop, current crop, failing dimensions, and validation command.

Acceptance:

- a tool can produce a bounded packet without asking a human to manually inspect the whole page;
- packet scope maps to one component group;
- full audit must pass before packet closure.

## Initial Execution Order

Recommended order:

1. Phase 1A: serial registry, selector, slot, and crop-coordinate freeze.
2. Phase 1B: parallel read-only crop/anatomy review by component id.
3. Phase 2A: serial shared prop/type boundary agreement for extracted components.
4. Phase 2B: parallel file-level component separation by lane A-F.
5. Phase 3A: serial shared contract module ownership.
6. Phase 3B: parallel component inspector implementation where inspectors write isolated entries.
7. Phase 4: parallel masked crop diff scoring by component id, followed by serial scorecard aggregation.
8. Phase 5: parallel remediation packet generation by failing component group, followed by serial dedupe and priority routing.

Do not start Phase 4 until Phase 1 artifacts are stable. Pixel diff without stable selectors and masking rules will produce noisy work.

## Risks And Guardrails

| Risk | Guardrail |
|---|---|
| Tool compares dynamic values as visual drift | enforce value masking before crop diff |
| File split changes visual output | run scorecard after each extracted component |
| Registry and DOM drift apart | fail validation when registered selector or required slot is missing |
| Scorecard says green while visual mismatch remains | add future pixel diff and dimension-specific scores |
| Target crop coordinates become stale | regenerate target crops only from `option-e.png` and registry coordinates |
| Over-fragmented components create tiny noisy tasks | route by component group unless a repeated subcomponent is clearly reusable |
| Local analysis is mistaken for live socket state | keep local/live semantics tests in the audit |

## Current Status

| Area | Status | Evidence |
|---|---|---|
| Registry JSON | complete | `option-e-component-comparison-registry.json` defines 10 components with selectors, slots, target crops, masks, comparison dimensions, and packet routes |
| Stable component selectors | complete | current app exposes all registered top-level `data-component` roots and audit fails if roots or required slots are missing |
| Component crops | complete | visual audit generates `component-comparison/current`, `component-comparison/target`, and `component-comparison/target-masked` from the real `option-e.png` |
| Anatomy JSON | complete | visual audit generates `component-anatomy.json` with geometry, slot, visibility, and typography evidence |
| Scorecard | complete | visual audit generates `component-scorecard.json` and `.md` with structural contract score, masked visual similarity, route, visual diff, and priority checks |
| Parallel execution model | documented | component lanes and serial gates are defined in this plan |
| File-level component separation | complete for registered components | shell sidebar/command bar, runtime overview, module-priority table, analysis panels, investigation panels, and status strip moved to component folders; `OptionEBoard.tsx` now composes lanes |
| Contract modules | complete | app-local TS contracts under `apps/web/agent-runtime-observer/src/contracts/` cover registry ids, target masks, value masking, anatomy, score dimensions, and remediation packets |
| Pixel diff scoring | complete | scorecard computes per-component masked crop diff, structural score, masked visual similarity, and priority against real `option-e.png` crops; registry includes target-region value masks |
| Tool-generated packets | complete | visual audit generates `component-remediation-packets/packet-manifest.json` plus per-component JSON/Markdown packets with owner, write scope, failing dimensions, validation commands, and subagent prompt templates; current actionable queue is empty |

## Completion Criteria

This plan is complete when:

- the app is split into tool-comparable component files without losing selectors or slots;
- registry, masking rules, and anatomy schema are treated as durable contracts;
- `npm run --silent observer:visual-audit` produces crops, anatomy JSON, scorecard JSON, and scorecard Markdown;
- scorecard includes structural and masked visual similarity dimensions;
- a custom tool can route the next remediation task from scorecard output without manual full-screen inspection;
- local/live state semantics remain validated separately from visual parity.
