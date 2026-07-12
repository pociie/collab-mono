# Tool Runtime Display Preferences Sync Plan

## 목적

`apps/web/react/src/pages/preset/`의 디자인 설정에서 변경한 테마, 색상, 글꼴, 글자 크기 등의 표시 설정을 `tools/`에 설치되어 실행 중인 도구에 실시간으로 전파한다.

현재 설치 대상으로 다루는 도구는 다음과 같다.

- `tools/design-editor`
- `tools/agent-runtime-observer`

이 계획은 기존 `apps/components/design-tooling`의 책임을 재정의한다. 해당 모듈은 더 이상 design-editor 전용 tooling이 아니라, preset에서 설치한 도구의 catalog, binding, settings, launch, running session, display preference propagation을 관리하는 도구 런타임 모듈로 확장한다.

## 목표

- `apps/components/design-tooling`을 책임에 맞는 이름과 구조로 정리한다.
- 권장 모듈명은 `apps/components/tool-runtime`, 패키지명은 `@collab/app-tool-runtime`이다.
- 기존 import 호환을 위해 첫 단계에서는 `@collab/app-design-tooling` re-export 또는 compatibility package를 유지한다.
- `display-system`은 디자인 설정의 source of truth로 유지한다.
- `tool-runtime`은 설치된 도구와 실행 중인 도구 창을 display-system target으로 등록하고, 변경 이벤트를 전파하는 오케스트레이터가 된다.
- 도구가 실행 중이면 `postMessage`로 변경된 display preferences를 즉시 반영한다.
- 도구가 실행 전이면 launch URL에 현재 display preferences를 주입한다.
- 도구가 preset을 통해 열리지 않았더라도 opener 또는 parent와 handshake가 가능하면 display preferences를 요청하고 동기화할 수 있게 한다.
- `design-editor`가 live preview iframe을 포함하는 경우, preset에서 받은 display preferences를 iframe preview application으로 forward한다.

## 현재 구조 요약

현재 preset 도구 탭은 다음 흐름으로 동작한다.

```text
apps/web/react/src/pages/preset/panels/tools/presetTooling.ts
  -> createBrowserDesignTooling({ env: import.meta.env })
  -> @collab/app-design-tooling/composition
  -> generated tool registry
  -> localStorage binding store
  -> localStorage settings store
  -> launch resolver
```

현재 display-system은 이미 다음 기능을 제공한다.

- display preferences domain model
- document root `data-theme`, `data-color-theme`, `data-font-family`, `data-font-scale` 적용
- localStorage 저장
- URL query encode/decode
- `postMessage` bridge message
- target registry
- `DisplaySystemProvider`, `useDisplaySystem`

현재 부족한 부분은 다음이다.

- 설치된 도구와 실행 중인 도구 session 모델이 분리되어 있지 않다.
- `ToolsPanel`이 직접 `window.open`, display target 등록, launch URL 보강을 수행한다.
- 도구 앱이 부팅 시 opener 또는 parent에게 최신 display preferences를 자동 요청하는 helper가 없다.
- preset이 도구의 handshake를 받아 설치된 도구인지 확인하고 target으로 등록하는 tool-runtime inbound adapter가 없다.
- `design-editor`와 `agent-runtime-observer`의 CSS가 display-system token을 충분히 사용하지 않으면 설정 변경이 UI에 부분적으로만 반영될 수 있다.

## 책임 분리

### display-system

`apps/components/display-system`은 다음만 책임진다.

- display preferences schema와 validation
- display preferences 저장과 적용
- CSS variable/token stylesheet 제공
- URL launch context encode/decode
- display bridge message 정의와 처리
- 등록된 target으로 display preferences publish

display-system은 다음을 알지 않는다.

- 어떤 도구가 설치되었는지
- 어떤 toolId가 있는지
- 어떤 surfaceId가 있는지
- 도구 실행 URL이나 설정 form

### tool-runtime

`apps/components/tool-runtime`은 다음을 책임진다.

