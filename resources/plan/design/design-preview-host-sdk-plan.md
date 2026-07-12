# Design Preview Host SDK Plan

작성일: 2026-07-11

## 목적

`apps/components/design-preview/`를 단순 protocol/type 공유 모듈에서, 사용자가 개발 중인 애플리케이션에 직접 설치해 디자인 도구와 연결할 수 있는 **Design Preview Host SDK**로 확장한다.

현재 `design-preview`는 `collab-design-preview/v1` protocol, request/response factory, iframe postMessage client를 제공한다. 하지만 실제 preview host 구현은 `tools/agent-runtime-observer/src/design-preview-host/RuntimeDesignBridge.tsx`에 앱 전용 코드로 존재한다. 따라서 다른 애플리케이션이 `design-editor` 같은 도구에 연결되려면 `RuntimeDesignBridge`와 유사한 코드를 앱마다 다시 작성해야 한다.

목표는 다음처럼 앱 개발자가 작은 설치 코드만 추가하면 도구와 연결 가능한 preview surface가 되도록 만드는 것이다.

```ts
import { installDesignPreviewHost } from '@collab/app-design-preview/composition';

installDesignPreviewHost({
  appId: 'my-product-app',
  allowedOrigins: ['http://127.0.0.1:5180'],
  targets: {
    componentSelector: '[data-component]',
    slotSelector: '[data-slot]',
  },
});
```

React 앱에서는 다음처럼 사용할 수 있어야 한다.

```tsx
import { DesignPreviewHost } from '@collab/app-design-preview/react';

export function App() {
  return (
    <>
      <DesignPreviewHost
        appId="my-product-app"
        allowedOrigins={['http://127.0.0.1:5180']}
      />
      <ProductApp />
    </>
  );
}
```

## 핵심 요구사항

1. 앱 개발자는 최소한의 코드로 preview host를 설치할 수 있어야 한다.
2. 기본 DOM 규칙은 `data-component`, `data-slot`을 사용한다.
3. host는 `handshake`, `measure`, `apply`, `reset`, `set-interaction-mode` request를 처리해야 한다.
4. host는 `ready`, `hover`, `selection`, `document-size` event를 도구 쪽으로 보낼 수 있어야 한다.
5. origin allowlist는 필수 보안 경계로 유지한다.
6. preview operation은 source mutation 없이 reversible runtime preview로만 적용한다.
7. `agent-runtime-observer`는 첫 소비자일 뿐이며 SDK 내부가 해당 앱에 종속되어서는 안 된다.
8. hexagonal 구조를 유지한다. domain/application은 DOM, React, `window`, `document`에 의존하지 않는다.
9. `preset` 도구 탭은 특정 앱을 직접 import하거나 하드코딩하지 않고, 선언형 도구/Surface manifest를 통해 연결 대상을 다룬다.
10. 도구 목록, 연결 가능한 앱 surface, capability, launch URL 생성 규칙은 `.collab.artifact/tools/` 아래의 도구 세부 설정으로 등록할 수 있어야 한다.
11. `design-editor`와 `agent-runtime-observer`의 연결은 기본 예시일 뿐이며, 다른 개발 앱도 동일한 manifest와 preview host SDK 설치만으로 연결될 수 있어야 한다.
12. `apps/components/design-preview/`는 preview protocol과 host SDK를 책임지고, 도구 카탈로그와 preset 연결 설정은 `apps/components/design-tooling/`이 책임진다.
13. `preset` 도구 상세 설정은 도구 실행 URL, 앱 preview URL, required interface 충족 여부, 연결 테스트, 저장된 binding을 사용자에게 노출해야 한다.
14. 개발환경에서는 manifest 기반 registry를 생성하거나 dev API를 통해 로딩해, 브라우저 preset UI가 filesystem에 직접 의존하지 않도록 한다.
15. 앱 고유의 editable design model은 각 앱이 소유하되, preset은 해당 capability가 존재하는지만 선언적으로 확인한다.

## 현재 상태

### 이미 있는 것

