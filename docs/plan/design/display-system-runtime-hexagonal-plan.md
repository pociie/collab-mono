# Display System Runtime Hexagonal Plan

## 목적

`apps/web/shared/`에 분산되어 있는 스타일 토큰, 외관 설정, 테마 적용 로직을 `apps/components/display-system`으로 승격한다. 이 모듈은 hexagonal architecture를 따른 독립 feature module로 운영하며, `apps/web/react`의 preset 설정에서 변경한 디자인 설정이 설치된 도구와 실행 중인 도구 UI에 실시간으로 전파되도록 한다.

대상 애플리케이션은 다음과 같다.

- `apps/web/react`: preset 설정과 도구 설치 상태를 관리하는 컨트롤러
- `tools/design-editor`: 도구 런타임이자 live preview host
- `tools/agent-runtime-observer`: design-editor 내부에서 미리보기로 실행되는 surface application

## 핵심 요구사항

- `apps/components/display-system`을 공용 디자인 시스템 런타임 모듈로 만든다.
- `hexagonal-project-structure` 스킬 기준으로 `domain`, `application`, `adapters`, `composition` 경계를 고정한다.
- 외부 앱은 public facade만 import하고 `domain/**`, `application/**`, `adapters/**`를 직접 import하지 않는다.
- `react` preset의 디자인 설정이 source of truth가 된다.
- 도구가 실행 중이면 `postMessage` 기반 bridge로 변경된 설정을 즉시 전파한다.
- 도구가 실행 전이면 preset 도구 런타임이 현재 설정을 launch context로 주입한다.
- `design-editor`는 자신에게 적용한 설정을 live preview iframe으로 forward한다.
- `agent-runtime-observer`는 parent frame에서 받은 설정을 자신의 DOM에 적용한다.
- 세 UI는 동일한 CSS token, theme, font, scale 설정을 사용한다.

## 목표 모듈 구조

```text
apps/components/display-system/
  domain/
    display-preferences/
      index.ts
      display-preferences.ts
      display-preferences-policy.ts
    display-theme/
      index.ts
      display-theme.ts
    display-bridge/
      index.ts
      display-bridge-message.ts
  application/
    ports/
      inbound/
        display-system-port.ts
      outbound/
        display-preference-store-port.ts
        display-target-registry-port.ts
        document-display-port.ts
        display-message-port.ts
    use-cases/
      manage-display-preferences/
        read-display-preferences.ts
        update-display-preferences.ts
        apply-display-preferences.ts
      synchronize-display-preferences/
        publish-display-preferences.ts
        receive-display-preferences.ts
        request-display-preferences.ts
      resolve-display-launch-context/
        append-display-preferences-to-url.ts
        read-display-preferences-from-url.ts
  adapters/
    inbound/
      react/
        DisplaySystemProvider.tsx
        useDisplaySystem.ts
      post-message/
        post-message-display-listener.ts
    outbound/
      browser-storage/
        browser-display-preference-store.ts
      document-root/
        document-root-display-port.ts
      url-search-params/
        url-display-preferences-codec.ts
      window-targets/
        browser-display-target-registry.ts
  composition/
    browser-display-runtime.ts
    react-display-system.tsx
    index.ts
  styles/
    design-system.css
    themes.css
    component-vars.css
  index.ts
  inbound.ts
  read-model.ts
  package.json
  tsconfig.json
```

## Public Facade 원칙

외부 소비자는 다음 entry만 사용한다.

```ts
import type { DisplayPrefsSnapshot } from '@collab/app-display-system/read-model';
import type { DisplaySystemPort } from '@collab/app-display-system/inbound';
import { createBrowserDisplayRuntime } from '@collab/app-display-system/composition';
import { DisplaySystemProvider, useDisplaySystem } from '@collab/app-display-system/react';
import '@collab/app-display-system/styles/design-system.css';
```

금지할 import 예시는 다음과 같다.

```ts
@collab/app-display-system/domain/...
@collab/app-display-system/application/use-cases/...
@collab/app-display-system/adapters/...
```

## 런타임 동기화 아키텍처

### 실행 중인 도구

```text
react preset 디자인 설정 변경
  -> DisplaySystemRuntime.updatePreferences()
  -> react document root dataset 적용
  -> PresetToolRuntime이 변경 이벤트 수신
  -> 설치 및 실행 중인 도구 target에 display message broadcast
  -> design-editor document root dataset 적용
  -> design-editor live preview iframe에 display message forward
  -> agent-runtime-observer document root dataset 적용
```

### 실행 전 도구

```text
react preset 디자인 설정 변경
  -> DisplaySystemRuntime에 저장
  -> 도구 실행 버튼 클릭
  -> PresetToolRuntime이 현재 DisplayPrefsSnapshot 조회
  -> design-editor launch URL에 displayPrefs query 추가
  -> previewUrl에도 displayPrefs query 추가
  -> design-editor와 agent-runtime-observer가 초기 부팅 시 같은 설정 적용
```

## Bridge Message

