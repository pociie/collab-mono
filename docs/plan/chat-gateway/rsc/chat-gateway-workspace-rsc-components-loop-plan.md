# Chat Gateway Workspace RSC Components Loop Plan

## Purpose

이 문서는 `apps/web/react/src/pages/workspace/`에서 실제로 사용 중인
workspace 채팅/런타임 UI 중 `apps/components/generic-sub-domain/chat-gateway/`의 책임에 맞는
부분만 서버 컴포넌트로 표현하고, RSC를 통해 `workspace`와
`tools/agent-runtime-observer/`에서 함께 렌더링할 수 있도록 하는 실행 계획이다.

이 문서는 context-specific loop package가 아니라 현재 작업을 진행하기 위한
active loop plan이다. 따라서 `artifacts/loop-architecture/registry/`
에는 등록하지 않는다.

## Working Branch

- Branch: `plan/chat-gateway-workspace-rsc-components`
- Base: `main`
- Git rule: 계획 문서 작성과 구현 변경은 같은 브랜치에서 진행하되, 커밋은
  문서/계약/구현/검증 단위로 분리한다.
- Protection rule: 기존 사용자 변경을 되돌리지 않는다. 작업 중 다른 변경이
  발견되면 먼저 해당 변경과 충돌하는지 확인하고, 충돌하지 않으면 그대로 둔다.

## Source Evidence

Guaranteed local references:

- `artifacts/loop-architecture/README.md`
- `artifacts/loop-architecture/package/loop-package-standard.md`
- `artifacts/loop-architecture/registry/loop-artifact-index.md`
- `docs/plan/harness/pre-route-agent-workflow-framework-reference.md`
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-pattern-selection-vocabulary.json`
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-agent-capability-vocabulary.json`
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-communication-policy-vocabulary.json`
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-configuration-resolution-vocabulary.json`

Discovered implementation references:

- `apps/web/react/src/pages/workspace/components/chat/OrchestratorChat.client.tsx`
- `apps/web/react/src/pages/workspace/components/chat/RuntimeTraceItem.tsx`
- `apps/web/react/src/pages/workspace/components/chat/WorkflowDiffBubble.tsx`
- `apps/web/react/src/pages/workspace/components/agents/ActiveAgentPanel.tsx`
- `apps/web/react/src/pages/workspace/components/status/MissionStatusStrip.tsx`
- `apps/web/react/src/pages/workspace/components/workflow/WorkflowAgentPanel.tsx`
- `apps/web/react/src/pages/preset/panels/plugins/PluginsPanel.tsx`
- `apps/web/react/src/pages/preset/runtime/PresetToolRuntimeProvider.tsx`
- `apps/web/react/src/application/workflows/update-plugin-settings.ts`
- `apps/web/react/src/stores/useProjectWorkspaceStore.ts`
- `apps/components/generic-sub-domain/chat-gateway/docs/design/collab-chat-gateway-design.md`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/publisher/chat-prompt-client-publisher.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/socket/chat-prompt-client-publisher.service.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/socket/run-gateway-publisher.service.ts`
- `tools/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`
- `tools/agent-runtime-observer/src/observerModel.ts`

RSC pattern references:

- `apps/components/board/adapters/inbound/rsc/server/workspace-rsc.route.tsx`
- `apps/components/board/adapters/inbound/rsc/server/workspace-rsc-components.tsx`
- `apps/components/board/vite.rsc.config.ts`
- `apps/web/react/src/lib/rsc/RemoteSlot.tsx`

## Responsibility Boundary

`chat-gateway` may own server-rendered representations of gateway-visible chat
and run projections:

- prompt run status;
- orchestrator/sub-agent run status;
- runtime trace events already normalized for clients;
- approval and coordination requests;
- workflow modification proposal summaries emitted through the gateway;
- runtime inspection or status snapshots intended for chat clients.

`chat-gateway` must not own workspace product UI or browser-only interaction:

- workspace mission selection and mission document drawer state;
- local workspace file finder, mention picker, and browser file-system access;
- model selector local form state;
- prompt input state and socket connection lifecycle;
- approval button side effects beyond exposing a client action target;
- layout navigation, selected tabs, and workspace side-panel state.

## Component Triage

| Workspace source | Decision | Reason |
|---|---|---|
| `OrchestratorChat.client.tsx` | Do not move wholesale | It owns socket interaction, prompt input, local state, mention search, and workspace session concerns. Extract only projection renderers. |
| `RuntimeTraceItem.tsx` | Promote server-renderable variant | It renders gateway trace projection. Interactive expand/collapse can become a client island or be replaced by static detail rendering for RSC. |
| `WorkflowDiffBubble.tsx` | Promote read-only proposal card | The diff summary belongs to gateway workflow-modification projection. Confirm/reject buttons remain client actions in workspace/observer. |
| `ActiveAgentPanel.tsx` | Partially promote run/approval detail cards | It reads chat runtime store and includes local selected-node state. Gateway can render static active-agent, approval, and recent-trace cards from run snapshots. |
| `WorkflowAgentPanel.tsx` | Partial reference only | It mixes preset/workflow store, runtime manifest, and workspace workflow validation. Only runtime status fragments should be considered later. |
| `MissionStatusStrip.tsx` | Exclude | It is mission/workspace store UI, not chat-gateway projection. |
| `AiModelSelector.tsx` | Exclude | It is form/client configuration UI. |
| `MentionFileFinder.tsx`, `LocalFileFinderModal.tsx` | Exclude | They use browser/local file-system and workspace client state. |

## Target Server Components

Initial server component set inside `apps/components/generic-sub-domain/chat-gateway/`:

```text
apps/components/generic-sub-domain/chat-gateway/adapters/inbound/rsc/react/
  chat-run-status-card.tsx
  chat-trace-event-item.tsx
  chat-trace-timeline.tsx
  chat-approval-card.tsx
  chat-coordination-card.tsx
  workflow-modification-proposal-card.tsx