| 영역 | 위치 | 상태 |
|---|---|---|
| protocol type | `apps/components/design-preview/domain/preview-protocol/preview-protocol.ts` | 있음 |
| capability type | `apps/components/design-preview/domain/preview-capability/preview-capability.ts` | 있음 |
| request/response factory | `apps/components/design-preview/application/use-cases/create-preview-request/` | 있음 |
| tool-side postMessage client | `apps/components/design-preview/adapters/inbound/post-message-client/` | 있음 |
| interface 설명 use case | `apps/components/design-preview/application/use-cases/describe-preview-interface/` | 있음 |
| message validation use case | `apps/components/design-preview/application/use-cases/validate-preview-message/` | 있음 |
| 앱 전용 host 참고 구현 | `tools/agent-runtime-observer/src/design-preview-host/RuntimeDesignBridge.tsx` | 있음, 앱 전용 |
| 도구/Surface 도메인 모델 | `apps/components/design-tooling/domain/` | 있음 |
| preset 도구 탭 | `apps/web/react/src/pages/preset/panels/tools/` | 있음 |
| 정적 도구 registry | `apps/components/design-tooling/adapters/outbound/static-registry/` | 있음, 하드코딩 |

### 부족한 것

| 부족한 항목 | 영향 |
|---|---|
| generic postMessage host adapter | 앱마다 message listener와 response 처리를 다시 작성해야 한다. |
| DOM target registry adapter | `data-component`, `data-slot` 탐색 규칙이 공유되지 않는다. |
| DOM measurement adapter | `getBoundingClientRect()` 측정 로직이 앱별로 흩어진다. |
| DOM operation applier adapter | CSS variable, class, attribute, inline style preview 적용이 재사용되지 않는다. |
| React host wrapper | React 앱에서 설치/cleanup을 직접 관리해야 한다. |
| SDK usage docs | 사용자가 어떤 코드를 앱에 작성해야 하는지 알기 어렵다. |
| app-specific extension hook | 앱별 label, nodeId, selector policy를 주입할 표준 위치가 없다. |
| `.collab.artifact/tools/` manifest registry | 도구와 앱 surface 연결이 `static-registry`에 하드코딩된다. |
| preset 도구 상세 설정 binding | 사용자가 어떤 앱을 어떤 도구에 연결할지 저장/재사용하기 어렵다. |
| manifest validation | 잘못된 capability, env key, launch rule을 초기에 잡기 어렵다. |
| generated registry 또는 dev API | 브라우저 preset UI가 로컬 artifact를 안전하게 읽는 표준 경로가 없다. |
| 앱별 editable model discovery 경계 | preset이 앱 내부 파일을 알게 되면 다른 앱으로 확장하기 어렵다. |

## 책임 경계

이 계획은 `design-preview`와 `design-tooling`을 분리된 bounded context로 다룬다.

| 모듈 | 책임 | 소유하지 않는 것 |
|---|---|---|
| `apps/components/design-preview` | preview protocol, host SDK, postMessage request/response, DOM target discovery, measurement, runtime preview apply/reset | 도구 카탈로그, preset 설정 저장, 앱 surface registry |
| `apps/components/design-tooling` | 도구 목록, 앱 surface 목록, capability matching, launch URL 생성, preset read model, manifest registry | iframe 내부 DOM 처리, preview host 설치, React 앱별 컴포넌트 contract |
| `apps/web/react/src/pages/preset` | 사용자 설정 UI, 도구 binding 선택/저장, 연결 상태 표현 | 도구 protocol 구현, 앱 DOM 탐색 |
| 앱 surface (`agent-runtime-observer` 등) | 자기 앱의 preview host 설치, `data-component`/`data-slot`, editable model/source apply contract 제공 | preset 도구 카탈로그 정책 |

따라서 `agent-runtime-observer`의 `editableDesignModel.ts` 같은 앱 전용 contract는 앱 내부에 남긴다. 대신 surface manifest는 `editable-design-model` capability 제공 여부만 선언한다. 상세 contract는 preview handshake, JSON artifact, dev API, 또는 design-editor request를 통해 소비한다.

## 권장 프로토콜

현재의 `collab-design-preview/v1` postMessage protocol을 유지한다.

이 프로토콜이 적합한 이유:

- preview 앱은 보통 도구 iframe 안에서 렌더링된다.
- hover, click, DOM measurement는 브라우저 이벤트와 DOM API가 필요하다.
- requestId 기반 request/response 상관관계가 이미 있다.
- origin allowlist로 도구와 preview 앱 사이의 보안 경계를 둘 수 있다.
- MCP나 HTTP는 source artifact, tool discovery, queue orchestration에는 적합하지만 DOM hover/selection/measure에는 부적합하다.

## 목표 모듈 구조

