---
loop:
  schema: design-loop-plan/v1
  status: draft
  profile: frontend-design-editor
  source_visual_archive: resources/plan/observer/visual-design-loop/
  cooperating_loop: resources/artifacts/agent-loop/design/visual-parity-remediation/
  responsibility_reference: resources/plan/design/design-loop-responsibility-extension-reference.md
  pilot_app: tools/agent-runtime-observer/
---

# Frontend Design Loop Editor Development Plan

## Purpose

Use this plan to turn the current observer-specific visual design materials into a practical frontend design workflow and a live design editing tool.

The current `resources/plan/observer/visual-design-loop/` folder contains many useful artifacts, but it is too broad, repetitive, and task-specific to operate directly in real development. Some of its useful practices have already been extracted into the reusable `resources/artifacts/agent-loop/design/visual-parity-remediation/` loop.

This plan defines the next extraction layer:

- compress the large visual design loop into a smaller, role-specific design source loop;
- let `visual-parity-remediation` own comparison, scorecard, dispatch, and validation;
- refactor frontend UI into an editable design model;
- build a live design editor that can inspect and preview edits on the rendered app;
- queue design edit requests and split them into batchable tasks;
- separate runtime preview overrides from source-code application;
- test the whole workflow first on `tools/agent-runtime-observer/`.

The goal is not to create a freeform drawing tool. The goal is a structured frontend design editor that understands the application as components, slots, design tokens, layout constraints, states, and validation evidence.

## Background

### Why The Current Visual Design Loop Is Not Enough

`resources/plan/observer/visual-design-loop/` is valuable as a project history and design evidence archive, but it is not suitable as the primary operational loop because it mixes:

- ideation prompts;
- static direction images;
- one-off Option E documents;
- component extraction notes;
- design-system experiments;
- browser screenshots;
- validation scripts;
- generated comparison artifacts;
- remediation plans;
- completion audits;
- legacy documents.

This makes it hard for future frontend design work to know which information is authoritative.

### What Was Successfully Extracted

`resources/artifacts/agent-loop/design/visual-parity-remediation/` already extracts the repeatable remediation part:

- evidence intake;
- capture preflight;
- component registry confirmation;
- scorecard and subpart matrix review;
- dispatch queue generation;
- serial versus parallel remediation routing;
- validation synthesis.

That loop should remain task-neutral. It should not become an Option E design editor. Instead, it should cooperate with this plan as the validation and remediation engine.

## Target Outcome

The final workflow should support this sequence:

```text
User design request
  -> design edit request queue
  -> request decomposition
  -> component / slot / token / layout task packets
  -> batch planner
  -> live preview overrides on the running app
  -> user review
  -> source patch application
  -> visual-parity-remediation validation
  -> score delta and completion report
```

The user should be able to interact with the rendered application and ask for edits such as:

- "Make Module Priority denser but keep all columns reachable."
- "Move the chart insight cards below the plot and match the target rhythm."
- "Reduce the status strip visual weight."
- "Make timeline rows closer to Option E without changing event values."
- "Use the selected module detail tab layout as the contract for all detail panels."

The editor should translate such requests into structured edits, preview them, and apply them safely.

## Required Reference Linkage

This plan must be operated with `resources/plan/design/design-loop-responsibility-extension-reference.md`.

Use that reference before assigning new responsibilities to the compressed design source loop, `visual-parity-remediation`, or the design editor tool. It is the decision gate for cases where the rendered frontend exposes something that the current editor, registry, scorecard, preview adapter, or source patch adapter cannot represent yet.

| Plan Area | Required Reference Usage |
|---|---|
| design source loop compression | classify whether missing information is a `design-contract-gap`, `information-slot-gap`, `token-taxonomy-gap`, or `layout-contract-gap` before promoting source contracts |
| parity loop integration | classify `selector-gap`, `measurement-gap`, `masking-gap`, and `validation-gap` before changing comparison or scorecard artifacts |
| editable model | classify `editable-model-gap` before adding inspector controls or component properties |
| live preview | classify `preview-gap` before adding runtime override support |
| source application | classify `source-apply-gap` before adding code patch adapters |
| request queue and batch planner | classify `batching-gap` before splitting, merging, serializing, or parallelizing design edits |

The reference should be linked from run outputs whenever a new capability is added. Each non-trivial extension should leave a short responsibility-extension record under `resources/artifacts/design-editor/runs/<run-id>/`.

## Loop Responsibility Split

### Compressed Visual Design Source Loop

The optimized design source loop should own reference and design intent only.