```

Server composition layer:

```text
apps/components/generic-sub-domain/chat-gateway/adapters/inbound/rsc/server/
  chat-rsc-components.tsx
  chat-rsc.route.tsx

apps/components/generic-sub-domain/chat-gateway/adapters/inbound/rsc/
  client.ts
  entry.rsc.tsx

apps/components/generic-sub-domain/chat-gateway/composition/rsc/
  chat-rsc.composition.ts

apps/components/generic-sub-domain/chat-gateway/vite.rsc.config.ts
```

The first slice should render static server output only. Client actions are
represented as stable IDs and event names, not inline server actions.

## Rendering Contract

Socket events should not carry React payloads. They should carry renderable
component descriptors. The RSC stream is fetched over HTTP.

```ts
export interface ChatRenderableComponentDescriptor {
  readonly id: string;
  readonly kind:
    | 'chat-run-status-card'
    | 'chat-trace-timeline'
    | 'chat-approval-card'
    | 'chat-coordination-card'
    | 'workflow-modification-proposal-card';
  readonly endpoint: string;
  readonly runId?: string;
  readonly requestId?: string;
  readonly settingsScope?: ChatComponentSettingsScope;
  readonly revision: number;
}

export interface ChatComponentSettingsScope {
  readonly source: 'web-preset' | 'observer-local' | 'gateway-default';
  readonly userId?: string;
  readonly teamId?: string;
  readonly slotId?: string;
  readonly slotPluginIds?: readonly string[];
  readonly settingsRevision?: string;
  readonly displayPreferenceMode?: 'host' | 'descriptor';
}
```

Candidate socket events:

- `chat_component_ready`
- `chat_component_updated`
- `chat_component_removed`

The descriptor should be additive. Existing socket events such as
`chat_reply_delta`, `approval_requested`, `coordination_requested`, and
`run_status_snapshot` must continue to work for current clients.

## Preset And Observer Settings Boundary

`apps/web/react` already manages global component/plugin settings through the
Preset surface:

- plugin activation is stored in `useProjectWorkspaceStore.slotPluginMap`;
- `updatePluginSettingsWorkflow` persists `slotPluginMap` to personal settings
  and invalidates affected RSC generations;
- `PresetToolRuntimeProvider` synchronizes tool settings and display
  preferences through the tool/display runtime bridges.

`tools/agent-runtime-observer` must be able to render the same
`chat-gateway` RSC components, but it must not import or depend on the web
preset Zustand stores. The observer is a separate tool surface and should
resolve settings through one of these inputs:

- descriptor-provided `settingsScope` emitted by `chat-gateway`;
- query parameters embedded in the descriptor `endpoint`;
- observer-local overrides configured in the observer tool UI;
- gateway defaults when no preset or local override exists.

Settings ownership rules:

- Web owns the preset UI and the mutation workflow for persistent
  `slotPluginMap` changes.
- `chat-gateway` owns the render descriptor contract and may include the
  already-resolved settings scope needed to render a gateway-owned component.
- The RSC adapter owns server-side interpretation of the settings scope for
  gateway components.
- Observer owns only local tool overrides and RSC consumption state. It does
  not write web personal settings and does not hydrate `useProjectWorkspaceStore`.
- Display preferences in observer follow the observer display runtime by
  default. A descriptor may opt into descriptor-scoped display preferences only
  if that mode is explicitly added later.

Endpoint examples:

```text
/chat.rsc?view=trace-timeline&runId=run-1&settingsSource=web-preset&teamId=product&userId=u1&slotId=chat-trace
/chat.rsc?view=approval-card&approvalId=approval-1&settingsSource=observer-local&settingsRevision=observer-7
```

Fallback policy:

- If `settingsScope.source` is `web-preset` but required preset identifiers are
  missing, the RSC adapter falls back to `gateway-default` and records a trace
  or diagnostic.
- If observer-local settings are invalid, observer keeps the current client
  trace/risk UI and renders an RSC slot error boundary for the affected
  component only.
- Missing plugin IDs must not fail the whole chat run. Unsupported plugins are
  skipped for that component render.

## Agent Workflow Architecture

This plan uses the pre-route workflow framework as a report-only execution
architecture for organizing implementation work. It does not change
`AgentWorkflowRouteContract`, runtime routing, or socket behavior by itself.

Classification from the current plan evidence:

- Ordered evidence handoff exists from descriptor contract to RSC adapter to
  consumers, so the outer workflow uses `pipeline`.
- Component extraction, settings resolution, socket descriptor publishing, web
  consumption, and observer consumption can be reviewed independently after the
  descriptor contract is stable, so the main improvement lane uses
  `fan_out_fan_in`.
- Each implementation slice produces an output that must be checked by
  type/schema/boundary criteria, so slice execution uses
  `generator_validator`.
- Dynamic worker discovery is not required. Use `supervisor` only as a light
  coordination role for assigning bounded lanes, not as a runtime agent model.
- `hierarchical_delegation` is not selected because the scope is small enough
  for one coordinator plus bounded specialists.

Selected workflow candidate:

```ts
interface ChatGatewayWorkspaceRscWorkflowCandidate {
  readonly loopRef: 'chat-gateway-workspace-rsc-components';
  readonly phaseRef: 'rsc-component-contract-and-consumption';
  readonly owner: 'chat_gateway';
  readonly primaryPattern: 'pipeline';
  readonly nestedPatterns: readonly [
    'fan_out_fan_in',
    'generator_validator',
  ];
  readonly source: 'report_only';
}
```

Role architecture:

| Role | Responsibility | Required output contract | Forbidden capability |
|---|---|---|---|
| `coordinator` | Preserve slice order, boundaries, interruption policy, and aggregation rules | lane assignment and final implementation report | owning route meaning or runtime execution semantics |
| `implementer` | Produce bounded code/doc output for a slice | patch or document delta plus validation notes | changing public socket payloads without additive compatibility |
| `specialist:gateway-contract` | Review gateway descriptor, publisher, and RSC route contracts | descriptor/read-model findings | importing React into gateway domain/application ports |
| `specialist:workspace-preset` | Review workspace preset, `slotPluginMap`, RSC generation, and fallback behavior | preset/settings-scope findings | coupling `chat-gateway` to web Zustand stores |
| `specialist:observer-consumer` | Review observer descriptor storage, local settings, and RSC slot consumption | observer consumption findings | writing web personal settings from observer |
| `specialist:rsc-rendering` | Review server component renderers and RSC build boundaries | RSC adapter/render findings | importing browser-only workspace code into RSC adapter |
| `reviewer` | Check ownership, compatibility, validation, and anti-pattern findings | accepted/rejected/unresolved review report | silently promoting report-only findings to hard gates |
| `synthesizer` | Aggregate parallel lane findings into the next serial slice decision | final synthesis with blockers and accepted changes | dropping lower-level evidence refs |

Communication policies:

| Method | Use in this plan | Aggregation or stop rule |
|---|---|---|
| `direct_handoff` | Contract slice hands descriptor/settings scope to RSC adapter and consumers | next slice starts only when output contract is typed |
| `parallel_report_aggregation` | Specialists review gateway contract, workspace preset, observer consumer, and RSC rendering in parallel | synthesizer groups findings as accepted, rejected, unresolved |
| `evaluator_feedback` | Reviewer returns bounded feedback to implementer after each slice | maximum one revision per slice before escalation |
| `route_mediation` | Gateway mediates descriptor and settings scope without recalculating conversation route meaning | stop if route meaning must change |
| `approval_request` | Used only if public socket/API shape would need a non-additive change | stop and write model-change proposal |
| `final_synthesis` | Coordinator/synthesizer combines lane evidence into next action | unresolved boundary findings block implementation slice, not current chat runtime |

Configuration priority follows the harness framework:

```text
Framework harness
  > Project harness
  > Personal/observer settings
