# Tools Design Editor MCP Integration Plan

## Purpose

This plan defines how the current `agent-runtime-observer`-embedded design
editor should become a reusable design editing UI under `tools/design-editor/`
while using `artifacts/mcp/collab-agent-mcp/` for MCP-backed design editing
operations.

The target is not just to expose MCP tools. The target is a usable browser-based
design editor tool that can load `tools/agent-runtime-observer/` as a live
preview surface, inspect editable components, queue design requests, preview
changes in real time, review preview patches, and keep source apply behind the
existing approval gates.

## Current State

Current implementation started as a hybrid:

| Area | Current Location | Status |
|---|---|---|
| browser design editor UI | `tools/design-editor/` | implemented as standalone tool UI |
| legacy observer design editor files | `tools/agent-runtime-observer/src/components/design-editor/` | model/artifact contracts retained; visible `DesignPreviewProvider` panel files removed |
| observer app mounting | `tools/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx` | mounts `RuntimeDesignBridge` only; direct `DesignPreviewProvider` wrapping removed |
| dev activation | `tools/design-editor` + observer iframe preview | implemented through external tool UI and `postMessage` preview host |
| MCP tool surface | `artifacts/mcp/collab-agent-mcp/src/tools/design-editor-tools.ts` | implemented |
| app adapter contract | `artifacts/mcp/collab-agent-mcp/src/design-editor/app-adapter.ts` | implemented |
| observer MCP adapter | `artifacts/mcp/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts` | implemented |
| adapter registry | `artifacts/mcp/collab-agent-mcp/src/design-editor/adapter-registry.ts` | implemented |
| source-managed run contracts | `resources/plan/design/editor-model/` | implemented for the current run model |
| generated run evidence | `resources/artifacts/design-editor/runs/<run-id>/` | implemented |

This means MCP can inspect and mutate design-editor run artifacts, while the
visible design editor UI is now owned by `tools/design-editor`.

Current first-slice addition:

| Area | Current Location | Status |
|---|---|---|
| standalone tool shell | `tools/design-editor/` | implemented for tool-owned design editor workflow |
| browser-to-MCP bridge | `tools/design-editor/server/mcpBridgeServer.ts` | implemented for whitelisted source-apply-safe `designEditor.*` calls |
| tool UI panels | `tools/design-editor/src/panels/` | implemented for app selector, component tree, inspector, visible controls, queue, batch planning, preview review, source-plan guard, next actions, and validation |
| preview host | `tools/agent-runtime-observer/src/design-preview-host/` | implemented for iframe `postMessage` handshake, measure, apply, reset, activation config, and allowed-origin guard |
| preview frame | `tools/design-editor/src/preview/PreviewFrame.tsx` | implemented as iframe host with ping, measure, highlight, control preset preview, and reset controls |
| control preview presets | `tools/design-editor/src/preview/previewControlPresets.ts` | implemented for mapped CSS-variable preview presets across current visible controls |
| queue/batch write flow | `tools/design-editor/src/panels/RequestQueuePanel.tsx`, `BatchPlannerPanel.tsx` | implemented through `designEditor.enqueueRequest` and `designEditor.planBatch` |
| preview/review write flow | `tools/design-editor/src/panels/PreviewReviewPanel.tsx` | implemented through `designEditor.createPreviewPatch` and `designEditor.reviewPreview` |
| shell smoke | `tools/design-editor/scripts/smoke-shell.mjs` | implemented and writes `tools-design-editor-shell-smoke.json` / `.png` |
| preview host smoke | `tools/design-editor/scripts/smoke-preview-host.mjs` | implemented and writes `tools-design-editor-preview-host-smoke.json` / `.png` |
| MCP write-flow smoke | `tools/design-editor/scripts/smoke-mcp-write-flow.mjs` | implemented with copied temporary run evidence |
| observer visible UI removal smoke | `tools/design-editor/scripts/smoke-preview-host.mjs` | verifies `embeddedPanelRemoved=true` while preview host still responds |
| workspace registration | root `package.json`, `package-lock.json` | `@collab/tool-design-editor` registered as workspace package |

## Target State

The target ownership model is:

```text
tools/design-editor/
  Owns the browser design editor UI and user workflow.

tools/design-editor/server/
  Owns the browser-to-MCP bridge required because collab-agent-mcp is stdio.

artifacts/mcp/collab-agent-mcp/
  Owns designEditor.* tool execution, app adapter registry, and artifact reads/writes.

tools/agent-runtime-observer/
  Owns the monitoring app only.
  Exposes a thin runtime preview host for external design editor control.

resources/artifacts/design-editor/
  Owns generated run evidence, queues, preview patches, source plans, validation, and completion state.
```

## Desired Repository Shape

### 1. Tool UI Package

Create a new tool app:

```text
tools/design-editor/
  package.json
  tsconfig.json
  vite.config.ts
  index.html
  src/
    main.tsx
    DesignEditorApp.tsx
    mcp/
      designEditorApi.ts
      mcpBridgeClient.ts
      toolTypes.ts
    preview/
      PreviewFrame.tsx
      previewMessages.ts
      previewRuntimeClient.ts
    panels/
      AppSelectorPanel.tsx
      ComponentTreePanel.tsx
      ComponentInspectorPanel.tsx
      DesignControlsPanel.tsx
      RequestQueuePanel.tsx
      BatchPlannerPanel.tsx
      PreviewReviewPanel.tsx
      ValidationPanel.tsx
      SourcePlanPanel.tsx
    state/
      editorStore.ts
      selectionStore.ts
      previewStore.ts
      queueStore.ts
    design-system/
      SettingsPanel.tsx
      SettingsRow.tsx
      SettingsSelect.tsx
      SettingsRadio.tsx
      SettingsColor.tsx
    styles.css
  server/
    mcpBridgeServer.ts
    mcpToolRouter.ts
    spawnCollabAgentMcp.ts
```

