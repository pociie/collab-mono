# Design Editor Patch Loop Plan

## Status

Draft plan for the next design editor patch loop.

Current implementation slice:

- `designEditor.discoverApps`, `designEditor.getEditableModel`,
  `designEditor.getQueue`, `designEditor.getPreview`,
  `designEditor.enqueueRequest`, `designEditor.planBatch`,
  `designEditor.createPreviewPatch`, `designEditor.reviewPreview`,
  `designEditor.exportSourcePlan`, `designEditor.validateRun`, and
  `designEditor.getNextActions` have been added as MCP tools in
  `artifacts/mcp/collab-agent-mcp/src/tools/design-editor-tools.ts`.
- The tools are registered from
  `artifacts/mcp/collab-agent-mcp/src/server.ts`.
- `DesignEditorAppAdapter` and the first observer artifact adapter have been
  added under `artifacts/mcp/collab-agent-mcp/src/design-editor/`.
- A first UI simplification slice has been applied in
  `apps/web/agent-runtime-observer/src/components/design-editor/`:
  local settings-style primitives now separate primary design controls from the
  request queue and secondary operational diagnostics.
- The shared primitive boundary is documented in
  `resources/plan/observer/design-editor-patch-loop/plans/shared-primitive-boundary.md`,
  so the current observer-local bridge can remain compatible with
  `apps/web/react` settings primitives without importing another app's internal
  source tree.
- Validation: `npm --prefix artifacts/mcp/collab-agent-mcp run build` passes.
- Validation: `npm --prefix apps/web/agent-runtime-observer run typecheck` and
  `npm --prefix apps/web/agent-runtime-observer run build` pass.
- Browser smoke: `npm --prefix apps/web/agent-runtime-observer run
  design-editor:smoke-overlay` passes against `?designEditor=1` and verifies the
  primary design settings section, request queue section, opened operational
  diagnostics, overlay target selection, live queue snapshot, and preview review
  transitions. The smoke now also captures
  `design-editor-overlay-smoke.png`, records 3 measurable top-level editor
  blocks, reports top-level panel overlap count `0`, and reports visible control
  text overflow count `0`.
- Artifact schema validation:
  `npm --prefix apps/web/agent-runtime-observer run
  design-editor:validate-artifact-schemas` passes after adding the new overlay
  smoke UI-structure assertions to
  `design-editor-overlay-smoke.schema.json`; the current report validates 39
  artifacts against 37 schemas with 0 failures.
- Adapter smoke: the built observer adapter reads 6 editable nodes, 6 visible
  control groups, 2 queue requests, 7 queue tasks, 1 batch, and complete
  next-action/completion state.
- Enqueue smoke: a temporary workspace copy confirms the observer adapter can add
  an MCP queue request, increment request count from 2 to 3, generate a target
  task, and reference that task from a batch while leaving source apply gated.
- Batch smoke: the observer adapter reads 7 queued tasks, classifies all 7 as
  serial-required, returns 1 batch, reports 4 shared write-scope conflicts, and
  keeps `sourceApplyAllowed=false`.
- Preview smoke: a temporary workspace copy confirms the observer adapter can add
  a reversible MCP preview patch, start it in `pending-review`, update it to
  `rejected`, and keep it out of source patch planning.
- Source/validation smoke: the observer adapter reads source plan summary with
  51 operations, approval `approved`, 7 source work packets, validation `pass`,
  31/31 checks passed, and schema failure count 0.

This document is source-managed planning. Generated run evidence should continue
to live under `resources/artifacts/design-editor/`.

## Request Summary

The next design editor iteration should:

1. move reusable design editor operations into MCP tools under
   `artifacts/mcp/collab-agent-mcp/src/tools/`;
2. keep application-specific behavior behind adapters so multiple apps can use
   the same design editor tool surface;
3. simplify the design editor UI so visible controls focus on design settings,
   style settings, and design-system settings only;
