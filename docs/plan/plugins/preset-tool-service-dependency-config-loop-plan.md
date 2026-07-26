# Preset Tool Service Dependency Config Loop Plan

## Purpose

이 문서는 `apps/web/react/src/pages/preset/`의 도구 탭에서 각 도구의
도구 의존성, 실행 표면 의존성, 서비스 의존성, RSC 의존성 설정을 관리할 수
있도록 만드는 active loop plan이다.

목표는 도구 탭이 설정 UI를 담당하되, 의존성 계약과 준비 상태 판단은
`apps/components/tool-runtime/`의 책임으로 옮기는 것이다. 이를 통해
`tools/agent-runtime-observer/` 같은 도구 표면이 `chat-gateway` RSC 서비스
의존성을 명시적으로 선언하고, preset에서 실행/렌더링에 필요한 설정을 일관되게
확인할 수 있게 한다.

이 문서는 context-specific loop package가 아니라 현재 작업을 진행하기 위한
실행 계획이다. 따라서 `artifacts/loop-architecture/registry/`에는
등록하지 않는다.

## Working Branch

- Recommended branch: `plan/preset-tool-service-dependency-config`
- Base: `main`
- Git rule: 문서, 도메인 계약, 런타임 read-model, preset UI, dev-service
  배선, 검증 보고서를 별도 커밋으로 분리한다.
- Protection rule: 기존 사용자 변경은 되돌리지 않는다. 작업 중 다른 변경이
  발견되면 충돌 여부를 먼저 확인하고, 충돌하지 않으면 그대로 둔다.
- PR target: `main`

## Source Evidence

Guaranteed local references:

- `artifacts/loop-architecture/README.md`
- `artifacts/loop-architecture/core/loop-composition-guide.md`
- `artifacts/loop-architecture/core/loop-execution-guardrails.md`
- `artifacts/loop-architecture/package/loop-package-standard.md`
- `docs/plan/harness/pre-route-agent-workflow-framework-reference.md`
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-pattern-selection-vocabulary.json`
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-agent-capability-vocabulary.json`
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-communication-policy-vocabulary.json`
- `artifacts/loop-architecture/package/harness-phase-contract/vocabularies/phase-configuration-resolution-vocabulary.json`

Related plan references:

- `resources/plan/chat-gateway/rsc/chat-gateway-workspace-rsc-components-loop-plan.md`
- `resources/plan/plugins/README.md`
- `resources/plan/plugins/architecture.md`
- `resources/plan/plugins/manifest-reference.md`
- `resources/plan/plugins/service-interfaces.md`

Discovered implementation references:

- `apps/web/react/src/pages/preset/panels/tools/ToolsPanel.tsx`
- `apps/web/react/src/pages/preset/panels/tools/ToolCard.tsx`
- `apps/web/react/src/pages/preset/panels/tools/presetTooling.ts`
- `apps/web/react/src/pages/preset/runtime/PresetToolRuntimeProvider.tsx`
- `apps/components/tool-runtime/domain/tool/tool.ts`
- `apps/components/tool-runtime/domain/tool-settings/tool-settings.ts`
- `apps/components/tool-runtime/domain/preview-surface/preview-surface.ts`
- `apps/components/tool-runtime/read-model.ts`
- `apps/components/tool-runtime/composition/browser-design-tooling.ts`
- `apps/components/tool-runtime/adapters/inbound/react-preset/preset-tool-view-model.ts`
- `apps/components/tool-runtime/adapters/outbound/static-registry/agent-runtime-observer-surface.ts`
- `apps/components/generic-sub-domain/chat-gateway/adapters/inbound/rsc/server/chat-rsc.route.tsx`
- `apps/components/generic-sub-domain/chat-gateway/vite.rsc.config.ts`
- `tools/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`
- `tools/agent-runtime-observer/vite.config.ts`
- `mprocs.yaml`
- `package.json`
- `turbo.json`

## Current State

`ToolsPanel` currently delegates tool catalog behavior to
`presetTooling = createBrowserToolRuntime({ env: import.meta.env })`.

The preset tool card can install, open, disable, and remove a tool, but it does
not expose:

- tool-to-tool dependencies;
- tool-to-service dependencies;
- service capability dependencies such as `rsc`;
- per-service configuration required before launch;
- health/readiness of service dependencies;
- which local dev process is expected to satisfy a service dependency.

`tool-runtime` already owns the central contract for:

- `ToolDescriptor`;
- `ToolSurfaceDescriptor`;
- `ToolSettingsSnapshot`;
- `ToolCatalogEntry`;
- `PresetToolCardEntry`;
- `resolveToolLaunch`;
- `checkToolSurfaceHealth`.

Therefore new dependency and service configuration should start in
`tool-runtime`, then be projected into the preset tool tab as a read model.
The preset page should remain a UI surface, not the owner of dependency rules.

## Responsibility Boundary

`tool-runtime` owns:

- tool dependency descriptor types;
- service dependency descriptor types;
- service configuration snapshot shape;
- readiness calculation;
- install/default settings creation;
- preset-facing read models.

`apps/web/react/src/pages/preset` owns:

- tool tab layout and interactions;
- service config form rendering;
- local save/apply commands through `ToolRuntimePort`;
- surfacing dependency status and remediation actions to the user.

`chat-gateway` owns:

- RSC endpoint and component descriptor contract;
- `/chat.rsc` rendering behavior;
- gateway defaults for RSC component rendering;
- diagnostics when RSC settings are missing or invalid.

`tools/agent-runtime-observer` owns:

- observer tool surface metadata;
- local observer overrides for service config;
- consuming chat-gateway RSC descriptors during observer chat flows;
- not writing web preset Zustand or personal settings directly.

Root dev tooling owns:

- process names and launch scripts such as `chat-rsc`;
- env defaults and documented URLs;
- `make up`/mprocs process grouping.

## Target Contract

The first implementation should add additive fields. Existing tool manifests,
bindings, launch settings, and preset cards must keep working.

Candidate domain additions:

```ts
export type ToolDependencyDescriptor = {
  id: string;
  label: string;
  required: boolean;
  versionRange?: string;
};

