# Design Editor Interactive Controls Enhancement Plan

## Purpose

This plan turns `tools/design-editor` from an artifact-heavy operations shell
into an interactive design editing tool for `tools/agent-runtime-observer`.

The current tool can load an editable model, show a preview iframe, queue a
request, create a preview patch, and show source/validation evidence. That is
useful for proving the loop, but it is not yet the right primary interface for a
designer or frontend editor user.

The next target is:

- make `Design settings` the primary working surface;
- remove user-facing panels that expose internal loop artifacts when they are
  not needed for editing;
- make `Queue` feel closer to a chat prompt and request review workflow;
- expose granular style controls, not only preset buttons;
- let users inspect and control component sub-elements;
- support layout and placement editing, including future drag/resize behavior;
- keep source apply approval-gated and outside ordinary design controls.

## Current Gaps

| Area | Current Behavior | Problem |
|---|---|---|
| right rail UI | shows `ComponentInspector`, `DesignControls`, `RequestQueue`, `BatchPlanner`, `PreviewReview`, `SourcePlan`, `Validation` | internal loop panels compete with actual design editing |
| `Design settings` | shows control list and preset buttons | does not expose granular style values or direct numeric/color controls |
| style source | preview presets are hard-coded in `previewControlPresets.ts` | tool cannot discover all editable CSS variables or style rules |
| queue | request list is artifact-oriented | not close enough to chat prompt workflow or target-specific request review |
| component sub-elements | editable properties have target selectors | user cannot inspect, select, hide, delete, or edit individual component parts as first-class objects |
| layout editing | CSS variables can be previewed | no drag/drop, resize handles, layout mode switching, grid/flex controls, or placement model |
| source artifacts | source plan, preview review, validation are visible panels | useful for operators, noisy for design editing users |

## Target User Workflow

```text
1. Open tools/design-editor.
2. Select agent-runtime-observer.
3. Select a component from the component tree or directly from preview.
4. Inspect component anatomy: root, slots, repeated items, text, chart, icon,
   data cells, actions, and layout containers.
5. Edit design styles through real controls:
   spacing, size, typography, color, border, radius, shadow, opacity,
   state styles, density, chart grammar, and responsive layout values.
6. Preview changes immediately in the iframe.
7. Queue a natural-language design request tied to the selected component and
   selected sub-elements.
8. Review queued requests as prompt-like cards with target component, target
   properties, affected selectors, and preview status.
9. Optionally create a preview patch from the current live preview state.
10. Keep source plan, validation, and source apply as hidden/operator workflows
    or secondary diagnostics.
```

## UI Scope Decision

The default design editor UI should remove or demote these panels from the main
surface:

| Current Panel | Default UI Decision | Replacement |
|---|---|---|
| MCP adapter/app diagnostics | hide from main rail | compact status pill and optional diagnostics drawer |
| Editable model raw details | hide from main rail | component tree and anatomy inspector |
| Preview review | hide from default rail | preview patch drawer or run details view |
| Source plan | hide from default rail | source boundary status chip; full view behind diagnostics |
| Validation | hide from default rail | validation status chip; full evidence behind diagnostics |
| Batch planner | hide from default rail | queue card batch hints; full batch plan behind diagnostics |

The tool still needs MCP, editable model, source plan, preview review, and
validation data internally. The change is UI priority, not removal of contracts
or safety gates.

## Target Tool Layout

```text
tools/design-editor
  left rail
    app selector
    component tree
    component anatomy tree

  center
    live preview iframe
    selection overlays
    resize handles
    drag/drop layout affordances

  right rail
    Design settings
      selected target summary
      style controls
      state controls
      layout controls
      element actions

    Queue
      prompt composer
      request cards
      selected target chips
      request decomposition preview

  bottom / drawer
    optional diagnostics
      MCP adapter
      editable model raw data
      preview review
      source plan
      validation
```

## Feature Group 1. Design Settings As Real Controls

### Required Capabilities

`Design settings` should support granular style editing:

- spacing: margin, padding, row height, gap;
- sizing: width, min-width, height, min-height, icon size;
- typography: font size, line height, font weight, text transform;
- color: text, background, border, state tone;
- border: width, color, radius;
- shadow/elevation where applicable;
- opacity;
- state styles: selected, hover, warning, danger, good, disabled;
- chart grammar: point scale, grid opacity, tooltip size, stroke width;
- responsive/layout values: grid columns, flex direction, min/max tracks,
  overflow behavior.

### Implementation Direction

Create a style manifest layer instead of relying only on hard-coded presets:

```text
tools/agent-runtime-observer/src/design-preview-host/
  styleManifest.ts

tools/design-editor/src/style-model/
  styleControlTypes.ts
  styleManifestClient.ts
  styleValueParsers.ts
  cssVariableControls.ts
```

The manifest should describe each editable style:

```ts
type EditableStyleControl = {
  id: string;
  nodeId: string;
  targetSelector: string;
  label: string;
  group: 'spacing' | 'size' | 'typography' | 'color' | 'border' | 'layout' | 'state' | 'chart';
  cssVariable?: string;
  cssProperty?: string;
  valueType: 'length' | 'number' | 'color' | 'select' | 'toggle' | 'shadow' | 'composite';
  defaultValue: string;
  currentValue?: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: 'px' | 'rem' | '%' | 'fr' | '';
  options?: Array<{ label: string; value: string }>;
  previewAdapter: 'css-variable' | 'inline-style' | 'class-toggle' | 'attribute-toggle';
  sourceAdapter?: string;
};
```

If the current CSS is too hard to infer automatically, the first implementation
should use an explicit manifest beside the app source. Later, the manifest can
be generated from CSS variable declarations or SCSS tokens.

### Acceptance Criteria

- selected component shows grouped style controls;
- sliders/inputs update the iframe preview immediately;
- controls can reset to original values;
- controls can create a preview patch;
- hard-coded preset-only editing is no longer the only path;
- dynamic runtime metric values are not copied into style defaults.

## Feature Group 2. Queue As Prompt-Centered Request Workflow

### Required Capabilities

The queue should look and behave like design request intake, not raw artifacts.

Queue cards should show:

- request id, for example `req-initial-preview-scaffold`;
- status, for example `previewing`;
- target component list:
  `module-priority-table`, `runtime-static-correlation`,
  `selected-module-detail`, `evidence-timeline`,
  `runtime-risk-overview`, `system-status-strip`;
- request prompt:
  `Expose editable design nodes and reversible preview controls for the first observer pilot components.`;