4. provide component-specific editable controls similar to modern design editing
   panels, without exposing internal validation, source-apply, queue, or MCP
   configuration as primary user controls;
5. align both `apps/web/agent-runtime-observer/` and the design editor UI with
   the shared design system primitives already present in `apps/web/react/`;
6. use a parallel agent architecture where work scopes are independent, with
   coordinator-owned integration and validation.

## Evidence Read

| Area | Evidence | Finding |
|---|---|---|
| MCP tool host | `artifacts/mcp/collab-agent-mcp/src/server.ts` and `src/tools/*.ts` | Tools are registered by feature module through `register*Tools(server, context)`, use `zod` schemas, and return JSON payloads with `toolResult` / `toolError`. |
| current embedded editor | `apps/web/agent-runtime-observer/src/components/design-editor/DesignPreviewProvider.tsx` | Editor state, preview controls, queue persistence, preview review, source plan generation, and overlay handling are embedded in the observer app. |
| design editor artifacts | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/` | Queue, preview, source apply, approval, visual audit, score delta, and completion artifacts already exist and can become MCP tool inputs/outputs. |
| shared React design system | `apps/web/react/src/features/layout/frame/SettingsPanel*.tsx`, `apps/web/react/src/features/display/design/`, `plans/shared-primitive-boundary.md` | There are reusable settings panel primitives, mode/color/font/sidebar controls, and AppFrame layout patterns suitable for the editor shell; the current slice uses a documented observer bridge until a stable shared package exists. |
| loop architecture | `resources/artifacts/loop-architecture/` | The loop should use one-slice execution, explicit context contract, report-only checks first, and validation before completion. |
| visual parity loop | `resources/artifacts/agent-loop/design/visual-parity-remediation/` | Parallel remediation should follow bounded packets, dispatch queue, and validation synthesis rather than freeform UI edits. |

## Target Architecture

```text
MCP Design Editor Tools
  artifacts/mcp/collab-agent-mcp/src/tools/design-editor-tools.ts
    - designEditor.discoverApps
    - designEditor.getEditableModel
    - designEditor.getQueue
    - designEditor.enqueueRequest
    - designEditor.planBatch
    - designEditor.createPreviewPatch
    - designEditor.reviewPreview
    - designEditor.exportSourcePlan
    - designEditor.getNextActions
    - designEditor.validateRun

Application Adapter Contract
  apps/<app>/.../design-editor-adapter.ts
    - appId
    - editable model provider
    - selector and slot provider
    - preview adapter
    - queue adapter
    - source apply adapter
    - validation adapter

Shared UI Shell
  apps/web/react design primitives
    - SettingsPanel
    - SettingsRow / SettingsRadio / SettingsSelect / SettingsColor
    - AppFrame / Topbar / Sidebar conventions
    - display design controls

Pilot App Adapter
  apps/web/agent-runtime-observer/
    - wraps existing DesignPreviewProvider behavior
    - exposes only design-facing controls in the visible editor
    - keeps internal source approval and validation in review/details panels