This package should be a Vite React app. It should use the same visual language
as `apps/web/react` settings primitives, but it must not import private
`apps/web/react/src/...` modules directly. Shared primitives should either be
moved into `apps/web/shared` or duplicated under an explicit compatibility
contract until promotion is safe.

### 2. MCP Tool Package

Keep the MCP tools under:

```text
artifacts/mcp/collab-agent-mcp/src/tools/design-editor-tools.ts
artifacts/mcp/collab-agent-mcp/src/design-editor/
```

The MCP package should continue to own:

- adapter discovery;
- editable model reads;
- queue reads and writes;
- batch planning;
- preview patch creation;
- preview review updates;
- source plan inspection;
- validation reads;
- next-action reads.

The MCP tools must not own browser UI rendering.

### 3. Observer Preview Host

Replace the embedded observer design editor UI with a thin preview host:

```text
tools/agent-runtime-observer/src/design-preview-host/
  RuntimeDesignBridge.tsx
  previewMessageProtocol.ts
  editableComponentRegistry.ts
  previewOperationApplier.ts
```

This host should:

- expose stable component and subpart selectors;
- accept preview operations from `tools/design-editor` through `postMessage`;
- apply reversible CSS variable, class, attribute, or inline-style preview
  operations;
- report component and subpart bounding boxes back to the editor;
- avoid owning queue, batch, source plan, validation, or review state;
- keep live runtime metric values untouched.

The observer app should keep monitoring workflows independent from the design
editor UI.

### Preview Host Activation Policy

The observer preview host must be configurable independently from the external
editor UI. `agent-runtime-observer` should mount `RuntimeDesignBridge` only when
the resolved preview-host setting allows it:

| Setting Source | Example | Behavior |
|---|---|---|
| URL query | `?designPreviewHost=1` | explicitly enables the preview host for the current page load |
| URL query | `?designPreviewHost=0` | explicitly disables the preview host for the current page load |
| Vite env | `VITE_AGENT_OBSERVER_DESIGN_PREVIEW_HOST=enabled` | enables the preview host without requiring query params |
| Vite env | `VITE_AGENT_OBSERVER_DESIGN_PREVIEW_HOST=disabled` | disables the preview host even in development unless query enables it |
| default | `dev-only` | enables the host in Vite development and disables it in production |

Allowed editor origins should be controlled separately:

```text
VITE_AGENT_OBSERVER_DESIGN_EDITOR_ORIGINS=http://127.0.0.1:5180,http://localhost:5180
```

The runtime bridge should ignore `postMessage` requests from origins outside the
allow-list. The external `tools/design-editor` preview frame should append
`designPreviewHost=1` to the observer preview URL so local editing works without
requiring the observer to keep the bridge globally enabled.

## Runtime Architecture

The intended runtime looks like this:

```text
User
  -> tools/design-editor browser UI
    -> preview iframe: tools/agent-runtime-observer
      -> RuntimeDesignBridge applies live preview operations
    -> local bridge server
      -> MCP client over stdio
        -> collab-agent-mcp
          -> designEditor.* tools
            -> agent-runtime-observer adapter
              -> resources/artifacts/design-editor/runs/<run-id>/*.json
```

Two paths are intentionally separate:

| Path | Transport | Purpose | Writes Source? |
|---|---|---|---|
| live preview path | `postMessage` between editor and observer iframe | immediate visual feedback | no |
| run state path | browser UI -> local bridge -> MCP stdio server | queue, batch, preview patch, review, validation artifacts | no direct source write |

Source apply remains approval-gated and should not be triggered by ordinary
slider/select interactions.

## Why A Local Bridge Server Is Required

`collab-agent-mcp` currently runs as a stdio MCP server:

```text
MCP client <-> stdio <-> collab-agent-mcp
```

A browser React app cannot call stdio directly. Therefore `tools/design-editor`
needs a local bridge server:

```text
tools/design-editor browser
  -> HTTP/WebSocket bridge
    -> MCP client
      -> collab-agent-mcp stdio process
```

The bridge should expose only design-editor tool calls needed by the UI. It
should not become a second implementation of design editor business logic.

## Primary User Workflow

1. Start `agent-runtime-observer` dev server.
2. Start `collab-agent-mcp` through the tool bridge.
3. Start `tools/design-editor`.
4. The editor calls `designEditor.discoverApps`.
5. The user selects `agent-runtime-observer`.
6. The editor calls `designEditor.getEditableModel`.
7. The editor renders component tree and editable controls.
8. The editor loads `agent-runtime-observer` in a preview iframe.
9. The user selects a component or subpart.
10. The editor asks the preview host for bounding boxes and highlights the target.
11. The user changes a design setting.
12. The editor sends a live preview operation through `postMessage`.
13. The editor records a preview patch or queue request through MCP.
14. The user accepts, rejects, or queues the edit.
15. The editor calls `designEditor.reviewPreview`, `designEditor.planBatch`,
    `designEditor.exportSourcePlan`, or `designEditor.validateRun` as needed.

## Tool UI Panels