- selected component targets;
- selected sub-elements or slots;
- requested property groups;
- preview patch count;
- whether source apply remains gated;
- batch hint: serial, parallel-safe, blocked, or needs review.

### UI Shape

```text
Queue
  Prompt composer
    textarea: "Describe the design change..."
    selected targets chips
    property chips
    submit button

  Request cards
    req-id / status
    prompt summary
    target components
    affected slots/properties
    preview status
    actions: open, duplicate, create preview, archive
```

### Acceptance Criteria

- user can queue a prompt tied to current component and selected sub-elements;
- request card clearly shows what component and what part is affected;
- artifact ids remain available but are not the primary visual hierarchy;
- batch/source/validation details are secondary diagnostics.

## Feature Group 3. Component Anatomy And Element-Level Editing

### Required Capabilities

The editor should expose internal component elements as selectable targets:

- root component;
- layout containers;
- repeated cards/rows;
- table header/cell/body sections;
- chart grid, points, tooltip;
- text slots;
- icon slots;
- status chips;
- progress bars;
- buttons/actions;
- empty/loading/error states where present.

Each element target should support safe operations:

- select;
- highlight;
- hide/show through preview-only visibility operation;
- edit style controls scoped to that element;
- edit static label where the value is declared as static design copy;
- disable/delete from preview through reversible class/attribute operation;
- inspect source file and selector metadata.

Deletion must be treated as preview-only visibility or structural proposal until
source approval exists. The first implementation should not destructively remove
React nodes from source.

### Required Model Extension

Extend the editable model from component-level properties to anatomy-level
targets:

```ts
type EditableElementTarget = {
  id: string;
  nodeId: string;
  parentId?: string;
  label: string;
  kind: 'root' | 'container' | 'slot' | 'text' | 'icon' | 'chart' | 'row' | 'cell' | 'action' | 'state';
  selector: string;
  dataSlot?: string;
  repeatable: boolean;
  editableActions: Array<'style' | 'visibility' | 'content' | 'reorder' | 'resize'>;
  sourceScope?: string[];
  dynamicDataPolicy: 'preserve-runtime-values' | 'static-design-copy-only';
};
```

### Component Decomposition Perspectives

Component decomposition should not rely on one source of truth. Each component
needs to be analyzed through several perspectives and then normalized into one
editable anatomy graph.

| Perspective | What It Finds | Strength | Risk | Agent Owner |
|---|---|---|---|---|
| design contract | intended component anatomy, slots, states, dynamic-data policy | stable intent; good for tool UX | can lag behind code | anatomy-model-agent |
| runtime DOM | actual rendered elements, bounding boxes, repeated nodes, current state | proves what the browser can select | can include unstable generated markup | preview-runtime-agent |
| source component tree | React component boundaries, props, repeated maps, conditional blocks | needed for future source mapping | AST parsing can be expensive and framework-specific | source-structure-agent |
| selector/data attributes | `data-component`, `data-slot`, `data-state`, ARIA roles | reliable bridge between DOM and contracts | coverage may be incomplete | selector-coverage-agent |
| style manifest | CSS variables, style targets, visual groups | maps editable styles to controls | misses structural edits | style-manifest-agent |
| accessibility semantics | role, label, text purpose, interactive affordance | helps identify buttons, tabs, status chips | not every visual element has semantic markup | accessibility-agent |
| dynamic-data policy | whether text/value is runtime data or static design copy | prevents unsafe content edits | requires explicit classification | anatomy-model-agent |

The editor should treat an element as editable only when at least the design
contract or selector coverage marks it as stable, and runtime measurement proves
it exists on the rendered page.

### Architecture Pattern Comparison

Several decomposition architectures are possible. The plan should explicitly
choose a hybrid approach instead of letting implementation drift.

| Pattern | Description | Pros | Cons | Use In This Project |
|---|---|---|---|---|
| DOM-first | inspect iframe DOM and infer editable targets from rendered elements | fast to prototype; sees real layout | unstable selectors; weak source mapping; can expose dynamic data accidentally | use only for measurement and overlay validation |
| source-AST-first | parse React/TSX source and infer component elements from JSX | strong source mapping; can detect conditional/repeated structures | expensive; brittle across component patterns; does not know runtime layout | use for later source mapping and structural proposals |
| contract-first | manually declare anatomy in design contracts/editable model | stable, reviewable, safe for dynamic-data policy | requires maintenance; may miss actual rendered drift | use as the primary source of editable anatomy |
| CSS-manifest-first | expose controls based on CSS variables/selectors | excellent for style editing | cannot represent content, deletion, or structural hierarchy alone | use for style controls attached to anatomy targets |
| hybrid anatomy graph | contract declares stable targets, runtime verifies/selects, CSS manifest attaches controls, source map gates apply | balances safety and usefulness | needs more up-front modeling | selected target architecture |

Selected architecture:

```text
contract-first anatomy graph
  + runtime DOM verification
  + CSS/style manifest controls
  + source structure mapping for approved source proposals
```

This means `tools/design-editor` should never invent permanent editable targets
from arbitrary DOM alone. It can discover candidates, but candidates must be
promoted into an editable anatomy contract before they become default editable
elements.

### Canonical Anatomy Graph

The normalized representation should be an anatomy graph, not a flat list.

```ts
type EditableAnatomyGraph = {
  nodeId: string;
  rootTargetId: string;
  targets: EditableElementTarget[];
  edges: Array<{
    parentId: string;
    childId: string;
    relationship: 'contains' | 'renders-list' | 'controls-state' | 'labels' | 'decorates';
  }>;
  states: Array<{
    id: string;
    label: string;
    selector: string;
    appliesToTargetIds: string[];
  }>;
  repeatedGroups: Array<{
    id: string;
    label: string;
    itemTargetId: string;
    selector: string;
    maxPreviewItems?: number;
  }>;
};
```

The graph should support these queries:

- find children for selected target;
- find parent chain for breadcrumb display;
- find all style controls available for target;
- find allowed edit actions for target;
- find repeated item groups;
- find dynamic-data restrictions;
- find source scopes needed if preview changes are accepted.

### Component Expression Pipeline

`tools/design-editor` should express each frontend component through a
repeatable pipeline so a separate tool, agent, or validation script can reason
about the same structure.

```text
source component / design contract
  -> anatomy candidates
  -> selector coverage check
  -> runtime measurement
  -> style-control binding
  -> action policy binding
  -> editor anatomy graph
  -> live preview operation
  -> optional source patch candidate
```

