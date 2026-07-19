# Preset Tool Interface Adapter Architecture Plan

작성일: 2026-07-11

## 목적

`apps/web/react/src/pages/preset/`의 `도구` 탭을 특정 로컬 앱 조합을 여는 고정 실행기가 아니라, 사용자가 작업에 필요한 도구를 선택하고 그 도구가 요구하는 인터페이스를 현재 작업 환경에 연결할 수 있는 도구 허브로 전환한다.

현재 구현은 `design-editor`를 열 때 `agent-runtime-observer` preview URL을 직접 조합하는 방식에 가깝다. 목표 구조에서는 `agent-runtime-observer`와 `design-editor`의 연동 코드가 기본 전제로 깔리지 않는다. 두 앱의 조합은 첫 번째 검증 사례일 뿐이며, 다른 애플리케이션도 같은 도구 인터페이스를 구현하면 `preset`의 도구 탭에서 동일한 방식으로 사용할 수 있어야 한다.

## 핵심 요구사항

1. `preset`의 도구 탭은 도구가 요구하는 인터페이스를 사용자에게 설명해야 한다.
2. 사용자는 현재 작업 환경이 그 인터페이스를 충족하는지 확인할 수 있어야 한다.
3. 도구는 필요할 때 선택적으로 연결되어야 하며, 특정 앱 연동이 기본으로 강제되어서는 안 된다.
4. `agent-runtime-observer`와 `design-editor`는 기본 결합 코드가 아니라 등록 가능한 예시 어댑터로 다룬다.
5. 도구 탭 UI는 React preset의 설정 UI 패턴을 유지한다.
6. 구조는 `hexagonal-project-structure` 스킬의 domain/application/adapters/composition 분리 규칙을 따른다.

## 현재 문제

현재 `ToolsPanel`은 다음 책임을 동시에 가진다.

| 책임 | 현재 위치 | 문제 |
|---|---|---|
| 도구 목록 정의 | `apps/web/react/src/pages/preset/panels/tools/ToolsPanel.tsx` | UI 컴포넌트가 registry 역할까지 수행한다. |
| launch URL 생성 | 같은 파일의 `designEditorUrl()` | URL 조합 정책이 UI에 들어 있다. |
| 대상 앱 지정 | `DEFAULT_AGENT_RUNTIME_OBSERVER_URL` | `agent-runtime-observer`가 기본 target처럼 고정된다. |
| 환경 변수 해석 | `import.meta.env` 직접 사용 | Vite 환경이 application 정책으로 섞인다. |
| preview protocol 전제 | `previewUrl` query 조합 | 도구가 요구하는 인터페이스가 명시적으로 모델링되지 않는다. |

이 구조는 첫 번째 도구를 여는 데에는 단순하지만, 다음 상황에서 확장성이 떨어진다.

- `design-editor`를 다른 앱에 연결하려는 경우
- 다른 도구가 `postMessage`가 아닌 MCP, HTTP, 파일, workspace contract를 요구하는 경우
- 도구가 여러 개의 인터페이스를 선택적으로 요구하는 경우
- 현재 작업 환경이 준비되지 않았을 때 사용자에게 무엇이 부족한지 설명해야 하는 경우
- React preset UI가 도구별 구현 세부사항을 계속 알게 되는 경우

## 설계 원칙

### 1. 도구와 대상 앱을 분리한다

`design-editor`는 도구이고, `agent-runtime-observer`는 도구가 사용할 수 있는 preview surface 중 하나다.

```text
Tool
  design-editor

Tool interface
  design-preview-host
  editable-design-model
  source-apply-approval

Surface
  agent-runtime-observer
  future-app-a
  future-app-b
```

`preset`은 이 셋을 직접 결합하지 않고, registry와 use case가 반환하는 read model을 렌더링한다.

### 2. 도구 탭은 실행 버튼보다 인터페이스 준비 상태를 먼저 보여준다

사용자는 다음 내용을 확인할 수 있어야 한다.