| Responsibility | Keep? | Notes |
|---|---|---|
| design brief | yes | Keep one compact brief per design direction or app surface. |
| selected visual direction | yes | Keep target image and short rationale. |
| design-system contracts | yes | Keep typography, color, density, state, component anatomy contracts. |
| component/data extraction | yes | Keep registry, data contract, component tree, implementation sequence. |
| raw prompt history | archive only | Do not use during normal execution. |
| multiple discarded options | archive only | Useful for history, not active loop input. |
| legacy gap notes | archive only | Only promote stable rules into contracts. |
| validation output | no | Owned by remediation/validation loop. |
| dispatch queue | no | Owned by `visual-parity-remediation`. |
| subagent remediation packets | no | Owned by `visual-parity-remediation`. |

Recommended compressed source layout:

```text
resources/plan/design/frontend-design-source-loop/
  README.md
  design-source-loop.yaml
  contracts/
    design-brief.schema.json
    component-design-contract.schema.json
    editable-design-model.schema.json
  templates/
    design-brief.md
    component-contract.md
    editable-model-map.md
  references/
    design-token-taxonomy.md
    component-slot-taxonomy.md
    interaction-state-taxonomy.md
```

### Visual Parity Remediation Loop

`resources/artifacts/agent-loop/design/visual-parity-remediation/` should own comparison and remediation workflow.

| Responsibility | Owner |
|---|---|
| capture setup and preflight | visual parity remediation |
| registry and selector validation | visual parity remediation |
| scorecard and crop generation | visual parity remediation |
| subpart matrix | visual parity remediation |
| dispatch queue | visual parity remediation |
| component remediation packet format | visual parity remediation |
| serial/parallel safety rules | visual parity remediation |
| post-edit validation synthesis | visual parity remediation |

### New Design Editor Development Loop

This plan owns the new live editor and edit execution system.

| Responsibility | Owner |
|---|---|
| editable component model | this plan |
| design editor UI | this plan |
| design edit request queue | this plan |
| request decomposition | this plan |
| batch planner | this plan |
| preview override engine | this plan |
| source patch adapter | this plan |
| user review and accept/reject states | this plan |
| integration with visual parity artifacts | this plan + visual parity remediation |

## Source Inputs

| Input | Path |
|---|---|
| visual archive | `resources/plan/observer/visual-design-loop/` |
| remediation loop | `resources/artifacts/agent-loop/design/visual-parity-remediation/` |
| remediation governance | `resources/artifacts/agent-loop/design/visual-parity-remediation/visual-parity-remediation-governance-structure.md` |
| remediation skill | `resources/artifacts/agent-loop/design/visual-parity-remediation/skill/visual-parity-loop-operation/SKILL.md` |
| responsibility extension reference | `resources/plan/design/design-loop-responsibility-extension-reference.md` |
| Option E component remediation plan | `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-component-subagent-remediation-plan.md` |
| tool-managed comparison plan | `resources/plan/observer/visual-design-loop/08-loop-quality-improvement/option-e-tool-managed-component-comparison-plan.md` |
| component registry source | `tools/agent-runtime-observer/src/contracts/optionEComponentRegistry.ts` |
| anatomy schema source | `tools/agent-runtime-observer/src/contracts/optionEAnatomySchema.ts` |
| value masking source | `tools/agent-runtime-observer/src/contracts/optionEValueMasking.ts` |
| generated scorecard | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-scorecard.json` |
| generated subpart matrix | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-subpart-matrix.json` |
| generated dispatch queue | `resources/plan/observer/visual-design-loop/07-browser-review/component-comparison/component-dispatch-queue.json` |
| pilot app | `tools/agent-runtime-observer/` |

## Core Design Editor Principle

The editor must edit structured frontend design contracts, not arbitrary DOM pixels.

Editable targets should be restricted to:

- registered components;
- registered subparts;
- registered slots;
- design tokens;
- layout constraints;
- interaction states;
- responsive rules;
- value masking and display policy.

The editor must not:

- overwrite real runtime data with mock values;
- mutate unregistered DOM nodes;
- bypass validation;
- apply source patches before preview and user acceptance;
- dispatch parallel edits that share the same write scope.

## Editable Design Model

### Design Node

Each registered component becomes a `DesignNode`.

```ts
type DesignNode = {
  id: string;
  label: string;
  group: string;
  selector: string;
  componentFile?: string;
  styleScope?: string[];
  subparts: DesignSubpart[];
  slots: DesignSlot[];
  tokens: DesignTokenBinding[];
  layout: LayoutContract;
  states: InteractionStateContract[];
  validation: ValidationContract;
};
```

### Design Subpart

Subparts come from `detailSelectors` and the generated subpart matrix.

```ts
type DesignSubpart = {
  id: string;
  selector: string;
  role:
    | "brand"
    | "nav"
    | "control"
    | "metric-card"
    | "table-row"
    | "chart-layer"
    | "signal-row"
    | "detail-tab"
    | "timeline-row"
    | "recommendation-card"
    | "status-item";
  editableProperties: EditablePropertyRef[];
};
```

### Design Slot

Slots express information structure. Slot values can be real data, imported report data, or live socket data.