Pipeline responsibilities:

| Step | Input | Output | Failure Handling |
|---|---|---|---|
| anatomy candidates | contract, source hints, DOM discovery | candidate targets with labels/kinds | keep candidates in diagnostics only |
| selector coverage | `data-component`, `data-slot`, role/label selectors | stable selector matrix | block default editing for unstable targets |
| runtime measurement | iframe DOM and bounding boxes | measured target rectangles and render state | mark target `inspect-only` if not rendered |
| style-control binding | style manifest and CSS variables | controls scoped to target ids | show read-only target if no control exists |
| action policy binding | dynamic-data and source-safety policy | allowed/disabled actions with reasons | disable unsafe operations, do not hide reason |
| editor graph | normalized targets and edges | selectable anatomy tree | fail closed to component root only |
| live preview | postMessage operation protocol | reversible preview change | reset must remove all operations |
| source candidate | source map and approval gate | source patch proposal | never write source from ordinary controls |

This pipeline is the boundary between the reusable design editor and a specific
application adapter. Application adapters can provide richer contracts, but the
editor should still render only normalized anatomy, style controls, and action
policies.

### Element Control UI Contract

Every visible element target should expose a consistent control surface. The UI
must not depend on each component inventing a unique control panel.

```ts
type ElementControlSurface = {
  targetId: string;
  label: string;
  kind: EditableElementTarget['kind'];
  breadcrumb: string[];
  status: 'editable' | 'inspect-only' | 'candidate' | 'blocked';
  actions: Array<{
    id: 'highlight' | 'hide-preview' | 'show-preview' | 'style' | 'content' | 'resize' | 'reorder' | 'delete-proposal';
    label: string;
    enabled: boolean;
    disabledReason?: string;
    previewOnly: boolean;
  }>;
  styleControlIds: string[];
  layoutCapabilityIds: string[];
  sourceScopes: string[];
};
```

Default action interpretation:

- `highlight`: always preview-only and reversible;
- `hide-preview`: translates to a reversible visibility operation;
- `style`: binds to CSS variables or preview inline styles;
- `content`: allowed only for static design copy targets;
- `resize`: allowed only when layout constraints exist;
- `reorder`: disabled until repeated group source mapping exists;
- `delete-proposal`: represented as a structural proposal, not a live source
  delete.

This contract lets the UI show root components, rows, cells, chart layers, text
slots, status chips, and actions through the same component inspector instead of
hard-coding a special editor for each case.

### Element Action Policy

Element actions need different safety levels.

| Action | Runtime Preview | Source Proposal | Default Availability |
|---|---|---|---|
| select | allowed | n/a | all stable targets |
| highlight | allowed | n/a | all stable targets |
| style edit | allowed through css variable or inline preview | allowed after source mapping | targets with style controls |
| hide/show | allowed through reversible class/attribute/style | structural proposal only | targets marked `visibility` editable |
| content edit | allowed only for static design copy | source proposal only | targets marked `static-design-copy-only` |
| delete | preview as `display:none` or hidden state | requires explicit source approval | disabled by default; explain why |
| reorder | preview-only for supported repeated groups | requires source mapping and approval | disabled until layout capability exists |
| resize | allowed when layout constraints exist | source proposal after approval | layout-capable targets |

Delete is intentionally not a destructive operation in the first slice. It
should be represented as `hide in preview` or `propose structural removal`.

### Component Decomposition Agent Comparison Workflow

Before implementing element-level editing for a component, agents should produce
parallel comparison artifacts:

| Agent | Analysis Output | Questions Answered |
|---|---|---|
| anatomy-model-agent | proposed anatomy graph | What elements should the editor expose? |
| selector-coverage-agent | selector coverage matrix | Which targets have stable `data-*` selectors? |
| preview-runtime-agent | runtime measurement report | Which targets actually render and where? |
| style-manifest-agent | target-to-style-control map | What visual properties can be edited now? |
| source-structure-agent | source scope and structural risk map | Which source files/functions would a future apply touch? |
| accessibility-agent | semantic role/label map | Which elements are interactive, text, status, chart, or decoration? |
| validation-agent | target smoke plan | How will we prove selection/edit/reset works? |

The coordinator compares these outputs and classifies each target:

| Classification | Meaning | Tool Behavior |
|---|---|---|
| `editable` | stable contract, selector, runtime measurement, and at least one safe action | show in anatomy tree and controls |
| `inspect-only` | stable selector and runtime measurement, but no safe edit action yet | show in tree with disabled controls |
| `candidate` | discovered by DOM/source but not promoted to contract | show only in diagnostics or candidate review |
| `blocked` | dynamic data, unstable selector, or unsafe action | hide from default editing and explain in diagnostics |

Comparison artifacts should be small and machine-readable enough for the next
loop to consume:

```text
resources/artifacts/design-editor/component-analysis/<component-id>/
  anatomy-candidates.json
  selector-coverage.json
  runtime-measurements.json
  style-control-map.json
  source-structure-map.json
  accessibility-map.json
  target-classification.json
  coordinator-decision.md
```

Each agent can run in parallel for read-only analysis, but only the coordinator
can promote a target into the default editable anatomy contract.

### Selected Agent Architecture For Element-Level Control Development

Element-level editing should use a federated comparison architecture followed
by a serial promotion gate.

The reason is that component decomposition has several truths that must be
compared before editing is safe: design intent, rendered DOM, source structure,
selectors, style controls, accessibility semantics, and dynamic-data policy. A
single agent should not own all of those judgments because it would either
overfit to DOM shape or overfit to static contracts.

Recommended architecture:

```text
coordinator
  -> parallel read-only analysis agents
       anatomy-model-agent
       selector-coverage-agent
       preview-runtime-agent
       style-manifest-agent
       source-structure-agent
       accessibility-agent
       validation-agent
  -> target classification merge
  -> serial anatomy promotion gate
  -> UI/control implementation packets
  -> smoke + schema validation
```

Parallel phase:

| Agent | Parallel Safety | Required Output | Blocks Editing When |
|---|---|---|---|
| anatomy-model-agent | parallel-readonly | `anatomy-candidates.json` and proposed graph | dynamic-data policy is missing |
| selector-coverage-agent | parallel-readonly | `selector-coverage.json` | target lacks stable `data-*`, role, or label selector |
| preview-runtime-agent | parallel-readonly | `runtime-measurements.json` | target is not rendered or cannot be measured |
| style-manifest-agent | parallel-readonly | `style-control-map.json` | no style control can bind to target |
| source-structure-agent | parallel-readonly | `source-structure-map.json` | structural operation has no source scope |
| accessibility-agent | parallel-readonly | `accessibility-map.json` | interactive/status/text role is ambiguous |
| validation-agent | parallel-readonly | `target-smoke-plan.json` | no selectable/edit/reset proof exists |