export type ToolServiceCapability = 'http' | 'websocket' | 'rsc' | 'mcp';

export type ToolServiceDependencyDescriptor = {
  id: string;
  label: string;
  service: string;
  required: boolean;
  capabilities: ToolServiceCapability[];
  urlEnvKey?: string;
  urlFallback?: string;
  healthPath?: string;
  rscPath?: string;
  devProcess?: string;
};

export type ToolServiceConfig = {
  serviceId: string;
  enabled: boolean;
  baseUrl?: string | null;
  rscEndpoint?: string | null;
  diagnostics?: boolean | null;
  updatedAt?: string;
};
```

Candidate extensions:

```ts
export type ToolDescriptor = {
  // existing fields
  dependencies?: ToolDependencyDescriptor[];
  serviceDependencies?: ToolServiceDependencyDescriptor[];
};

export type ToolSurfaceDescriptor = {
  // existing fields
  providedServices?: ToolServiceDependencyDescriptor[];
};

export type ToolSettingsSnapshot = {
  // existing fields
  services?: Record<string, ToolServiceConfig>;
};
```

The service config is intentionally separate from `launch`. `launch` describes
how to open a tool surface. `services` describes external or local services the
tool needs while running.

## Agent Workflow Architecture

This plan uses the pre-route workflow framework as a report-only work
architecture. It does not change `AgentWorkflowRouteContract` or runtime routing.

Selected workflow candidate:

```ts
interface PresetToolServiceDependencyWorkflowCandidate {
  readonly loopRef: 'preset-tool-service-dependency-config';
  readonly phaseRef: 'tool-service-config-contract-and-preset-ui';
  readonly owner: 'project_harness';
  readonly primaryPattern: 'pipeline';
  readonly nestedPatterns: readonly [
    'fan_out_fan_in',
    'generator_validator',
  ];
  readonly source: 'report_only';
}
```

Pattern choice:

- `pipeline`: the dependency contract must exist before read model, UI, and
  dev-service wiring can be implemented safely.
- `fan_out_fan_in`: after the additive contract is stable, tool-runtime,
  preset UI, chat-gateway RSC service wiring, and observer surface metadata can
  be reviewed in parallel.
- `generator_validator`: every slice must produce a small implementation delta
  and a matching validation result.
- `supervisor`: used only as a coordination role for bounded lanes, not as a
  runtime agent model.

Role architecture:

| Role | Responsibility | Required output contract | Forbidden capability |
|---|---|---|---|
| `coordinator` | Preserve slice order, branch hygiene, and aggregation policy | lane assignment and final report | changing dependency meaning without evidence |
| `specialist:tool-runtime-contract` | Define descriptors, settings snapshot, readiness read model | typed additive contract and tests | importing preset React UI |
| `specialist:preset-ui` | Render dependency status and service config controls | UI patch using `ToolRuntimePort` | owning dependency resolution rules |
| `specialist:chat-gateway-rsc` | Map chat-gateway RSC endpoint as service dependency | service dependency manifest and dev URL notes | coupling gateway to preset stores |
| `specialist:observer-surface` | Ensure observer declares/consumes RSC service config | observer surface dependency notes and fallback behavior | writing web personal settings |
| `specialist:dev-tooling` | Align `make up`, mprocs, env, and turbo scripts | process/env changes and local validation notes | hiding required services behind UI defaults |
| `reviewer` | Check public contract compatibility and tests | accepted/rejected/unresolved findings | promoting report-only findings to hard gates |
| `synthesizer` | Aggregate lane findings into next serial slice | final implementation synthesis | dropping lower-level evidence refs |

Parallel lane structure:

```text
Slice 1: additive dependency and service config contract
  -> fan out
      Lane A: tool-runtime read model and readiness
      Lane B: preset tool tab UI
      Lane C: chat-gateway RSC service dependency
      Lane D: agent-runtime-observer surface config
      Lane E: root dev tooling / make up support
  -> fan in
      synthesis: accepted findings, unresolved risks, next patch
  -> Slice 8: validation report and PR handoff