```text
apps/components/design-preview/
  domain/
    preview-protocol/
    preview-capability/
    preview-host/

  application/
    ports/
      inbound/
        preview-host-port.ts
      outbound/
        preview-target-registry-port.ts
        preview-measurement-port.ts
        preview-operation-port.ts
        preview-origin-policy-port.ts
        preview-event-publisher-port.ts
    use-cases/
      create-preview-request/
      create-preview-host-event/
      describe-preview-interface/
      handle-preview-request/
      validate-preview-message/

  adapters/
    inbound/
      post-message-client/
      post-message-host/
      react-preview-host/
    outbound/
      dom-target-registry/
      dom-measurement/
      dom-operation-applier/
      browser-origin-policy/
      browser-event-publisher/

  composition/
    browser-preview-client.ts
    browser-preview-host.ts
    react-preview-host.tsx

  inbound.ts
  read-model.ts
  index.ts
```

## 선언형 도구/Surface 등록

`preset` 도구 탭은 `design-editor`와 `agent-runtime-observer`를 직접 알고 있으면 안 된다. 대신 `.collab.artifact/tools/` 아래의 선언형 manifest를 읽어 도구와 앱 surface를 구성한다.

권장 디렉터리:

```text
.collab.artifact/tools/
  manifest.json
  tools/
    design-editor.json
  surfaces/
    agent-runtime-observer.json
    my-product-app.json
  bindings/
    local-bindings.json
```

### Root Manifest

```json
{
  "schemaVersion": "collab-tools/v1",
  "tools": ["tools/design-editor.json"],
  "surfaces": ["surfaces/agent-runtime-observer.json"],
  "bindings": "bindings/local-bindings.json"
}
```

### Tool Manifest

```json
{
  "id": "design-editor",
  "label": "디자인 편집기",
  "description": "실제 앱 미리보기에서 요소를 선택하고 AI 디자인 대안과 소스 후보를 검토합니다.",
  "version": "1.0.0",
  "author": "Collab Design",
  "service": "tools/design-editor",
  "kind": "design",
  "accentToken": "var(--agent-design)",
  "keywords": ["design", "editor", "preview", "AI", "디자인", "편집"],
  "launchBaseUrlEnvKey": "VITE_DESIGN_EDITOR_URL",
  "requiredInterfaces": [
    "design-preview-host",
    "selectable-elements",
    "preview-operation-apply"
  ],
  "optionalInterfaces": [
    "editable-design-model",
    "source-apply-approval"
  ]
}
```

### Surface Manifest

```json
{
  "id": "agent-runtime-observer",
  "appId": "agent-runtime-observer",
  "label": "Agent Runtime Observer",
  "description": "런타임 모듈 우선순위와 리팩터링 신호를 확인하는 관찰 도구입니다.",
  "service": "tools/agent-runtime-observer",
  "urlEnvKey": "VITE_AGENT_RUNTIME_OBSERVER_URL",
  "previewProtocol": "collab-design-preview/v1",
  "providedInterfaces": [
    "design-preview-host",
    "selectable-elements",
    "preview-operation-apply",
    "editable-design-model",
    "source-apply-approval"
  ]
}
```

### Binding Manifest

사용자가 preset에서 선택한 연결은 별도 binding으로 저장한다.

```json
{
  "bindings": [
    {
      "id": "design-editor--agent-runtime-observer",
      "toolId": "design-editor",
      "surfaceId": "agent-runtime-observer",
      "enabled": true,
      "launchOverrides": {
        "toolBaseUrl": null,
        "surfaceUrl": null
      }
    }
  ]
}
```

binding은 사용자 설정이며, tool/surface manifest는 공유 가능한 도구 세부 설정이다. 환경별 URL은 env key를 우선 사용하고, 사용자가 preset에서 override를 입력한 경우 binding override를 적용한다.

## `design-tooling` manifest 아키텍처

`apps/components/design-tooling`에 manifest 기반 registry를 추가한다.

```text
apps/components/design-tooling/
  domain/
    tool/
    preview-surface/
    tool-interface/
    tool-manifest/
    tool-binding/

  application/
    ports/
      outbound/
        tool-registry-port.ts
        tool-artifact-registry-port.ts
        tool-binding-store-port.ts
    use-cases/
      list-tool-catalog/
      resolve-tool-launch/
      resolve-tool-interface-readiness/
      validate-tool-manifest/
      save-tool-binding/
      list-configured-tool-bindings/

  adapters/
    outbound/
      artifact-registry/
      generated-registry/
      browser-binding-store/
      runtime-env/
      static-registry/

  composition/
    browser-design-tooling.ts
```

### Registry 전략

브라우저 preset UI는 `.collab.artifact/tools/`를 직접 읽을 수 없다. 개발환경에서는 다음 중 하나를 사용한다.