`postMessage`는 임의 CSS나 token override를 전달하지 않고, 검증 가능한 설정 snapshot만 전달한다.

```ts
type DisplayBridgeMessage =
  | {
      channel: 'collab.display-system';
      version: 1;
      type: 'display.preferences.request';
      requestId: string;
    }
  | {
      channel: 'collab.display-system';
      version: 1;
      type: 'display.preferences.response';
      requestId: string;
      preferences: DisplayPrefsSnapshot;
    }
  | {
      channel: 'collab.display-system';
      version: 1;
      type: 'display.preferences.changed';
      preferences: DisplayPrefsSnapshot;
    };
```

수신자는 반드시 domain policy를 통해 sanitize한 뒤 DOM에 적용한다.

## PresetToolRuntime 역할

`apps/web/react/src/pages/preset/`에는 도구 설치/실행 상태를 관리하는 런타임 컴포넌트를 둔다.

```text
preset/
  runtime/
    PresetToolRuntimeProvider.tsx
    usePresetToolRuntime.ts
    preset-tool-target-registry.ts
```

책임은 다음과 같다.

- 설치된 도구 binding 조회
- 실행 중인 popup window 등록
- 실행 중인 iframe 또는 preview target 등록
- `DisplaySystemRuntime` 설정 변경 구독
- 실행 중인 도구에 display bridge message broadcast
- 도구 실행 전 현재 display prefs를 launch context에 주입
- 닫힌 popup target 정리

## 단계별 작업 계획

### 1단계: 구조 고정과 모듈 생성

작업 내용:

- `apps/components/display-system` 패키지 생성
- `package.json`, `tsconfig.json`, public facade 파일 작성
- 기존 `apps/web/shared/display/*` 파일을 source inventory로 분류
- 기존 `apps/web/shared/styles/*` CSS 파일을 `styles/` export 대상으로 분류

에이전트 아키텍처:

- `Architect Agent`: hexagonal boundary와 public facade 설계
- `Migration Scout Agent`: 현재 shared display/style 소비자 검색

병렬화:

- Architect는 새 모듈 구조와 facade를 설계한다.
- Migration Scout는 `rg "@shared/display|shared/styles"`로 소비자를 수집한다.
- 두 결과를 합쳐 compatibility plan을 만든다.

검증:

```sh
find apps/components/display-system -maxdepth 2 -type d | sort
npm --prefix apps/components/display-system run typecheck
```

### 2단계: Domain/Application 추출

작업 내용:

- `DisplayPrefs`, theme, font, sanitize policy를 domain으로 이동
- URL encode/decode는 domain이 아니라 application use case 또는 outbound adapter로 분리
- DOM 적용, localStorage, window 접근은 application 밖으로 밀어낸다.

에이전트 아키텍처:

- `Domain Agent`: 순수 타입, 기본값, policy 추출
- `Use Case Agent`: read/update/apply/sync/launch-context use case 작성

병렬화:

- Domain Agent는 브라우저 API 없는 domain 코드를 작성한다.
- Use Case Agent는 port contract와 use-case 함수 skeleton을 작성한다.

검증:

```sh
rg "window|document|localStorage|postMessage" apps/components/display-system/domain
rg "from ['\"].*(adapters|composition)" apps/components/display-system/application
npm --prefix apps/components/display-system run typecheck
```

### 3단계: Browser Adapters와 Composition 작성

작업 내용:

- `browser-display-preference-store`: localStorage adapter
- `document-root-display-port`: `document.documentElement.dataset` adapter
- `url-display-preferences-codec`: `displayPrefs` query adapter
- `browser-display-target-registry`: popup/iframe target registry
- `post-message-display-listener`: bridge message 수신 adapter
- `createBrowserDisplayRuntime` composition 작성

에이전트 아키텍처:

- `Adapter Agent`: 브라우저 adapter 구현
- `Runtime Composer Agent`: composition root 구현
- `Protocol Agent`: bridge message guard와 codec 테스트 작성

병렬화:

- Adapter Agent와 Protocol Agent는 독립적으로 작업한다.
- Runtime Composer는 port contract가 확정된 뒤 조립한다.

검증:

```sh
npm --prefix apps/components/display-system test
npm --prefix apps/components/display-system run typecheck
```

### 4단계: React Preset 연결

작업 내용:

- `apps/web/react`에서 기존 display hook을 `DisplaySystemProvider` 기반으로 교체
- preset 디자인 설정 패널이 display-system runtime을 사용하도록 변경
- `PresetToolRuntimeProvider`를 추가해 설치된 도구 target registry와 display runtime을 연결
- 도구 실행 URL 생성 시 현재 display prefs를 launch URL과 `previewUrl`에 주입

에이전트 아키텍처:

- `React Integration Agent`: React provider/hook 연결
- `Tool Runtime Agent`: preset 도구 런타임과 target registry 연결

병렬화:

- React Integration Agent는 설정 패널과 App root provider를 담당한다.
- Tool Runtime Agent는 ToolsPanel 실행/설치 흐름을 담당한다.