| 화면 정보 | 설명 |
|---|---|
| 도구 이름 | 예: 디자인 편집기 |
| 도구 목적 | 무엇을 도와주는지 |
| 필요한 인터페이스 | 예: Live preview host, 선택 가능한 요소, preview operation apply |
| 선택 가능한 대상 | 현재 작업 환경에서 연결 가능한 앱 또는 surface |
| 준비 상태 | 사용 가능, 설정 필요, 실행 중 아님, 권한 필요, 검증 실패 |
| 연결 액션 | 열기, 연결 확인, 설정 열기, 문서 보기 |

### 3. 기본 연동은 금지하고, 등록 가능한 어댑터만 둔다

`agent-runtime-observer + design-editor` 조합은 자동으로 끼워 넣는 기본값이 아니라, 다음 조건을 만족할 때만 사용 가능한 조합으로 표시한다.

- `design-editor` tool adapter가 등록되어 있음
- `agent-runtime-observer` surface adapter가 등록되어 있음
- 두 adapter가 `design-preview-host` 인터페이스를 공유함
- 환경에서 URL 또는 discovery source를 해석할 수 있음
- 사용자가 해당 조합을 선택함

### 4. 헥사고날 경계를 지킨다

도메인은 순수 계약과 상태 판단만 가진다.

Application은 port를 통해 registry와 환경 정보를 읽는다.

Adapters는 Vite env, URL, browser window, postMessage, static registry 같은 기술 세부사항을 번역한다.

Composition은 React 앱에서 사용할 실제 조합을 만든다.

## 권장 모듈 배치

`apps/web/shared/tool-adapters`와 `apps/web/shared/design-preview` 대신, 기능 모듈로 분리한다.

```text
apps/components/design-preview/
  domain/
    preview-protocol/
    preview-capability/
  application/
    ports/
      inbound/
      outbound/
    use-cases/
      create-preview-request/
      validate-preview-message/
      describe-preview-interface/
  adapters/
    inbound/
      post-message-client/
      post-message-host/
  composition/
    browser-preview-channel.ts
  inbound.ts
  read-model.ts
  index.ts

apps/components/design-tooling/
  domain/
    tool/
    tool-interface/
    preview-surface/
    launch/
  application/
    ports/
      inbound/
      outbound/
    use-cases/
      list-tool-catalog/
      list-compatible-surfaces/
      resolve-tool-interface-readiness/
      resolve-tool-launch/
  adapters/
    inbound/
      react-preset/
    outbound/
      static-registry/
      runtime-env/
      browser-launch/
  composition/
    browser-design-tooling.ts
  inbound.ts
  read-model.ts
  index.ts
```

### 왜 `apps/components`인가

`apps/web/shared`는 현재 display, layout, navigation, style token 같은 웹 UI 공유물 중심이다. 도구 인터페이스, launch 정책, preview protocol은 단순 UI 자산이 아니라 여러 앱과 도구가 공유하는 기능 계약이므로 독립적인 feature module이 더 적절하다.

`apps/components/*`에는 이미 hexagonal shape를 가진 모듈들이 존재한다.

```text
apps/components/admin/
apps/components/board/
apps/components/chat-gateway/
```

따라서 `design-preview`와 `design-tooling`도 같은 규칙을 따르면 public facade, composition export, adapter 격리가 명확해진다.

## 모듈 책임

### `apps/components/design-preview`

preview host와 preview client 사이의 표준 계약을 제공한다.

소유한다.

- `DESIGN_PREVIEW_PROTOCOL`
- request/response/event 타입
- `PreviewSelectionTarget`
- `PreviewOperation`
- `PreviewMeasurement`
- `PreviewCapability`
- protocol type guard
- postMessage client/host adapter의 port 계약

소유하지 않는다.

- 특정 앱의 selector registry
- 특정 도구의 URL 조합
- source apply 계획
- React preset UI
- `agent-runtime-observer` 전용 editable model

Public facade 예시:

```text
apps/components/design-preview/
  index.ts
  inbound.ts
  read-model.ts
  composition/index.ts
```