- 도구 manifest registry
- 도구 설치 binding
- 도구별 settings snapshot
- 도구 실행 URL 생성
- 실행 중인 도구 session registry
- popup/window/iframe target 등록
- display-system target 연결
- tool handshake 수신
- 설치된 도구에 대한 display preferences propagation orchestration

tool-runtime은 display preferences 값을 직접 해석하지 않는다. 대신 `DisplaySystemPort`를 통해 현재 설정을 URL에 붙이고 target으로 broadcast한다.

### preset

`apps/web/react/src/pages/preset/`은 UI 소비자 역할만 가진다.

- 도구 목록 렌더링
- 설치/실행/비활성화/제거 버튼 제공
- 디자인 설정 UI 제공
- 사용자 액션을 `tool-runtime`과 `display-system`에 위임

## 목표 모듈 구조

```text
apps/components/tool-runtime/
  domain/
    tool/
      index.ts
      tool.ts
    tool-binding/
      index.ts
      tool-binding.ts
    tool-installation/
      index.ts
      tool-installation.ts
    tool-interface/
      index.ts
      tool-interface.ts
    tool-manifest/
      index.ts
      tool-manifest.ts
    tool-settings/
      index.ts
      tool-settings.ts
    tool-session/
      index.ts
      tool-session.ts
    tool-bridge/
      index.ts
      tool-bridge-message.ts
  application/
    ports/
      inbound/
        tool-runtime-port.ts
      outbound/
        runtime-env-port.ts
        tool-binding-store-port.ts
        tool-registry-port.ts
        tool-settings-store-port.ts
        tool-session-registry-port.ts
        tool-surface-health-port.ts
        tool-window-port.ts
    use-cases/
      list-tool-catalog/
      list-preset-tool-cards/
      install-tool/
      disable-tool/
      remove-tool/
      resolve-tool-launch/
      open-tool/
      register-tool-session/
      unregister-tool-session/
      synchronize-display-preferences-to-tools/
      handle-tool-runtime-handshake/
      validate-tool-manifest/
  adapters/
    inbound/
      react-preset/
        preset-tool-view-model.ts
      post-message-tool-bridge/
        post-message-tool-runtime-listener.ts
    outbound/
      browser-binding-store/
      browser-settings-store/
      browser-session-registry/
      browser-window/
      generated-registry/
      runtime-env/
      browser-launch/
  composition/
    browser-tool-runtime.ts
    react-tool-runtime.tsx
    index.ts
  generated/
    tool-registry.generated.ts
  index.ts
  inbound.ts
  read-model.ts
  package.json
  tsconfig.json
```

## Compatibility Strategy

1차 구현에서는 기존 소비자를 한 번에 모두 깨뜨리지 않는다.

```text
@collab/app-design-tooling
  -> @collab/app-tool-runtime re-export
```

또는 현재 디렉터리를 먼저 유지하고 내부 타입과 public facade 이름을 `ToolRuntime`으로 바꾼 뒤, 다음 단계에서 디렉터리와 패키지명을 이동한다.

권장 순서:

```text
1. 기존 design-tooling 내부에 ToolRuntime naming 도입
2. preset import를 @collab/app-tool-runtime으로 교체
3. compatibility export 유지
4. 안정화 후 apps/components/design-tooling 제거 또는 thin alias화
```

## Runtime Data Model

### Installed Binding

설치 상태는 저장 가능한 모델이다.

```ts
type ToolBinding = {
  id: string;
  toolId: string;
  surfaceId?: string;
  enabled: boolean;
  launchOverrides?: {
    toolBaseUrl?: string | null;
    surfaceUrl?: string | null;
  };
};
```

### Tool Settings Snapshot

도구 설정은 기존 `ToolSettingsSnapshot`을 유지한다.