```

- Framework harness supplies pattern vocabulary, role vocabulary, communication
  policy, and anti-pattern responses.
- Project harness supplies ownership boundaries for `conversation`,
  `chat-gateway`, `agent-runtime`, `workspace`, and observer.
- Personal or observer settings may narrow preferences or defaults but must not
  widen tool grants, socket compatibility, approval policy, or ownership.

Parallel lane structure:

```text
Slice 1: descriptor + settings-scope contract
  -> fan out
      Lane A: gateway contract and socket descriptor
      Lane B: RSC adapter and server renderers
      Lane C: workspace preset/settings integration
      Lane D: observer settings and RSC consumption
  -> fan in
      synthesis: accepted findings, unresolved risks, next serial patch
  -> Slice 8: integration verification and final report
```

Parallel execution rules:

- Lanes may run in parallel only after Slice 1 defines the descriptor and
  `ChatComponentSettingsScope` contract.
- Lane A and Lane B may proceed together after the additive descriptor event
  shape is known.
- Lane C and Lane D may proceed together because they consume settings scope
  from different surfaces and must not share client stores.
- No lane may rename or remove existing socket events.
- If a lane discovers route meaning, runtime readiness, or non-additive public
  contract changes, stop that lane and write a proposal before implementation.

Anti-pattern checks:

| Finding | Plan response |
|---|---|
| `agent_inflation` | Keep four specialist lanes maximum; merge lanes if output contracts overlap. |
| `fake_specialization` | Each specialist must produce distinct contract findings. |
| `unbounded_orchestration` | One implementation pass and one bounded revision per slice. |
| `missing_aggregation_policy` | Synthesizer must classify findings as accepted, rejected, or unresolved. |
| `boundary_owner_unclear` | Add owner/non-owner note before editing code. |
| `public_contract_risk` | Stop and write model-change proposal. |
| `technology_leak` | Move browser, socket, storage, or RSC runtime details to adapters/composition. |
| `hard_gate_too_early` | Keep workflow findings report-only until lifecycle hardening. |

## Loop Slices

### Slice 1: Contract And Triage

Goal:

- Add gateway-owned descriptor/read-model types.
- Include `ChatComponentSettingsScope` in the descriptor contract.
- Add tests that classify eligible render descriptors without requiring RSC.

Files:

- `apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/index.ts`
- or a narrower gateway-owned projection file under `domain/prompt-run/`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/publisher/chat-prompt-client-publisher.ts`