| Panel | Responsibility | Primary Data Source |
|---|---|---|
| app selector | choose adapter-backed app and active run | `designEditor.discoverApps`, run index |
| component tree | list editable nodes, slots, subparts, states | `designEditor.getEditableModel` |
| component inspector | show selected component anatomy and selectors | editable model + preview host measurement |
| design controls | edit typography, density, color, layout, state, chart grammar | visible control groups |
| request queue | submit user design requests and selected target groups | `designEditor.enqueueRequest`, `designEditor.getQueue` |
| batch planner | show serial/parallel work and write-scope conflicts | `designEditor.planBatch` |
| preview review | accept, reject, or reset preview patches | `designEditor.getPreview`, `designEditor.reviewPreview` |
| source plan | inspect approval-gated source plan | `designEditor.exportSourcePlan` |
| validation | show smoke/schema/typecheck/build/visual audit evidence | `designEditor.validateRun`, `designEditor.getNextActions` |

## Preview Message Protocol

Define a small browser protocol between `tools/design-editor` and the observer
preview iframe.

Implemented message shape:

```ts
type DesignPreviewRequest =
  | {
      protocol: 'collab-design-preview/v1';
      kind: 'handshake';
      requestId: string;
      appId?: string;
    }
  | {
      protocol: 'collab-design-preview/v1';
      kind: 'measure';
      requestId: string;
      nodeId?: string;
      selector?: string;
    }
  | {
      protocol: 'collab-design-preview/v1';
      kind: 'apply';
      requestId: string;
      operation: {
        id: string;
        kind: 'css-variable' | 'class-toggle' | 'attribute-toggle' | 'inline-style';
        nodeId: string;
        selector?: string;
        property?: string;
        value?: string;
        enabled?: boolean;
      };
    }
  | {
      protocol: 'collab-design-preview/v1';
      kind: 'reset';
      requestId: string;
      operationIds?: string[];
    };
```

Preview responses:

```ts
type DesignPreviewResponse = {
  protocol: 'collab-design-preview/v1';
  kind: 'response';
  requestId: string;
  ok: boolean;
  responseTo: 'handshake' | 'measure' | 'apply' | 'reset';
  payload?: {
    appId?: 'agent-runtime-observer';
    editableNodeIds?: string[];
    measurement?: {
      nodeId?: string;
      selector: string;
      matchCount: number;
      rect: null | {
        top: number;
        left: number;
        width: number;
        height: number;
        right: number;
        bottom: number;
      };
    };
    operationId?: string;
    resetCount?: number;
  };
  error?: string;
};
```

## MCP Tool Calls Used By UI

Minimum tool call sequence:

| User Action | MCP Tool |
|---|---|
| open editor | `designEditor.discoverApps` |
| choose app/run | `designEditor.getEditableModel` |
| inspect queue | `designEditor.getQueue` |
| submit design request | `designEditor.enqueueRequest` |
| inspect batch plan | `designEditor.planBatch` |
| save live preview as patch | `designEditor.createPreviewPatch` |
| accept/reject preview | `designEditor.reviewPreview` |
| inspect source plan | `designEditor.exportSourcePlan` |
| inspect validation | `designEditor.validateRun` |
| decide next step | `designEditor.getNextActions` |

Potential future tools:

| Tool | Why It Helps |
|---|---|
| `designEditor.getAppPreviewUrl` | lets the UI load the correct preview URL for each app |
| `designEditor.getPreviewTargetMap` | returns component/subpart selectors optimized for iframe highlight |
| `designEditor.createLivePreviewSession` | gives preview sessions stable ids and lifecycle state |
| `designEditor.commitPreviewPatch` | promotes accepted preview patches into a source plan candidate without applying source |

## Agent Architecture

The split should be executed by bounded agents with explicit ownership. The goal
is to use parallel work only where write scopes and decisions do not collide.

| Agent | Primary Responsibility | Owns | Does Not Own |
|---|---|---|---|
| coordinator | phase routing, integration order, serial gates, final validation | dependency graph, merge order, completion audit | implementation details inside a packet |
| tool-ui-agent | `tools/design-editor` browser UI | panels, local editor state, preview frame, design-system bridge | MCP tool schemas or adapter internals |
| design-system-ui-agent | reusable settings-style primitives | local/shared primitive compatibility, style tokens | MCP transport or observer runtime logic |
| mcp-bridge-agent | browser-to-MCP bridge | bridge server, MCP client wrapper, route whitelist | design editor business rules |
| mcp-tool-agent | `collab-agent-mcp` design tool surface | `designEditor.*` schemas, adapter calls, tool results | browser UI rendering |
| observer-preview-agent | observer runtime preview host | `postMessage` protocol handling, measure/apply/reset preview operations | queue, source plan, validation, or review state |
| adapter-contract-agent | editable model and app adapter model | selectors, editable nodes, preview target maps, write-scope metadata | rendered editor shell |
| queue-batch-agent | request queue and batch planning integration | request/task/batch display, conflict matrix, source handoff summary | source apply approval decisions |
| preview-review-agent | preview patch and review lifecycle | preview patch creation, accepted/pending/rejected UI wiring | destructive source apply |
| source-gate-agent | approval and source plan boundary | source plan read-only display, blocked command explanation | ordinary design controls |
| validation-agent | tests, smoke, schema, build evidence | validation matrix, smoke reports, artifact schema checks | feature implementation |
| docs-agent | source-managed docs and runbook updates | plan links, evidence summaries, handoff notes | code behavior |

## Phase Architecture Selection

Each phase should choose the smallest agent architecture that can finish the
work without creating hidden ownership overlap. The coordinator should classify
the phase before dispatching packets:

| Phase | Architecture Pattern | Why This Pattern Fits | Parallelization Target |
|---|---|---|---|
| Phase 0 current-state audit | read-only evidence fan-out | adapters, artifacts, docs, and validation can be inspected independently | run adapter, validation, and docs audits in parallel |
| Phase 1 tool shell | UI foundation split | shell layout, local settings primitives, and package validation have separate write scopes | build shell and design-system primitives concurrently |
| Phase 2 MCP bridge | bridge-contract pipeline | bridge route shape must stabilize before browser UI depends on it | audit MCP tools while bridge scaffolding is created |
| Phase 3 preview host | dual-end protocol integration | observer host and tool iframe can be built independently after protocol draft | implement observer host and iframe client in parallel, freeze protocol serially |
| Phase 4 UI extraction | serial ownership transfer | visible UI ownership moves from observer to tool and must not leave two active editors | parallelize panel migration prep, perform provider removal serially |
| Phase 5 lifecycle integration | independent lifecycle lanes | queue/batch and preview/review mutate different artifacts but share the selected node model | wire queue/batch and preview/review in parallel after model contract freeze |
| Phase 6 source boundary | guardrail-first integration | source plan display must stay read-only and destructive apply must remain gated | source UI, docs, and validation can run together; approval metadata is serial |
| Phase 7 completion | validation fan-in | every packet must converge into a single completion decision | run builds/smokes/schema checks in parallel where toolchains do not contend |

Architecture selection rule:

- use a single-agent packet when a file owns both data shape and behavior;
- use a two-agent packet when UI and transport can be mocked independently;
- use a fan-out packet only for read-only inspection or non-overlapping write
  scopes;
- use a serial coordinator gate whenever a schema, protocol, package boundary,
  provider removal, or source-apply rule changes.

## Parallelization Policy

Parallel-safe work:

- `tool-ui-agent` can scaffold static UI panels while `mcp-bridge-agent` builds
  read-only bridge endpoints.
- `design-system-ui-agent` can prepare duplicate-compatible settings primitives
  while `tool-ui-agent` composes panels.
- `adapter-contract-agent` can extend selector and preview target maps while
  `tool-ui-agent` renders component tree placeholders.
- `observer-preview-agent` can implement read-only measurement support while
  `mcp-tool-agent` verifies read-only tool fields.
- `validation-agent` can prepare smoke and schema checks in read-only mode while
  implementation agents work.
- `docs-agent` can update runbooks after coordinator publishes packet boundaries.

Serial-required work:

- MCP tool schema changes in `design-editor-tools.ts`.
- app adapter contract changes in `app-adapter.ts`.
- preview message protocol changes after both editor and observer consume it.
- shared design primitive extraction or package boundary changes.
- queue state-machine changes that alter request/task/batch semantics.
- source apply approval state changes.
- removing `DesignPreviewProvider` from `AgentRuntimeObserverApp`.
- any source write path or approval-gated source apply behavior.

## Parallel Batch Construction

The coordinator should turn each phase into small work packets and label them
with one of three execution modes:

| Mode | Use When | Examples |
|---|---|---|
| `parallel-safe` | packets write disjoint files and consume stable contracts | panel styling, docs updates, read-only validation scaffolds |
| `parallel-readonly` | packets inspect overlapping files but do not edit them | current-state audit, adapter capability inventory, artifact schema review |
| `serial-required` | packets change contracts, shared state, runtime mounting, or approval gates | MCP schema changes, preview protocol changes, provider removal, source gate changes |

Before launching a parallel batch, the coordinator must record:

- the exact allowed file set for each packet;
- the contract inputs each packet may assume stable;
- the validation command that proves the packet is independently safe;
- the merge order when two packets produce adjacent UI or artifact behavior;
- the rollback or demotion rule if a packet fails validation.

Parallel batches should be optimized for elapsed time, not just task count. A
batch is useful only when it avoids repeated app builds, avoids duplicate schema
generation, and lets validation start earlier. If a batch would force two agents
to edit the same protocol, adapter, schema, or source-approval file, it should
be collapsed into a serial packet.

## Work Packet Template

Every agent packet should be small enough to validate independently:

```yaml
packetId: tools-design-editor.phase-<n>.<short-name>
phase: Phase <n>
agent: <agent-name>
scope: <what this packet changes>
allowedFiles:
  - <paths the agent may edit>
blockedFiles:
  - <paths the agent must not edit>
inputs:
  - <documents, artifacts, schemas, current code references>
expectedOutputs:
  - <files, reports, commands, screenshots, or artifacts>
parallelSafety: parallel-safe | serial-required
serialDependencies:
  - <packet ids or gates that must finish first>
validationCommands:
  - <commands required before handoff>
handoffNotes:
  - <what the next agent/coordinator must know>
```

## Dispatch Matrix

| Phase | Wave 1 | Wave 2 | Serial Integration | Validation |
|---|---|---|---|---|
| Phase 0 | adapter-contract-agent, validation-agent | docs-agent | coordinator evidence classification | no source behavior change |
| Phase 1 | tool-ui-agent, design-system-ui-agent | validation-agent | coordinator package script review | tool typecheck/build |
| Phase 2 | mcp-bridge-agent, mcp-tool-agent | tool-ui-agent bridge wiring | coordinator endpoint contract freeze | bridge read-only smoke |
| Phase 3 | observer-preview-agent, adapter-contract-agent | tool-ui-agent iframe wiring | coordinator protocol freeze | iframe handshake smoke |
| Phase 4 | tool-ui-agent panel migration | observer-preview-agent provider removal prep | coordinator removes embedded provider | observer test/build |
| Phase 5 | queue-batch-agent, preview-review-agent | validation-agent | coordinator lifecycle integration | schema/smoke |
| Phase 6 | source-gate-agent, docs-agent | validation-agent | coordinator approval boundary review | source guard smoke |
| Phase 7 | validation-agent | docs-agent | coordinator completion audit | all checks |