Serial promotion phase:

- coordinator compares all read-only outputs and writes
  `target-classification.json`;
- only targets classified as `editable` or `inspect-only` can enter the default
  anatomy tree;
- `candidate` targets stay in diagnostics until selectors, runtime measurement,
  and dynamic-data policy are complete;
- `blocked` targets must include a user-facing disabled reason;
- the promoted anatomy graph becomes the contract consumed by
  `tools/design-editor`, not the raw DOM output.

Implementation phase:

| Packet | Owner | Scope | Dependency |
|---|---|---|---|
| anatomy contract update | anatomy-model-agent | add or update normalized `EditableAnatomyGraph` | coordinator classification |
| selector promotion | selector-coverage-agent | add missing `data-component`/`data-slot` markers in app source | only when classification requires it |
| style binding | style-manifest-agent | bind style controls to promoted targets | anatomy target ids stable |
| element action UI | editor-surface-agent | show select, highlight, hide/show, disabled delete proposal, scoped styles | control surface contract stable |
| preview operation wiring | preview-runtime-agent | map actions to reversible iframe operations | selectors measured |
| validation | validation-agent | shell smoke, preview-host smoke, schema reports | UI selectors stable |

This architecture keeps work fast because read-only analysis can run in
parallel, but still safe because only the coordinator can promote editable
targets or allow source-facing work packets.

### Architecture Selection Rules

The selected architecture can change per feature, but every change should use
these rules:

| Question | Prefer | Avoid |
|---|---|---|
| Is the target user-facing and stable? | contract-first anatomy | DOM-only inference |
| Is the operation purely visual and reversible? | CSS manifest or inline preview operation | source edits |
| Is the operation structural? | proposal with source scope and approval | immediate delete/reorder |
| Is selector coverage incomplete? | selector promotion packet first | exposing unstable DOM nodes |
| Is the value runtime metric data? | inspect-only or preserve runtime value | static content edit |
| Is the style not represented by CSS variables? | explicit manifest entry, then CSS variable promotion | ad hoc selector mutation |
| Is the layout edit responsive-sensitive? | constraint model and warning | unconstrained drag output |

### First Component Decomposition Targets

Start with the six pilot components, but implement deep anatomy for one
component first.

Recommended first target: `module-priority-table`.

Initial anatomy targets:

| Target | Kind | Selector | Allowed Actions |
|---|---|---|---|
| table root | root | `[data-component='module-priority-table']` | select, highlight, style, resize |
| table grid | container | `[data-component='module-table-grid']` | select, style, resize |
| header row | row | `[data-slot='module-table-header']` or promoted selector | select, style, hide preview |
| body row | row | `[data-component='module-table-row']` | select, style |
| selected row | state | `[data-component='module-table-row'][data-selected='true']` | select, state style |
| rank cell | cell | `[data-slot='module-rank-cell']` or promoted selector | inspect, style |
| module cell | cell | `[data-slot='module-name-cell']` or promoted selector | inspect, typography/style |
| risk badge | slot | `[data-slot='module-risk-badge']` or promoted selector | select, style |
| metric cells | cell | promoted `data-slot` selectors | inspect, style |

If required selectors are missing, the first task is selector promotion in
`agent-runtime-observer` before the target is treated as editable.

### Acceptance Criteria

- component tree can expand into element anatomy;
- preview overlay can select element targets, not only root component targets;
- element-level visibility/style preview is reversible;
- dynamic runtime data cannot be edited as if it were static design copy.

## Feature Group 4. Layout Editing And Drag/Resize

### Required Capabilities

The editor should support visual layout manipulation:

- resize selected component or element using handles;
- adjust width, min-width, height, gap, padding, and grid/flex settings;
- switch layout mode where supported by model: grid, flex, stack, table;
- drag/reorder elements only when the anatomy model marks them reorderable;
- show constraints and warnings when layout edits would break responsive rules;
- convert drag/resize operations into preview operations first;
- promote accepted layout operations into source patch candidates only through
  approval-gated source workflow.

### Implementation Direction

Add a layout interaction layer:

```text
tools/design-editor/src/layout/
  LayoutOverlay.tsx
  ResizeHandles.tsx
  DragController.ts
  layoutOperationModel.ts
  layoutConstraints.ts
```

Preview operations should remain runtime-only:

```ts
type LayoutPreviewOperation = {
  id: string;
  nodeId: string;
  elementTargetId: string;
  kind: 'resize' | 'move' | 'gap' | 'layout-mode' | 'reorder';
  selector: string;
  stylePatch?: Record<string, string>;
  classPatch?: string;
  constraints: string[];
};
```

### Acceptance Criteria

- selected target shows resize handles;
- drag/resize updates the iframe preview without source writes;
- reset restores original styles;
- layout edits can be serialized as preview patches;
- unsupported elements show disabled controls with a reason.

## Required MCP And Adapter Extensions

The browser tool should stay UI-focused. MCP should continue to own app adapter
data and artifact writes.

Potential new source-apply-safe tools:

| Tool | Purpose |
|---|---|
| `designEditor.getStyleManifest` | returns grouped style controls for selected app/run |
| `designEditor.getElementTargets` | returns component anatomy and element-level targets |
| `designEditor.getLayoutCapabilities` | returns resize, reorder, grid/flex capability by target |
| `designEditor.createLivePreviewPatch` | stores current live preview operations as a preview patch |
| `designEditor.updateQueuedRequest` | updates prompt text, target chips, and target property ids |
| `designEditor.archiveQueuedRequest` | hides an obsolete request without deleting history |

Blocked from ordinary UI:

- source apply;
- source revert;
- direct source file writes;
- arbitrary MCP tool invocation;
- editing dynamic runtime values as static content.

## Agent Architecture

Use bounded agents with non-overlapping write scopes. The coordinator decides
which packets are serial and which can run in parallel.