외부 소비자는 다음처럼 가져온다.

```ts
import {
  DESIGN_PREVIEW_PROTOCOL,
  isDesignPreviewRequest,
  isDesignPreviewResponse,
} from '@collab/app-design-preview';
```

외부에서 다음 import는 금지한다.

```ts
@collab/app-design-preview/domain/**
@collab/app-design-preview/application/**
@collab/app-design-preview/adapters/**
```

### `apps/components/design-tooling`

도구와 작업 환경 사이의 연결 정책을 제공한다.

소유한다.

- tool catalog
- tool interface descriptor
- surface descriptor
- compatibility matching
- readiness 상태 판단
- launch target 생성 use case
- React preset에 넘길 read model

소유하지 않는다.

- React 컴포넌트 구현
- `window.open` 직접 호출 정책
- 개별 앱 preview host 구현
- MCP tool 실행
- source file mutation

## 핵심 도메인 모델

### Tool

```ts
export type ToolDescriptor = {
  id: string;
  label: string;
  description: string;
  version: string;
  kind: 'design' | 'runtime' | 'document' | 'automation' | 'custom';
  requiredInterfaces: ToolInterfaceRequirement[];
  optionalInterfaces?: ToolInterfaceRequirement[];
};
```

### Tool Interface

```ts
export type ToolInterfaceRequirement = {
  id: string;
  label: string;
  capability:
    | 'design-preview-host'
    | 'selectable-elements'
    | 'preview-operation-apply'
    | 'editable-design-model'
    | 'source-apply-approval'
    | 'mcp-tool-call'
    | 'workspace-context';
  required: boolean;
};
```

### Surface

```ts
export type ToolSurfaceDescriptor = {
  id: string;
  appId: string;
  label: string;
  url?: string;
  providedInterfaces: ToolProvidedInterface[];
};
```

### Readiness

```ts
export type ToolInterfaceReadiness =
  | { status: 'ready'; message: string }
  | { status: 'needs-configuration'; message: string; actionId?: string }
  | { status: 'not-running'; message: string; actionId?: string }
  | { status: 'unsupported'; message: string }
  | { status: 'blocked'; message: string };
```

### Launch Target

```ts
export type ToolLaunchTarget = {
  toolId: string;
  surfaceId?: string;
  url: string;
  external: boolean;
  requiredInterfaces: ToolInterfaceReadiness[];
};
```

## Application Use Cases

### `list-tool-catalog`

도구 목록과 각 도구가 요구하는 인터페이스를 반환한다.

입력:

- workspace context
- active environment
- registered tools

출력:

- `ToolCatalogReadModel[]`

React preset은 이 read model만 렌더링한다.

### `list-compatible-surfaces`

도구가 요구하는 인터페이스를 제공할 수 있는 surface를 찾는다.

예:

```text
design-editor requires design-preview-host
agent-runtime-observer provides design-preview-host
=> compatible
```

하지만 compatibility는 자동 launch를 의미하지 않는다. 사용자가 선택할 수 있는 후보로만 표시한다.

### `resolve-tool-interface-readiness`

도구와 surface의 현재 준비 상태를 판단한다.

예:

| 상태 | 예시 |
|---|---|
| ready | preview URL 존재, required capability 충족 |
| needs-configuration | URL 미설정 |
| not-running | localhost 포트 응답 없음 |
| unsupported | surface가 필요한 capability를 제공하지 않음 |
| blocked | source apply approval이 필요하지만 승인 없음 |

### `resolve-tool-launch`

선택된 도구와 surface 조합으로 실제 launch target을 만든다.

중요한 규칙:

- 도구가 요구하지 않는 query param을 임의로 붙이지 않는다.
- 특정 앱 ID를 hardcode하지 않는다.
- URL 생성은 domain이 아니라 application + outbound adapter를 통해 수행한다.
- browser open은 UI 또는 browser-launch adapter가 수행한다.

## Adapter 설계

### Static Registry Adapter

초기 단계에서는 정적 registry로 충분하다.