```ts
type DesignSlot = {
  name: string;
  selector: string;
  role:
    | "label"
    | "value"
    | "helper"
    | "detail"
    | "title"
    | "summary"
    | "action"
    | "time"
    | "status";
  dynamic: boolean;
  editable:
    | "position"
    | "visibility"
    | "typography"
    | "none";
};
```

### Design Token Binding

Design tokens should be the preferred edit surface for repeated visual grammar.

```ts
type DesignTokenBinding = {
  token:
    | "color"
    | "surface"
    | "border"
    | "radius"
    | "shadow"
    | "font"
    | "lineHeight"
    | "spacing"
    | "density"
    | "chart"
    | "bar";
  cssVariable?: string;
  cssSelector?: string;
  currentValue?: string;
  allowedValues?: string[];
};
```

### Layout Contract

```ts
type LayoutContract = {
  region: string;
  gridArea?: string;
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
  scrollPolicy: "none" | "vertical" | "horizontal" | "both";
  responsiveBehavior: "fixed" | "wrap" | "stack" | "cards" | "scroll-table";
};
```

## Adapter Boundary

The editor should not directly know how to rewrite every file. It should call adapters.

### Runtime Preview Adapter

Applies non-persistent changes to the running app.

```ts
type RuntimePreviewAdapter = {
  applyPreview(patch: DesignPreviewPatch): Promise<PreviewResult>;
  clearPreview(scope?: string): Promise<void>;
  inspectNode(componentId: string): Promise<DesignNodeInspection>;
};
```

Implementation options:

- React state provider for editor mode;
- CSS variable overrides on a root preview layer;
- per-component `data-preview-*` attributes;
- in-memory layout config overrides.

### Source Patch Adapter

Applies accepted edits to the repo.

```ts
type SourcePatchAdapter = {
  planPatch(batch: DesignEditBatch): Promise<PlannedPatch>;
  applyPatch(plannedPatchId: string): Promise<ApplyPatchResult>;
  revertPatch(patchId: string): Promise<RevertPatchResult>;
};
```

Implementation options:

- local Node script;
- dev-server-only endpoint;
- Codex patch packet;
- generated patch file reviewed by the main agent.

### Validation Adapter

Runs visual and functional checks after preview or source apply.

```ts
type ValidationAdapter = {
  runVisualAudit(input: ValidationInput): Promise<ValidationResult>;
  compareScoreDelta(beforeId: string, afterId: string): Promise<ScoreDeltaReport>;
  runAppChecks(): Promise<CommandValidationResult>;
};
```

## Design Edit Queue

### Edit Request

```ts
type DesignEditRequest = {
  id: string;
  prompt: string;
  source: "manual" | "natural-language" | "scorecard" | "component-click";
  targetComponents: string[];
  targetSubparts?: string[];
  status:
    | "queued"
    | "decomposed"
    | "batched"
    | "previewing"
    | "previewed"
    | "applying"
    | "validated"
    | "accepted"
    | "rejected"
    | "blocked";
  createdAt: string;
  userIntentSummary?: string;
};
```

### Edit Task

```ts
type DesignEditTask = {
  id: string;
  requestId: string;
  componentId: string;
  subpartId?: string;
  editKind:
    | "layout"
    | "token"
    | "slot"
    | "typography"
    | "density"
    | "chart"
    | "bar"
    | "interaction"
    | "responsive";
  parallelClass: "serial-first" | "parallel-safe" | "read-only-review" | "monitor";
  writeScope: string[];
  previewPatch?: DesignPreviewPatch;
  sourcePatchPlan?: string;
  validationCommands: string[];
  status: "queued" | "running" | "previewed" | "applied" | "validated" | "failed" | "blocked";
};
```

### Batch

```ts
type DesignEditBatch = {
  id: string;
  taskIds: string[];
  executionMode: "serial" | "parallel";
  reason: string;
  blockedBy?: string[];
  validationAfterBatch: string[];
};
```

## Batch Planner Rules

Use the `visual-parity-remediation` dispatch protocol as the starting rule set.

### Serial First

Run serially when a task touches:

- registry;
- target crop;
- value masks;
- validation script;
- shared grid layout;
- global CSS tokens;
- score thresholds;
- source patch adapter;
- preview infrastructure.

### Parallel Safe

Allow parallel batches only when:

- components are different;
- files are different or CSS sections are isolated;
- token edits do not overlap;
- no task changes capture or validation rules;
- each task has a bounded component packet.

### Read Only Review

Use read-only review when:

- score passes but visible drift is suspected;
- the request is ambiguous;
- the component has high mask coverage;
- the change may be data-value drift rather than design drift.

### Monitor

Use monitor when:

- the component is already structurally valid;
- no visible drift is stated;
- score movement would likely be noise;
- the requested change is outside the current design contract.

## Live Preview Versus Source Apply

### Preview Mode

Preview mode should be instant and reversible.

Allowed preview edits:

- CSS variable override;
- density override;
- layout ratio override;
- panel scroll policy override;
- slot visibility toggle;
- component state override;
- chart/bar style override if implemented through props or CSS variables.

Preview mode must show:

- active preview badge;
- affected component list;
- diff from current source;
- validation risk if known;
- reset preview control.

### Source Apply Mode

Source apply happens only after user review.

Apply mode should:

- translate preview patches into source patch packets;
- show write scope before applying;
- run typecheck/build/visual audit after applying;
- store score delta;
- allow reject/revert when validation worsens.

## Editor UI Contract

### Main Regions

| Region | Purpose |
|---|---|
| Design toolbar | toggle editor mode, capture current state, run validation |
| Component tree | browse registered components and groups |
| Live canvas | rendered app with selectable component overlays |
| Inspector panel | selected component, slots, tokens, layout, score, crop links |
| Request queue | user edit requests and decomposition status |
| Batch planner panel | serial/parallel batches and conflicts |
| Preview diff panel | current preview changes and source apply readiness |
| Validation panel | scorecard delta, audit result, warnings |

### Canvas Overlay

The live canvas should use registered selectors to draw overlays:

- component boundary;
- selected component outline;
- subpart highlight;
- slot highlight;
- overflow warning;
- mask/dynamic slot indicator;
- score badge.

### Inspector Tabs

Recommended tabs:

- `Overview`: component id, score, selector, route, crop paths;
- `Slots`: required/dynamic slots, sample text, geometry;
- `Layout`: rect, grid area, scroll policy, responsive mode;
- `Typography`: role, font size, weight, line height;
- `Surface`: background, border, radius, shadow, severity tones;
- `Data`: dynamic value rules and masking;
- `Validation`: last scorecard, subpart matrix, diff bands.

### Queue UI

Queue rows should expose:

- request text;
- target components;
- decomposition status;
- parallel/serial classification;
- preview status;
- validation status;
- accept/reject/apply controls.

## Agent Runtime Observer Pilot

The first implementation target is `tools/agent-runtime-observer/`.

### Existing Strengths

- stable `data-component` selectors exist;
- many required `data-slot` markers exist;
- component registry exists in TypeScript;
- value masking helpers exist;
- visual audit command exists;
- generated scorecard, subpart matrix, and dispatch queue exist;
- real gateway smoke now validates live prompt/run events.

### Gaps To Fix Before Editor MVP

| Gap | Required Work |
|---|---|
| registry is comparison-oriented | add editable properties, source file mapping, token binding, and layout contracts |
| styles are still mostly monolithic | introduce named token and component style sections before source patching |
| runtime preview layer is scaffolded but not persisted | connect preview state to run artifacts and review lifecycle |
| design request queue is scaffolded but not persisted | persist queue snapshots and connect them to decomposition artifacts |
| source patch adapter is plan-only | add a local script or patch packet generator for accepted plans |
| validation result UI is scaffolded from the current run artifact | connect live visual audit and score delta updates after source apply |
| no user review state | add accept/reject/apply lifecycle |

### Pilot Component Priority

Start with components that have strong registry coverage and visible design value:

| Priority | Component | Why |
|---|---|---|
| 1 | `module-priority-table` | Dense table, clipping, row hierarchy, and slot editing are high-value. |
| 2 | `runtime-risk-overview` | Card/token/density preview is easy to perceive. |
| 3 | `runtime-static-correlation` | Chart style contract tests graph editing needs. |
| 4 | `selected-module-detail` | Tabs/slots/facts are a good structured-slot editing pilot. |
| 5 | `evidence-timeline` | Row density and event slot editing validate dynamic-data handling. |

## Work Phases

### Phase 1. Visual Loop Compression

Purpose: turn `visual-design-loop` from a broad archive into a usable source loop.

Tasks:

- classify existing files as `active contract`, `generated artifact`, `legacy/archive`, or `reference only`;
- extract stable design source concepts into `resources/plan/design/frontend-design-source-loop/`;
- define which documents are authoritative for future design work;
- document that `visual-parity-remediation` owns comparison and validation;
- add a migration map from old observer paths to new design paths.

Exit criteria:

- future agents can identify the correct active design contract without scanning the entire observer visual folder;
- no generated scorecard/dispatch artifact is treated as source design intent;
- visual parity loop and design source loop responsibilities no longer overlap.

### Phase 2. Editable Design Model Refactor

Purpose: make frontend design elements structurally editable by tools.

Tasks:

- extend component registry with editable metadata;
- add source file and CSS section ownership per component;
- define design token taxonomy;
- define slot and subpart edit contracts;
- add layout and responsive constraints;
- add TypeScript schemas for design nodes, requests, tasks, and batches;
- map existing Option E components into the editable model.

Exit criteria:

- every pilot component can be inspected as a `DesignNode`;
- editor can list slots, tokens, layout constraints, and source write scope;
- dynamic values remain separated from editable visual structure.

### Phase 3. Runtime Preview Layer