```ts
type ToolSettingsSnapshot = {
  schemaVersion: 'collab-tool-settings/v1';
  toolId: string;
  surfaceId?: string;
  appId?: string;
  updatedAt: string;
  launch: {
    toolBaseUrl?: string | null;
    previewUrl?: string | null;
    workspaceRoot?: string | null;
    runId?: string | null;
    diagnostics?: boolean | null;
  };
  designEditor?: {
    selectedNodeId?: string | null;
    selectedTargetId?: string | null;
    selectedSelector?: string | null;
    viewportId?: string | null;
    interactionMode?: 'select' | 'use-product' | null;
  };
};
```

### Running Tool Session

실행 중인 도구는 저장 가능한 binding과 분리한다. `Window` 참조는 직렬화할 수 없으므로 memory registry에서만 관리한다.

```ts
type ToolRuntimeSession = {
  id: string;
  toolId: string;
  surfaceId?: string;
  origin: string;
  openedAt: string;
  lastSeenAt?: string;
  source: 'preset-open' | 'tool-handshake' | 'preview-frame';
};
```

session id 규칙:

```text
toolId--surfaceId--timestamp
toolId--global--timestamp
```

## Tool Runtime Port

목표 inbound port는 다음과 같다.

```ts
type ToolRuntimePort = {
  listToolCatalog(): ToolCatalogEntry[];
  listPresetToolEntries(): PresetToolEntry[];
  listPresetToolCards(): PresetToolCardEntry[];
  listToolBindings(): ToolBinding[];
  listRunningToolSessions(): ToolRuntimeSession[];

  installTool(input: { toolId: string; surfaceId?: string }): ToolSettingsSnapshot;
  disableTool(input: { toolId: string; surfaceId?: string }): void;
  removeTool(input: { toolId: string; surfaceId?: string }): void;

  readToolSettings(identity: ToolSettingsIdentity): ToolSettingsSnapshot | null;
  saveToolSettings(snapshot: ToolSettingsSnapshot): void;
  clearToolSettings(identity: ToolSettingsIdentity): void;

  resolveToolLaunch(input: {
    toolId: string;
    surfaceId?: string;
    settings?: ToolSettingsSnapshot | null;
  }): ToolLaunchReadModel;

  openTool(input: {
    toolId: string;
    surfaceId?: string;
    displayRuntime: DisplaySystemPort;
  }): ToolRuntimeSession | null;

  registerToolTarget(input: {
    toolId: string;
    surfaceId?: string;
    source: 'preset-open' | 'tool-handshake' | 'preview-frame';
    target: Window;
    origin: string;
    displayRuntime: DisplaySystemPort;
  }): ToolRuntimeSession;

  synchronizeDisplayPreferences(input: {
    displayRuntime: DisplaySystemPort;
  }): void;
};
```

## Display Sync Flow

### 실행 중인 도구

```text
preset 디자인 설정 변경
  -> displayRuntime.setPreferences()
  -> preset document root dataset 적용
  -> displayRuntime subscriber notify
  -> toolRuntime.synchronizeDisplayPreferences()
  -> running tool sessions target으로 display.preferences.changed 전송
  -> design-editor document root dataset 적용
  -> agent-runtime-observer document root dataset 적용
```

`displayRuntime.setPreferences()`가 이미 broadcast 기능을 가지고 있으므로, 핵심은 실행 중인 도구 session을 displayRuntime target registry에 빠짐없이 등록하는 것이다.

### 실행 전 도구

```text
preset 디자인 설정 변경
  -> displayRuntime storage에 저장
  -> 도구 열기
  -> toolRuntime.openTool()
  -> displayRuntime.appendPreferencesToUrl(toolUrl)
  -> toolSettings query 추가
  -> window.open()
  -> tool main에서 URL display preferences 적용
  -> tool main에서 opener에게 최신 설정 request
```

### 도구 handshake

도구가 preset에서 열렸든, 별도 URL로 열렸든 opener 또는 parent가 있으면 다음 handshake를 보낸다.