Validation:

- `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`
- targeted vitest for descriptor factory/projection helpers

Exit criteria:

- The descriptor contract is typed.
- Settings scope is optional and backward-compatible for existing clients.
- No React import appears in domain or application ports.

### Slice 2: RSC Adapter Skeleton

Goal:

- Add Vite RSC entry for `/chat.rsc`.
- Follow the board RSC route pattern.
- Render a simple static `chat-run-status-card` from a fake/local reader.

Files:

- `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/rsc/**`
- `apps/components/generic-sub-domain/chat-gateway/composition/rsc/chat-rsc.composition.ts`
- `apps/components/generic-sub-domain/chat-gateway/vite.rsc.config.ts`
- `apps/components/generic-sub-domain/chat-gateway/package.json`

Validation:

- `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`
- `npm --prefix apps/components/generic-sub-domain/chat-gateway run build:rsc`

Exit criteria:

- `/chat.rsc?view=run-status&runId=...` returns `text/x-component`.
- RSC adapter imports domain/read-model shapes only through public gateway surfaces.
- RSC adapter can parse settings query parameters without importing web preset
  stores.

### Slice 3: Workspace Component Extraction

Goal:

- Extract server-renderable markup patterns from workspace components without
  moving client state into `chat-gateway`.
- Keep workspace client components as consumers or wrappers.