Purpose: let users see design edits live without immediately changing source files.

Tasks:

- add editor mode state provider;
- add preview override store;
- expose CSS variable override channel;
- support per-component preview attributes;
- add overlay rendering for selected components and slots;
- add reset/clear preview behavior.

Exit criteria:

- selected pilot component can be visually changed through preview state;
- preview is reversible;
- source files do not change during preview.

### Phase 4. Design Editor UI

Purpose: give users a practical interface for structural design editing.

Tasks:

- add editor toggle to the app shell or dev-only route;
- add component tree from editable registry;
- add live canvas overlay;
- add inspector panel tabs;
- add queue panel;
- add batch planner panel;
- add validation panel.

Exit criteria:

- user can select a rendered component;
- user can inspect slots/tokens/layout/score;
- user can submit a design edit request into the queue;
- user can preview a simple edit.

### Phase 5. Edit Request Queue And Decomposition

Purpose: turn user requests into safe component tasks.

Tasks:

- implement `DesignEditRequest` store;
- implement decomposition rules from natural language/manual controls to tasks;
- attach components from registry and current selection;
- classify tasks using dispatch queue and write scope;
- detect serial conflicts;
- display blocked reasons.

Exit criteria:

- a request can be decomposed into one or more `DesignEditTask` records;
- tasks have edit kind, component id, write scope, validation commands, and parallel class;
- ambiguous requests become read-only review tasks, not unsafe patches.

### Phase 6. Batch Planner

Purpose: run design tasks in the safest useful order.

Tasks:

- create serial/parallel batch builder;
- detect shared CSS/token/source conflicts;
- use `component-dispatch-queue.json` when available;
- produce batch execution plan;
- expose plan in UI before preview/apply.

Exit criteria:

- planner can explain why a task is serial or parallel-safe;
- tasks that share global tokens or layout grid are serialized;
- independent component-local tasks can be grouped.

### Phase 7. Source Patch Adapter

Purpose: apply accepted design edits to the codebase.

Tasks:

- choose first adapter shape: generated patch packet or local script;
- map preview patches to source patch candidates;
- require explicit user acceptance;
- generate patch with write scope metadata;
- run validation after patch.

Exit criteria:

- accepted preview can produce a source patch plan;
- patch application is auditable;
- validation runs after source apply.

### Phase 8. Validation Integration

Purpose: close the loop with visual parity evidence.

Tasks:

- run `npm run --silent observer:visual-audit` after source apply;
- compare scorecard before/after;
- record score delta by component;
- report accepted dynamic-data differences;
- run typecheck/build/unit tests when source files change;
- show validation results in editor UI.

Exit criteria:

- editor can show whether an edit improved, regressed, or only changed measurement;
- regression budget is visible;
- failed validation blocks acceptance unless explicitly overridden by the coordinator.

## Validation Gates

| Gate | Command / Check | Required Result |
|---|---|---|
| observer typecheck | `npm --prefix tools/agent-runtime-observer run typecheck` | pass |
| observer tests | `npm --prefix tools/agent-runtime-observer test` | pass |
| observer build | `npm --prefix tools/agent-runtime-observer run build` | pass |
| visual audit | `npm run --silent observer:visual-audit` | pass |
| real gateway smoke | `node resources/plan/observer/visual-design-loop/07-browser-review/scripts/validate-agent-runtime-observer-real-gateway.cjs` | pass when gateway behavior is touched |
| editable registry schema | validate generated editable model | pass |
| preview reversibility | apply and clear preview without source change | pass |
| batch planner safety | conflicting tasks are serialized | pass |
| source apply audit | patch includes write scope and validation result | pass |

## Subagent Lane Matrix

| Lane | Class | Scope | Parallel? | Done When |
|---|---|---|---|---|
| loop compression lane | serial-first | classify and compress visual-design-loop into source loop | no | active/reference/archive map exists |
| editable model lane | serial-first | define design node/task/batch schemas and registry extension | no | pilot components map to editable nodes |
| token taxonomy lane | serial-first | define token categories and CSS variable ownership | no | repeated style edits have token targets |
| preview adapter lane | serial-first | runtime override store and preview application | no | preview can apply/clear without source changes |
| editor shell lane | parallel-safe after model | component tree, inspector, panels | yes | user can select and inspect components |
| queue lane | parallel-safe after model | request/task state lifecycle | yes | requests decompose into tasks |
| batch planner lane | serial after queue | serial/parallel grouping and conflict explanation | no | batches are explainable and safe |
| source patch adapter lane | serial | source patch planning/apply/revert | no | accepted preview can become patch plan |
| validation integration lane | serial | audit/score delta UI | no | post-apply result is visible |
| pilot component lane | parallel-safe after preview | component-specific editable properties | yes | pilot components expose useful controls |

## Dispatch Template

Use this for editor development packets.