## Agent Completion Evidence

| Agent | Required Evidence |
|---|---|
| coordinator | phase decision log, serial gate decision, completion audit |
| tool-ui-agent | tool UI screenshot or smoke, typecheck/build result |
| design-system-ui-agent | primitive compatibility notes, no private app-source import proof |
| mcp-bridge-agent | bridge route list, read-only tool call transcript |
| mcp-tool-agent | MCP build, tool schema summary, adapter call proof |
| observer-preview-agent | iframe handshake/measure/apply/reset smoke |
| adapter-contract-agent | editable model diff, selector coverage, target map evidence |
| queue-batch-agent | queue request/task/batch artifact or bridge transcript |
| preview-review-agent | preview patch/review transition artifact or bridge transcript |
| source-gate-agent | source plan read-only report, blocked destructive command evidence |
| validation-agent | typecheck/test/build/schema/smoke summaries |
| docs-agent | updated links, runbook, residual risk notes |

## Migration Plan

### Phase 0. Current-State Audit

Goal: prove what is embedded and what is already MCP-backed.

Tasks:

- inventory `tools/agent-runtime-observer/src/components/design-editor/`;
- inventory `artifacts/mcp/collab-agent-mcp/src/design-editor/`;
- inventory `artifacts/mcp/collab-agent-mcp/src/tools/design-editor-tools.ts`;
- confirm active run artifacts and validation state;
- record which UI features are still app-embedded.

Exit criteria:

- document lists embedded UI, MCP adapter, and artifact responsibilities;
- no source behavior changes.

Agent assignment:

| Agent | Work Packet | Parallel Safe With | Output |
|---|---|---|---|
| adapter-contract-agent | inventory editable model, selectors, adapter capabilities | validation-agent | current adapter capability map |
| validation-agent | read current artifact, schema, smoke, build evidence | adapter-contract-agent | baseline validation summary |
| docs-agent | classify embedded UI versus MCP-backed responsibilities | adapter-contract-agent | current-state audit note |

Serial gate:

- coordinator must confirm this phase is documentation/read-only before any file
  movement begins.

### Phase 1. Scaffold `tools/design-editor`

Goal: create an independently runnable browser design editor app.

Tasks:

- add Vite React package under `tools/design-editor`;
- add shell layout, app selector, preview frame placeholder, and diagnostics
  panel;
- add a typed client for bridge endpoints;
- reuse or duplicate-compatible settings primitives;
- do not import private modules from `apps/web/react/src`.

Exit criteria:

- `npm --prefix tools/design-editor run typecheck` passes;
- `npm --prefix tools/design-editor run build` passes;
- editor shell renders without requiring `agent-runtime-observer` to import it.

Agent assignment:

| Agent | Work Packet | Parallel Safe With | Output |
|---|---|---|---|
| tool-ui-agent | create Vite shell, layout, app selector, preview frame placeholder | design-system-ui-agent, mcp-bridge-agent stub work | `tools/design-editor/src/` shell |
| design-system-ui-agent | create settings-style local primitives and token styles | tool-ui-agent | `tools/design-editor/src/design-system/` |
| validation-agent | add typecheck/build smoke commands | tool-ui-agent after package scripts exist | validation command summary |

Serial gates:

- package scripts must exist before validation is claimed.
- design-system primitives must not import private `apps/web/react/src/...`
  modules.

### Phase 2. Add MCP Bridge Server

Goal: allow the browser editor to call `collab-agent-mcp`.

Tasks:

- add `tools/design-editor/server/mcpBridgeServer.ts`;
- spawn or connect to `artifacts/mcp/collab-agent-mcp/dist/server.js`;
- expose bridge endpoints for the supported `designEditor.*` calls;
- keep bridge responses close to MCP tool results;
- prevent arbitrary tool invocation unless explicitly enabled.

Exit criteria:

- UI can call `discoverApps`;
- UI can call `getEditableModel` for `agent-runtime-observer`;
- bridge does not duplicate adapter logic.

Agent assignment:

| Agent | Work Packet | Parallel Safe With | Output |
|---|---|---|---|
| mcp-bridge-agent | implement bridge server, MCP process spawn, route whitelist | mcp-tool-agent read-only audit | `tools/design-editor/server/` bridge |
| mcp-tool-agent | verify `designEditor.*` read-only calls and result shapes | mcp-bridge-agent | route/tool compatibility report |
| tool-ui-agent | wire UI client to bridge stubs | mcp-bridge-agent after route names are stable | `mcpBridgeClient` integration |
| validation-agent | bridge smoke for `discoverApps` and `getEditableModel` | mcp-bridge-agent after first implementation | bridge smoke artifact |

Serial gates:

- bridge route names and response shape must be frozen before UI wiring is
  treated as stable.
- arbitrary MCP tool invocation must remain blocked unless the coordinator
  explicitly approves a broader tool router.

### Phase 3. Build Observer Preview Host

Goal: remove editor UI responsibility from the observer app while preserving
preview support.

Tasks:

- create `tools/agent-runtime-observer/src/design-preview-host/`;
- add `RuntimeDesignBridge` with `postMessage` handshake;
- support measure/apply/reset operations;
- keep runtime data values live and unmodified;
- expose stable selector coverage through existing `data-component` and
  `data-slot` attributes.

Exit criteria:

- external editor can handshake with the preview host;
- external editor can measure at least one editable node;
- external editor can highlight and reset at least one editable node through a
  reversible operation;