| Agent | Owns | Does Not Own |
|---|---|---|
| coordinator | phase routing, contract freeze, serial merge gates, completion audit | implementation details inside packets |
| editor-surface-agent | main `tools/design-editor` layout, right rail simplification, diagnostics drawer | MCP schema internals |
| design-settings-agent | granular settings controls, sliders, inputs, color controls, reset/apply behavior | source apply |
| style-manifest-agent | CSS variable/style manifest, parsing strategy, style control schema | visual UI composition |
| queue-prompt-agent | prompt composer, request cards, target chips, queue UX | preview runtime internals |
| anatomy-model-agent | editable element target model, component anatomy tree, selector coverage | drag/resize behavior |
| selector-coverage-agent | `data-component`, `data-slot`, `data-state`, role/label selector matrix | style control UI |
| source-structure-agent | React/TSX component structure, repeated maps, conditional branches, future source scopes | runtime preview behavior |
| accessibility-agent | roles, labels, interaction semantics, decorative versus meaningful content | visual style mapping |
| preview-runtime-agent | postMessage operation support, element selection, visibility/style reset | MCP artifact write semantics |
| layout-interaction-agent | overlays, resize handles, drag/reorder model, layout constraints | source apply approval |
| mcp-contract-agent | source-apply-safe MCP tools and adapter payloads | browser visual design |
| validation-agent | tests, Playwright smoke, schema validation, regression gates | feature ownership |
| docs-agent | plan docs, runbooks, README links, evidence summary | code behavior |

## Parallel Execution Strategy

Parallel-safe batches:

- `editor-surface-agent` removes/demotes artifact panels while
  `queue-prompt-agent` designs prompt cards.
- `style-manifest-agent` defines style manifest contracts while
  `design-settings-agent` builds generic controls against fixture data.
- `anatomy-model-agent` drafts the anatomy graph while
  `selector-coverage-agent`, `source-structure-agent`, and
  `accessibility-agent` produce comparison reports.
- `preview-runtime-agent` prepares element-level measurement/apply/reset after
  the first anatomy target ids are stable enough for a fixture.
- `layout-interaction-agent` prototypes overlay/resize UI while
  `mcp-contract-agent` defines layout capability payloads.
- `validation-agent` prepares smoke fixtures and selectors while feature agents
  work on disjoint files.
- `docs-agent` updates navigation once coordinator freezes phase boundaries.

Serial gates:

- changing editable model schema;
- changing MCP tool payload shape;
- changing preview message protocol;
- promoting candidate DOM/source discoveries into default editable anatomy;
- adding destructive source operations;
- removing existing panels from the default UI;
- promoting layout operations into source patch plans;
- changing dynamic-data policy.

## Phased Plan

### Phase 0. Current UI And Contract Audit

Goal: document what is currently user-facing and what is internal.

Tasks:

- map current panels in `DesignEditorApp.tsx`;
- identify panels to remove from default UI;
- inventory `VisibleControlGroup`, editable properties, preview presets;
- inventory CSS variables already used by preview presets;
- identify missing component anatomy selectors.

Exit criteria:

- current UI inventory exists;
- removal/demotion list is approved;
- no source behavior changes.

Parallel agents:

- editor-surface-agent: panel inventory;
- style-manifest-agent: CSS variable inventory;
- anatomy-model-agent: selector/anatomy inventory;
- validation-agent: baseline smoke list.

### Phase 1. Simplify Default Tool UI

Goal: make design editing the primary surface.

Tasks:

- remove `PreviewReviewPanel`, `SourcePlanPanel`, `ValidationPanel`, and
  `BatchPlannerPanel` from the default right rail;
- move those panels into a collapsed diagnostics drawer or route;
- keep compact status chips for source gate and validation state;
- keep app selector and component tree minimal.

Exit criteria:

- default right rail contains `ComponentInspector`, `Design settings`, and
  prompt-centered `Queue`;
- diagnostics remain accessible but are not the main workflow;
- shell smoke passes.

Serial gate:

- coordinator approves panel removal before merge.

### Phase 2. Prompt-Centered Queue

Goal: turn queue into design request intake.

Tasks:

- add prompt composer tied to selected component and selected element targets;
- show request cards with id, status, prompt, targets, affected properties,
  preview patch count, and source-gate status;
- support editing prompt text before planning;
- support request target chips and property chips;
- keep MCP artifact ids available in details.

Exit criteria:

- queue can answer: who asked, what component, what element, what property, what
  preview state;
- queue smoke verifies a prompt request can be submitted and rendered.

Parallel agents:

- queue-prompt-agent;
- mcp-contract-agent if `updateQueuedRequest` or richer target payloads are
  needed;
- validation-agent for queue smoke.

### Phase 3. Style Manifest And Granular Design Settings

Goal: replace preset-only controls with real editable style fields.

Tasks:

- define style manifest model;
- map existing CSS variables from `tools/agent-runtime-observer/src/styles.css`;
- add controls by value type: length slider/input, color picker, select,
  toggle, number stepper;
- preserve preset buttons as quick actions;
- support reset to captured baseline value;
- serialize changed controls as preview operations.

Exit criteria:

- at least the six pilot components expose granular controls;
- changing a slider/input updates iframe preview immediately;
- reset restores baseline;
- created preview patch includes granular values.

Parallel agents:

- style-manifest-agent defines source/app manifest;
- design-settings-agent builds controls;
- preview-runtime-agent verifies operation application;
- validation-agent updates smoke.

### Phase 4. Component Anatomy And Element Targets

Goal: make component internals selectable and editable.

Tasks:

- run decomposition comparison for the selected component:
  design contract, runtime DOM, source structure, selector coverage, style
  manifest, accessibility semantics, and dynamic-data policy;
- classify discovered targets as `editable`, `inspect-only`, `candidate`, or
  `blocked`;
- add `EditableElementTarget` contract;
- add `EditableAnatomyGraph` contract with parent/child edges, state targets,
  and repeated groups;
- generate anatomy targets from component contracts and `data-slot` selectors;
- promote missing selectors into `agent-runtime-observer` source before
  exposing those targets as editable;
- render anatomy tree under component tree;
- allow selecting root, slot, text, chart, row, cell, action, and state targets;
- add element actions: highlight, hide/show, style, inspect;
- add disabled-action reasons for delete, reorder, content edit, or source
  structural edits when the target is not safe;
- block destructive delete until source approval model exists.

Exit criteria:

- a comparison report exists for at least `module-priority-table`;
- every default anatomy target has a stable selector and runtime measurement;
- user can select a sub-element from tree or preview overlay;
- element-level style/visibility preview is reversible;
- candidate-only targets are not exposed as editable by default;
- dynamic values remain protected.

Parallel agents:

- anatomy-model-agent;
- selector-coverage-agent;
- source-structure-agent;
- accessibility-agent;
- preview-runtime-agent;
- style-manifest-agent for target-to-style-control mapping;
- editor-surface-agent for tree UI;
- validation-agent for element selection smoke.

Serial gate:

- coordinator must approve the first promoted anatomy graph before default UI
  exposes element-level edit actions.

Current Phase 4 starter evidence:

| Evidence | Path |
|---|---|
| promoted anatomy graph implementation | `tools/design-editor/src/anatomy/modulePriorityAnatomy.ts` |
| anatomy graph types | `tools/design-editor/src/anatomy/anatomyTypes.ts` |
| anatomy tree and element action UI | `tools/design-editor/src/panels/ComponentAnatomyPanel.tsx` |
| selector-aware preview measurement/highlight | `tools/design-editor/src/preview/PreviewFrame.tsx`, `tools/design-editor/src/preview/previewRuntimeClient.ts` |
| anatomy candidate artifact | `resources/artifacts/design-editor/component-analysis/module-priority-table/anatomy-candidates.json` |
| selector coverage artifact | `resources/artifacts/design-editor/component-analysis/module-priority-table/selector-coverage.json` |
| runtime measurement artifact | `resources/artifacts/design-editor/component-analysis/module-priority-table/runtime-measurements.json` |
| style control map artifact | `resources/artifacts/design-editor/component-analysis/module-priority-table/style-control-map.json` |
| source structure map artifact | `resources/artifacts/design-editor/component-analysis/module-priority-table/source-structure-map.json` |
| accessibility map artifact | `resources/artifacts/design-editor/component-analysis/module-priority-table/accessibility-map.json` |
| target classification artifact | `resources/artifacts/design-editor/component-analysis/module-priority-table/target-classification.json` |
| coordinator decision artifact | `resources/artifacts/design-editor/component-analysis/module-priority-table/coordinator-decision.md` |

Current promoted capability:

- `module-priority-table` renders a component anatomy tree in the editor left
  rail.
- Selecting `Header row` passes `[data-component='module-table-head']` into the
  preview bridge for measurement and highlight.
- Element-level `Hide` and `Show` actions are preview-only, reversible
  operations routed through the same source-safe postMessage bridge.
- Dynamic runtime text targets are style/select/highlight capable but content
  editing is blocked by policy.

Remaining Phase 4 work:

- bind style controls to each element target instead of only component-level
  controls;
- add individual header and numeric cell selector promotion where per-column
  editing is required;
- add direct preview overlay selection from iframe to editor;
- add a measurement report generator command instead of one-off Playwright
  artifact generation;
- keep delete/reorder blocked until source structure and approval gates exist.

### Phase 5. Layout Editing And Drag/Resize Preview

Goal: support layout manipulation through visual affordances.

Tasks:

- add selection overlay with resize handles;
- convert drag/resize into inline-style or CSS-variable preview operations;
- add layout panel controls for grid/flex/stack constraints;
- support reorder only for model-approved reorderable targets;
- show constraint warnings;
- serialize layout preview operations.

Exit criteria:

- selected target can be resized in preview;
- reset restores original dimensions;
- layout operation is recorded as preview patch;
- unsupported target actions explain why they are disabled.

Parallel agents:

- layout-interaction-agent;
- anatomy-model-agent for layout capability flags;
- preview-runtime-agent for operations;
- validation-agent for drag/resize smoke.

Current Phase 5 starter evidence:

| Evidence | Path |
|---|---|
| layout operation model | `tools/design-editor/src/layout/layoutOperationModel.ts` |
| resize controls in element surface | `tools/design-editor/src/panels/ComponentAnatomyPanel.tsx` |
| visual resize overlay and handle | `tools/design-editor/src/preview/PreviewFrame.tsx` |
| preview target scroll-before-measure | `tools/agent-runtime-observer/src/design-preview-host/RuntimeDesignBridge.tsx` |
| resize UI styles | `tools/design-editor/src/styles.css` |
| layout capability artifact | `resources/artifacts/design-editor/component-analysis/module-priority-table/layout-capabilities.json` |
| smoke coverage | `tools/design-editor/scripts/smoke-shell.mjs`, `tools/design-editor/scripts/smoke-preview-host.mjs` |

Current promoted capability:

- Resize-capable targets expose `Layout preview` controls in the element
  control surface.
- Measured resize-capable targets show a visible overlay and resize handle over
  the iframe preview.
- Dragging the resize handle converts pointer deltas into the same reversible
  inline-style preview operation family as numeric layout controls.
- `Table grid` can preview `Minimum width` changes through reversible
  inline-style operations.
- Layout constraints are visible next to the controls so source-safety
  tradeoffs are not hidden from the user.
- Reset uses the existing preview bridge reset path and does not write source.

Remaining Phase 5 work:

- add overflow/scroll validation when height or width constraints change;
- serialize layout operations into preview patch artifacts;
- keep reorder disabled until repeated-group source mapping is approved.

### Phase 6. Source Patch Candidate Mapping

Goal: prepare accepted design edits for approval-gated source planning.

Tasks:

- map style manifest operations to source write scopes;
- map element visibility/layout operations to source patch candidates;
- keep source plan hidden from default UI but available in diagnostics;
- ensure source apply remains unavailable from ordinary controls.

Exit criteria:

- preview edits can become source patch candidates;
- source apply remains approval-gated;
- diagnostics drawer shows why source apply is blocked or ready.

Serial gate:

- source planning changes require coordinator review.

Current Phase 6 starter evidence:

| Evidence | Path |
|---|---|
| preview-to-source candidate model | `tools/design-editor/src/source/sourceCandidateModel.ts` |
| source candidate diagnostics panel | `tools/design-editor/src/panels/SourceCandidatePanel.tsx` |
| candidate emission from live preview operations | `tools/design-editor/src/preview/PreviewFrame.tsx` |
| source candidate MCP export tool | `artifacts/mcp/collab-agent-mcp/src/tools/design-editor-tools.ts` |
| source candidate adapter export | `artifacts/mcp/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts` |
| source candidate artifact | `resources/artifacts/design-editor/component-analysis/module-priority-table/source-candidate-map.json` |
| exported run artifact | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidates.json` |
| source candidate plan draft artifact | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-plan.json` |
| source candidate work packet draft artifact | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-work-packets.json` |
| source candidate merge proposal artifact | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-merge-proposal.json` |
| source candidate merge approval artifact | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-merge-approval.json` |
| source candidate merge apply report artifact | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-merge-apply-report.json` |
| bounded source apply work artifact | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-work-packets.json` |
| source candidate merge approval script | `tools/agent-runtime-observer/scripts/export-source-candidate-merge-approval.mjs` |
| source candidate merge apply script | `tools/agent-runtime-observer/scripts/apply-source-candidate-merge.mjs` |
| source candidate schema | `resources/plan/design/editor-model/source-candidates.schema.json` |
| source candidate schema validation | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidates-schema-validation-report.json` |
| source candidate plan schema | `resources/plan/design/editor-model/source-candidate-plan.schema.json` |
| source candidate plan schema validation | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-plan-schema-validation-report.json` |
| source candidate work packet schema | `resources/plan/design/editor-model/source-candidate-work-packets.schema.json` |
| source candidate work packet schema validation | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-work-packets-schema-validation-report.json` |
| source candidate merge proposal schema | `resources/plan/design/editor-model/source-candidate-merge-proposal.schema.json` |
| source candidate merge proposal schema validation | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-merge-proposal-schema-validation-report.json` |
| source candidate merge approval schema | `resources/plan/design/editor-model/source-candidate-merge-approval.schema.json` |
| source candidate merge apply report schema | `resources/plan/design/editor-model/source-candidate-merge-apply-report.schema.json` |
| source candidate merge apply report schema validation | `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-merge-apply-report-schema-validation-report.json` |
| smoke coverage | `tools/design-editor/scripts/smoke-shell.mjs`, `tools/design-editor/scripts/smoke-preview-host.mjs` |

Current promoted capability:

- CSS variable previews can be interpreted as approval-required source patch
  candidates targeting `tools/agent-runtime-observer/src/styles.css`.
- Layout width previews can be interpreted as approval-required source patch
  candidates, still blocked from direct source apply.
- Visibility/delete-like previews are explicitly classified as blocked until
  structural source approval exists.
- Diagnostics show candidate count, approval-required count, blocked count,
  target selector, target file, and `apply: false`.
- The diagnostics panel can export source candidates through MCP into the run
  artifact `source-candidates.json` without applying source changes.
- The diagnostics panel can serialize current source candidates with accepted
  preview review decisions into `source-candidate-plan.json` as a source plan
  draft. The draft records write scopes, plan actions, approval-required
  operations, accepted preview patch ids, and `sourceApplyAllowed: false`.
- `source-candidates.json` has a schema and a validation report that asserts
  `sourceApplyAllowed` remains false at both document and candidate level.
- `source-candidate-plan.json` has a schema and validation report that asserts
  `sourceApplyAllowed` remains false at both document and operation level.
- The diagnostics panel can promote `source-candidate-plan.json` into a
  separate `source-candidate-work-packets.json` draft without overwriting the
  queue-promoted `source-apply-work-packets.json`.
- `source-candidate-work-packets.json` keeps operations that still require
  source-structure mapping blocked as `blocked-source-mapping` and exposes no
  executable `sourceOperations` for those packets.
- Source-structure mapping now splits module table layout candidates: inline
  `min-width` on `[data-component='module-table-grid']` becomes a
  `ready-for-approval` packet with `--module-table-min-width: 1040px`, while
  inline `width` remains `blocked-source-mapping` because persisting fixed
  table width would bypass the responsive min-width contract.
- The diagnostics panel can export `source-candidate-merge-proposal.json`
  without mutating `source-apply-work-packets.json`. The proposal includes only
  the ready mapped min-width packet and excludes the blocked fixed-width packet
  from executable source work.
- A coordinator-facing approval artifact,
  `source-candidate-merge-approval.json`, records whether the ready merge
  packets are approved, rejected, blocked, or still pending. The current
  default decision is `keep-pending`, which preserves the source apply gate and
  writes neither source files nor source-apply work packet artifacts.
- The diagnostics panel can export a dry-run
  `source-candidate-merge-apply-report.json` from the merge proposal. This
  report shows which packets would become bounded source-apply work packets
  after coordinator approval, keeps blocked packets excluded, and asserts
  `writesSource: false` plus `wroteSourceApplyWorkPackets: false`. When
  `source-candidate-merge-approval.json` is pending or not approved, the dry-run
  report remains `blocked` and `wouldMutateSourceApplyWorkPackets: false`.
- The MCP adapter and the app-local dry-run script both use the same approval
  rule, so exporting from the tool UI cannot accidentally bypass the merge
  approval state.
- The app-local coordinator apply command can now be run as
  `design-editor:apply-source-candidate-merge-confirmed` after
  `source-candidate-merge-approval.json` is approved. This command mutates only
  `source-apply-work-packets.json`; application source files remain untouched.
- The approved merge updates the existing `module-priority-table` bounded
  source apply packet so `--module-table-min-width` becomes `1040px`; the
  blocked fixed-width candidate stays excluded from executable source work.

Remaining Phase 6 work:

- refresh visual audit and score delta only after a later explicit source-file
  apply/revert workflow is approved and executed.

### Phase 7. Validation And Completion

Goal: prove the editor behaves like a design tool.

Required checks:

- `npm --prefix tools/design-editor run typecheck`;
- `npm --prefix tools/design-editor run build`;
- `npm --prefix tools/agent-runtime-observer run typecheck`;
- `npm --prefix tools/agent-runtime-observer run test`;
- `npm --prefix tools/agent-runtime-observer run build`;
- shell smoke for simplified UI;
- preview-host smoke for style controls;
- queue prompt smoke;
- element target smoke;
- layout resize smoke;
- artifact schema validation.
- source candidate plan schema validation.
- source candidate work packet draft schema validation.
- source candidate merge proposal schema validation.
- source candidate merge approval schema validation.
- source candidate merge apply report schema validation.

Completion evidence:

- screenshots of default editor UI;
- smoke JSON artifacts under `resources/artifacts/design-editor/runs/<run-id>/`;
- updated plan evidence table;
- residual risk list.

## Work Packet Template

```yaml
packetId: design-editor-controls.phase-<n>.<short-name>
phase: Phase <n>
agent: <agent-name>
scope: <what this packet changes>
allowedFiles:
  - <paths the agent may edit>
blockedFiles:
  - <paths the agent must not edit>
inputs:
  - <contracts, artifacts, current code references>
expectedOutputs:
  - <files, screenshots, reports, or commands>
parallelSafety: parallel-safe | parallel-readonly | serial-required
serialDependencies:
  - <packet ids or gates>
validationCommands:
  - <commands required before handoff>
handoffNotes:
  - <what the next agent/coordinator must know>