```text
Lane:
Scope:
Files allowed:
Inputs to read:
Editable model target:
Preview behavior:
Source apply behavior:
Queue/batch behavior:
Validation:
Blocked if:
Expected output:
```

Example:

```text
Lane: pilot component lane
Scope: make module-priority-table editable in preview mode
Files allowed:
- tools/agent-runtime-observer/src/contracts/*
- tools/agent-runtime-observer/src/components/module-priority/*
- tools/agent-runtime-observer/src/styles.css
Inputs to read:
- component-dispatch-queue.json
- component-subpart-matrix.json
- optionEComponentRegistry.ts
Editable model target:
- table density
- row height
- column min width
- selected row tone
Preview behavior:
- apply CSS variable overrides without changing source
Source apply behavior:
- emit source patch plan only after user accepts preview
Queue/batch behavior:
- serialize if global table token is edited
Validation:
- typecheck
- observer visual audit
Blocked if:
- component selector or required slots are missing
Expected output:
- editable node metadata plus preview controls for module-priority-table
```

## Artifact Outputs

Recommended new output paths:

```text
resources/plan/design/
  frontend-design-loop-editor-development-plan.md
  frontend-design-source-loop/
    README.md
    design-source-loop.yaml
    migration-map.md
    active-contract-index.md
    contracts/
      component-design-contract-set.schema.json
      agent-runtime-observer-option-e-component-contracts.json
      agent-runtime-observer-option-e-component-contracts.md
  editor-model/
    component-contract-promotion-audit.schema.json
    responsibility-extension-report.schema.json
    lifecycle-support-report.schema.json
    editable-design-model.schema.json
    visual-loop-migration-audit.schema.json
    design-edit-request.schema.json
    design-edit-task.schema.json
    design-edit-batch.schema.json
    design-dispatch-integration.schema.json
    design-dispatch-execution-report.schema.json
    preview-review-report.schema.json
    design-editor-run-manifest.schema.json
    design-editor-run-index.schema.json
    source-apply-approval.schema.json
    source-approval-readiness-report.schema.json
    source-approval-decision-packet.schema.json
    source-approval-update-proposal.schema.json
    source-approval-update-apply-report.schema.json
    source-apply-report.schema.json
    source-apply-guard-report.schema.json
    source-apply-work-packets.schema.json
    source-apply-work-report.schema.json
    design-queue-snapshot.schema.json
    live-preview-review-snapshot.schema.json
    design-editor-overlay-smoke.schema.json
    visual-audit-run.schema.json
    score-delta-baseline.schema.json
    score-delta-summary.schema.json
    score-delta-comparison.schema.json
    design-editor-run-comparison-report.schema.json
    agent-runtime-observer-editable-map.md
```

Runtime/generated outputs should live outside source contracts:

```text
resources/artifacts/design-editor/
  README.md
  run-index.json
  run-comparison-report.json
  run-comparison-report.md
  runs/
    <run-id>/
      edit-requests.json
      run-manifest.json
      visual-loop-migration-audit.json
      visual-loop-migration-audit.md
      component-contract-promotion-audit.json
      component-contract-promotion-audit.md
      responsibility-extension-report.json
      responsibility-extension-log.md
      lifecycle-support-report.json
      lifecycle-support-report.md
      editable-design-model.json
      editable-design-model.md
      edit-tasks.json
      batches.json
      design-dispatch-integration.json
      design-dispatch-integration.md
      design-dispatch-execution-report.json
      design-dispatch-execution-report.md
      preview-patches.json
      preview-review-report.json
      preview-review.md
      source-patch-plan.json
      source-patch-plan.md
      source-apply-approval.json
      source-approval-readiness-report.json
      source-approval-readiness-report.md
      source-approval-decision-packet.json
      source-approval-decision-packet.md
      source-approval-update-proposal.json
      source-approval-update-proposal.md
      source-approval-update-apply-report.json
      source-apply-report.json
      source-revert-report.json
      source-apply-guard-report.json
      source-apply-work-packets.json
      source-apply-work-report.json
      source-apply-work-revert-report.json
      design-editor-overlay-smoke.json
      live-queue-snapshot.json
      live-preview-review-snapshot.json
      validation-result.json
      visual-audit-run.json
      score-delta-baseline.json
      score-delta-summary.json
      score-delta-comparison.json
      score-delta-comparison.md
      score-delta.md
```

## Regression Rules