- monitoring UI behavior is unchanged when the editor is not connected;
- `DesignPreviewProvider` removal is deferred to Phase 4 after replacement
  panels and lifecycle flows have equivalent tool-owned evidence.

Agent assignment:

| Agent | Work Packet | Parallel Safe With | Output |
|---|---|---|---|
| observer-preview-agent | implement `RuntimeDesignBridge`, handshake, measure/apply/reset | adapter-contract-agent | preview host files |
| adapter-contract-agent | verify selector coverage and preview target map | observer-preview-agent | selector/target map evidence |
| tool-ui-agent | wire iframe client to preview protocol | observer-preview-agent after protocol draft | preview frame integration |
| validation-agent | iframe handshake and measurement smoke | observer-preview-agent after first implementation | iframe smoke artifact |

Serial gates:

- preview message protocol must be coordinator-approved before both sides depend
  on it.
- preview host may apply only reversible runtime operations.
- runtime metric data must not be copied into design contracts or preview patch
  defaults.

Current implementation evidence:

- `tools/agent-runtime-observer/src/design-preview-host/RuntimeDesignBridge.tsx`
  implements `handshake`, `measure`, `apply`, and `reset`.
- `tools/agent-runtime-observer/src/design-preview-host/designPreviewConfig.ts`
  resolves `designPreviewHost` query settings, Vite env settings, dev-only
  defaults, and allowed editor origins before mounting `RuntimeDesignBridge`.
- `tools/agent-runtime-observer/src/design-preview-host/previewOperationApplier.ts`
  tracks prior DOM style, attribute, and class state so preview changes can be
  reset without source writes.
- `tools/design-editor/src/preview/PreviewFrame.tsx` can ping, measure,
  highlight, apply mapped control preview presets, and reset the selected
  editable node in the observer iframe.
- `tools-design-editor-preview-host-smoke.json` proves handshake, measurement,
  reversible apply, control preset preview, and reset for the current run.

### Phase 4. Move UI Out Of Observer

Goal: transfer visible design editor UI from observer to `tools/design-editor`.

Tasks:

- move panel concepts from `DesignPreviewProvider` into tool panels;
- move local editor controls into `tools/design-editor/src/panels/`;
- keep only preview-host behavior in the observer app;
- remove direct `DesignPreviewProvider` wrapping from `AgentRuntimeObserverApp`;
- keep compatibility smoke until the new tool smoke replaces it.

Exit criteria:

- `tools/agent-runtime-observer` no longer owns the design editor panel UI;
- design editor UI can control observer through iframe + MCP;
- observer app typecheck/build/test pass.

Current implementation evidence:

- `tools/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx` no longer
  imports or wraps `DesignPreviewProvider`.
- `tools/agent-runtime-observer/src/components/design-editor/DesignPreviewProvider.tsx`
  and `DesignEditorPanelPrimitives.tsx` were removed so the observer app no
  longer stores the visible editor panel implementation.
- `RuntimeDesignBridge` remains mounted so external iframe preview control still
  works.
- `tools-design-editor-preview-host-smoke.json` reports
  `embeddedPanelRemoved=true`, `hostConnected=true`, and
  `controlPreviewApplied=true`.
- `tools-design-editor-mcp-write-flow-smoke.json` reports that new queue task
  write scopes no longer include `DesignPreviewProvider`.
- `source-patch-plan.json` now lists `tools/design-editor` UI files and
  `RuntimeDesignBridge`-controlled style targets instead of the deleted
  observer provider file.
- observer typecheck, test, and build pass after the removal.

Agent assignment:

| Agent | Work Packet | Parallel Safe With | Output |
|---|---|---|---|
| tool-ui-agent | migrate panel concepts into `tools/design-editor/src/panels/` | validation-agent read-only prep | tool-owned editor panels |
| observer-preview-agent | remove observer UI ownership after preview host passes smoke | none for final removal | observer app without editor panel |
| queue-batch-agent | ensure queue UI calls MCP bridge instead of observer state | preview-review-agent | queue panel integration |
| preview-review-agent | ensure preview review UI calls MCP bridge | queue-batch-agent | preview review integration |
| validation-agent | observer and tool typecheck/build/test | after coordinator integration | validation summary |

Serial gates:

- removing `DesignPreviewProvider` from `AgentRuntimeObserverApp` is
  coordinator-owned.
- removal can happen only after tool UI renders equivalent primary panels and
  preview host smoke passes.
- compatibility smoke may remain temporarily, but it must not be used as proof
  that the embedded UI is still required.

### Phase 5. Queue, Preview, Review, And Validation Integration

Goal: make the tool UI operate the full design editor run lifecycle.

Tasks:

- wire component selection to editable model;
- wire control changes to live preview messages;
- wire request submission to `designEditor.enqueueRequest`;
- wire preview persistence to `designEditor.createPreviewPatch`;
- wire accept/reject to `designEditor.reviewPreview`;
- wire validation panel to `designEditor.validateRun`;
- wire next-action panel to `designEditor.getNextActions`.

Exit criteria:

- a user can preview a change without source writes;
- a user can queue a request and inspect its batch plan;
- a user can accept/reject preview patch state;
- generated artifacts pass schema validation.

Current implementation evidence:

- `tools/design-editor/src/mcp/designEditorApi.ts` exposes typed calls for
  `enqueueRequest`, `planBatch`, `createPreviewPatch`, and `reviewPreview`.
- `tools/design-editor/server/mcpToolRouter.ts` allowlists design editor
  lifecycle tools while keeping source apply/revert tools unavailable to the
  browser bridge.