```ts
type ToolRuntimeBridgeMessage =
  | {
      channel: 'collab.tool-runtime';
      version: 1;
      type: 'tool.runtime.hello';
      toolId: string;
      surfaceId?: string;
      sessionId?: string;
    }
  | {
      channel: 'collab.tool-runtime';
      version: 1;
      type: 'tool.runtime.goodbye';
      toolId: string;
      surfaceId?: string;
      sessionId?: string;
    };
```

도구 부팅 시 권장 메시지 순서:

```text
tool.runtime.hello
display.preferences.request
```

preset의 tool-runtime listener는 `hello`를 받아 설치된 도구인지 확인하고 session registry에 등록한다. display-system listener는 `display.preferences.request`에 response한다.

## Tool Bootstrapping

`tools/design-editor`와 `tools/agent-runtime-observer`의 `main.tsx`는 다음 기능을 공통 helper로 사용한다.

```ts
import {
  getBrowserDisplayRuntime,
  startToolDisplayPreferencesClient,
} from '@collab/app-display-system/composition';
import { startToolRuntimeHandshake } from '@collab/app-tool-runtime/composition';

const displayRuntime = getBrowserDisplayRuntime();

startToolRuntimeHandshake({
  toolId: 'design-editor',
  displayRuntime,
});

startToolDisplayPreferencesClient({
  displayRuntime,
  requestInitialPreferences: true,
});
```

`agent-runtime-observer`는 standalone tool로 실행될 때:

```ts
startToolRuntimeHandshake({
  toolId: 'agent-runtime-observer',
  displayRuntime,
});
```

`design-editor` 내부 iframe preview로 실행될 때는 parent에게 display preferences request를 보낼 수 있어야 한다.

## Design Editor Preview Forwarding

`design-editor`는 preset에서 받은 display preferences를 live preview iframe으로 forward해야 한다.

현재 `PreviewFrame`은 이미 iframe으로 display preferences message를 전달하는 흐름이 있다. 이를 표준화한다.

```text
preset
  -> design-editor popup
    -> design-editor document 적용
    -> PreviewFrame iframe target 등록
    -> agent-runtime-observer iframe 적용
```

검증 포인트:

- design-editor popup 자체의 theme 변경
- iframe preview 내부의 theme 변경
- preview URL에 display prefs query 포함
- iframe이 늦게 로드되어도 request/response로 최신 설정 수신

## CSS Token 적용 범위

실시간 메시지가 도착해도 각 도구 CSS가 display-system token을 사용하지 않으면 시각 변화가 제한된다. 따라서 다음 파일을 점검한다.

```text
tools/design-editor/src/styles.css
tools/agent-runtime-observer/src/styles.css
```

우선 교체 대상:

- 배경색: `--bg`, `--bg-elev-1`, `--bg-elev-2`, `--bg-subtle`, `--bg-inset`
- 텍스트: `--fg`, `--fg-muted`, `--fg-subtle`, `--fg-strong`
- 경계선: `--border`, `--border-strong`, `--border-focus`
- 액션 색상: `--primary`, `--primary-hover`, `--primary-press`, `--primary-soft`
- 상태 색상: `--success`, `--warn`, `--danger`, `--info`
- 도구 색상: `--agent-design`, `--agent-code`
- 폰트: `--font-sans`, `--font-mono`
- 글자 크기 scale: display-system이 제공하는 font-scale 변수

하드코딩 색상은 구조적 의미가 있을 때만 유지한다.

## 단계별 작업 계획

### 1단계: 현 구조 조사와 rename 범위 확정

작업 내용:

- `@collab/app-design-tooling` import 소비자 검색
- `apps/components/design-tooling` public export 조사
- generated registry, manifest, preset UI 의존성 조사
- `display-system`과 `design-tooling` 사이의 현재 결합 지점 조사
- rename 방식 결정: 즉시 이동 또는 compatibility re-export

에이전트 아키텍처:

- Primary pattern: `fan_out_fan_in`
- Nested pattern: `expert_pool`

병렬 역할:

| Agent | 역할 | 산출물 |
|---|---|---|
| Module Scout Agent | import/export/경로 소비자 조사 | rename impact report |
| Runtime Scout Agent | display-system, tool launch, postMessage 흐름 조사 | runtime sync gap report |
| UI Scout Agent | preset ToolsPanel과 디자인 설정 UI 결합 조사 | UI responsibility report |

Aggregation policy:

- 세 report를 `Architect Agent`가 합쳐 rename 위험도와 구현 순서를 확정한다.
- public facade 변경 위험이 있으면 compatibility re-export를 필수로 둔다.

검증:

```sh
rg "@collab/app-design-tooling|apps/components/design-tooling" .
rg "createBrowserDesignTooling|presetTooling" apps tools
```

### 2단계: tool-runtime 모델과 port 도입

작업 내용:

- `ToolRuntimeSession` domain 추가
- `ToolRuntimeBridgeMessage` domain 추가
- `DesignToolingPort`를 `ToolRuntimePort` 이름으로 재정의
- 기존 `DesignToolingPort`는 deprecated alias로 유지
- `listRunningToolSessions`, `openTool`, `registerToolTarget`, `synchronizeDisplayPreferences` 추가
- session registry outbound port 추가

에이전트 아키텍처:

- Primary pattern: `pipeline`
- Nested pattern: `generator_validator`

역할:

| Agent | 역할 | 산출물 |
|---|---|---|
| Domain Agent | tool session, bridge message, port type 작성 | domain/API patch |
| Validator Agent | 타입 안정성, backward compatibility 확인 | typecheck report |

검증:

```sh
npm --prefix apps/components/design-tooling run typecheck
npm --prefix apps/components/design-tooling test
```

### 3단계: openTool use-case와 browser session registry 구현

작업 내용:

- `browser-session-registry` adapter 추가
- `browser-window` outbound adapter 추가
- `openTool` use-case 추가
- `ToolsPanel`에 있던 `window.open`, `toolSettings` query, display prefs query, target 등록 로직을 tool-runtime으로 이동
- `displayRuntime.registerTarget`과 `broadcastPreferences`를 openTool 내부에서 호출

에이전트 아키텍처:

- Primary pattern: `generator_validator`
- Nested pattern: `pipeline`

역할:

| Agent | 역할 | 산출물 |
|---|---|---|
| Runtime Generator Agent | openTool/session registry 구현 | implementation patch |
| Contract Validator Agent | launch URL, target registration 테스트 작성 | test patch |

검증:

```sh
npm --prefix apps/components/design-tooling test -- open-tool
npm --prefix apps/components/design-tooling run typecheck
```

### 4단계: preset ToolsPanel 단순화

작업 내용:

- `ToolsPanel`에서 launch URL 직접 조작 제거
- `ToolsPanel`에서 `window.open` 직접 호출 제거
- `ToolsPanel`에서 display target 직접 등록 제거
- `ToolRuntimeProvider` 또는 singleton `toolRuntime`을 통해 액션 위임
- UI는 도구 카드 렌더링과 사용자 액션 전달만 담당

에이전트 아키텍처:

- Primary pattern: `pipeline`
- Nested pattern: `generator_validator`

역할:

| Agent | 역할 | 산출물 |
|---|---|---|
| UI Refactor Agent | ToolsPanel 책임 축소 | UI patch |
| Runtime Contract Agent | UI가 사용하는 public port 안정화 | facade patch |

검증:

```sh
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run build
```

### 5단계: display-system client bootstrap 확장

작업 내용:

- `startDisplayPreferencesClient` 또는 `startToolDisplayPreferencesClient` helper 추가
- 도구 앱 boot 시 URL preferences 적용 후 opener/parent에 `display.preferences.request` 전송
- response 또는 changed message 수신 시 document root dataset 적용
- 중복 listener 방지
- cleanup 함수 반환

에이전트 아키텍처:

- Primary pattern: `generator_validator`
- Nested pattern: `expert_pool`

역할:

| Agent | 역할 | 산출물 |
|---|---|---|
| Display Runtime Agent | client bootstrap helper 구현 | display-system patch |
| Protocol Validator Agent | display bridge message 테스트 보강 | test patch |

검증:

```sh
npm --prefix apps/components/display-system run typecheck
npm --prefix apps/components/display-system test
```

### 6단계: tool-runtime handshake adapter 구현

작업 내용:

- `post-message-tool-runtime-listener` 추가
- `tool.runtime.hello` 수신
- 설치된 도구인지 확인
- source window를 session registry에 등록
- displayRuntime target으로 등록
- 즉시 current preferences broadcast
- `tool.runtime.goodbye` 수신 시 session 정리

에이전트 아키텍처:

- Primary pattern: `supervisor`
- Nested pattern: `fan_out_fan_in`

병렬 역할:

| Agent | 역할 | 산출물 |
|---|---|---|
| Protocol Agent | tool bridge message domain/adapter 구현 | protocol patch |
| Runtime Agent | session registry와 display target 연결 | runtime patch |
| Security Agent | origin, source, installed binding 검증 정책 점검 | risk report |

Aggregation policy:

- Security Agent가 blocked finding을 내면 origin 정책을 먼저 확정한다.
- 초기 개발 환경에서는 localhost origin 허용, production에서는 manifest 기반 origin 제한을 권장한다.

검증:

```sh
npm --prefix apps/components/design-tooling test -- tool-runtime
npm --prefix apps/components/design-tooling run typecheck
```

### 7단계: design-editor와 agent-runtime-observer에 client 적용

작업 내용:

- `tools/design-editor/src/main.tsx`에 display client bootstrap과 tool handshake 적용
- `tools/agent-runtime-observer/src/main.tsx`에 display client bootstrap과 tool handshake 적용
- `design-editor`가 preview iframe에 display messages를 계속 forward하는지 확인
- preview iframe load timing이 늦어도 request/response로 최신 설정을 받도록 보강

에이전트 아키텍처:

- Primary pattern: `fan_out_fan_in`
- Nested pattern: `generator_validator`

병렬 역할:

| Agent | 역할 | 산출물 |
|---|---|---|
| Design Editor Agent | design-editor bootstrap/preview forwarding 보강 | tool patch |
| Observer Agent | agent-runtime-observer bootstrap 보강 | tool patch |
| Integration Validator Agent | 두 도구의 typecheck/build 검증 | validation report |

검증:

```sh
npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run build
npm --prefix tools/agent-runtime-observer run typecheck
npm --prefix tools/agent-runtime-observer run build
```

### 8단계: CSS token alignment

작업 내용:

- `tools/design-editor/src/styles.css` 색상/폰트 token 점검
- `tools/agent-runtime-observer/src/styles.css` 색상/폰트 token 점검
- 하드코딩 팔레트를 display-system CSS variable로 교체
- motion/animation 색상도 token 기반으로 조정
- preset, design-editor, observer가 같은 테마에서 시각적으로 일관적인지 점검

에이전트 아키텍처:

- Primary pattern: `expert_pool`
- Nested pattern: `fan_out_fan_in`

병렬 역할:

| Agent | 역할 | 산출물 |
|---|---|---|
| Design System Agent | token mapping 기준 정의 | token mapping report |
| Design Editor Styling Agent | design-editor CSS 교체 | CSS patch |
| Observer Styling Agent | observer CSS 교체 | CSS patch |
| Visual QA Agent | light/dark/theme/font scale 시각 점검 | visual QA report |

검증:

```sh
rg "#[0-9a-fA-F]{3,8}|rgba\\(|hsla?\\(" tools/design-editor/src tools/agent-runtime-observer/src
npm --prefix tools/design-editor run build
npm --prefix tools/agent-runtime-observer run build
```

### 9단계: package rename과 compatibility 정리

작업 내용:

- `apps/components/design-tooling`을 `apps/components/tool-runtime`으로 이동
- package name을 `@collab/app-tool-runtime`으로 변경
- workspace와 package-lock 갱신
- preset import 변경
- `@collab/app-design-tooling` compatibility re-export 유지 여부 결정
- generated registry script 경로 갱신
- `.collab.artifact/tools` 기반 registry 생성 흐름 유지

에이전트 아키텍처:

- Primary pattern: `pipeline`
- Nested pattern: `supervisor`

역할:

| Agent | 역할 | 산출물 |
|---|---|---|
| Migration Lead Agent | move/rename 순서 제어 | migration patch |
| Import Fix Agent | import 경로 일괄 갱신 | import patch |
| Build Validator Agent | workspace install/build 검증 | validation report |

검증:

```sh
npm install --ignore-scripts
npm --prefix apps/components/tool-runtime run typecheck
npm --prefix apps/components/tool-runtime test
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run build
rg "@collab/app-design-tooling|apps/components/design-tooling" apps tools artifacts .collab.artifact package.json tsconfig.json
```

### 10단계: end-to-end 검증

작업 내용:

- preset 실행
- design-editor 설치/실행
- agent-runtime-observer 설치/실행
- preset 디자인 설정 변경
- 두 popup 도구가 즉시 반영되는지 확인
- design-editor live preview iframe 내부 observer도 즉시 반영되는지 확인
- 닫힌 popup target 정리 확인
- 도구를 나중에 실행했을 때 최신 디자인 설정으로 시작하는지 확인

에이전트 아키텍처:

- Primary pattern: `generator_validator`
- Nested pattern: `fan_out_fan_in`

병렬 역할:

| Agent | 역할 | 산출물 |
|---|---|---|
| Runtime E2E Agent | preset -> tool popup 동기화 검증 | E2E report |
| Preview E2E Agent | design-editor -> iframe preview 동기화 검증 | E2E report |
| Regression Agent | 기존 도구 설치/실행/제거 회귀 검증 | regression report |

검증:

```sh
npm --prefix apps/web/react run build
npm --prefix tools/design-editor run build
npm --prefix tools/agent-runtime-observer run build
```

가능하면 Playwright 또는 브라우저 수동 점검을 추가한다.

## Workflow Candidate 적용

첨부된 Pre Route Agent Workflow Framework 기준으로, 이 계획은 report-only workflow candidate로 다음 phase를 가진다.

```ts
const workflowCandidates = [
  {
    phaseRef: 'tool-runtime-boundary-resolution',
    primaryPattern: 'fan_out_fan_in',
    nestedPatterns: ['expert_pool'],
    outputContractKinds: ['rename-impact-report', 'runtime-gap-report'],
  },
  {
    phaseRef: 'tool-runtime-domain-extension',
    primaryPattern: 'pipeline',
    nestedPatterns: ['generator_validator'],
    outputContractKinds: ['domain-api-patch', 'typecheck-report'],
  },
  {
    phaseRef: 'display-preference-sync-runtime',
    primaryPattern: 'generator_validator',
    nestedPatterns: ['pipeline'],
    outputContractKinds: ['sync-use-case-patch', 'protocol-test-report'],
  },
  {
    phaseRef: 'tool-client-integration',
    primaryPattern: 'fan_out_fan_in',
    nestedPatterns: ['generator_validator'],
    outputContractKinds: ['tool-bootstrap-patch', 'integration-validation-report'],
  },
  {
    phaseRef: 'visual-token-alignment',
    primaryPattern: 'expert_pool',
    nestedPatterns: ['fan_out_fan_in'],
    outputContractKinds: ['token-mapping-report', 'visual-qa-report'],
  },
  {
    phaseRef: 'rename-and-public-facade-migration',
    primaryPattern: 'pipeline',
    nestedPatterns: ['supervisor'],
    outputContractKinds: ['migration-patch', 'workspace-build-report'],
  },
];
```

이 workflow candidate는 구현 강제 runtime contract가 아니라 작업 진행을 위한 planning evidence로 사용한다.