| 전략 | 방식 | 장점 | 단점 |
|---|---|---|---|
| generated registry | dev/build 전에 manifest를 TypeScript registry로 생성 | 현재 Vite/React 구조에 쉽게 통합 | manifest 변경 시 재생성 필요 |
| dev API registry | 로컬 dev server가 manifest를 읽어 JSON API 제공 | runtime 변경 반영이 쉬움 | 별도 서버/API 필요 |

초기 구현은 generated registry를 우선한다.

```text
.collab.artifact/tools/**/*.json
        ↓
apps/components/design-tooling/scripts/generate-tool-registry.mjs
        ↓
apps/components/design-tooling/generated/tool-registry.generated.ts
        ↓
createGeneratedToolRegistry()
        ↓
presetTooling
```

`static-registry`는 테스트와 fallback용으로 남기되, preset의 기본 경로는 generated/artifact registry로 전환한다.

## Preset 도구 상세 설정 흐름

`apps/web/react/src/pages/preset/panels/tools/`는 도구 목록만 보여주는 UI에서 도구별 연결 설정 UI로 확장한다.

사용자 흐름:

1. 사용자가 preset의 도구 탭을 연다.
2. `design-tooling`이 manifest registry에서 도구와 surface를 읽는다.
3. 도구별 required interface와 surface의 provided interface를 비교한다.
4. 사용자가 도구에 연결할 surface를 선택한다.
5. 도구 실행 URL과 surface preview URL readiness를 표시한다.
6. 사용자가 필요하면 binding override를 입력한다.
7. 연결 테스트가 preview host handshake 또는 surface health check를 수행한다.
8. binding을 저장한다.
9. 사용자가 도구를 열면 launch URL에 `previewUrl`, `previewAppId`, `workspaceRoot`를 포함한다.

`presetTooling` composition 예:

```ts
import { createBrowserDesignTooling } from '@collab/app-design-tooling/composition';
import { createGeneratedToolRegistry } from '@collab/app-design-tooling/generated';

export const presetTooling = createBrowserDesignTooling({
  env: import.meta.env,
  registry: createGeneratedToolRegistry(),
  bindingStore: createBrowserToolBindingStore(),
});
```

launch URL 규칙:

```text
{toolBaseUrl}?previewUrl={surfaceUrl}&previewAppId={surface.appId}&workspaceRoot={workspaceRoot}
```

manifest에 required interface가 있어도 해당 surface가 capability를 제공하지 않으면 도구 열기 버튼은 비활성화한다. URL만 부족한 경우는 `needs-configuration`으로 표시한다.

## 도메인 모델 확장

### Preview Host Options

```ts
export type PreviewHostOptions = {
  appId: string;
  allowedOrigins: string[];
  capabilities?: PreviewCapability[];
  targetSelectors?: {
    component?: string;
    slot?: string;
    semantic?: string;
  };
};
```

### Target Descriptor

```ts
export type PreviewTargetDescriptor = {
  selector: string;
  instanceSelector?: string;
  label: string;
  source: 'data-component' | 'data-slot' | 'semantic';
  nodeId?: string;
  targetKind?: PreviewSelectionTarget['targetKind'];
  parentSelector?: string;
  editable?: boolean;
};
```

### Installed Host

```ts
export type InstalledPreviewHost = {
  appId: string;
  dispose(): void;
};
```

## Application Ports

### Inbound Port

```ts
export type PreviewHostPort = {
  handleRequest(request: DesignPreviewRequest): DesignPreviewResponse;
  setInteractionMode(mode: PreviewInteractionMode): void;
  dispose(): void;
};
```

### Outbound Ports

```ts
export type PreviewTargetRegistryPort = {
  editableNodeIds(): string[];
  targetFromElement(element: Element): PreviewSelectionTarget | null;
  resolveSelector(nodeId?: string, selector?: string): string | undefined;
};
```

```ts
export type PreviewMeasurementPort = {
  measureTarget(input: { nodeId?: string; selector?: string }): PreviewMeasurement;
  measureElement(target: PreviewSelectionTarget, element: Element): PreviewMeasurement;
  documentSize(): PreviewDocumentSize;
};
```

```ts
export type PreviewOperationPort = {
  apply(operation: PreviewOperation): { matchCount: number };
  reset(operationIds?: string[]): { resetCount: number };
};
```

```ts
export type PreviewOriginPolicyPort = {
  allows(origin: string): boolean;
};
```