- `tools/design-editor/src/panels/RequestQueuePanel.tsx` queues the selected
  editable component through MCP and refreshes the snapshot.
- `tools/design-editor/src/panels/BatchPlannerPanel.tsx` runs read-only batch
  planning through MCP.
- `tools/design-editor/src/panels/PreviewReviewPanel.tsx` creates a reversible
  preview patch from the selected component preset and can update review status.
- `tools-design-editor-mcp-write-flow-smoke.json` uses a copied temporary run to
  prove queue enqueue, batch planning, preview patch creation, review update,
  and unchanged source apply artifacts.

Agent assignment:

| Agent | Work Packet | Parallel Safe With | Output |
|---|---|---|---|
| queue-batch-agent | wire request queue and batch planner to MCP bridge | preview-review-agent | queue/batch UI flow |
| preview-review-agent | wire preview persistence and review lifecycle | queue-batch-agent | preview/review UI flow |
| mcp-tool-agent | verify mutating artifact tools remain source-apply safe | validation-agent | tool safety report |
| validation-agent | artifact schema validation and bridge lifecycle smoke | queue-batch-agent after queue write | validation evidence |

Serial gates:

- queue state-machine semantics must not change in parallel with UI wiring.
- preview patch creation must remain reversible and must not write source files.
- accepted preview state cannot bypass source patch planning or approval gates.

### Phase 6. Source Apply Boundary

Goal: preserve approval-gated source application.

Tasks:

- show source plan read-only by default;
- expose approval state and blocked commands clearly;
- do not add destructive source apply to the ordinary design controls;
- keep source apply in coordinator-approved flows.

Exit criteria:

- ordinary UI edits cannot write source files;
- source apply requires existing approval artifacts;
- `designEditor.exportSourcePlan`, `designEditor.validateRun`, and
  `designEditor.getNextActions` remain the default source-related UI calls.

Current implementation evidence:

- `tools/design-editor/src/mcp/designEditorApi.ts` loads
  `designEditor.exportSourcePlan` and `designEditor.getNextActions` as part of
  the source-safe snapshot.
- `tools/design-editor/src/panels/SourcePlanPanel.tsx` renders approval status,
  source apply boundary, gate summary, and next-action allowed/blocked commands
  without exposing destructive apply/revert controls.
- `tools-design-editor-shell-smoke.json` reports
  `sourcePlanSummaryFound=true`, `nextActionFound=true`, and
  `sourcePlanReadOnlyCopyFound=true`.

Agent assignment:

| Agent | Work Packet | Parallel Safe With | Output |
|---|---|---|---|
| source-gate-agent | render source plan read-only, approval state, blocked command notes | docs-agent | source boundary UI |
| mcp-tool-agent | verify source plan/export/validation tools remain read-only | validation-agent | source tool safety report |
| docs-agent | update source apply runbook and guardrail notes | source-gate-agent | runbook updates |
| validation-agent | source guard smoke and schema validation | mcp-tool-agent | guard evidence |

Serial gates:

- destructive source apply/revert controls must not be added to ordinary design
  control panels.
- approval metadata changes require coordinator ownership.

### Phase 7. Validation And Completion

Goal: prove the tool split works end to end.

Required validation:

- `npm --prefix artifacts/mcp/collab-agent-mcp run build`;
- `npm --prefix tools/design-editor run typecheck`;
- `npm --prefix tools/design-editor run build`;
- `npm --prefix tools/agent-runtime-observer run typecheck`;
- `npm --prefix tools/agent-runtime-observer run test`;
- `npm --prefix tools/agent-runtime-observer run build`;
- design editor MCP bridge smoke;
- iframe preview handshake smoke;
- queue/preview/review artifact schema validation;
- visual smoke proving the tool UI can control the observer preview host.

Completion evidence should be written under:

```text
resources/artifacts/design-editor/runs/<run-id>/
```

Agent assignment:

| Agent | Work Packet | Parallel Safe With | Output |
|---|---|---|---|
| validation-agent | run all required checks and export evidence | docs-agent | validation report |
| docs-agent | update plan links, runbook, residual risk notes | validation-agent | docs evidence |
| coordinator | audit separation criteria and decide completion | none | completion audit |

Serial gates:

- completion cannot be claimed until every separation criterion has direct
  evidence.
- a narrow smoke cannot prove the broader split unless it covers tool UI, MCP
  bridge, observer preview host, and source-apply gate behavior.

## Separation Criteria

The split is complete only when all of these are true:

- `tools/design-editor` owns the visible design editor UI;
- `tools/agent-runtime-observer` no longer renders the design editor panel;
- `tools/agent-runtime-observer` exposes only a thin runtime preview host;
- `artifacts/mcp/collab-agent-mcp` remains the only MCP tool host;
- `designEditor.*` tools can inspect and mutate queue/preview/review artifacts;
- live preview uses iframe `postMessage`, not direct observer-local editor state;
- source apply remains approval-gated;
- both apps build and the artifact schema validation passes;
- the plan documents where UI, adapter, bridge, preview host, and run evidence
  are owned.

## Risks And Guardrails

| Risk | Guardrail |
|---|---|
| browser UI bypasses MCP and mutates artifacts directly | route artifact changes through bridge-backed MCP calls |
| observer app keeps hidden editor state | remove queue/preview/source-plan ownership from observer provider |
| live preview writes source files | preview host accepts only reversible runtime operations |
| bridge becomes a second business logic layer | bridge forwards typed calls to MCP tools only |
| design editor imports private app modules | use shared package boundaries or explicit compatibility copies |
| source apply becomes too easy from UI | keep source plan read-only unless coordinator approval flow is active |