```

## MCP Tool Boundary

The MCP tool should own orchestration and artifact operations, not app DOM
knowledge.

| Tool Responsibility | Description | App Adapter Responsibility |
|---|---|---|
| discover apps | list registered design-editor adapters and capabilities | provide app id, label, supported components |
| read editable model | return component, slot, token, layout, and state editability | map app source/contracts to editable nodes |
| queue request | normalize user edit request into a design edit request | validate target component ids and property ids |
| plan batch | split request into tasks and serial/parallel batches | provide write scopes and conflict hints |
| create preview patch | ask adapter to produce reversible preview state | map properties to runtime CSS variables or props |
| review preview | accept, reject, or reset preview patches | preserve runtime values and source approval state |
| export source plan | produce bounded source patch plan | map preview state to file operations |
| get next actions | read approval/validation state | expose app-specific gate artifacts |
| validate run | run or read schema, smoke, visual audit, test/typecheck/build evidence | provide commands and artifact paths |

### Proposed MCP Tools

| Tool | Input | Output | Notes |
|---|---|---|---|
| `designEditor.discoverApps` | optional `workspaceRoot` | app adapter list | Read-only. |
| `designEditor.getEditableModel` | `appId`, optional `runId` | editable nodes and visible control groups | Hides internal controls by default. |
| `designEditor.getQueue` | `appId`, `runId` | requests, tasks, batches, source work packet summary | Read-only queue inspection. |
| `designEditor.enqueueRequest` | `appId`, request text, target ids, property ids | queued request and batch preview | Writes queue artifact or adapter queue state. |
| `designEditor.planBatch` | `appId`, `runId`, request ids | batch plan and conflict matrix | Serializes shared write scopes. |
| `designEditor.createPreviewPatch` | `appId`, node id, property values | reversible preview patch | No source write. |
| `designEditor.reviewPreview` | `appId`, patch id, decision | preview review report | Accepted preview can feed source plan. |
| `designEditor.exportSourcePlan` | `appId`, run id | source patch plan | Approval required before destructive apply. |
| `designEditor.getNextActions` | `appId`, run id | next action report | Helps UI show concise next step. |
| `designEditor.validateRun` | `appId`, run id, mode | validation report | May call app commands through adapter-approved command list. |

## Adapter Contract

Each app should implement a design editor adapter instead of embedding all editor
logic in its page component.

```ts
export interface DesignEditorAppAdapter {
  appId: string;
  label: string;
  capabilities: DesignEditorCapability[];
  getEditableModel(): Promise<EditableDesignModel>;
  getVisibleControlModel(input: VisibleControlInput): Promise<VisibleControlModel>;
  getQueue(input: QueueInput): Promise<DesignQueueSnapshot>;
  enqueueRequest(input: EnqueueDesignRequestInput): Promise<DesignQueueSnapshot>;
  planBatch(input: BatchPlanInput): Promise<DesignBatchPlan>;
  createPreviewPatch(input: PreviewPatchInput): Promise<PreviewPatch>;
  reviewPreview(input: PreviewReviewInput): Promise<PreviewReviewReport>;
  exportSourcePlan(input: SourcePlanInput): Promise<SourcePatchPlan>;
  getValidationState(input: ValidationInput): Promise<DesignValidationState>;
}
```

### Adapter Rules

- Runtime data, metric values, trace text, timestamps, and alert counts are not
  editable design settings.
- A visible control must map to a component contract field, token, layout rule,
  slot presentation rule, or interaction state.
- Internal tool settings stay in diagnostics, not in the primary editor control
  panel.
- Source apply remains approval-gated and separate from live preview.
- An adapter may be read-only for apps that do not yet support preview or source
  apply.

## Visible Editor UI Policy

The current editor has useful internal state, but not all of it should be visible
as a design control.

### Visible In Primary Editor

| Control Group | Examples |
|---|---|
| component selection | component tree, slot/subpart selector, repeated target selector |
| typography | family role, scale, weight role, line-height rhythm |
| color and surface | theme role, accent role, severity color role, surface layer |
| density and rhythm | row height, card padding, gap, compact/default/comfortable modes |
| layout | min width, column ratio, chart card placement, scroll policy |
| state appearance | selected row tone, hover tone, warning/error/info state style |
| chart and data visualization grammar | grid opacity, point scale, tooltip density, bar/progress style |

### Hidden Or Secondary Diagnostics

| Internal Setting | Where It Belongs |
|---|---|
| MCP endpoint or workspace root | tool/runtime configuration, not design panel |
| schema validation detail | validation tab or artifact link |
| source approval JSON mutation | coordinator/review panel |
| raw batch/task ids | diagnostics drawer |
| artifact paths | diagnostics drawer or copyable details |
| source operation count | source plan review, not primary design controls |
| test/build commands | validation summary |

## Shared React Design System Alignment

The design editor panel should be rebuilt from the same primitives used by
`apps/web/react`:

| Primitive | Source | Usage In Design Editor |
|---|---|---|
| `SettingsPanel` | `apps/web/react/src/features/layout/frame/SettingsPanel.tsx` | Floating editor shell and diagnostics drawer |
| `SettingsRow` | `SettingsPanelPrimitives.tsx` | Label/value/control layout |
| `SettingsRadio` | `SettingsPanelPrimitives.tsx` | density, mode, state, chart grammar segmented controls |
| `SettingsSelect` | `SettingsPanelPrimitives.tsx` | component, slot, token role, layout preset selectors |
| `SettingsColor` / chip pattern | `SettingsPanelPrimitives.tsx`, `color-theme.tsx` | theme role and semantic color controls |
| `FontControl` pattern | `features/display/design/font.tsx` | typography family and scale editing |
| `AppFrame` conventions | `features/layout/frame/AppFrame.tsx` | future platform shell integration |

### UI Refactor Direction

1. Extract shared editor panel primitives into a package or shared module that
   both `apps/web/react` and `agent-runtime-observer` can import.
2. Replace observer-only editor controls with shared settings rows, segmented
   controls, color chips, and font selectors.
3. Split primary design controls from diagnostics:
   - `DesignControlsPanel`
   - `ComponentInspectorPanel`
   - `QueueAndBatchPanel`
   - `ValidationDiagnosticsPanel`
4. Keep the first viewport focused on design controls and selected component
   feedback, not artifact plumbing.

## Parallel Agent Architecture

| Agent | Parallel Safe With | Serial Dependencies | Output |
|---|---|---|---|
| coordinator | none | all integration decisions | slice plan, final report |
| mcp-tool-architect | design-system-ui-agent after adapter schema is stable | adapter contract schema | MCP tool API proposal and implementation packets |
| adapter-contract-agent | design-system-ui-agent for read-only control inventory | coordinator approval for schema | app adapter contract and pilot adapter map |
| design-system-ui-agent | adapter-contract-agent control inventory | shared primitive changes | visible control matrix and UI patch packet |
| queue-batch-agent | validation-synthesizer for read-only audit | queue schema changes | batch conflict matrix and source apply handoff |
| validation-synthesizer | all agents in read-only mode | final integrated work | validation report and next-slice recommendation |

### Parallel Execution Rules

- `mcp-tool-architect` and `design-system-ui-agent` can work in parallel only
  after `adapter-contract-agent` publishes the visible control model fields.
- App-specific adapter implementations can be parallelized by app id.
- Component control mapping can be parallelized by component when each component
  owns separate editable properties and no shared token changes.
- MCP tool registration, schema changes, queue state transitions, and shared
  design primitive extraction are serial coordinator-owned slices.

## Implementation Phases

### Phase 0. Baseline Audit

Goal: confirm current state before splitting tools.

Tasks:

- inventory `DesignPreviewProvider.tsx`, `designQueueModel.ts`,
  `designRunGateModel.ts`, `designValidationModel.ts`, and source patch scripts;
- inventory MCP registration patterns in `collab-agent-mcp/src/server.ts`;
- inventory shared React design primitives;
- classify current controls as primary design controls or diagnostics.

Outputs:

- control classification table;
- current coupling map;
- first serial slice decision.

Validation:

- documentation-only search evidence;
- no source behavior changes.

### Phase 1. Design Editor Adapter Contract

Goal: define a reusable app adapter boundary.

Tasks:

- add `DesignEditorAppAdapter` contract in a shared location;
- map observer pilot components to the adapter contract;
- define visible control model separate from full editable model;
- define dynamic-data preservation policy.

Outputs:

- adapter contract;
- pilot adapter map update;
- visible control model schema.

Validation:

- typecheck;
- unit tests for adapter mapping;
- schema validation if schema files are added.

Current slice evidence:

| Item | Status | Evidence |
|---|---|---|
| `DesignEditorAppAdapter` contract | implemented | `artifacts/mcp/collab-agent-mcp/src/design-editor/app-adapter.ts` |
| visible control model | implemented as MCP adapter output | `VisibleControlGroup` / `VisibleControl` in `app-adapter.ts` |
| observer artifact adapter | implemented | `agent-runtime-observer-adapter.ts` reads current design editor artifacts |
| adapter registry | implemented | `adapter-registry.ts` maps `agent-runtime-observer` to the observer adapter |
| MCP tools routed through adapter | implemented | `design-editor-tools.ts` calls registry adapters instead of directly hard-coding artifact logic |
| adapter smoke | pass | Built adapter read smoke reads 6 editable nodes, 6 visible control groups, 2 queue requests, 7 queue tasks, 1 batch, and complete next-action/completion state from the active run |
| MCP build | pass | `npm --prefix artifacts/mcp/collab-agent-mcp run build` |

### Phase 2. MCP Tool Extraction

Goal: expose reusable design editor operations as MCP tools.

Tasks:

- create `artifacts/mcp/collab-agent-mcp/src/tools/design-editor-tools.ts`;
- register it from `server.ts`;
- implement read-only tools first:
  - `designEditor.discoverApps`;
  - `designEditor.getEditableModel`;
  - `designEditor.getQueue`;
  - `designEditor.getNextActions`;
- add mutating or artifact-writing tools only after adapter contract stabilizes:
  - `designEditor.enqueueRequest`;
  - `designEditor.planBatch`;
  - `designEditor.createPreviewPatch`;
  - `designEditor.reviewPreview`;
  - `designEditor.exportSourcePlan`;
  - `designEditor.validateRun`.

Outputs:

- MCP tool file;
- server registration;
- tool result schemas or zod inputs;
- smoke examples.

Validation:

- MCP package typecheck/build;
- tool smoke with fixture artifact root;
- no destructive source write in MCP tools without approval.

Current slice evidence:

| Tool | Status | Evidence |
|---|---|---|
| `designEditor.discoverApps` | implemented read-only | Reads active design editor artifact root and reports the `agent-runtime-observer` adapter capability summary |
| `designEditor.getEditableModel` | implemented read-only | Reads `editable-design-model.json` and returns primary visible control groups with diagnostics hidden by default |
| `designEditor.getQueue` | implemented read-only | Reads `live-queue-snapshot.json` and summarizes source apply work packets when available |
| `designEditor.getPreview` | implemented read-only | Reads `preview-patches.json` and `preview-review-report.json` |
| `designEditor.enqueueRequest` | implemented artifact queue write | Validates target node/property ids, appends a request to `live-queue-snapshot.json`, and recalculates tasks/batches without source apply |
| `designEditor.planBatch` | implemented read-only | Filters queued tasks by request ids, returns serial/parallel counts, batch list, and write-scope conflict matrix without source apply |
| `designEditor.createPreviewPatch` | implemented artifact preview write | Appends a reversible `preview-patch/v1` entry and pending review decision without source apply |
| `designEditor.reviewPreview` | implemented artifact review write | Updates preview review decision state and refuses source-plan inclusion unless the patch already exists in `source-patch-plan.json` |
| `designEditor.exportSourcePlan` | implemented read-only | Reads `source-patch-plan.json`, `source-apply-approval.json`, `source-approval-readiness-report.json`, and source work packet summary without source apply |
| `designEditor.validateRun` | implemented read-only | Reads `validation-result.json`, `schema-validation-report.json`, `run-manifest.json`, visual audit, score delta, next action, and completion artifacts |
| `designEditor.getNextActions` | implemented read-only | Reads `next-action-report.json`, `plan-completion-audit.json`, and `post-approval-execution-plan.json` |
| MCP registration | implemented | `registerDesignEditorTools(server, context)` is called from `server.ts` |
| MCP build | pass | `npm --prefix artifacts/mcp/collab-agent-mcp run build` |
| enqueue adapter smoke | pass | Temporary workspace copy increments queue request count from 2 to 3 and creates `task-req-mcp-...-module-priority-table` referenced by a batch |
| batch adapter smoke | pass | Reads 7 tasks, 1 serial batch, 4 write-scope conflicts, and `sourceApplyAllowed=false` |
| preview adapter smoke | pass | Temporary workspace copy increments preview patch count from 6 to 7, starts the new patch as `pending-review`, then updates it to `rejected` with `sourcePatchPlanIncluded=false` |
| source/validation adapter smoke | pass | Reads source plan operation count 51, source work packet count 7, validation 31/31 checks pass, and schema failure count 0 |

### Phase 3. UI Simplification

Goal: keep the visible UI focused on design editing.

Tasks:

- define a primary editor panel that shows only visible design controls;
- move queue, artifact, approval, and validation details into secondary panels;
- show component-specific control groups:
  - typography;
  - density/rhythm;
  - color/surface/state;
  - layout/scroll;
  - chart/progress/data-viz grammar;
- hide raw artifact ids unless diagnostics are opened.

Outputs:

- visible control matrix;
- simplified panel design;
- diagnostics drawer design.

Validation:

- browser smoke for `?designEditor=1`;
- text overlap and scroll checks;
- queue still exportable after UI simplification.

Current slice evidence:

| Item | Status | Evidence |
|---|---|---|
| settings-style local primitives | implemented | `apps/web/agent-runtime-observer/src/components/design-editor/DesignEditorPanelPrimitives.tsx` |
| primary design controls | implemented | `DesignPreviewProvider.tsx` now groups component selector, inspector, and component controls under `Design settings` |
| queue separation | implemented | `DesignQueuePanel` is now under a dedicated `Request queue` section |
| diagnostics demotion | implemented | preview review, validation, run gates, score delta, and source patch plan are under collapsible `Operational diagnostics` |
| app typecheck | pass | `npm --prefix apps/web/agent-runtime-observer run typecheck` |
| app build | pass | `npm --prefix apps/web/agent-runtime-observer run build` |
| browser overlay smoke | pass | `npm --prefix apps/web/agent-runtime-observer run design-editor:smoke-overlay`; exported `design-editor-overlay-smoke.json`, `design-editor-overlay-smoke.png`, `live-queue-snapshot.json`, and `live-preview-review-snapshot.json`; overlap count `0`, overflow count `0` |
| artifact schema validation | pass | `npm --prefix apps/web/agent-runtime-observer run design-editor:validate-artifact-schemas`; 39 artifacts, 37 schemas, 0 failures |
| shared primitive boundary | documented | `plans/shared-primitive-boundary.md` records the duplicate-compatible bridge, direct-import constraint, compatibility contract, and future promotion criteria |

### Phase 4. Shared React Design System Integration

Goal: make the editor and observer app use the platform design language.

Tasks:

- identify which `apps/web/react` primitives can be moved/shared safely;
- create a shared UI module or adapter import path;
- apply `SettingsPanel`, `SettingsRow`, `SettingsRadio`, `SettingsSelect`,
  `SettingsColor`, and `FontControl` patterns to the editor;
- keep `agent-runtime-observer` visual contract compatible with Option E while
  sharing primitive behavior.

Outputs:

- shared primitive extraction plan;
- UI patch packets;
- app compatibility notes.

Validation:

- typecheck both apps touched by shared module changes;
- build affected apps;
- browser screenshot/smoke for observer editor.

### Phase 5. Queue, Batch, And Source Apply Flow

Goal: make queued design requests become batchable work in a tool-managed way.

Tasks:

- normalize browser queue and MCP queue into the same request model;
- expose batch conflict matrix by write scope;
- add batch status states:
  - queued;
  - planned;
  - preview-ready;
  - accepted;
  - source-plan-ready;
  - approval-required;
  - approved-apply-ready;
  - applied;
  - validated;
  - blocked;
- keep source apply controlled by approval artifacts and adapter write scopes.

Outputs:

- batch state model;
- conflict matrix;
- source apply handoff report.

Validation:

- queue model tests;
- source apply dry-run;
- post-apply validation only after approval.

### Phase 6. Validation And Completion

Goal: make each patch loop slice auditable.

Tasks:

- run MCP tool smoke;
- run app typecheck/test/build where touched;
- run design editor schema validation;
- run browser smoke for editor overlay;
- run visual parity validation after source apply;
- update completion audit and next action report.

Outputs:

- validation report;
- completion audit;
- next slice recommendation.

Validation:

- no completion claim without evidence;
- residual risk explicitly recorded.

## First Recommended Slice

Completed non-mutating extraction slice:

1. add `design-editor-tools.ts` with read-only tools:
   - `designEditor.getEditableModel`;
   - `designEditor.getQueue`;
   - `designEditor.getNextActions`;
2. read existing artifact JSON from `resources/artifacts/design-editor/`;
3. return concise tool payloads through the existing `toolResult` helper;
4. register the tools in `collab-agent-mcp/src/server.ts`;
5. validate MCP typecheck/build.

Why first:

- it proves the MCP extraction direction without changing source apply behavior;
- it lets other apps later plug in an adapter;
- it keeps UI simplification independent from tool transport.

## Second Recommended Slice

Completed slice: add the adapter, visible control model, safe queue write
boundary, read-only batch planning, safe preview/review write boundary, and
read-only source/validation inspection.

1. define the adapter contract;
2. implement an `agent-runtime-observer` adapter around the current artifacts and
   existing preview model;
3. classify visible controls versus diagnostics;
4. make the design editor panel read visible controls from the adapter;
5. add `designEditor.enqueueRequest` for artifact queue writes only, with source
   apply remaining approval-gated;
6. add `designEditor.planBatch` for read-only batch planning and write-scope
   conflict matrix inspection;
7. add `designEditor.createPreviewPatch` and `designEditor.reviewPreview` for
   reversible preview artifacts and review-state updates only;
8. add `designEditor.exportSourcePlan` and `designEditor.validateRun` for
   read-only source plan, approval, validation, schema, and run evidence
   inspection.

## Third Recommended Slice

Partially completed slice: align the observer UI with shared React primitive
patterns.

1. extract or duplicate-compatible settings primitives from `apps/web/react`;
2. replace observer editor ad hoc controls with shared primitives;
3. keep primary controls concise;
4. move validation and source apply internals into diagnostics.

Completed in this slice:

- duplicate-compatible local primitives were added for section, field, select,
  range, and meta-grid patterns;
- component controls now use those primitives instead of ad hoc label/select
  markup;
- validation/source approval internals moved into a collapsed diagnostics area.

Boundary decision:

- keep the current observer-local bridge for this slice;
- do not import directly from `apps/web/react/src/`;
- promote to a shared package only after the criteria in
  `plans/shared-primitive-boundary.md` are met.

Screenshot/text-overlap decision:

- the browser overlay smoke now captures a screenshot artifact;
- top-level editor sections and diagnostics are checked for overlap;
- visible editor controls are checked for text overflow before the smoke can
  pass.

## Completion Criteria

The patch loop is complete when:

- MCP read-only design editor tools can inspect the active run;
- at least one app adapter exposes editable model, visible controls, queue, and
  next actions;
- the observer editor UI exposes only design-facing controls in the primary
  panel;
- internal tool configuration is available only in diagnostics or artifact
  reports;
- shared React design primitives are used or a documented sharing boundary is
  created;
- queued requests can become tasks, batches, source work packets, and validation
  evidence;
- tests/typecheck/build and design editor artifact validation pass;
- next action and completion reports identify remaining work.