```text
adapters/outbound/static-registry/
  static-tool-registry.ts
  static-surface-registry.ts
```

여기에 `design-editor`와 `agent-runtime-observer`를 등록하되, 기본 결합으로 쓰지 않는다.

### Runtime Env Adapter

Vite env와 localStorage 같은 환경 의존 값을 읽는다.

```text
adapters/outbound/runtime-env/
  vite-design-tooling-env.ts
```

여기에서만 다음 값을 읽는다.

- `VITE_DESIGN_EDITOR_URL`
- `VITE_AGENT_RUNTIME_OBSERVER_URL`
- `VITE_WORKSPACE_ROOT`

Application과 UI 컴포넌트는 `import.meta.env`를 직접 읽지 않는다.

### React Preset Inbound Adapter

React preset에 맞는 view model을 만든다.

```text
adapters/inbound/react-preset/
  preset-tool-view-model.ts
```

이 adapter는 UI 용어와 상태 라벨을 한글로 번역한다.

예:

```ts
export type PresetToolEntry = {
  id: string;
  label: string;
  description: string;
  interfaceSummary: string;
  readinessLabel: string;
  readinessTone: 'ready' | 'warning' | 'blocked' | 'neutral';
  compatibleSurfaces: PresetToolSurfaceEntry[];
  primaryAction?: PresetToolAction;
};
```

## React Preset UI 방향

도구 탭은 “설치된 도구 목록”만 보여주는 화면이 아니다. 도구가 작업 환경과 어떤 인터페이스로 연결되는지 보여주는 화면이어야 한다.

### 권장 화면 구조

```text
도구
  작업 도구
    디자인 편집기
      필요한 인터페이스
        - Live preview host
        - 요소 선택
        - 미리보기 변경 적용
      연결 가능한 대상
        - Agent Runtime Observer
          상태: 설정 필요 / 사용 가능 / 실행 중 아님
      액션
        - 연결 확인
        - 열기
        - 설정

  작업 환경 인터페이스
    현재 workspace가 제공하는 인터페이스 목록
    부족한 인터페이스
    설정 가이드
```

### 사용자 흐름

1. 사용자가 `preset > 도구` 탭을 연다.
2. 도구 목록에서 `디자인 편집기`를 본다.
3. 도구가 요구하는 인터페이스를 확인한다.
4. 연결 가능한 surface 목록을 확인한다.
5. 필요한 경우 URL 또는 workspace root 설정을 보완한다.
6. 연결 확인을 실행한다.
7. 준비 상태가 `ready`가 되면 도구를 연다.

### 금지할 UI 동작

- `도구` 탭 진입 시 자동으로 `design-editor`와 `agent-runtime-observer`를 결합하지 않는다.
- `agent-runtime-observer` URL이 없는데 임의 기본값을 조용히 사용하지 않는다.
- 연결 실패를 일반적인 “열기 실패”로 뭉뚱그리지 않는다.
- 도구별 private query param을 UI 컴포넌트에 직접 둔다.

## `agent-runtime-observer`와 `design-editor`의 위치

이 둘은 초기 검증용 등록 어댑터다.

### `design-editor` tool adapter

제공 위치:

```text
apps/components/design-tooling/adapters/outbound/static-registry/design-editor-tool.ts
```

역할:

- 도구 이름과 설명 제공
- 필요한 interface 선언
- launch URL template 제공
- `design-preview-host` surface가 있을 때만 preview URL param 생성

필요한 인터페이스:

| Interface | Required | 설명 |
|---|---|---|
| `design-preview-host` | true | iframe preview host와 통신 |
| `selectable-elements` | true | 요소 hover/click 선택 |
| `preview-operation-apply` | true | reversible preview operation 적용 |
| `editable-design-model` | false | 정교한 디자인 설정과 source plan에 필요 |
| `source-apply-approval` | false | source apply 후보 검토에 필요 |

### `agent-runtime-observer` surface adapter

제공 위치:

```text
apps/components/design-tooling/adapters/outbound/static-registry/agent-runtime-observer-surface.ts
```

