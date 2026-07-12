# Design Editor Patch Loop

## Purpose

This loop plans and coordinates the next redesign of the live design editor.

It moves the current `agent-runtime-observer`-embedded editor toward a reusable
MCP-backed design editing tool that can be used by multiple frontend apps through
adapter contracts.

The loop is intentionally patch-focused:

- extract reusable design editor operations into `artifacts/mcp/collab-agent-mcp/src/tools/`;
- keep app-specific render, selector, preview, and source-apply behavior behind adapters;
- simplify the visible editor UI so it exposes only design, style, and design-system controls;
- align editor UI and observer UI with the shared design system in `apps/web/react/`;
- use parallel agents only when their write scopes and decisions are independent.

## Entry Documents

| Document | Role |
|---|---|
| [plans/design-editor-patch-loop-plan.md](plans/design-editor-patch-loop-plan.md) | Main implementation plan and execution order |
| [loop.yaml](loop.yaml) | Machine-readable loop profile and phase ownership |
| [agents/](agents/) | Report-only agent architecture for parallel planning and implementation slices |

## Guaranteed Local References

These files are part of this loop package and may be referenced directly:

| Reference | Purpose |
|---|---|
| [README.md](README.md) | Entry, context boundary, governance, and guardrails |
| [loop.yaml](loop.yaml) | Machine-readable phase profile and parallel policy |
| [plans/design-editor-patch-loop-plan.md](plans/design-editor-patch-loop-plan.md) | Implementation plan and completion criteria |
| [plans/shared-primitive-boundary.md](plans/shared-primitive-boundary.md) | Current sharing boundary between observer bridge primitives and `apps/web/react` settings primitives |
| [agents/coordinator.yaml](agents/coordinator.yaml) | Coordinator role and integration rules |
| [agents/mcp-tool-architect.yaml](agents/mcp-tool-architect.yaml) | MCP tool extraction role |
| [agents/adapter-contract-agent.yaml](agents/adapter-contract-agent.yaml) | Application adapter contract role |
| [agents/design-system-ui-agent.yaml](agents/design-system-ui-agent.yaml) | Shared design-system UI role |
| [agents/queue-batch-agent.yaml](agents/queue-batch-agent.yaml) | Queue, task, batch, and source handoff role |
| [agents/validation-synthesizer.yaml](agents/validation-synthesizer.yaml) | Validation and completion synthesis role |

## Discovered Source Evidence

These files are discovered when operating the loop. They are not guaranteed
package files and may change between runs:

| Evidence | Path |
|---|---|
| current embedded editor | `apps/web/agent-runtime-observer/src/components/design-editor/` |
| current observer pilot maps | `resources/plan/design/pilots/agent-runtime-observer/` |
| current design editor plan | `resources/plan/design/frontend-design-loop-editor-development-plan.md` |
| tools UI split plan | `resources/plan/design/tools-design-editor-mcp-integration-plan.md` |
| MCP tool host | `artifacts/mcp/collab-agent-mcp/src/tools/` |
| shared React design system | `apps/web/react/src/features/layout/` and `apps/web/react/src/features/display/design/` |
| common loop architecture | `resources/artifacts/loop-architecture/` |
| visual parity remediation loop | `resources/artifacts/agent-loop/design/visual-parity-remediation/` |

## Operating Rule

Use this loop when the requested work changes how design edit requests are
represented, queued, previewed, applied, or exposed through reusable tools.

Do not use this loop for ordinary component polish unless the change requires
editor model, MCP tool, adapter, queue, batch, or design-system UI changes.

## Current Implementation Status