```ts
export type PreviewEventPublisherPort = {
  ready(event: Extract<DesignPreviewHostEvent, { kind: 'ready' }>): void;
  hover(event: Extract<DesignPreviewHostEvent, { kind: 'hover' }>): void;
  selection(event: Extract<DesignPreviewHostEvent, { kind: 'selection' }>): void;
  documentSize(event: Extract<DesignPreviewHostEvent, { kind: 'document-size' }>): void;
};
```

## Application Use Cases

### `handle-preview-request`

역할:

- `DesignPreviewRequest`를 받아 `DesignPreviewResponse`를 만든다.
- request kind별로 target registry, measurement, operation port를 호출한다.
- domain/application 내부에는 DOM API를 두지 않는다.

처리 규칙:

| Request | 처리 |
|---|---|
| `handshake` | appId, supportedKinds, editableNodeIds, documentSize 반환 |
| `measure` | selector 또는 nodeId 기준 measurement 반환 |
| `apply` | preview operation 적용 후 measurement 반환 |
| `reset` | 적용된 preview operation reset |
| `set-interaction-mode` | select/use-product mode 전환 |

### `create-preview-host-event`

역할:

- ready, hover, selection, document-size event payload를 표준 shape로 생성한다.
- event factory는 app-specific event shape가 protocol을 벗어나지 않게 한다.

## Adapter 설계

### `post-message-host`

브라우저 `message` event를 수신하고 `PreviewHostPort`로 전달한다.

책임:

- origin 검증
- `isDesignPreviewRequest` guard 적용
- request 처리 결과를 `event.source.postMessage`로 응답
- cleanup 함수 제공

소유하지 않는 것:

- DOM selector 탐색
- preview operation 적용
- React lifecycle

### `dom-target-registry`

기본 DOM metadata 규칙을 제공한다.

기본 규칙:

| Attribute | 의미 |
|---|---|
| `data-component` | 편집 가능한 컴포넌트 root |
| `data-slot` | 컴포넌트 내부 구성 요소 |
| `data-design-preview-label` | 표시 label override |
| `data-design-preview-kind` | target kind override |
| `data-design-preview-editable="false"` | preview-only target |

예:

```tsx
<section data-component="dashboard-panel" data-design-preview-label="Dashboard panel">
  <h2 data-slot="panel-title">대시보드</h2>
  <button data-slot="primary-action">실행</button>
</section>
```

### `dom-measurement`

책임:

- `document.querySelectorAll`
- `getBoundingClientRect`
- `scrollIntoView`
- document scroll/offset/client size 계산

### `dom-operation-applier`

지원 operation:

| Operation | 처리 |
|---|---|
| `css-variable` | selected element style property override |
| `class-toggle` | class add/remove |
| `attribute-toggle` | attribute set/remove |
| `inline-style` | inline style set/reset |

중요:

- 모든 operation은 runtime preview 전용이다.
- source file mutation은 하지 않는다.
- reset을 위해 이전 값을 기록한다.

### `react-preview-host`

React lifecycle adapter다.

책임:

- mount 시 `installDesignPreviewHost` 호출
- unmount 시 `dispose`
- props 변경 시 재설치 또는 갱신

## Composition API

### Browser Host

```ts
export function installDesignPreviewHost(options: BrowserPreviewHostOptions): InstalledPreviewHost;
```

예상 options:

```ts
export type BrowserPreviewHostOptions = {
  appId: string;
  allowedOrigins: string[];
  selectors?: {
    component?: string;
    slot?: string;
    semantic?: string;
  };
  labelForElement?(element: Element): string | undefined;
  nodeIdForElement?(element: Element): string | undefined;
  targetKindForElement?(element: Element): PreviewSelectionTarget['targetKind'] | undefined;
  operationPolicy?: {
    allowInlineStyle?: boolean;
    allowClassToggle?: boolean;
    allowAttributeToggle?: boolean;
    allowCssVariable?: boolean;
  };
};
```

### React Host

```tsx
export function DesignPreviewHost(props: BrowserPreviewHostOptions): null;
```

패키지 export:

```json
{
  ".": "./dist/index.js",
  "./inbound": "./dist/inbound.js",
  "./read-model": "./dist/read-model.js",
  "./composition": "./dist/composition/index.js",
  "./react": "./dist/composition/react-preview-host.js"
}
```

## `agent-runtime-observer` 마이그레이션 방향

현재 `RuntimeDesignBridge`는 다음 책임을 모두 가진다.