역할:

- preview surface 정보 제공
- 어떤 tool interface를 제공하는지 선언
- URL은 env adapter에서 받은 값으로 주입

제공 인터페이스:

| Interface | 설명 |
|---|---|
| `design-preview-host` | `RuntimeDesignBridge`가 postMessage protocol 처리 |
| `selectable-elements` | `data-component`, `data-slot`, semantic target 선택 |
| `preview-operation-apply` | CSS variable, class, attribute, inline style preview |
| `editable-design-model` | 현재 pilot editable model |
| `source-apply-approval` | approval-gated source apply 흐름 |

중요: 이 adapter가 등록되어 있어도 자동 연결하지 않는다. 사용자가 `design-editor`의 target으로 선택해야 한다.

## Preview Protocol 이동 계획

현재 중복되어 있는 protocol 타입은 `apps/components/design-preview`로 승격한다.

이동 대상:

- `DESIGN_PREVIEW_PROTOCOL`
- `PreviewInteractionMode`
- `DesignPreviewRequest`
- `DesignPreviewResponse`
- `DesignPreviewHostEvent`
- `PreviewSelectionTarget`
- `PreviewOperation`
- `PreviewMeasurement`
- type guard 함수

변경 후:

```text
tools/design-editor/src/preview/previewMessages.ts
  -> shared facade import 또는 compatibility wrapper

tools/agent-runtime-observer/src/design-preview-host/previewMessageProtocol.ts
  -> shared facade import 또는 compatibility wrapper
```

최종적으로 외부 소비자는 public facade만 사용한다.

```ts
import type {
  DesignPreviewRequest,
  DesignPreviewResponse,
} from '@collab/app-design-preview';
```

## Public Facade 정책

### `@collab/app-design-preview`

허용 export:

```json
{
  ".": "./dist/index.js",
  "./inbound": "./dist/inbound.js",
  "./read-model": "./dist/read-model.js",
  "./composition": "./dist/composition/index.js"
}
```

금지:

- `./domain/*`
- `./application/*`
- `./adapters/*`

### `@collab/app-design-tooling`

허용 export:

```json
{
  ".": "./dist/index.js",
  "./inbound": "./dist/inbound.js",
  "./read-model": "./dist/read-model.js",
  "./composition": "./dist/composition/index.js"
}
```

`react/preset`은 `composition` 또는 inbound adapter read model만 사용한다.

## 단계별 작업 계획

### 1단계: 계약 모듈 생성

작업:

- `apps/components/design-preview` 생성
- `apps/components/design-tooling` 생성
- `package.json`, `tsconfig.json`, public facade 작성
- domain/read-model 타입 초안 작성

검증:

- 두 모듈 typecheck
- root export가 internal file을 노출하지 않는지 확인

### 2단계: Preview protocol 승격

작업:

- design preview protocol 타입을 `apps/components/design-preview`로 이동
- `tools/design-editor` import 교체
- `agent-runtime-observer` import 교체
- 기존 파일은 compatibility wrapper로 남기거나 제거

검증:

- `npm --prefix tools/agent-runtime-observer run typecheck`
- `npm --prefix tools/design-editor run typecheck`
- preview host smoke

### 3단계: Tool interface 모델링

작업:

- `ToolDescriptor`
- `ToolInterfaceRequirement`
- `ToolSurfaceDescriptor`
- `ToolInterfaceReadiness`
- `ToolLaunchTarget`
- `ToolCatalogReadModel`
- use case port 작성

검증:

- use case 단위 테스트
- compatibility matching 테스트

### 4단계: 정적 registry와 env adapter 구현

작업:

- `design-editor` tool adapter 등록
- `agent-runtime-observer` surface adapter 등록
- Vite env adapter 작성
- launch URL resolver 작성

검증:

- URL이 UI 컴포넌트가 아니라 use case를 통해 생성되는지 확인
- URL 미설정/실행 중 아님/unsupported 상태 테스트

### 5단계: React preset 도구 탭 전환