| Slice | Status | Evidence |
|---|---|---|
| read-only MCP tool extraction | implemented | `artifacts/mcp/collab-agent-mcp/src/tools/design-editor-tools.ts` |
| MCP server registration | implemented | `registerDesignEditorTools` is called from `artifacts/mcp/collab-agent-mcp/src/server.ts` |
| app adapter contract | implemented | `artifacts/mcp/collab-agent-mcp/src/design-editor/app-adapter.ts` |
| observer artifact adapter | implemented | `artifacts/mcp/collab-agent-mcp/src/design-editor/agent-runtime-observer-adapter.ts` |
| adapter registry | implemented | `artifacts/mcp/collab-agent-mcp/src/design-editor/adapter-registry.ts` |
| MCP queue write | implemented, artifact queue only | `designEditor.enqueueRequest` adds a request and recalculates tasks/batches through the app adapter without applying source changes |
| MCP batch planning | implemented, read-only | `designEditor.planBatch` returns queued task batches and write-scope conflict matrix without applying source changes |
| MCP preview/review write | implemented, artifact preview only | `designEditor.createPreviewPatch` appends reversible preview patches and `designEditor.reviewPreview` updates review decisions without applying source changes |
| MCP source plan read | implemented, read-only | `designEditor.exportSourcePlan` reads bounded source plan, approval, readiness, and source work packet summaries without applying source changes |
| MCP validation read | implemented, read-only | `designEditor.validateRun` reads validation, schema validation, run manifest, visual audit, and score delta artifacts in `read-artifacts` mode |
| MCP validation | pass | `npm --prefix artifacts/mcp/collab-agent-mcp run build`; built adapter read smoke reads 6 editable nodes, 6 control groups, 2 queue requests, 7 tasks, 1 batch, and complete next-action/completion state |
| primary UI simplification | implemented, local primitive slice | `DesignEditorPanelPrimitives.tsx` adds settings-style section/field/select/range/meta primitives; `DesignPreviewProvider.tsx` separates Design settings, Request queue, and Operational diagnostics |
| browser overlay smoke | pass | `npm --prefix apps/web/agent-runtime-observer run design-editor:smoke-overlay` verifies `?designEditor=1`, primary design settings, request queue, opened diagnostics, overlay selection, preview review transitions, screenshot capture, top-level panel overlap count `0`, and control text overflow count `0` |
| artifact schema validation | pass | `npm --prefix apps/web/agent-runtime-observer run design-editor:validate-artifact-schemas` validates 39 artifacts against 37 schemas with 0 failures after adding the screenshot/overlap/overflow smoke fields |
| shared React primitive extraction | boundary documented | `plans/shared-primitive-boundary.md` records the current compatibility bridge, why direct app-source imports are deferred, and the promotion criteria for a future shared package slice |

## Follow-Up Split Plan

The current patch loop extracted MCP tools and adapter boundaries while the
visible design editor UI still lives in
`apps/web/agent-runtime-observer/src/components/design-editor/`.

The follow-up plan for moving that UI into a reusable `tools/design-editor`
application is:

- `resources/plan/design/tools-design-editor-mcp-integration-plan.md`

Use that plan when the work changes ownership of the browser editor UI, adds the
browser-to-MCP bridge, or replaces the observer-embedded `DesignPreviewProvider`
with a thin runtime preview host.

## Role Separation

| Layer | Owns | Does Not Own |
|---|---|---|
| design editor patch loop | MCP tool extraction, adapter contract, UI simplification, queue/batch/source handoff planning | visual parity scoring rules or permanent design source truth |
| design source loop | design intent, component contracts, token/slot/layout/state taxonomy | runtime queue state or MCP orchestration |
| visual parity remediation loop | capture, scorecard, subpart matrix, dispatch queue, validation synthesis | editor UI state or source approval mutation |
| application adapter | app-specific editable model, selectors, preview mapping, source write scopes | reusable MCP transport contract |
| coordinator | serial/parallel routing, integration order, validation reporting | hidden implementation without evidence |

## Governance

1. Start from current evidence, not conversation memory.
2. Classify the request as status audit, planning, slice execution, validation,
   or model-change pause.
3. Select one slice before editing.
4. Keep MCP schema changes, shared design primitive changes, source apply state
   changes, and validation gate changes serial.
5. Allow parallel work only for independent app adapters, independent component
   control maps, or read-only validation/audit.
6. Record validation evidence before marking the slice complete.

## Guardrails

- Do not expose MCP endpoint, artifact path, source approval mutation, or raw
  validation command settings as primary design controls.
- Do not write source files from raw user text.
- Do not bypass preview review before source patch planning.
- Do not parallelize shared write scopes, shared tokens, queue state-machine
  changes, or MCP tool schema changes.
- Do not copy runtime metric values into design contracts.
- Do not create a second unrelated design system when `apps/web/react` already
  provides usable primitives.
- Stop and write a model-change note when a requested design element cannot be
  represented as component, slot, token, layout rule, state, or adapter field.