- postMessage listener
- request dispatch
- response creation
- DOM target discovery
- DOM measurement
- hover overlay
- selection event
- operation apply/reset
- document size tracking

마이그레이션 후:

```tsx
import { DesignPreviewHost } from '@collab/app-design-preview/react';

export function RuntimeDesignBridge({ allowedOrigins }: { allowedOrigins: string[] }) {
  return (
    <DesignPreviewHost
      appId="agent-runtime-observer"
      allowedOrigins={allowedOrigins}
      labelForElement={agentRuntimeObserverLabelForElement}
      nodeIdForElement={agentRuntimeObserverNodeIdForElement}
      targetKindForElement={agentRuntimeObserverTargetKindForElement}
    />
  );
}
```

앱 전용으로 남길 것:

- `editableComponentRegistry`
- 앱 고유 label policy
- 앱 고유 target kind mapping
- 앱 고유 source apply/editable model contract

SDK로 이동할 것:

- protocol request handling
- response/event factory
- DOM measurement
- preview operation apply/reset
- interaction mode listener
- ready/document-size event publishing

## 사용자 흐름

1. 앱 개발자가 preview host를 설치한다.
2. 앱 DOM에 `data-component`, `data-slot`을 추가한다.
3. 앱 surface manifest에 제공 capability와 preview URL env key를 등록한다.
4. 도구 manifest에 required/optional interface와 launch URL env key를 등록한다.
5. preset 도구 탭에서 사용자가 도구와 앱 surface binding을 선택한다.
6. preset이 capability와 URL readiness를 확인한다.
7. 도구가 iframe에 앱을 열고 `handshake`를 보낸다.
8. 앱 host가 `editableNodeIds`, `supportedKinds`, `documentSize`를 응답한다.
9. select mode에서 hover/selection event가 도구로 전달된다.
10. 도구는 `measure`, `apply`, `reset` request로 미리보기 편집을 수행한다.

## 병렬 에이전트 아키텍처

이 작업은 SDK, manifest registry, preset UI, 앱 통합이 서로 다른 bounded context에 걸쳐 있으므로, 단일 작업 흐름보다 contract-first 병렬 구조가 적합하다.

### 권장 패턴

| 패턴 | 적용 방식 | 목적 |
|---|---|---|
| Lead orchestrator | 전체 contract, phase gate, 통합 순서 관리 | 병렬 작업 충돌 방지 |
| Contract-first agents | protocol, manifest schema, port interface를 먼저 확정 | 각 작업자가 독립 구현 가능 |
| Hexagonal lane split | domain/application/adapters/composition lane 분리 | 의존성 방향 유지 |
| Hub-and-spoke integration | lead가 shared contract를 hub로 두고 각 lane 결과를 병합 | UI/SDK/앱 통합 안정화 |
| Branch by abstraction | static registry와 generated registry를 동시에 유지 후 전환 | 기존 preset 기능 중단 방지 |
| Verification swarm | 각 lane별 unit/type/build/smoke 검증을 병렬 실행 | 회귀를 빠르게 탐지 |

### 에이전트 역할

| 에이전트 | 담당 범위 | 주요 산출물 |
|---|---|---|
| Architecture Lead | 전체 요구사항, contract freeze, merge order, 위험 관리 | port/schema 결정, phase gate checklist |
| Preview SDK Agent | `apps/components/design-preview` host SDK | host ports, DOM adapters, React wrapper |
| Tooling Manifest Agent | `apps/components/design-tooling` manifest registry | manifest schema, generated registry, binding store |
| Preset UX Agent | `apps/web/react/src/pages/preset/panels/tools` | 도구 상세 설정 UI, binding UX, readiness 표시 |
| Surface Integration Agent | `agent-runtime-observer` 소비자 전환 | SDK wrapper, app-specific label/node policy |
| Verification Agent | 테스트와 smoke 자동화 | unit/type/build/smoke 결과, regression report |
| Docs Agent | 사용 예시와 migration guide | SDK README, manifest 예제, preset 연결 문서 |

### 병렬 작업 순서