## Communication Policy

| Source role | Target role | Method | Purpose | Output |
|---|---|---|---|---|
| Module Scout Agent | Architect Agent | `parallel_report_aggregation` | rename 영향 수집 | rename impact report |
| Runtime Scout Agent | Architect Agent | `parallel_report_aggregation` | sync gap 수집 | runtime gap report |
| Architect Agent | Domain Agent | `direct_handoff` | domain/API 경계 전달 | domain work order |
| Runtime Generator Agent | Contract Validator Agent | `evaluator_feedback` | openTool 동작 검증 | revision notes |
| Protocol Agent | Security Agent | `evaluator_feedback` | handshake/origin 정책 검증 | risk finding |
| Design System Agent | Styling Agents | `direct_handoff` | token mapping 기준 전달 | token mapping |
| E2E Agents | Final Synthesis Agent | `parallel_report_aggregation` | 최종 검증 집계 | implementation summary |

## Governance

- public facade 외부에서 `domain/**`, `application/**`, `adapters/**` 직접 import를 금지한다.
- display-system은 toolId, surfaceId, manifest를 알면 안 된다.
- tool-runtime은 display preferences schema를 복제하지 않는다.
- tool-runtime은 `DisplaySystemPort`를 통해서만 display preferences를 읽고 전파한다.
- 도구 실행 session registry는 memory-only로 둔다.
- 설치 binding과 settings snapshot은 localStorage 또는 향후 workspace store로 저장 가능해야 한다.
- origin 검증은 개발 단계에서는 localhost 중심으로 완화하되, manifest 기반 origin allowlist로 확장 가능해야 한다.
- compatibility export 제거는 별도 cleanup 단계에서만 수행한다.

## 중단 조건

다음 상황에서는 구현을 멈추고 별도 설계 결정을 먼저 기록한다.

- `@collab/app-design-tooling` 제거가 예상보다 많은 public consumer를 깨뜨리는 경우
- display-system이 tool manifest를 알아야만 동작하는 설계로 흐르는 경우
- 도구 간 postMessage origin 정책을 정할 수 없는 경우
- tool-runtime이 React UI state에 종속되는 경우
- CSS token 교체가 도구 UI의 기능적 상태 표현을 훼손하는 경우
- launch URL 설정과 display preferences 설정이 하나의 snapshot에 섞여 책임 경계가 불명확해지는 경우

## 완료 기준

- preset 디자인 설정 변경 시 실행 중인 `design-editor`가 즉시 같은 테마/색상/폰트 설정으로 변경된다.
- preset 디자인 설정 변경 시 실행 중인 `agent-runtime-observer`가 즉시 같은 테마/색상/폰트 설정으로 변경된다.
- `design-editor` live preview 내부의 `agent-runtime-observer`도 같은 설정으로 변경된다.
- 도구가 실행 전이면 launch 시점에 최신 display preferences가 URL로 주입된다.
- 도구 부팅 시 opener/parent에게 최신 display preferences를 요청할 수 있다.
- `ToolsPanel`은 `window.open`, postMessage target 등록, launch URL 조립을 직접 수행하지 않는다.
- `tool-runtime`은 설치된 도구와 실행 중인 도구 session을 구분한다.
- `display-system`은 display preferences source of truth로 남는다.
- `design-tooling` 이름은 `tool-runtime`으로 전환되거나 compatibility alias 계획이 명확히 남아 있다.
- typecheck, unit test, build가 통과한다.

## 권장 검증 명령

```sh
npm --prefix apps/components/display-system run typecheck
npm --prefix apps/components/display-system test

npm --prefix apps/components/design-tooling run typecheck
npm --prefix apps/components/design-tooling test

npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run build

npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run build

npm --prefix tools/agent-runtime-observer run typecheck
npm --prefix tools/agent-runtime-observer run build
```

rename 완료 후에는 `apps/components/tool-runtime` 기준으로 명령을 바꾼다.