작업:

- `ToolsPanel`에서 hardcoded `TOOLS` 제거
- `design-tooling` composition을 통해 read model 로드
- 도구 인터페이스, readiness, compatible surface UI 추가
- 기존 `stm-*` 스타일 패턴 유지

검증:

- `npm --prefix apps/web/react run typecheck`
- `npm --prefix apps/web/react run build`
- preset 도구 탭 visual smoke

### 6단계: 연결 확인 기능 추가

작업:

- surface URL health check port 정의
- browser 또는 HTTP adapter 구현
- 연결 확인 버튼 추가
- 실패 사유를 readiness로 표시

주의:

- health check는 launch와 분리한다.
- 연결 확인 실패가 도구 등록 실패를 의미하지 않는다.

### 7단계: 헥사고날 fitness check 추가

작업:

- domain에서 `window`, `document`, `URL`, `import.meta`, React import 금지 검색
- application에서 adapters/composition import 금지 검색
- 외부 deep import 금지 검색
- package exports 검토

초기에는 report-only로 둔다.

## 검증 명령

예상 명령:

```sh
npm --prefix apps/components/design-preview run typecheck
npm --prefix apps/components/design-tooling run typecheck
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run build
npm --prefix tools/agent-runtime-observer run typecheck
npm --prefix tools/agent-runtime-observer run test
npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run smoke:preview-host
```

구조 점검:

```sh
python resources/artifacts/agents/refactor/skill/hexagonal-project-structure/scripts/check_hexagonal_structure.py apps/components/design-preview
python resources/artifacts/agents/refactor/skill/hexagonal-project-structure/scripts/check_hexagonal_structure.py apps/components/design-tooling
```

금지 import 검색:

```sh
rg "from ['\\\"].*(adapters|composition)" apps/components/design-tooling/application
rg "from ['\\\"](react|@/|.*\\.tsx)" apps/components/design-tooling/domain
rg "import\\.meta|window\\.|document\\." apps/components/design-tooling/domain apps/components/design-tooling/application
```

## 완료 기준

- `preset` 도구 탭에서 도구가 요구하는 인터페이스가 명시적으로 보인다.
- `agent-runtime-observer`와 `design-editor`가 자동 결합되지 않는다.
- 사용자가 target surface를 선택하거나 설정해야 launch가 가능하다.
- URL 생성은 `ToolsPanel`이 아니라 `design-tooling` use case/composition에서 수행된다.
- preview protocol 타입은 `design-preview` public facade에서 소비된다.
- `agent-runtime-observer`는 preview surface adapter로 등록되며, 특정 도구에 종속되지 않는다.
- `design-editor`는 preview-capable surface를 대상으로 실행 가능한 tool adapter로 등록된다.
- 다른 앱이 `design-preview-host` 인터페이스를 제공하면 같은 도구 탭 흐름에 추가될 수 있다.

## 남은 의사결정

| 항목 | 선택지 | 권장 |
|---|---|---|
| registry source | 정적 registry, manifest 파일, MCP discovery | 첫 단계는 정적 registry |
| health check 방식 | HTTP fetch, iframe handshake, user-provided status | preview 도구는 iframe handshake 우선 |
| package 위치 | `apps/components`, `generic-sub-domain`, `apps/web/shared` | `apps/components` |
| agent-runtime-observer 노출 방식 | 기본 target, optional surface adapter | optional surface adapter |
| design-editor 노출 방식 | 단일 open button, interface-aware launch | interface-aware launch |

## 후속 확장

이 구조가 자리 잡으면 다음 확장이 가능하다.

- React 앱 자체를 preview surface로 등록
- 문서 편집기, 리포트 뷰어 같은 비디자인 도구도 `ToolInterfaceRequirement`로 표현
- MCP 기반 도구 discovery 추가
- workspace별 tool availability 정책 추가
- 팀 preset에서 허용 도구와 인터페이스 권한 제어
- 도구별 설치/실행/연결 상태를 같은 readiness 모델로 통합