```text
Phase 0: Contract freeze
  Architecture Lead
    - preview protocol 변경 없음 확인
    - manifest schema 초안 확정
    - design-tooling port 변경 확정

Phase 1: Parallel foundation
  Preview SDK Agent
    - host port/use case/DOM adapter 구현
  Tooling Manifest Agent
    - manifest schema/generated registry 구현
  Preset UX Agent
    - 현재 read model 기반 상세 설정 UI skeleton 작성

Phase 2: Integration
  Surface Integration Agent
    - agent-runtime-observer RuntimeDesignBridge를 SDK 소비자로 축소
  Preset UX Agent
    - generated registry와 binding store 연결
  Tooling Manifest Agent
    - static registry fallback 유지하며 generated registry 기본화

Phase 3: Verification
  Verification Agent
    - design-preview unit/type/build
    - design-tooling unit/type/build
    - react preset type/build
    - agent-runtime-observer type/test/build
    - design-editor preview-host smoke

Phase 4: Documentation
  Docs Agent
    - 앱 개발자 설치 예시
    - `.collab.artifact/tools` 예시
    - preset 연결 절차
```

### 병렬 작업의 합류 조건

각 에이전트 lane은 다음 조건을 만족해야 다음 phase로 넘어간다.

| Lane | 합류 조건 |
|---|---|
| Preview SDK | `installDesignPreviewHost`가 handshake/measure/apply/reset/select mode를 처리한다. |
| Tooling Manifest | manifest를 `ToolDescriptor`/`ToolSurfaceDescriptor`로 변환하고 validation 실패를 설명할 수 있다. |
| Preset UX | registry가 static이든 generated든 같은 read model로 렌더링한다. |
| Surface Integration | `agent-runtime-observer`가 SDK wrapper를 사용해 기존 smoke를 통과한다. |
| Verification | 모든 affected package의 typecheck/test/build가 통과하거나 알려진 예외가 문서화된다. |

### 충돌 방지 규칙

- domain/application contract는 Architecture Lead 승인 전 변경하지 않는다.
- `design-preview` 작업자는 `design-tooling` manifest schema를 import하지 않는다.
- `design-tooling` 작업자는 DOM, React preview host 구현을 import하지 않는다.
- preset UI는 generated registry의 concrete file shape가 아니라 `DesignToolingPort` read model에 의존한다.
- 앱 surface는 `.collab.artifact/tools` manifest를 직접 읽지 않고, 자기 preview host와 editable model만 제공한다.

## 단계별 작업 계획

### 1단계: Host port와 use case 정의

작업:

- `PreviewHostPort` 작성
- target registry, measurement, operation, origin policy, event publisher port 작성
- `handle-preview-request` use case 작성
- `create-preview-host-event` use case 작성

검증:

- DOM 없는 unit test
- request kind별 response shape test
- error response test

### 2단계: DOM outbound adapters 작성

작업:

- `dom-target-registry`
- `dom-measurement`
- `dom-operation-applier`
- operation reset state 관리

검증:

- jsdom 또는 browser-based unit test
- `data-component`, `data-slot` target discovery test
- css-variable/class/attribute/inline-style apply/reset test

### 3단계: postMessage host adapter 작성

작업:

- `installPostMessagePreviewHost`
- origin allowlist 검증
- message listener install/dispose
- `event.source.postMessage` response

검증:

- allowed origin request만 처리
- disallowed origin 무시
- dispose 후 listener 제거

### 4단계: Browser composition 작성

작업:

- `installDesignPreviewHost`
- default DOM adapters 조립
- ready event publish
- hover/click listener
- document-size observer
- cleanup 처리

검증:

- Playwright smoke 또는 browser unit test
- host install 후 handshake 가능
- hover/selection event 발생
- document-size event 발생

### 5단계: React wrapper 작성

작업:

- `DesignPreviewHost` 컴포넌트
- `useEffect` install/dispose
- package `./react` export 추가

검증:

- React typecheck
- mount/unmount cleanup test

### 6단계: `agent-runtime-observer` 소비자로 전환

작업:

- `RuntimeDesignBridge`를 SDK wrapper로 축소
- 앱 고유 selector/label/kind policy만 남김
- 기존 smoke 유지

검증:

- `npm --prefix tools/agent-runtime-observer run typecheck`
- `npm --prefix tools/agent-runtime-observer run test`
- `npm --prefix tools/design-editor run smoke:preview-host`

### 7단계: 문서와 예제 추가

작업:

- `apps/components/design-preview/README.md`
- React 사용 예시
- vanilla install 예시
- surface adapter 등록 예시
- `data-component`, `data-slot` 작성 규칙

검증:

- 예시 코드 typecheck 가능 여부 확인

### 8단계: 선언형 tool/surface manifest 도입

작업:

- `.collab.artifact/tools/` 예시 manifest 추가
- `tool-manifest`, `tool-binding` domain model 추가
- manifest validation use case 추가
- generated registry script 작성
- generated registry adapter 작성

검증:

- manifest schema validation test
- generated registry snapshot test
- capability matching test