```

Parallel execution rules:

- Lanes may run in parallel only after Slice 1 defines additive types and
  backward-compatible defaults.
- Lane B may render only fields exposed by `tool-runtime` read models.
- Lane C may add chat-gateway RSC service metadata, but must not import preset
  stores.
- Lane D may add observer-local override behavior, but must not write web
  personal settings.
- Lane E may change process scripts only when the expected service ID and env
  key are already named by the contract.
- Any non-additive change to existing tool settings, binding, socket, or RSC
  contracts stops implementation and requires a separate proposal.

## Loop Slices

### Slice 0: Branch And Baseline

Goal:

- Create or switch to `plan/preset-tool-service-dependency-config`.
- Confirm current working tree status.
- Record baseline validation issues before implementation.

Validation:

- `git status --short --branch`
- targeted baseline checks only; do not fix unrelated failures in this slice.

Exit criteria:

- Branch and baseline are documented.
- Any pre-existing failure is recorded as baseline, not mixed with this change.

### Slice 1: Additive Contract

Goal:

- Add `ToolDependencyDescriptor`.
- Add `ToolServiceDependencyDescriptor`.
- Add `ToolServiceConfig`.
- Extend `ToolDescriptor`, `ToolSurfaceDescriptor`, and
  `ToolSettingsSnapshot` additively.
- Update snapshot create/decode/type-guard logic so missing `services` remains
  valid.

Files:

- `apps/components/tool-runtime/domain/tool/tool.ts`
- `apps/components/tool-runtime/domain/tool-settings/tool-settings.ts`
- `apps/components/tool-runtime/domain/preview-surface/preview-surface.ts`

Validation:

- `npm --prefix apps/components/tool-runtime run test -- --run`
- `npm --prefix apps/components/tool-runtime run build`

Exit criteria:

- Existing settings snapshots decode without service config.
- New service config round-trips through encode/decode.
- No React or browser dependency enters domain files.

### Slice 2: Runtime Read Model

Goal:

- Project service dependencies into catalog and preset card read models.
- Compute service readiness separately from launch readiness.
- Add explicit messages for missing URL, disabled service, not-running service,
  and unsupported capability.

Files:

- `apps/components/tool-runtime/read-model.ts`
- `apps/components/tool-runtime/adapters/inbound/react-preset/preset-tool-view-model.ts`
- `apps/components/tool-runtime/application/use-cases/list-tool-catalog/list-tool-catalog.ts`
- `apps/components/tool-runtime/application/use-cases/create-tool-settings-snapshot/create-tool-settings-snapshot.ts`
- optional new use case:
  `apps/components/tool-runtime/application/use-cases/resolve-tool-service-readiness/`

Validation:

- `npm --prefix apps/components/tool-runtime run test -- --run`
- Add focused tests for read-model projection and fallback defaults.

Exit criteria:

- `PresetToolCardEntry` can show service dependencies without preset-local
  manifest parsing.
- Launch readiness and service readiness remain distinguishable.
- Missing optional services do not block tool installation.

### Slice 3: Static Registry Metadata

Goal:

- Declare `chat-gateway` RSC as a service dependency for tools/surfaces that
  need chat RSC rendering.
- Add `agent-runtime-observer` surface metadata for consuming the RSC service.
- Keep metadata additive and generated registry compatible.

Files:

- `apps/components/tool-runtime/adapters/outbound/static-registry/agent-runtime-observer-surface.ts`
- `apps/components/tool-runtime/adapters/outbound/static-registry/*.ts`
- `apps/components/tool-runtime/scripts/generate-tool-registry.mjs`
- `apps/components/tool-runtime/generated/tool-registry.generated.ts`

Recommended service identity:

```text
serviceId: chat-gateway-rsc
service: apps/components/generic-sub-domain/chat-gateway
capability: rsc
urlEnvKey: VITE_CHAT_GATEWAY_RSC_URL
urlFallback: http://localhost:5179/chat.rsc
devProcess: chat-rsc
```

Validation:

- `npm --prefix apps/components/tool-runtime run build`
- If generated registry changes, verify the generator output is stable.

Exit criteria:

- Observer can be listed as a surface that declares its RSC service need.
- The dependency is visible from the tool-runtime registry, not hard-coded in
  preset UI.

### Slice 4: Preset Tool Tab UI

Goal:

- Show dependency summary on each tool card.
- Add a service config panel or drawer for editable service settings.
- Allow enabling/disabling optional service dependencies.
- Persist edits through `ToolRuntimePort.saveToolSettings`.

Files:

- `apps/web/react/src/pages/preset/panels/tools/ToolsPanel.tsx`
- `apps/web/react/src/pages/preset/panels/tools/ToolCard.tsx`
- optional:
  `apps/web/react/src/pages/preset/panels/tools/ToolServiceConfigPanel.tsx`
- optional:
  `apps/web/react/src/pages/preset/panels/tools/ToolDependencySummary.tsx`
- `apps/web/react/src/pages/preset/panels/tools/presetTooling.ts`

UI requirements:

- Use existing preset/tool card visual patterns.
- Use clear status labels such as `준비됨`, `설정 필요`, `실행 확인 필요`, `선택`.
- Do not add explanatory feature text inside the app beyond the necessary form
  labels and status messages.
- Keep controls compact; the tool tab should remain scannable.

Validation:

- `npm --prefix apps/web/react run typecheck`
- `npm --prefix apps/web/react run build`

Exit criteria:

- Tool cards expose service dependency status.
- Users can configure RSC service URL/endpoint for a bound tool surface.
- Existing install/open/disable/remove behavior remains unchanged.

### Slice 5: Service Health And Dev Tooling

Goal:

- Let the runtime check service dependencies through URL/env config.
- Add local dev process support for chat-gateway RSC when needed by preset.
- Document how this interacts with `make up`.

Files:

- `apps/components/tool-runtime/adapters/outbound/browser-launch/browser-surface-health.ts`
- `apps/components/tool-runtime/application/use-cases/check-tool-surface-health/check-tool-surface-health.ts`
- `mprocs.yaml`
- `package.json`
- `turbo.json`
- `.env.example` or relevant env template if present

Validation:

- `npm --prefix apps/components/tool-runtime run test -- --run`
- `npm --prefix apps/components/generic-sub-domain/chat-gateway run build:rsc`
- `npx turbo run build:rsc --filter=@collab/app-chat-gateway`
- `make up` dry/manual review for process conflicts

Exit criteria:

- A missing `chat-rsc` process is surfaced as service readiness, not as a
  generic launch failure.
- Required env keys are documented.
- Root dev scripts can start the service needed by the preset configuration.

### Slice 6: Agent Runtime Observer Consumption

Goal:

- Ensure `agent-runtime-observer` can use configured chat-gateway RSC service
  settings when rendering chat components.
- Preserve observer-local overrides and do not depend on web preset stores.

Files:

- `tools/agent-runtime-observer/src/AgentRuntimeObserverApp.tsx`
- `tools/agent-runtime-observer/src/observerModel.ts`
- `tools/agent-runtime-observer/vite.config.ts`
- optional:
  `tools/agent-runtime-observer/src/components/chat-rsc/`

Validation:

- `npm --prefix tools/agent-runtime-observer run typecheck`
- `npm --prefix tools/agent-runtime-observer run build`

Exit criteria:

- Observer can read descriptor-provided or local service config for
  `chat-gateway-rsc`.
- Observer remains independent from `apps/web/react` preset stores.
- RSC failure is isolated to the slot and does not break the live observer UI.

### Slice 7: Migration And Compatibility

Goal:

- Keep old tool settings snapshots usable.
- Apply defaults lazily during install/read, not through a one-time forced
  migration.
- Confirm generated registry and browser localStorage behavior.

Validation:

- Unit test old snapshot decode without `services`.
- Unit test new snapshot with `services`.
- Manual localStorage check in preset dev session.

Exit criteria:

- No existing user settings are invalidated.
- Optional service dependencies can be absent without blocking unrelated tools.

### Slice 8: Final Validation And PR

Goal:

- Run targeted validation.
- Write a short implementation report.
- Split commits by responsibility and open a PR to `main`.

Validation matrix:

- `npm --prefix apps/components/tool-runtime run test -- --run`
- `npm --prefix apps/components/tool-runtime run build`
- `npm --prefix apps/components/generic-sub-domain/chat-gateway run build:rsc`
- `npm --prefix apps/web/react run typecheck`
- `npm --prefix apps/web/react run build`
- `npm --prefix tools/agent-runtime-observer run typecheck`
- `npm --prefix tools/agent-runtime-observer run build`
- `python3 artifacts/loop-architecture/scripts/check_loop_architecture.py`
- `python3 artifacts/loop-architecture/scripts/check_loop_links.py artifacts/loop-architecture`

Implementation report:

```text
resources/plan/plugins/preset-tool-service-dependency-config-implementation-report.md
```

Commit plan:

1. `docs(plugins): plan preset tool service dependency config loop`
2. `feat(tool-runtime): add tool service dependency config contract`
3. `feat(preset): manage tool service dependency settings`
4. `feat(observer): consume chat gateway RSC service config`
5. `chore(dev): wire chat gateway RSC service process`
6. `docs(plugins): record service dependency validation`

## Configuration Resolution

Configuration priority follows the harness framework:

```text
Framework harness
  > Project harness
  > Personal/preset settings
  > Observer-local overrides
```

Rules:

- Framework harness supplies loop/phase governance and anti-pattern checks.
- Project harness supplies module ownership and public contract boundaries.
- Preset settings supply user-managed service values for web tool usage.
- Observer-local overrides may narrow or replace local service URLs for the
  observer tool, but must not mutate web personal settings.
- Descriptor-provided settings from `chat-gateway` may identify the intended
  RSC endpoint, but the consumer still owns its local failure boundary.

## Risk Register

| Risk | Mitigation |
|---|---|
| Service config becomes mixed with launch config | Keep `services` separate from `launch` in `ToolSettingsSnapshot`. |
| Preset UI starts parsing registry internals | Expose dependency status through `tool-runtime` read models. |
| Observer accidentally depends on web stores | Observer consumes descriptor/local config only. |
| RSC process missing during `make up` | Add explicit `chat-rsc` process/env docs and readiness status. |
| Health checks become flaky | Treat health as advisory unless the dependency is required. |
| Existing settings snapshots fail decode | Keep `services` optional and add compatibility tests. |
| Public contract grows too much at once | Add fields additively and keep the first PR scoped to RSC/service config. |

## Anti-Pattern Checks

| Finding | Plan response |
|---|---|
| `boundary_owner_unclear` | Each slice names owner files and forbidden imports. |
| `technology_leak` | RSC details stay in service dependency metadata and adapters, not preset business rules. |
| `agent_inflation` | Use bounded specialists only for independent evidence lanes. |
| `fake_specialization` | Each lane has a distinct output contract. |
| `unbounded_orchestration` | One implementation pass and one bounded revision per slice. |
| `missing_aggregation_policy` | Synthesizer classifies findings as accepted, rejected, or unresolved. |
| `public_contract_risk` | Non-additive changes stop and require a separate proposal. |
| `hard_gate_too_early` | Workflow findings remain report-only until validated by implementation evidence. |

## Acceptance Criteria

- `tool-runtime` has additive types for tool dependencies, service dependencies,
  and service config snapshots.
- Preset tool cards can display dependency and service readiness without
  hard-coded service rules in `apps/web/react`.
- Preset users can edit required RSC service config for the relevant tool
  surface.
- `agent-runtime-observer` can consume `chat-gateway-rsc` config without
  depending on web preset stores.
- Local dev tooling documents and starts the RSC service process required by the
  configuration.
- Existing install/open/disable/remove behavior remains compatible.
- Targeted validation results are recorded in the implementation report.