Component mapping:

- `RuntimeTraceItem.tsx` -> `chat-trace-event-item.tsx`
- `WorkflowDiffBubble.tsx` -> `workflow-modification-proposal-card.tsx`
- approval fragments from `OrchestratorChat.client.tsx` and `ActiveAgentPanel.tsx`
  -> `chat-approval-card.tsx`
- coordination fragments from `OrchestratorChat.client.tsx`
  -> `chat-coordination-card.tsx`

Validation:

- `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck`
- `npm --prefix apps/web/react run typecheck`

Exit criteria:

- Shared visual language is preserved, but gateway components depend on
  gateway projection props, not workspace Zustand stores.
- Browser-only behavior remains in `*.client.tsx` under web/workspace.

### Slice 4: Socket Descriptor Publishing

Goal:

- Publish descriptors when gateway emits status, approval, coordination, or
  workflow-modification events.

Files:

- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/socket/chat-component-socket-events.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/outbound/socket/chat-prompt-client-publisher.service.ts`
- `apps/components/generic-sub-domain/chat-gateway/application/ports/outbound/publisher/chat-prompt-client-publisher.ts`

Validation:

- existing socket publisher tests
- new tests for descriptor payload stability

Exit criteria:

- Existing socket event names and payloads remain backward-compatible.
- New descriptor events include stable endpoint, kind, id, and revision.

### Slice 5: Workspace Consumption

Goal:

- Let workspace chat render gateway RSC slots where the descriptor exists.
- Pass web preset-derived settings scope through descriptors/endpoints without
  coupling `chat-gateway` to web stores.
- Preserve current client rendering fallback.

Files:

- `apps/web/react/src/pages/workspace/components/chat/OrchestratorChat.client.tsx`
- optional local `ChatGatewayRscSlot` near workspace chat components
- `apps/web/react/vite.config.ts`
- `apps/web/react/src/pages/preset/panels/plugins/PluginsPanel.tsx`
- `apps/web/react/src/application/workflows/update-plugin-settings.ts`

Validation:

- `npm --prefix apps/web/react run typecheck`
- manual dev check with `/chat.rsc` proxy

Exit criteria:

- Workspace can render RSC projection for eligible chat components.
- Workspace can include `slotPluginMap`-derived settings scope when a gateway
  component slot is enabled through preset.
- If RSC fails, existing client-rendered chat UI remains usable.

### Slice 6: Agent Runtime Observer Settings Resolution

Goal:

- Add observer-local settings resolution for `chat-gateway` RSC components.
- Keep observer independent from web preset stores while honoring descriptor
  settings scope when present.

Files:

- `tools/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`
- `tools/agent-runtime-observer/src/observerModel.ts`
- optional `tools/agent-runtime-observer/src/components/chat-rsc/`
- optional `tools/agent-runtime-observer/src/components/shell/GlobalCommandBar.tsx`

Validation:

- `npm --prefix tools/agent-runtime-observer run typecheck`
- targeted observer model tests for descriptor settings fallback

Exit criteria:

- Observer stores descriptor settings scope alongside render descriptors.
- Observer can apply local settings overrides without writing web personal
  settings.
- Observer display preferences continue to use
  `startDisplayPreferencesClient({ requestInitialPreferences: true })`.

### Slice 7: Agent Runtime Observer RSC Consumption

Goal:

- Let observer store descriptors from chat-gateway socket events and render
  them during live chat harness runs using the resolved settings scope.

Files:

- `tools/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`
- `tools/agent-runtime-observer/src/observerModel.ts`
- `tools/agent-runtime-observer/vite.config.ts`
- optional `tools/agent-runtime-observer/src/components/chat-rsc/`

Validation:

- `npm --prefix tools/agent-runtime-observer run typecheck`
- `npm --prefix tools/agent-runtime-observer run test`

Exit criteria:

- Observer displays RSC-rendered gateway components during chat runs.
- Observer appends descriptor or local settings query parameters when fetching
  `/chat.rsc`.
- Existing trace/risk dashboards continue to render when no descriptor exists.

### Slice 8: Parallel Lane Synthesis And Integration Verification

Goal:

- Aggregate Lane A/B/C/D findings from the parallel structure.
- Decide which findings are accepted, rejected, or unresolved.
- Run final compatibility checks for gateway, web, and observer.

Files:

- implementation files changed by prior slices
- this plan document if lane findings require governance updates
- optional final report under `resources/plan/chat-gateway/rsc/`

Validation:

- full validation matrix when feasible
- explicit skipped-check notes when a service or dev server is unavailable

Exit criteria:

- Synthesized report preserves evidence refs from each lane.
- No unresolved `boundary_owner_unclear`, `public_contract_risk`, or
  `technology_leak` finding remains before code merge.
- Implementation remains additive for existing websocket clients.

## Validation Matrix

| Scope | Command |
|---|---|
| Chat gateway typecheck | `npm --prefix apps/components/generic-sub-domain/chat-gateway run typecheck` |
| Chat gateway tests | `npm --prefix apps/components/generic-sub-domain/chat-gateway run test` |
| Chat gateway RSC build | `npm --prefix apps/components/generic-sub-domain/chat-gateway run build:rsc` |
| Web typecheck | `npm --prefix apps/web/react run typecheck` |
| Observer typecheck | `npm --prefix tools/agent-runtime-observer run typecheck` |
| Observer tests | `npm --prefix tools/agent-runtime-observer run test` |
| Observer settings fallback tests | targeted tests for descriptor settings scope and observer-local overrides |
| Parallel lane synthesis | report accepted/rejected/unresolved findings for gateway, RSC, workspace preset, and observer lanes |
| Loop architecture check | `python3 artifacts/loop-architecture/scripts/check_loop_architecture.py` |

## Git Operation Plan

1. Keep all work on `plan/chat-gateway-workspace-rsc-components`.
2. Commit this plan first as documentation-only.
3. Implement each loop slice in a separate commit.
4. Run the relevant validation command before each implementation commit.
5. Use additive contracts before replacing existing workspace client renderers.
6. Do not delete the current workspace chat rendering path until RSC fallback
   behavior is verified in both workspace and observer.
7. Use the parallel lane structure only after Slice 1 stabilizes the descriptor
   and settings scope contract.
8. Before opening a PR, run the full validation matrix or explicitly document
   unavailable checks.

## Risks And Controls

| Risk | Control |
|---|---|
| `chat-gateway` starts owning workspace UI | Limit server components to gateway projection props; exclude mission/session/local file components. |
| RSC adapter imports browser-only workspace code | Create gateway-local server renderers; copy only markup patterns and type-safe props. |
| Socket clients break | Add descriptor events instead of changing existing events. |
| RSC failure blocks chat | Workspace and observer keep existing client-rendered fallback. |
| Approval actions blur ownership | Server card exposes action IDs only; workspace/observer clients emit existing gateway commands. |
| Styling diverges from workspace | Reuse class naming/tokens where safe, but keep CSS ownership explicit per consuming app. |
| Observer accidentally depends on web preset stores | Resolve settings through descriptor scope, endpoint query, observer-local overrides, or gateway defaults only. |
| Preset settings and observer settings conflict | Prefer descriptor scope for a component render, then observer-local override, then gateway default; record the selected source in observer diagnostics. |
| Parallel work loses ownership evidence | Require each lane to report owner, non-owner, output contract, validation, and unresolved findings before synthesis. |
| Specialist lanes create conflicting fixes | Synthesizer accepts one bounded path, rejects duplicates, and records unresolved disagreement before implementation continues. |

## Completion Criteria

The loop is complete when:

- `chat-gateway` exposes RSC routes for the agreed gateway-owned chat components;
- workspace chat can render those RSC components with a fallback to existing UI;
- workspace can pass preset-derived component settings without coupling
  `chat-gateway` to web stores;
- agent-runtime-observer can render the same RSC descriptors during live chat
  with descriptor/local/default settings resolution;
- parallel lane findings have been synthesized with accepted, rejected, and
  unresolved outcomes;
- existing socket event behavior remains compatible;
- typecheck/test/RSC build results are recorded in the final implementation report.