### 9단계: preset 도구 상세 설정 전환

작업:

- `presetTooling`이 generated/artifact registry를 우선 사용하도록 변경
- browser binding store 추가
- 도구별 surface 선택, URL readiness, interface readiness, 연결 테스트 UI 추가
- static registry fallback 유지

검증:

- `npm --prefix apps/web/react run typecheck`
- `npm --prefix apps/web/react run build`
- URL 미설정 시 `needs-configuration` 표시
- capability 불일치 시 도구 열기 비활성화

### 10단계: 병렬 통합과 smoke 검증

작업:

- Preview SDK, Tooling Manifest, Preset UX, Surface Integration lane 병합
- `agent-runtime-observer` surface manifest를 기본 예시로 연결
- `design-editor` 도구 manifest를 기본 예시로 연결
- 기존 static registry 의존을 fallback으로 축소

검증:

- `npm --prefix apps/components/design-preview run typecheck`
- `npm --prefix apps/components/design-preview run test`
- `npm --prefix apps/components/design-tooling run typecheck`
- `npm --prefix apps/components/design-tooling run test`
- `npm --prefix apps/web/react run typecheck`
- `npm --prefix apps/web/react run build`
- `npm --prefix tools/agent-runtime-observer run typecheck`
- `npm --prefix tools/agent-runtime-observer run test`
- `npm --prefix tools/design-editor run smoke:preview-host`

## 완료 기준

- 사용자가 앱 코드에 `installDesignPreviewHost` 또는 `<DesignPreviewHost />`를 추가해 preview host를 설치할 수 있다.
- 앱 DOM에 `data-component`, `data-slot`만 추가해도 기본 selection/hover/measure가 동작한다.
- `design-editor`가 새 SDK 기반 앱에 `handshake`, `measure`, `apply`, `reset`, `set-interaction-mode`를 수행할 수 있다.
- `agent-runtime-observer`의 기존 preview-host smoke가 SDK 전환 후에도 통과한다.
- domain/application은 DOM, React, browser global에 의존하지 않는다.
- adapters/composition만 DOM, React, `window`, `document`, `postMessage`를 사용한다.
- 다른 앱 surface adapter가 `design-preview-host` capability를 제공하면 preset 도구 탭에서 같은 연결 흐름에 참여할 수 있다.
- `.collab.artifact/tools/` manifest만 추가해도 preset 도구 탭에서 새 도구나 앱 surface가 후보로 노출된다.
- preset 도구 상세 설정에서 사용자가 도구와 앱 surface binding을 선택/저장/재사용할 수 있다.
- `design-editor`와 `agent-runtime-observer`의 기본 연결은 static 하드코딩이 아니라 manifest/generated registry 경로로 구성된다.
- capability mismatch, URL 미설정, preview host handshake 실패가 각각 다른 readiness 상태로 표현된다.
- 병렬 작업 lane별 산출물이 `DesignToolingPort`, preview protocol, manifest schema 같은 contract를 통해 통합된다.

## 검증 명령

```sh
npm --prefix apps/components/design-preview run typecheck
npm --prefix apps/components/design-preview run test
npm --prefix apps/components/design-preview run build

npm --prefix apps/components/design-tooling run typecheck
npm --prefix apps/components/design-tooling run test
npm --prefix apps/components/design-tooling run build

npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run build

npm --prefix tools/agent-runtime-observer run typecheck
npm --prefix tools/agent-runtime-observer run test

npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run smoke:preview-host
```

구조 점검:

```sh
python3 resources/artifacts/agents/refactor/skill/hexagonal-project-structure/scripts/check_hexagonal_structure.py apps/components/design-preview

rg "import\\.meta|window\\.|document\\." apps/components/design-preview/domain apps/components/design-preview/application
rg "from ['\\\"].*(adapters|composition)" apps/components/design-preview/application
rg "from ['\\\"](react|@/|.*\\.tsx)" apps/components/design-preview/domain

python3 resources/artifacts/agents/refactor/skill/hexagonal-project-structure/scripts/check_hexagonal_structure.py apps/components/design-tooling
rg "window\\.|document\\.|localStorage" apps/components/design-tooling/domain apps/components/design-tooling/application
```

## 후속 확장

- manifest 기반 preview surface discovery
- custom element 기반 `<collab-design-preview-host>`
- non-React framework 예제
- shadow DOM target discovery
- iframe handshake 기반 health check
- source apply approval capability와 preview host capability의 readiness 통합
- selected target anatomy export