## First Implementation Slice

First slice scope:

1. create `tools/design-editor` Vite shell;
2. add bridge endpoints for source-apply-safe MCP calls:
   - `discoverApps`;
   - `getEditableModel`;
   - `getQueue`;
   - `planBatch`;
   - `getPreview`;
   - `enqueueRequest`;
   - `createPreviewPatch`;
   - `reviewPreview`;
   - `exportSourcePlan`;
   - `validateRun`;
   - `getNextActions`;
3. render app selector, component tree, preview iframe, queue/batch,
   preview-review, source-plan, next-action, and validation panels;
4. add a thin observer preview host for external iframe control and mapped
   control preview presets;
5. validate MCP build, observer app build, tool app build, shell smoke, and
   preview-host smoke.

This implementation slice proves that the design editor UI lives outside the
observer app, controls live preview through the iframe host, operates
queue/preview/review artifacts through MCP, and no longer depends on the
observer-embedded `DesignPreviewProvider` at runtime.

Current first-slice evidence:

| Requirement | Status | Evidence |
|---|---|---|
| `tools/design-editor` Vite shell exists | implemented | `tools/design-editor/package.json`, `tools/design-editor/src/DesignEditorApp.tsx` |
| source-apply-safe MCP bridge exists | implemented | `tools/design-editor/server/mcpBridgeServer.ts` allowlists design editor lifecycle tools but excludes source apply/revert |
| source apply is not exposed through bridge | verified | write-flow smoke confirms `sourceApplyArtifactsUnchanged=true`; allowlist does not include source apply/revert tools |
| app selector and component tree render MCP data | verified | `tools-design-editor-shell-smoke.json` reports `mcpStatusLoaded=true` and `componentTreeFound=true` |
| queue and validation panels render MCP data | verified | `tools-design-editor-shell-smoke.json` reports `queuePanelFound=true` and `validationPanelFound=true` |
| source apply is not exposed as ordinary control | verified | `tools-design-editor-shell-smoke.json` reports `sourcePlanReadOnlyCopyFound=true` |
| observer preview host exists | implemented | `tools/agent-runtime-observer/src/design-preview-host/RuntimeDesignBridge.tsx` |
| tool iframe can control preview host | verified | `tools-design-editor-preview-host-smoke.json` reports `hostConnected=true`, `measurementShown=true`, `liveOperationApplied=true`, `controlPreviewApplied=true`, and `resetCompleted=true` |
| observer embedded panel is removed | verified | `tools-design-editor-preview-host-smoke.json` reports `embeddedPanelRemoved=true`; `AgentRuntimeObserverApp.tsx` no longer imports `DesignPreviewProvider` |
| observer provider files are removed | verified | `DesignPreviewProvider.tsx` and `DesignEditorPanelPrimitives.tsx` are deleted; remaining observer design-editor files are model/artifact contracts |
| visible controls can issue property previews | verified | `tools/design-editor/src/preview/previewControlPresets.ts` maps control ids to CSS variable operations and smoke clicks a `Compact` preset |
| queue request can be submitted through MCP | verified | `tools-design-editor-mcp-write-flow-smoke.json` reports request count increased from 2 to 3 |
| batch plan can be inspected through MCP | verified | `tools-design-editor-mcp-write-flow-smoke.json` reports `afterTaskCount=8` and `afterBatchCount=1` |
| preview patch can be created through MCP | verified | `tools-design-editor-mcp-write-flow-smoke.json` reports patch count increased from 6 to 7 |
| preview review can be updated through MCP | verified | `tools-design-editor-mcp-write-flow-smoke.json` reports decision count increased from 6 to 7 and rejected count increased to 1 |
| new queue write scopes exclude provider UI | verified | latest `tools-design-editor-mcp-write-flow-smoke` run produces task write scopes with `hasProvider=false` |
| source patch plan excludes provider UI | verified | `source-patch-plan.json` write scopes include `tools/design-editor/src/DesignEditorApp.tsx` and `previewControlPresets.ts`, not `DesignPreviewProvider.tsx` |
| source plan summary renders through MCP | verified | `tools-design-editor-shell-smoke.json` reports `sourcePlanSummaryFound=true` |
| next action guidance renders through MCP | verified | `tools-design-editor-shell-smoke.json` reports `nextActionFound=true` |
| observer typecheck | pass | `npm --prefix tools/agent-runtime-observer run typecheck` |
| observer build | pass | `npm --prefix tools/agent-runtime-observer run build` |
| tool typecheck | pass | `npm run typecheck --workspace @collab/tool-design-editor` |
| tool build | pass | `npm run build --workspace @collab/tool-design-editor` |
| MCP build | pass | `npm --prefix artifacts/mcp/collab-agent-mcp run build` |

Current smoke artifacts:

```text
resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/tools-design-editor-shell-smoke.json
resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/tools-design-editor-shell-smoke.png
resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/tools-design-editor-preview-host-smoke.json
resources/artifacts/design-editor/runs/2026-07-09-module-priority-preview-scaffold/tools-design-editor-preview-host-smoke.png
resources/artifacts/design-editor/runs/tools-design-editor-mcp-write-smoke-mrevwh0d/tools-design-editor-mcp-write-flow-smoke.json
resources/artifacts/design-editor/runs/tools-design-editor-mcp-write-smoke-mrevwh0d/tools-design-editor-mcp-write-flow-smoke.png
```

Next slice:

- run the final completion audit against the separation criteria and decide
  whether historical overlay artifacts should stay as archived compatibility
  evidence or be migrated to dedicated `tools-design-editor-*` schemas.
