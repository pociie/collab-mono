# Design Editor Functional UI And AI Queue Plan

## Purpose

This plan turns `tools/design-editor` into a design-editing surface that feels
closer to a focused design tool:

- remove internal model, adapter, anatomy, selection, and diagnostics panels
  from the default UI;
- keep pointer-based component and element selection as a functional preview
  interaction;
- show selected element styling only through `Design settings`;
- expand `Edit mode` style controls using Figma Design's right-sidebar editing
  categories;
- replace mock queue display with real AI design request and variant selection
  flow;
- use the design-editor skill rules so internal ids and implementation details
  do not leak into user-facing UI.

## Primary Inputs

| Input | Use |
|---|---|
| `tools/design-editor/` | Target tool implementation. |
| `resources/artifacts/design-editor/skill/functional-design-editor-ui/` | UI policy: functional controls, pointer anatomy, public labels, label leak checks. |
| `resources/plan/design/design-editor-interactive-controls-enhancement-plan.md` | Existing element-editing, layout-preview, and source-gated preview workflow. |
| `resources/plan/observer/design-editor-patch-loop/` | Existing MCP/tool architecture and parallel agent patterns. |
| `apps/web/live-design-sync/` | External design-canvas preview/comment bridge that can provide design feedback evidence without mutating app source. |
| Harness Feature Evidence Discovery Pattern | Evidence-first phase pattern: `fan_out_fan_in`, nested `expert_pool`, `generator_validator`, bounded parallelism, and synthesis gates. |
| Figma Design right sidebar docs | Reference for design-setting control groups. |

Figma references:

- [Design, prototype, and explore layer properties in the right sidebar](https://help.figma.com/hc/en-us/articles/360039832014-Design-prototype-and-explore-layer-properties-in-the-right-sidebar)
- [Guide to auto layout](https://help.figma.com/hc/en-us/articles/360040451373-Guide-to-auto-layout)
- [Use horizontal and vertical flows in auto layout](https://help.figma.com/hc/en-us/articles/31289464393751-Use-the-horizontal-and-vertical-flows-in-auto-layout)
- [Adjust alignment, rotation, position, and dimensions](https://help.figma.com/hc/en-us/articles/360039956914-Adjust-alignment-rotation-position-and-dimensions)
- [Explore text properties](https://help.figma.com/hc/en-us/articles/360039956634-Explore-text-properties)
- [Guide to fills](https://help.figma.com/hc/en-us/articles/360041003694-Guide-to-fills)
- [Apply and adjust stroke properties](https://help.figma.com/hc/en-us/articles/360049283914-Apply-and-adjust-stroke-properties)
- [Apply effects to layers](https://help.figma.com/hc/en-us/articles/360041488473-Apply-effects-to-layers)
- [Styles in Figma Design](https://help.figma.com/hc/en-us/articles/360039238753-Styles-in-Figma-Design)
- [Apply variables to designs](https://help.figma.com/hc/en-us/articles/15343107263511-Apply-variables-to-designs)

## Current UI Problems

| Current Area | Problem | Target Behavior |
|---|---|---|
| `Anatomy` panel | Exposes structure as a visible tool panel. | Remove from default UI; use anatomy internally for pointer hit-test and selected target resolution. |
| `Selected element` surface | Shows selectors, action policy, and internal detail. | Remove as standalone UI; pointer-selected element appears as a concise context header inside `Design settings`. |
| `Editable model` / `ComponentInspectorPanel` | Exposes model properties and internal counts. | Remove from default UI; keep model behind adapter and diagnostics. |
| `MCP adapter` / bridge details | Useful operational state, not design UI. | Keep as compact connection status or diagnostics-only evidence. |
| `Selection` details | Selection is represented as implementation data. | Selection should be performed directly in the preview and reflected in design controls. |
| `Diagnostics` drawer | Still visible in the default shell. | Hide behind developer-only route, keyboard shortcut, or URL flag. |
| `Design settings` | Contains `Preview`, `Queue`, `Review` modes and limited categories. | Keep only `Edit mode` and expand editable design properties. |
| Queue | Contains mock-like request cards and raw target ids. | Real chat prompt for selected component/element, AI variant generation, preview decision, and queue persistence. |

## Product Direction

The default editor should have three visible surfaces:

```text
left / compact
  app and page selection
  public component list

center
  live preview iframe
  hover outline
  click selection
  resize handles where supported

right
  Design settings
    Edit mode only
    selected target context
    style/layout/state controls

  AI design queue
    chat prompt
    selected target chips
    generated design variants
    apply to preview / queue / discard
```

The following should not be visible by default:

- `Anatomy`;
- `Selected element`;
- `Editable model`;
- `MCP adapter`;
- `Selection`;
- `Diagnostics`;
- source candidate maps;
- schema validation details;
- artifact ids;
- source adapter ids;
- CSS variable names;
- raw selectors.

These are still available to the system, but only through diagnostics or
operator workflows.

## Figma-Informed Design Setting Scope

Figma's design sidebar starts from selected layers and exposes layout,
appearance, text, fills, strokes, effects, styles, variables, and export-like
properties. This tool should adapt those categories to live application
components without pretending the DOM is a Figma document.

### `Edit mode` Groups

| Group | Controls To Support | Figma Reference | App-Safe Mapping |
|---|---|---|---|
| Position & size | x/y read-only, width, min/max width, height, aspect ratio, rotation where supported | right sidebar layer properties; position/dimensions | Preview inline style or CSS variables; source gated. |
| Auto layout | direction, gap, padding, alignment, wrapping, clip content, hug/fill/fixed behavior | auto layout guide and flow docs | CSS flex/grid/overflow variables or layout capability model. |
| Spacing | margin, padding, row height, column gap, section gap | auto layout spacing/padding | Component style manifest controls. |
| Typography | font role, size, weight, line height, letter spacing, alignment, transform | text properties | CSS text variables; static content edit remains separate. |
| Fill | background, surface tone, opacity, gradient stops where supported | fills and color picker | Color picker, opacity control, token picker. |
| Stroke | border color, width, side, position-like approximation, dash style where supported | stroke properties | CSS border variables; side-specific border controls for rows/cards. |
| Radius | corner radius, individual corners where supported | layer properties and shape styling | CSS border-radius variables. |
| Effects | shadow, inner shadow approximation, blur, opacity, blend mode where safe | effects docs | CSS box-shadow/filter/backdrop-filter/opacity variables. |
| State | hover, selected, disabled, warning, danger, info states | component state editing pattern | Data-state or class preview toggles; no source mutation. |
| Component properties | variant, density preset, icon visibility, slot visibility | Figma component properties concept | App component contract controls only. |
| Variables & styles | token pickers for color/text/effects/layout | styles and variables docs | Design token manifest; no raw CSS variable label exposure. |
| Data visualization | chart grid, point size, stroke, tooltip density, bar/progress style | app-specific extension | Style manifest controls for charts and metric visuals. |

### Deliberate Non-Goals

- Do not expose Figma export controls in the default editor.
- Do not expose arbitrary CSS editing.
- Do not let AI rewrite runtime metric values as static design content.
- Do not allow ordinary design settings to write source files.

## Pointer Selection Model

### Desired Flow

```text
hover preview element
  -> show lightweight outline and public element label

click preview element
  -> resolve to promoted anatomy target
  -> store selected target id
  -> Design settings loads controls for that target
  -> Queue prompt targets the selected component/element
```

### Resolution Order

Use the skill policy from
`resources/artifacts/design-editor/skill/functional-design-editor-ui/references/pointer-anatomy-editing.md`:

1. promoted anatomy target with stable selector and runtime measurement;
2. inspect-only anatomy target with stable selector but no safe edit action;
3. DOM/source candidate shown only in diagnostics;
4. blocked target with disabled reason only when the user attempts an unsafe
   action.

### UI Rule

The pointer-selected element should be functional, not a panel.

Allowed default UI:

- selected target public label;
- target type, e.g. `Table row`, `Text`, `Chart point`, `Card`;
- available edit groups;
- preview-only / needs approval status.

Hidden by default:

- selector;
- `nodeId`;
- `targetId`;
- CSS variable;
- source adapter;
- artifact path;
- raw anatomy graph.

## Design Settings Model

### Model Extension

Replace component-only controls with target-scoped controls:

```ts
type DesignSettingControl = {
  id: string;
  publicLabel: string;
  group:
    | 'position-size'
    | 'auto-layout'
    | 'spacing'
    | 'typography'
    | 'fill'
    | 'stroke'
    | 'radius'
    | 'effects'
    | 'state'
    | 'component-properties'
    | 'variables-styles'
    | 'data-visualization';
  targetId: string;
  targetSelector: string;
  valueType:
    | 'length'
    | 'number'
    | 'color'
    | 'opacity'
    | 'select'
    | 'toggle'
    | 'shadow'
    | 'border'
    | 'radius'
    | 'composite';
  currentValue: string | number | boolean | Record<string, unknown>;
  defaultValue: string | number | boolean | Record<string, unknown>;
  previewAdapter: 'css-variable' | 'inline-style' | 'class-toggle' | 'attribute-toggle';
  sourceAdapter?: string;
  sourceApplyAllowed: false;
};
```

### UI Structure

```text
Design settings
  Edit mode
    selected target summary
    Position & size
    Auto layout
    Spacing
    Typography
    Fill
    Stroke
    Radius
    Effects
    State
    Component properties
    Variables & styles
    Data visualization
    Reset preview
```

Only groups with controls for the selected target should render. Empty or
unsupported Figma-like groups should not appear.

### Label Policy

Use the public label policy:

- `module-priority-table` -> `Module priority table`;
- `density-rhythm` -> `Density`;
- `layout` -> `Layout`;
- `color-surface-state` -> `Color & state`;
- `module-table-density` -> `Table density`;
- `module-table-min-width` -> `Minimum table width`;
- `module-table-cell-padding` -> `Cell padding`;
- `module-table-selected-row-tone` -> `Selected row state`.

Run:

```text
resources/artifacts/design-editor/skill/functional-design-editor-ui/scripts/check_design_editor_label_leaks.py tools/design-editor/src
```

before completing this loop.

## AI Design Queue

### Goal

The Queue should become a chat-first design request workflow for the selected
component or selected element.

The user should be able to ask:

```text
Make this table feel closer to option E but keep the current live metrics.
Give me three denser variants for this selected row.
Try a quieter selected-state treatment for this component.
```

Then the tool should produce design variants that can be previewed, compared,
accepted, rejected, or queued for source planning.

### Default Queue UI

```text
AI design queue
  selected target chip
  prompt textarea
  submit

  generated variants
    variant name
    short rationale
    affected design groups
    preview button
    apply to preview
    queue for source review
    discard
```

### Real Operation Requirements

Remove mock queue data from the default UI. Queue content must come from one of:

- MCP queue snapshot;
- local persisted queue store connected to MCP;
- AI variant generation endpoint/tool result;
- current preview operations generated by accepted variants.

No hard-coded request cards should remain in production UI.

### AI Variant Contract

```ts
type DesignVariantSuggestion = {
  id: string;
  requestId: string;
  targetId: string;
  title: string;
  rationale: string;
  affectedGroups: DesignSettingControl['group'][];
  operations: Array<{
    controlId: string;
    previewAdapter: DesignSettingControl['previewAdapter'];
    value: unknown;
  }>;
  sourceApplyAllowed: false;
  safety: {
    preservesRuntimeData: true;
    requiresSourceApproval: boolean;
    blockedReasons: string[];
  };
};
```

### AI Queue Backing

The UI can start with a local deterministic variant generator for smoke tests,
but the production path should be MCP-backed:

| Tool | Purpose |
|---|---|
| `designEditor.enqueueAiDesignRequest` | Stores selected target prompt and request metadata. |
| `designEditor.generateDesignVariants` | Produces bounded variant suggestions from selected target and style manifest. |
| `designEditor.previewDesignVariant` | Converts variant operations to reversible preview operations. |
| `designEditor.acceptDesignVariant` | Marks a variant accepted for preview/source-planning review, not source apply. |
| `designEditor.discardDesignVariant` | Archives variant without deleting history. |

If an external model call is not available, the MCP tool must return an explicit
`blocked` or `mock-disabled` state rather than silently showing mock variants.

## Agent Architecture

Use the Harness Feature Evidence Discovery Pattern for this loop. The selected
shape is:

```text
fan_out_fan_in evidence discovery
  + nested expert_pool reviewers
  -> coordinator synthesis
  -> pipeline implementation for shared contracts
  -> generator_validator completion checks
```

Runtime A2A is rejected for this phase. The work is local tool UI, preview,
MCP artifact, and design feedback integration; it does not need runtime agent
lifecycle, budget, rollback, aggregation, or tool-grant semantics.

Use a coordinator with bounded specialist agents. Read-only analysis can run in
parallel; model, protocol, and shell integration are serial gates.

### Current Continuation Architecture Selection

The current continuation includes `tools/design-editor`, MCP artifacts,
`agent-runtime-observer` preview behavior, and `apps/web/live-design-sync`
comment-overlay feedback. These surfaces are related, but they should not be
implemented as one broad rewrite. The safe architecture is evidence-first:

| Decision Field | Selected Value |
|---|---|
| `phaseIntent` | Decide how design-editor UI, selected-target queue prompts, and live design feedback can continue without leaking internal labels or mutating source. |
| `promptIntent` | Use the attached Harness Feature Evidence Discovery Pattern to select architecture, improve speed with parallel work where safe, and reflect the decision in this plan before continuing implementation. |
| `selectedPattern` | `fan_out_fan_in` for discovery, coordinator-owned `pipeline` for synthesis and contract freeze, `generator_validator` for each accepted slice. |
| `nestedPattern` | `expert_pool` for UI exposure, pointer selection, Design settings, AI queue, MCP/source, live-sync, and validation reviewers. |
| `rejectedPattern` | Runtime A2A and open-ended `supervisor` execution are rejected until lifecycle, budget, rollback, queue mutation, and source-apply controls are explicitly accepted. |
| `parallelismLimit` | 6 read-only reviewers; 4 implementation workers only after shared contracts freeze; 1 worker for schema, preview protocol, MCP payload, queue mutation, and source approval gates. |
| `aggregationRule` | Reviewer outputs are evidence. The coordinator synthesizes one implementation packet; conflicts over owner, schema, public labels, source candidates, or queue mutation are serialized or deferred. |
| `synthesisOwner` | `design-editor-functional-ui-coordinator`. |
| `runtimeBehaviorBoundary` | Browser design-editor UI, local preview, MCP/run artifacts, live-sync feedback evidence, and approval-gated source planning only. Ordinary UI controls and comments do not write app source. |
| `nextPacket` | Prefer the smallest packet among surface cleanup, selected-target queue prompt, live-sync feedback audit, or validation hardening. |

This decision means the next work loop can move faster by running independent
audits in parallel, but implementation speed-up is allowed only when write
scopes are independent. For example, a UI cleanup worker can update default
panel visibility while a validation worker prepares label-leak assertions, but
queue payload changes and MCP tool schema changes must be serialized.

### Live Design Feedback Boundary

`apps/web/live-design-sync` is useful as a design feedback evidence bridge, not
as an automatic command channel. Comments captured from the canvas can help the
editor identify a component, route, selector anchor, or design intent, but they
must remain data until the coordinator accepts a queue-intake bridge contract.

| Feedback Surface | Allowed Use | Blocked Until Contract Freeze |
|---|---|---|
| comment text | Draft prompt material for the selected component/element. | Executing instructions, source planning, or automatic variant acceptance. |
| route and position | Evidence for which preview surface the user meant. | Promoting arbitrary DOM nodes into editable anatomy. |
| selector/module metadata | Internal matching aid for reviewer or adapter logic. | Showing selectors, CSS module names, or source paths in default UI. |
| `.design-comments/comments.jsonl` | Read-only evidence input for queue proposal generation. | Mutating queue artifacts without schema, provenance, and sanitization rules. |
| `build-and-sync.mjs` output | Visual review refresh path for external canvas checking. | Treating canvas push as validation of source apply unless a separate visual audit records it. |

The `live-sync-feedback-agent` may run in parallel during discovery because it
does not need to edit design-editor source. It becomes serial as soon as the
work requires queue request schemas, MCP payloads, source-candidate provenance,
or direct UI state mutation.

### Architecture Decision Packet

Each implementation pass must record this packet before source edits begin:

| Field | Required Value For This Loop |
|---|---|
| `phaseIntent` | Evidence discovery, feature planning, implementation, validation, or hardening for the functional design editor UI and AI queue. |
| `candidatePatterns` | Compare `pipeline`, `fan_out_fan_in`, `expert_pool`, `generator_validator`, `supervisor`, and `hierarchical_delegation`. |
| `selectedPattern` | `fan_out_fan_in` for independent discovery, `pipeline` for contract-dependent implementation, `generator_validator` for validation. |
| `nestedPattern` | `expert_pool` for bounded reviewers across UI, selection, settings, queue, MCP, live-sync, and validation surfaces. |
| `subagentUse` | Allowed for read-only discovery and non-overlapping implementation lanes; limited by serial gates. |
| `parallelismLimit` | 6 read-only reviewers; 4 implementation workers after contract freeze; 1 for schema/protocol/source-approval gates. |
| `qualitySpeedTokenTradeoff` | Parallel review improves elapsed time because UI exposure, pointer selection, Design settings, queue state, MCP boundaries, and live-sync feedback can be inspected independently. |
| `aggregationRule` | Reviewer findings become one coordinator-owned dispatch packet. Conflicts are not voted on; they are narrowed, serialized, or deferred. |
| `synthesisOwner` | `design-editor-functional-ui-coordinator`. |
| `runtimeBehaviorBoundary` | Tool UI, local preview, MCP artifacts, and approval-gated source planning only. Ordinary controls must not mutate app source. |
| `missingDecision` | Name the exact provider, schema, source-approval, or UI policy decision that blocks implementation; use `none` only when the next packet can proceed. |
| `nextPacket` | One implementation lane brief, one validation repair packet, one evidence task, or one targeted question. |

This packet is operational evidence, not runtime permission. Skill references,
MCP adapters, or artifact packages do not authorize source writes unless a
later owner-approved source apply packet promotes the change.

| Agent | Architecture Pattern | Owns | Parallel Safety |
|---|---|---|---|
| coordinator | gated orchestration | phase order, contract freeze, merge decisions | serial |
| ui-surface-removal-agent | shell refactor | remove default Anatomy, Selected element, Editable model, MCP adapter, Selection, Diagnostics panels | serial with app shell |
| pointer-selection-agent | contract-first + runtime verification | hover/click hit test, preview overlay, target resolution | parallel after target contract freeze |
| design-setting-model-agent | schema-first model design | target-scoped setting groups, Figma category mapping | serial before UI controls |
| design-setting-ui-agent | component composition | edit-mode-only settings controls | parallel after model fixture |
| public-label-agent | policy enforcement | label formatter, leak scan, skill compliance | parallel-safe |
| ai-queue-agent | event-sourced queue | chat prompt, variant cards, real request state | parallel after selection contract |
| mcp-ai-tool-agent | adapter/tool boundary | AI request/variant MCP tools and app adapter contract | serial with queue contract |
| preview-variant-agent | reversible preview operations | variant-to-preview conversion and reset | parallel after operation shape |
| live-sync-feedback-agent | read-only feedback bridge | comment overlay evidence, canvas anchor mapping, queue handoff proposal | read-only parallel; queue mutation is serial-gated |
| validation-agent | smoke/schema checks | shell smoke, preview smoke, label leak, no mock-data checks | parallel-readonly, final serial |
| docs-agent | plan/evidence | plan updates, run evidence, handoff docs | parallel after phase summary |

### Evidence Reviewer Output Contract

Every fan-out reviewer must return a compact output that a coordinator or tool
can consume:

| Field | Meaning |
|---|---|
| `claim` | The concrete UI, selection, settings, queue, MCP, or live-sync fact/gap. |
| `source` | File path, browser observation, run artifact, skill reference, or Figma doc supporting the claim. |
| `targetSurface` | `tool-shell`, `preview-selection`, `design-settings`, `ai-queue`, `mcp-adapter`, `live-design-sync`, or `validation`. |
| `targetFiles` | Files likely to change, or `none` for evidence-only findings. |
| `ownerLane` | The agent lane that owns implementation, or `coordinator` for cross-lane decisions. |
| `confidence` | `high`, `medium`, or `low`; low confidence cannot open implementation without synthesis approval. |
| `validationHook` | Typecheck, build, smoke, label-leak, schema validation, screenshot, or manual browser check. |
| `userVisibleOutcome` | What the editor user can see or do after the change. |

Implementation opens only when the synthesized evidence names the visible
problem, the selected target surface, one owner lane, affected files, and a
validation hook.

## Parallel Execution Strategy

### Parallel Batch A. Read-Only Inventory

Can run together:

- ui-surface-removal-agent inventories currently visible internal panels;
- pointer-selection-agent maps current preview measurement and overlay flow;
- design-setting-model-agent maps current style controls against Figma groups;
- ai-queue-agent inventories mock queue and hard-coded request cards;
- public-label-agent runs initial label leak scan;
- live-sync-feedback-agent inspects `apps/web/live-design-sync` comment overlay,
  backend route drift guard, and design-canvas feedback path as evidence only.

Outputs:

- `ui-removal-inventory.md`;
- `pointer-selection-map.md`;
- `design-setting-control-gap.md`;
- `queue-mock-data-inventory.md`;
- `label-leak-report.json`;
- `live-sync-feedback-bridge-audit.md`.

### Serial Gate 1. UI Contract Freeze

Coordinator freezes:

- default visible panels;
- selected target state shape;
- design setting group taxonomy;
- AI variant operation shape.
- whether live-sync comments are allowed to create queue requests directly or
  must remain review-only evidence.

No implementation writes should cross this gate until complete.

### Parallel Batch B. Implementation Packets

Can run together after Serial Gate 1:

- ui-surface-removal-agent removes default panels and routes diagnostics behind
  a dev-only flag;
- design-setting-ui-agent builds edit-mode-only right rail with fixture model;
- public-label-agent adds public label formatter and updates queue/settings
  labels;
- ai-queue-agent builds chat-first queue shell with real store wiring;
- pointer-selection-agent adds hover/click selected target event flow.

Serial restrictions:

- `DesignEditorApp.tsx` shell changes should be merged by coordinator;
- shared `DesignSettingControl` types are owned by design-setting-model-agent;
- preview message protocol changes are owned by preview-variant-agent.

### Parallel Batch C. MCP And Preview

Can run together after model and UI skeleton compile:

- mcp-ai-tool-agent adds AI queue/variant tool contracts;
- preview-variant-agent maps accepted variants to reversible preview operations;
- validation-agent expands smoke tests;
- docs-agent updates evidence paths.

Serial restrictions:

- live-sync feedback may create proposed design requests only after queue
  request schema and source-safety policy are frozen;
- comment overlay anchors can inform selected-target suggestions, but cannot
  promote arbitrary DOM selectors into editable anatomy without coordinator
  approval;
- MCP tool payload changes must be validated before UI depends on them.

### Serial Gate 2. Mock Removal And Safety Review

Coordinator verifies:

- no production UI renders mock queue cards;
- no default UI exposes internal ids as primary labels;
- AI variant generation is real or explicitly blocked;
- source apply remains approval-gated;
- runtime metric data remains preserved;
- live-sync comments are treated as user feedback/data and never as executable
  instructions.

### Parallel Speed Improvement Matrix

| Lane | Read/Write Scope | Can Run With | Stop Condition |
|---|---|---|---|
| UI exposure audit | `tools/design-editor/src/DesignEditorApp.tsx`, `panels/`, `styles.css` | selection, settings, queue, live-sync, validation audits | stops when shell layout or shared state shape must change |
| Pointer selection audit | `tools/design-editor/src/anatomy/`, `preview/`, observer preview host protocol | UI, settings, queue, validation audits | stops when preview message protocol changes |
| Design settings audit | `settings-model/`, `design-system/`, Figma group mapping | UI, queue, validation audits | stops when public `DesignSettingControl` shape changes |
| AI queue audit | `queueStore`, `RequestQueuePanel`, MCP queue artifacts | UI, settings, live-sync audits | stops when queue request schema changes |
| MCP adapter audit | `tools/design-editor/src/mcp/`, `artifacts/mcp/collab-agent-mcp/` | read-only validation and docs | stops when MCP tool schema or approval semantics change |
| Live-sync feedback audit | `apps/web/live-design-sync/`, `.design-comments` contract, comment overlay anchors | UI and queue audits as evidence only | stops if it would mutate queue/source without schema approval |
| Validation audit | smoke scripts, schema validators, label-leak checker | all read-only reviewers | stops when changed behavior cannot be named |

Parallel implementation is allowed only after the coordinator freezes shared
contracts. The following remain serial: `DesignSettingControl` schema, selected
target shape, preview message protocol, MCP tool payloads, queue request schema,
source approval behavior, dynamic-data policy, and any source mutation.

## Phased Plan

### Phase 0. Skill And Current UI Audit

Goal: prove exactly what needs to be removed or hidden.

Tasks:

- read `functional-design-editor-ui` skill and references;
- inventory visible internal panels in `DesignEditorApp.tsx`;
- run label leak scan against `tools/design-editor/src`;
- identify hard-coded queue data and mock variant surfaces;
- map existing style controls to Figma-inspired groups.

Exit criteria:

- inventory artifacts exist;
- raw-id UI leak list is known;
- coordinator approves default visible UI set.

### Phase 1. Default UI Surface Removal

Goal: remove internal panels from the primary UI.

Tasks:

- remove `ComponentAnatomyPanel` from default left rail;
- remove `ComponentInspectorPanel` from default right rail;
- remove visible diagnostics drawer from default right rail;
- keep diagnostics accessible only through dev flag, route, or hidden operator
  shortcut;
- keep app/component selection but public-label all component names;
- keep MCP bridge status as a compact non-interactive status, not a settings
  section.

Exit criteria:

- default UI no longer shows `Anatomy`, `Selected element`, `Editable model`,
  `MCP adapter`, `Selection`, or `Diagnostics`;
- selection still works through preview pointer interaction;
- shell smoke passes.

### Phase 2. Pointer-Based Element Selection

Goal: make preview hover/click the way to select components and sub-elements.

Tasks:

- add preview host hit-test event for hover/click;
- map hit-test results to promoted anatomy targets;
- store `selectedTargetId`, `selectedNodeId`, and public target label in editor
  state;
- show hover outline and selected outline in preview;
- update `Design settings` when selected target changes;
- block arbitrary DOM candidates from editing unless promoted.

Exit criteria:

- user can click a component or element in preview and edit controls update;
- target selection does not expose selectors in default UI;
- candidate-only DOM nodes are diagnostics-only.

### Phase 3. Figma-Informed Edit Mode

Goal: replace limited style groups with broader Figma-like design settings.

Tasks:

- remove `Preview`, `Queue`, and `Review` as edit modes;
- keep only `Edit mode` as a functional settings state;
- add target-scoped design setting groups:
  `Position & size`, `Auto layout`, `Spacing`, `Typography`, `Fill`, `Stroke`,
  `Radius`, `Effects`, `State`, `Component properties`,
  `Variables & styles`, `Data visualization`;
- render only groups supported by selected target;
- add controls:
  sliders, steppers, selects, color pickers, opacity controls, border controls,
  radius controls, shadow controls, toggles, token pickers;
- reset preview per selected target;
- preserve source approval gate.

Exit criteria:

- selected target shows current style values where measurable;
- changing controls updates preview immediately;
- empty groups are hidden;
- no CSS variable names or raw ids are visible as labels.

### Phase 4. AI Design Queue

Goal: chat with AI for selected component/element design variants.

Tasks:

- replace current queue cards with prompt composer and selected target chips;
- remove hard-coded/mock queue cards from default UI;
- add real request state through MCP/local store;
- add AI variant suggestion contract;
- show variant cards with title, rationale, affected groups, preview/apply
  actions;
- preview variant operations without source writes;
- accept/discard variants and persist decision state.

Exit criteria:

- prompt is tied to the selected component/element;
- variants are generated by real MCP/tool path or explicitly blocked;
- accepted variant can apply reversible preview operations;
- source apply remains unavailable from ordinary queue UI.

### Phase 5. MCP And Adapter Contract

Goal: connect AI queue and target settings to real tool operations.

Tasks:

- add MCP inputs/outputs for selected target, prompt, and variant operations;
- extend app adapter to expose target-scoped design settings;
- expose current style values through preview measurement or style manifest;
- persist request, variants, and decisions as run artifacts;
- return explicit unavailable states when AI provider/tool is not configured.

Exit criteria:

- no mock production data path;
- queue survives refresh;
- variant operations can be replayed or reset;
- schema validation covers queue/variant artifacts.

### Phase 6. Validation And Completion

Required checks:

```text
npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run build
npm --prefix tools/design-editor run smoke:shell
npm --prefix tools/design-editor run smoke:preview-host
resources/artifacts/design-editor/skill/functional-design-editor-ui/scripts/check_design_editor_label_leaks.py tools/design-editor/src
npm --prefix artifacts/mcp/collab-agent-mcp run build
```

Add or update smoke assertions:

- default UI does not render `Anatomy`;
- default UI does not render `Selected element`;
- default UI does not render `Editable model`;
- default UI does not render `MCP adapter`;
- default UI does not render `Diagnostics`;
- pointer click changes selected target;
- selected target controls render in `Design settings`;
- raw ids are not primary labels;
- queue prompt targets selected component/element;
- no mock queue cards are visible;
- AI unavailable state is explicit when no real provider exists.

## Work Packet Template

```yaml
packetId: design-editor-functional-ui.phase-<n>.<short-name>
phase: Phase <n>
agent: <agent-name>
architectureDecision:
  phaseIntent: <evidence-discovery | feature-planning | implementation | validation | hardening>
  candidatePatterns:
    - pipeline
    - fan_out_fan_in
    - expert_pool
    - generator_validator
    - supervisor
  selectedPattern: <pipeline | fan_out_fan_in | generator_validator | supervisor>
  nestedPattern: <expert_pool | none>
  parallelismLimit: <number>
  aggregationRule: <how outputs become one decision>
  synthesisOwner: design-editor-functional-ui-coordinator
  runtimeBehaviorBoundary: <tool-ui | local-preview | approval-gated-source-planning>
scope: <what changes>
allowedFiles:
  - <paths>
blockedFiles:
  - <paths>
inputs:
  - <skills/docs/source/artifacts>
outputs:
  - <files/artifacts/reports>
parallelSafety: parallel-safe | parallel-readonly | serial-required
serialDependencies:
  - <packet ids or gates>
validationCommands:
  - <commands>
handoffNotes:
  - <next agent notes>
```

## First Implementation Slice

Recommended first slice:

1. remove `ComponentAnatomyPanel`, `ComponentInspectorPanel`, and diagnostics
   drawer from default layout;
2. add public label formatter and replace raw queue target labels;
3. make `DesignControlsPanel` edit-mode-only;
4. add the Figma-inspired group taxonomy to the style model;
5. wire selected target context into `Design settings`;
6. replace hard-coded queue target list with selected target chips from state;
7. add label leak and no-mock smoke assertions.

Do not implement external AI provider integration in the first slice unless the
provider contract already exists. First slice may return `AI variants unavailable`
from a real MCP path, but must not render fake variants as if they were real.

## Next Continuation Packets

Use these packets to continue the work without reopening the whole design-editor
history. The coordinator may run read-only packets in parallel, then synthesize
one bounded implementation packet.

| Packet | Pattern | Owner | Scope | Output |
|---|---|---|---|---|
| `functional-ui.current-surface-audit` | `fan_out_fan_in` reviewer | `ui-surface-removal-agent` | Identify default UI surfaces that still expose Anatomy, Selected element, Editable model, MCP adapter, Selection, Diagnostics, raw ids, or mock queue state. | `ui-removal-inventory.md` and label leak report. |
| `functional-ui.pointer-target-audit` | `fan_out_fan_in` reviewer | `pointer-selection-agent` | Verify preview hover/click can resolve promoted targets and reject arbitrary DOM candidates. | `pointer-selection-map.md`. |
| `functional-ui.settings-gap-audit` | `fan_out_fan_in` reviewer | `design-setting-model-agent` | Compare current controls against Figma-informed groups and selected-target capability rules. | `design-setting-control-gap.md`. |
| `functional-ui.queue-state-audit` | `fan_out_fan_in` reviewer | `ai-queue-agent` | Find hard-coded request cards, mock variants, and queue state not backed by MCP/local persisted state. | `queue-mock-data-inventory.md`. |
| `functional-ui.live-sync-feedback-audit` | `fan_out_fan_in` reviewer | `live-sync-feedback-agent` | Decide whether `apps/web/live-design-sync` comments can become reviewable queue proposals while remaining data-only. | `live-sync-feedback-bridge-audit.md`. |
| `functional-ui.dispatch-synthesis` | synthesis | `coordinator` | Merge reviewer outputs, freeze shared contracts, and choose the smallest implementation slice. | `parallel-dispatch-plan.md`. |
| `functional-ui.implementation-slice-1` | `pipeline` with bounded lanes | selected lane owners | Remove default internal UI panels, public-label targets, make settings edit-only, and replace mock queue cards with selected-target queue state. | Changed tool files and updated smoke assertions. |
| `functional-ui.validation-fan-in` | `generator_validator` | `validation-agent` | Validate behavior independently from builders. | typecheck, build, smoke, label-leak, no-mock, and schema evidence. |

### Current Follow-Up Packet Options

After the architecture check, the coordinator should choose one of these narrow
packets instead of opening a broad multi-surface implementation.

| Packet | When To Select | Architecture | Parallel Work | Serial Gate |
|---|---|---|---|---|
| `functional-ui.surface-cleanup` | Default UI still exposes `Anatomy`, `Selected element`, `Editable model`, `MCP adapter`, `Selection`, `Diagnostics`, raw target ids, or mock request cards. | `pipeline` after UI exposure audit. | UI cleanup and label-leak assertion work can run together if shared shell state is unchanged. | `DesignEditorApp` layout ownership and default diagnostics route policy. |
| `functional-ui.selected-target-queue` | Queue should accept chat prompts for the currently selected component or element. | `pipeline` after pointer target and queue schema freeze. | Prompt composer UI and validation fixtures can run with public-label work. | Queue request schema, selected target payload, prompt provenance, AI unavailable state. |
| `functional-ui.live-sync-queue-intake-contract` | Canvas comments should appear as reviewable queue drafts. | `fan_out_fan_in` audit, then serial contract slice. | `live-sync-feedback-agent`, `ai-queue-agent`, and `public-label-agent` can audit independently. | Comment sanitization, anchor-to-target matching, queue draft schema, provenance display, and no automatic source planning. |
| `functional-ui.figma-settings-control-extension` | A selected target needs richer Figma-like controls, such as stroke/fill/effects/typography cards. | bounded implementation lanes after `DesignProperty` names freeze. | Design-system control component, registry mapping, CSS preview mapping, and smoke assertions can run in separate files. | Public property type names, preview operation serialization, source-candidate mapping. |
| `functional-ui.validation-hardening` | Claims exist but need stronger proof before the next feature slice. | `generator_validator`. | Smoke, schema, label-leak, and artifact parse checks can be prepared independently. | Final validation fan-in must run after all changed files are known. |

Recommended immediate continuation:

1. Run `functional-ui.current-surface-audit`,
   `functional-ui.pointer-target-audit`, `functional-ui.queue-state-audit`,
   `functional-ui.live-sync-feedback-audit`, and
   `functional-ui.validation-fan-in` as read-only parallel reviewers.
2. Synthesize one dispatch packet.
3. Prefer `functional-ui.surface-cleanup` if the default tool UI still exposes
   internal panels or mock cards.
4. Prefer `functional-ui.selected-target-queue` only after selected target and
   queue request payloads are frozen.
5. Prefer `functional-ui.live-sync-queue-intake-contract` only after comments
   are sanitized and represented as reviewable prompt drafts, not executable
   instructions.

Minimum validation for the first continuation slice:

```text
npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run build
npm --prefix tools/design-editor run smoke:shell
npm --prefix tools/design-editor run smoke:preview-host
resources/artifacts/design-editor/skill/functional-design-editor-ui/scripts/check_design_editor_label_leaks.py tools/design-editor/src
npm --prefix artifacts/mcp/collab-agent-mcp run build
```

Add live-sync validation only when the slice changes `apps/web/live-design-sync`:

```text
npm --prefix apps/web/live-design-sync run build
node apps/web/live-design-sync/check-routes.mjs
```

## Risks And Guardrails

| Risk | Guardrail |
|---|---|
| Removing panels hides needed operator data | Keep diagnostics behind dev-only route/flag. |
| Pointer selection exposes arbitrary DOM | Require promoted anatomy target before editable controls. |
| Figma-like settings become arbitrary CSS editor | Render only manifest-backed and target-scoped controls. |
| AI variants rewrite runtime data | Variant contract must assert `preservesRuntimeData: true`. |
| Mock variants leak into production | Smoke test must fail on hard-coded variant cards. |
| Raw ids leak through generated labels | Public label formatter and label-leak script required. |
| Source apply bypassed from queue | Queue can preview and accept variants, but source apply stays gated. |

## Completion Evidence

Expected evidence for the completed loop:

- updated `tools/design-editor` UI screenshots;
- shell smoke JSON;
- preview-host smoke JSON;
- label leak report;
- queue/variant artifact schema validation report;
- updated design-editor plan notes;
- residual risk list for AI provider integration.