```

## First Implementation Slice

The first slice should be intentionally narrow:

1. simplify default right rail;
2. keep diagnostics in a collapsed drawer;
3. replace queue with prompt-centered cards;
4. add granular controls for one component: `module-priority-table`;
5. run anatomy decomposition comparison for `module-priority-table`;
6. promote only stable `module-priority-table` anatomy targets into the
   default UI;
7. use explicit CSS variable manifest, not automatic CSS parsing;
8. prove live preview with input controls, element selection, and reset;
9. update smoke to cover the new default UI.

Suggested first slice ownership:

| Packet | Agent | Parallel Safety |
|---|---|---|
| right rail simplification | editor-surface-agent | serial-required |
| queue prompt cards | queue-prompt-agent | parallel-safe after shell layout freeze |
| module table style manifest | style-manifest-agent | parallel-safe |
| module table anatomy graph | anatomy-model-agent | serial-required for contract promotion |
| module table selector coverage | selector-coverage-agent | parallel-readonly before selector promotion |
| module table source structure map | source-structure-agent | parallel-readonly |
| module table accessibility map | accessibility-agent | parallel-readonly |
| generic length/color/select controls | design-settings-agent | parallel-safe with fixture manifest |
| element selection and preview operation wiring | preview-runtime-agent | serial after target/control payload shape freezes |
| smoke updates | validation-agent | parallel-readonly until UI selectors freeze |
| docs update | docs-agent | parallel-safe after coordinator summary |

### First Slice Implementation Evidence

Current first-slice state:

| Area | Implemented Evidence | Remaining Work |
|---|---|---|
| right rail simplification | default rail now keeps component inspector, design settings, and prompt queue; preview/source/validation/batch panels are demoted into diagnostics | convert diagnostics into a dedicated route or drawer if the panel grows |
| prompt-centered queue | queue panel shows prompt composer, selected target chips, property chips, prompt cards, and source-gated status | support editing existing queued prompts and richer batch hints |
| granular style controls | `module-priority-table` has explicit style manifest controls for row height, cell padding, min width, header/body font, selected border | expand controls to the other five pilot components |
| component anatomy | `module-priority-table` has a promoted anatomy graph, left-rail anatomy tree, selector coverage, runtime measurements, and action policy artifacts | bind per-target style controls and add direct iframe overlay selection |
| layout preview | resize-capable targets expose width/min-width preview controls; measured targets show an iframe overlay resize handle; drag and numeric resize paths are covered by preview-host smoke | add overflow/scroll validation and preview patch serialization |
| source candidate mapping | preview operations emit diagnostics-only source candidates with approval-required/blocked classification, `apply: false` guard, MCP run-artifact export, accepted-preview source plan draft export, candidate work packet draft export, merge proposal export, merge approval metadata, merge dry-run report export, confirmed bounded work-packet merge, post-merge source-apply-work dry-run, and schema validation; module table min-width maps to `--module-table-min-width`, fixed width remains excluded; approved merge updates `source-apply-work-packets.json` without writing app source | refresh visual audit and score delta only after a later explicit source-file apply |
| live preview wiring | style controls, element visibility actions, and layout resize controls dispatch reversible preview operations into the observer iframe and source candidate diagnostics | capture baseline/current values from runtime styles instead of static defaults |
| validation | shell smoke verifies simplified UI, anatomy controls, layout controls, and candidate panel; preview-host smoke verifies workspace analysis, header-row measurement, element hide/show, visual/layout resize, source candidate diagnostics/export, source plan draft export, source candidate work packet draft export, merge proposal export, merge dry-run export, granular row-height control, handshake, highlight, and reset; source candidate, source candidate plan, source candidate work packet, merge proposal, merge approval, merge apply report, confirmed bounded merge, and integrated artifact schema validation pass | add source-file apply/revert validation only after explicit approval |

Verification commands already used for this slice:

```text
npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run build
npm --prefix tools/design-editor run smoke:shell
npm --prefix tools/design-editor run smoke:preview-host
npm --prefix tools/design-editor run validate:source-candidates
npm --prefix tools/design-editor run validate:source-candidate-plan
npm --prefix tools/design-editor run validate:source-candidate-work-packets
npm --prefix tools/design-editor run validate:source-candidate-merge-proposal
npm --prefix tools/design-editor run validate:source-candidate-merge-apply-report
npm --prefix tools/agent-runtime-observer run design-editor:export-source-candidate-merge-approval -- --decision approve-merge
npm --prefix tools/agent-runtime-observer run design-editor:apply-source-candidate-merge
npm --prefix tools/agent-runtime-observer run design-editor:apply-source-candidate-merge-confirmed
npm --prefix tools/agent-runtime-observer run design-editor:apply-source-apply-work
npm --prefix tools/agent-runtime-observer run design-editor:validate-artifact-schemas
npm --prefix tools/agent-runtime-observer run typecheck
npm --prefix tools/agent-runtime-observer run test
npm --prefix tools/agent-runtime-observer run build
```

Generated smoke artifacts:

- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/tools-design-editor-shell-smoke.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/tools-design-editor-preview-host-smoke.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidates.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-plan.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-work-packets.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-merge-proposal.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-merge-approval.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-merge-apply-report.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-work-packets.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-apply-work-report.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidates-schema-validation-report.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-plan-schema-validation-report.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-work-packets-schema-validation-report.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-merge-proposal-schema-validation-report.json`
- `resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/source-candidate-merge-apply-report-schema-validation-report.json`

## Risks And Guardrails

| Risk | Guardrail |
|---|---|
| design tool becomes artifact dashboard again | keep source/validation panels in diagnostics only |
| style controls drift from source CSS | use explicit style manifest and validation that every manifest variable exists |
| dynamic runtime values become editable static copy | require dynamic-data policy on element targets |
| delete action becomes destructive | implement delete as preview-only hide until approved source workflow exists |
| drag/drop writes unstable inline styles | serialize as preview patch first; source mapping requires coordinator approval |
| too many agents edit same contracts | schema/protocol/model changes are serial coordinator gates |
| CSS parsing becomes brittle | start with explicit manifest, add parser later as enhancement |

## Open Decisions

- Should the diagnostics drawer be route-based, modal, or collapsible panel?
- Should style manifests live beside app source or under `resources/plan/design`
  until promoted?
- Should element delete mean `display:none`, `visibility:hidden`, or
  structural removal proposal?
- Which drag/drop library should be used, if any, for resize and reorder?
- Should accepted layout edits immediately create preview patches or wait for
  explicit user action?