검증:

```sh
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run build
```

### 5단계: Design Editor 연결

작업 내용:

- `tools/design-editor`에서 display-system CSS와 runtime을 사용하도록 변경
- URL의 `displayPrefs`로 초기 설정 적용
- opener/parent에서 들어오는 bridge message 수신
- 설정 변경 시 live preview iframe으로 message forward
- iframe 준비 후 현재 display prefs를 request/response로 동기화

에이전트 아키텍처:

- `Tool Surface Agent`: design-editor runtime listener 연결
- `Preview Bridge Agent`: live preview iframe forward와 handshake 구현

병렬화:

- Tool Surface Agent는 main entry와 document 적용을 담당한다.
- Preview Bridge Agent는 iframe host 컴포넌트와 postMessage 흐름을 담당한다.

검증:

```sh
npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run build
```

### 6단계: Agent Runtime Observer 연결

작업 내용:

- `tools/agent-runtime-observer`에서 display-system CSS와 runtime 사용
- URL의 `displayPrefs`로 초기 설정 적용
- parent frame에서 들어오는 bridge message 수신
- 필요 시 parent에 `display.preferences.request` 전송

에이전트 아키텍처:

- `Surface Runtime Agent`: observer 앱 진입점과 display listener 연결
- `Style Alignment Agent`: hard-coded style을 CSS token으로 교체

병렬화:

- Surface Runtime Agent는 런타임 연결을 담당한다.
- Style Alignment Agent는 CSS token 점검과 수정 후보를 병렬로 수집한다.

검증:

```sh
npm --prefix tools/agent-runtime-observer run typecheck
npm --prefix tools/agent-runtime-observer run build
```

### 7단계: CSS Token 통합

작업 내용:

- `apps/web/shared/styles/*` import를 `@collab/app-display-system/styles/*`로 전환
- `react`, `design-editor`, `agent-runtime-observer`의 hard-coded 색상/폰트/radius를 token 기반으로 정리
- 컴포넌트별 local CSS가 `--bg`, `--fg`, `--border`, `--primary`, `--agent-design`, `--font-sans`, `--radius-*`, `--space-*`를 우선 사용하도록 정리

에이전트 아키텍처:

- `Token Audit Agent`: hard-coded token 후보 검색
- `UI Patch Agent`: 우선순위 높은 파일부터 CSS 수정
- `Visual Review Agent`: 화면별 regression 체크 항목 작성

병렬화:

- Token Audit Agent가 `rg "#[0-9a-fA-F]{3,8}|font-family|border-radius"` 결과를 분류한다.
- UI Patch Agent는 design-editor와 observer를 나눠 수정한다.
- Visual Review Agent는 smoke checklist를 작성한다.

검증:

```sh
npm --prefix apps/web/react run build
npm --prefix tools/design-editor run build
npm --prefix tools/agent-runtime-observer run build
```

### 8단계: 구조 Fitness Check 추가

작업 내용:

- display-system deep import 방지 검색 스크립트 추가
- domain forbidden import 체크 추가
- application에서 adapters/composition import 방지 체크 추가
- public facade export 범위 점검

에이전트 아키텍처:

- `Governance Agent`: report-only fitness check 작성
- `Validation Agent`: CI 후보 명령과 문서화 담당

병렬화:

- Governance Agent는 스크립트를 만든다.
- Validation Agent는 npm script와 README를 정리한다.

검증:

```sh
rg "from ['\"].*@collab/app-display-system/(domain|application|adapters)" .
rg "window|document|localStorage|postMessage" apps/components/display-system/domain
rg "from ['\"].*(adapters|composition)" apps/components/display-system/application
```

## 마이그레이션 원칙

- 첫 단계에서는 기존 `apps/web/shared/display/*`를 즉시 삭제하지 않는다.
- 소비자가 모두 `@collab/app-display-system`으로 이동한 뒤 compatibility wrapper를 제거한다.
- public facade는 작게 유지한다.
- 내부 use-case나 adapter는 외부 앱에서 직접 import하지 않는다.
- 기존 UI 동작을 바꾸는 리팩터링과 디자인 스타일 변경은 서로 다른 commit 단위로 나눈다.
- 실시간 동기화는 보안상 allowlist origin을 적용할 수 있도록 target registry에 origin 정보를 함께 저장한다.

## 완료 기준

- `apps/components/display-system`이 hexagonal source shape을 가진다.
- `react` preset에서 바꾼 테마/색상/폰트/크기가 `design-editor`에 실시간 반영된다.
- `design-editor`에서 받은 설정이 live preview iframe의 `agent-runtime-observer`에 실시간 반영된다.
- 도구를 새로 실행할 때 현재 display prefs가 launch URL과 preview URL에 포함된다.
- 세 UI가 동일 CSS token과 display runtime을 사용한다.
- deep import, forbidden domain import, application adapter leak 검사가 통과한다.
- 세 앱의 typecheck/build가 통과한다.