- Do not use `visual-design-loop` generated artifacts as permanent source of truth.
- Do not add a new loop or tool responsibility without classifying the gap through `resources/plan/design/design-loop-responsibility-extension-reference.md`.
- Do not mutate source files during preview.
- Do not apply edits to dynamic values just to match a mock screenshot.
- Do not treat a source patch plan as apply-ready until a `source-apply-report.json` dry-run confirms write scopes and current source values.
- Do not treat destructive source apply as operationally safe until `source-revert-report.json` proves the captured previous values can be restored.
- Do not run destructive source apply or revert unless `source-apply-approval.json` has coordinator approval for the requested mode.
- Do not consider the pending-approval gate proven until `source-apply-guard-report.json` shows destructive apply and revert command shapes were blocked before source writes.
- Do not consider queue-promoted source work executable until `source-apply-work-report.json` and `source-apply-work-revert-report.json` prove packet-level current values, planned values, changed operations, and dynamic-data preservation.
- Do not bypass `visual-parity-remediation` validation after source apply.
- Do not parallelize tasks that share global tokens, layout grid, registry, masks, or validation scripts.
- Do not remove registered `data-component` or `data-slot` selectors without a serial registry update.
- Do not let the editor generate unbounded CSS changes.
- Do not make the design editor production-visible unless explicitly requested.

## Initial Execution Order

1. Read `resources/plan/design/design-loop-responsibility-extension-reference.md` and classify the requested capability or current gap before choosing an owner.
2. Create compressed design source loop under `resources/plan/design/frontend-design-source-loop/`.
3. Create editable model schemas under `resources/plan/design/editor-model/`.
4. Extend `agent-runtime-observer` registry into an editable design map.
5. Add dev-only editor mode and runtime preview provider.
6. Add component tree and inspector for read-only inspection.
7. Add preview controls for one pilot component, preferably `module-priority-table`.
8. Add edit request queue.
9. Add batch planner.
10. Add source patch adapter and dry-run source apply report.
11. Integrate validation and score delta reporting.
12. Expand pilot coverage to runtime cards, chart, selected detail, and evidence timeline.

## Open Questions

| Question | Default Assumption |
|---|---|
| Should the editor be inside the app or a sibling dev tool? | Start inside `agent-runtime-observer` as a dev-only overlay because live component selection is easier. |
| Should source apply be automatic? | No. Preview first, then explicit apply. |
| Should natural language edit requests be required for MVP? | No. Start with structured controls, then add natural language decomposition. |
| Should visual-design-loop be deleted? | No. Archive and index it; only promote stable contracts into the compressed source loop. |
| Should the editor depend on Option E only? | No. Option E is the pilot. The model should support other frontend surfaces later. |

## Completion Criteria

This plan is complete when:

- `visual-design-loop` has an active/reference/archive migration map;
- a compressed design source loop exists under `resources/plan/design/`;
- `agent-runtime-observer` exposes at least six pilot components as editable design nodes;
- the editor can inspect a selected component on the live rendered page;
- the editor can preview at least one layout/density/token edit without source changes;
- design edit requests can enter a queue and decompose into tasks;
- selected repeated overlay targets can enter the queue as grouped requests with property ids, overlay ids, and selectors preserved;
- the batch planner can classify serial versus parallel work;
- visual parity dispatch queue advice can be ingested as advisory evidence and reconciled with editor write-scope safety;
- accepted preview edits can produce a source patch plan, dry-run source apply report, dry-run source revert report, and pending-approval source guard report;
- queue-promoted source work packets can produce packet-level dry-run apply and revert reports before coordinator-approved destructive writes;
- destructive source apply and revert are blocked unless the coordinator approval artifact allows the requested mode;
- visual audit execution or read-only audit artifact intake can be recorded in `visual-audit-run.json`;
- visual parity scorecard data can be exported into a machine-readable score delta summary;
- baseline-to-current score movement can be exported into `score-delta-comparison.json`;
- visual parity validation can run after source apply and show score movement.

## Execution Ledger

| Item | Status | Notes |
|---|---|---|
| DEL-001 visual loop compression | in progress | Draft source loop scaffold created under `resources/plan/design/frontend-design-source-loop/`; `design-editor:export-visual-loop-migration` classifies every observer visual archive file and exports `visual-loop-migration-audit.json` / `.md`; the first six pilot component contracts have been promoted into `agent-runtime-observer-option-e-component-contracts.json`; further reference promotion remains pending. |
| DEL-002 editable design model | in progress | Draft editor model schemas created under `resources/plan/design/editor-model/`; `design-editor:export-editable-model` exports code-backed editable nodes enriched with promoted contract anatomy/slots, `design-editor:export-component-contract-audit` validates promoted pilot contracts against editable nodes, selectors, source files, validation gates, and dynamic-data policy, `design-editor:export-responsibility-report` records gap classification / responsible loop assignment for current run requests, and `design-editor:export-lifecycle-report` records declared/selectable/measurable/editable/previewable/patchable/validatable/batchable support per editable node. |
| DEL-003 observer editable map | in progress | Draft pilot maps created; `module-priority-table`, `runtime-static-correlation`, `selected-module-detail`, `evidence-timeline`, `runtime-risk-overview`, and `system-status-strip` now expose initial editable node metadata in app code. |
| DEL-004 runtime preview layer | in progress | Dev-only preview provider supports table/chart/detail/timeline/runtime-risk/status-strip node selection; `design-editor:export-preview-review` records accepted preview decisions in `preview-review-report.json` / `.md`, and accepted preview can generate source patch plan text. |
| DEL-005 design editor UI | in progress | Dev-only panel supports component selection, live selected-component overlay, repeated editable property target overlays, multi-target overlay selection, selected target inspector feedback, selected-target group queueing, dev-only localStorage queue persistence, registry-backed inspector tabs, preview controls, interactive accepted/pending/rejected preview review state, source plan review, request queue, batch summary, validation summary, source approval readiness display, manual approval decision packet display, approval update proposal display, approval update apply report display, smoke-captured live queue snapshot export, source apply work packet promotion, preview review export, and packet-level apply/revert reporting; the current pilot run has coordinator-approved apply evidence and post-apply validation. |
| DEL-006 queue and decomposition | in progress | In-app queue model can create selected-component requests and selected overlay target group requests, then decompose them into tasks with write scopes, editable property ids, overlay ids, and overlay selectors; export script can verify run artifact cross-references and live queue snapshot references. |
| DEL-007 batch planner | in progress | Batch planner scaffold serializes shared stylesheet / preview infrastructure work, explains conflicts, exports `design-dispatch-integration.json` / `.md` from the visual parity dispatch queue, exports dry-run dispatch stages in `design-dispatch-execution-report.json` / `.md`, and records dispatch/task/batch/stage cross-references in `run-manifest.json`; source-mutating live dispatch remains pending. |
| DEL-008 source patch adapter | in progress | Table, chart, selected detail, timeline, runtime-risk, and status-strip preview states can generate source patch plans; `design-editor:apply-source-plan` writes dry-run evidence by default and approved apply evidence with explicit confirmation; `design-editor:revert-source-plan` writes a dry-run `source-revert-report.json`; `design-editor:check-source-approval` reports whether destructive apply/revert is allowed; `design-editor:export-source-approval-readiness` writes `source-approval-readiness-report.json` / `.md` and proves coordinator review or approved-apply evidence while keeping destructive writes gated by approval state; `design-editor:export-source-approval-decision` writes `source-approval-decision-packet.json` / `.md` with manual coordinator decision options; `design-editor:export-source-approval-proposal` writes `source-approval-update-proposal.json` / `.md` without mutating the approval artifact; `design-editor:apply-source-approval-proposal` writes dry-run or explicitly applied approval update evidence; `design-editor:export-post-approval-plan` writes `post-approval-execution-plan.json` / `.md` so tools can execute approval metadata, bounded source apply, and post-apply validation in order; `design-editor:assert-source-guard` writes `source-apply-guard-report.json`; `design-editor:export-source-apply-work` promotes live queue tasks into `source-apply-work-packets.json`; `design-editor:apply-source-apply-work` and `design-editor:revert-source-apply-work` write packet-level reports while preserving dynamic data. |
| DEL-009 validation integration | in progress | Dev-only panel surfaces the current run validation result, score delta path, approval/audit run gates, score comparison summary, source plan export, source apply evidence, source revert dry-run, source approval guard, source approval readiness, manual source approval decision packet, approval update proposal, approval update apply report, source apply guard report, source apply work packet export, source apply work report, source apply work revert report, visual audit export, score delta export, score comparison checks, and artifact schema validation evidence; `visual-audit-run.json` records executed/read-existing audit status, `score-delta-summary.json` captures source-applied state for editable pilot components, `score-delta-comparison.json` compares baseline to current state, and `schema-validation-report.json` validates mapped run artifacts plus artifact-root reports against local schemas; the current active run completed post-apply validation with unchanged score comparison. |
| DEL-010 artifact run index | in progress | `design-editor:refresh-run` now executes the artifact refresh sequence in dependency order and writes `refresh-report.json` / `.md`; `design-editor:refresh-run -- --post-apply --run-visual-audit` executes the approved source apply and post-apply validation path; `design-editor:export-next-actions` writes `next-action-report.json` / `.md` so tools can choose approval, source apply, and post-apply validation follow-ups without parsing prose; `design-editor:export-post-approval-plan` writes the ordered approval/source-apply/validation runbook; `design-editor:export-plan-completion-audit` writes `plan-completion-audit.json` / `.md` so tools can audit every Completion Criteria item before claiming the loop is complete; `design-editor:export-run-index` writes `resources/artifacts/design-editor/run-index.json` from available run manifests; the artifact README and `design-editor-run-index.schema.json` give tools a stable active-run pointer, pass/pending gate summary, preview review gate, evidence categories, plan links, missing artifact detection, stale manifest detection, compatible run comparison selection policy, and next actions. `design-editor:export-run-comparison` writes `run-comparison-report.json` / `.md` to execute that policy or record a blocker; count deltas now include preview review acceptance, live preview review snapshots, responsibility extension records, lifecycle support, source operations, and validation checks. The current active run has `plan-completion-audit.json` status `complete`; multi-run score/evidence diff against a future selected run remains pending. |
