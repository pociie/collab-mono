# Agent Runtime Observer Tool Migration Plan

## 목적

`tools/agent-runtime-observer`에 있는 실제 애플리케이션을 `tools/agent-runtime-observer`로 이동한다. 이동 후에도 이 앱은 다음 두 역할을 동시에 수행한다.

- preset 도구 탭에 표시되고 설치/실행/비활성화/제거 가능한 standalone tool
- `tools/design-editor`가 live preview surface로 연결할 수 있는 preview host application

이 계획은 단순 wrapper가 아니라 실제 source ownership을 `tools/agent-runtime-observer`로 이전하는 방식이다.

## 배경

현재 구조는 다음과 같다.

```text
tools/agent-runtime-observer/
  -> 실제 observer 애플리케이션

.collab.artifact/tools/surfaces/agent-runtime-observer.json
  -> design-editor가 연결하는 preview surface manifest
```

목표 구조는 다음과 같다.

```text
tools/agent-runtime-observer/
  -> 실제 observer 애플리케이션 source, package, vite config

.collab.artifact/tools/tools/agent-runtime-observer.json
  -> preset 도구 탭에 표시되는 tool manifest

.collab.artifact/tools/surfaces/agent-runtime-observer.json
  -> design-editor가 연결하는 surface manifest
```

## 핵심 요구사항

- 실제 앱 source를 `tools/agent-runtime-observer`에서 `tools/agent-runtime-observer`로 이동한다.
- 기존 package name은 가능하면 `@collab/tool-agent-runtime-observer`로 변경한다.
- workspace 등록을 `tools/agent-runtime-observer`에서 `tools/agent-runtime-observer`로 바꾼다.
- 기존 surface manifest는 유지하되 `service` 경로를 `tools/agent-runtime-observer`로 변경한다.
- 새 tool manifest를 `.collab.artifact/tools/tools/agent-runtime-observer.json`에 추가한다.
- `.collab.artifact/tools/manifest.json`의 tools 배열에 observer tool을 추가한다.
- preset 도구 탭에서 standalone tool이 리스트에 표시되고 실행될 수 있어야 한다.
- `design-editor`는 계속 observer를 live preview surface로 사용할 수 있어야 한다.
- display-system 실시간 동기화는 observer가 tool로 직접 실행되거나 design-editor iframe으로 실행되는 경우 모두 동작해야 한다.
- 기존 `tools/agent-runtime-observer` 경로를 참조하는 문서, 스크립트, 설정, 테스트는 모두 이동된 경로로 갱신한다.

## 이동 후 목표 구조

```text
tools/agent-runtime-observer/
  package.json
  tsconfig.json
  tsconfig.app.json
  tsconfig.node.json
  vite.config.ts
  index.html
  src/
  scripts/
  public/
```

기존 경로는 최종적으로 제거한다.

```text
tools/agent-runtime-observer/  # 삭제 또는 migration compatibility 기간 후 제거
```

## Manifest 설계

### Tool manifest

추가 파일:

```text
.collab.artifact/tools/tools/agent-runtime-observer.json
```

예상 구조:

```json
{
  "id": "agent-runtime-observer",
  "label": "Agent Runtime Observer",
  "description": "런타임 모듈 우선순위와 리팩터링 신호를 확인합니다.",
  "version": "1.0.0",
  "author": "Collab Runtime",
  "service": "tools/agent-runtime-observer",
  "kind": "observer",
  "accentToken": "var(--agent-code)",
  "keywords": ["runtime", "observer", "agent", "analysis"],
  "launchBaseUrlEnvKey": "VITE_AGENT_RUNTIME_OBSERVER_URL",
  "settings": {
    "schemaVersion": "collab-tool-settings-form/v1",
    "sections": [
      {
        "id": "launch",
        "label": "실행 설정",
        "fields": [
          {
            "id": "toolBaseUrl",
            "label": "도구 실행 URL",
            "kind": "url",
            "required": true,
            "placeholder": "http://127.0.0.1:5176",
            "mapsTo": "launch.toolBaseUrl"
          },
          {
            "id": "workspaceRoot",
            "label": "Workspace root",
            "kind": "path",
            "required": false,
            "placeholder": "/Users/.../collab-mono",
            "mapsTo": "launch.workspaceRoot"
          }
        ]
      }
    ]
  },
  "requiredInterfaces": [],
  "optionalInterfaces": [
    "design-preview-host",
    "selectable-elements",
    "editable-design-model",
    "source-apply-approval"
  ]
}
```

### Surface manifest

기존 파일:

```text
.collab.artifact/tools/surfaces/agent-runtime-observer.json
```

변경:

```json
{
  "service": "tools/agent-runtime-observer"
}
```

surface id와 app id는 유지한다.

## Standalone Tool 지원

현재 design-tooling 모델이 `tool + surface` 연결을 전제로 하고 있다면 standalone tool을 지원해야 한다.

권장 모델:

```ts
type ToolExecutionMode = 'standalone' | 'surface-bound';
```

판정 규칙:

- `requiredInterfaces`가 비어 있고 `launchBaseUrlEnvKey`가 있으면 standalone 실행 가능
- `requiredInterfaces`가 있고 compatible surface가 필요하면 surface-bound

예상 동작:

- `design-editor`: `surface-bound`
- `agent-runtime-observer`: `standalone`

## Preset 도구 탭 UI 요구사항

`agent-runtime-observer`는 도구 카드에 독립 도구로 표시한다.

```text
Agent Runtime Observer
런타임 모듈 우선순위와 리팩터링 신호를 확인합니다.
Collab Runtime tools/agent-runtime-observer

[설치] 또는 [실행] [비활성화] [제거]
```

연동된 애플리케이션 섹션은 표시하지 않는다. surface-bound tool에만 표시한다.

## Display System 동기화

observer는 두 방식으로 실행될 수 있다.

### standalone tool

```text
react preset 도구 실행
  -> observer popup open
  -> displayPrefs query 포함
  -> observer getBrowserDisplayRuntime() 초기 적용
  -> observer가 opener에 display.preferences.request 전송
  -> preset display runtime이 target 등록
  -> 이후 디자인 설정 변경 시 postMessage로 실시간 반영
```

### design-editor live preview surface

```text
design-editor iframe으로 observer 실행
  -> previewUrl에 displayPrefs query 포함
  -> observer getBrowserDisplayRuntime() 초기 적용
  -> observer가 parent에 display.preferences.request 전송
  -> design-editor가 iframe target 등록 또는 message forward
  -> 이후 preset 변경이 design-editor를 거쳐 observer iframe에 반영
```

## 단계별 작업 계획

### 1단계: 현 경로 참조 조사

작업 내용:

- `tools/agent-runtime-observer` 참조 검색
- package name 참조 검색
- Vite port, script, docs, runlog, manifest 참조 검색
- design-editor preview default URL과 env key 영향 확인

명령 예시:

```sh
rg "tools/agent-runtime-observer|@collab/app-agent-runtime-observer|agent-runtime-observer" .
```

에이전트 아키텍처:

- `Migration Scout Agent`: 경로/패키지 참조 수집
- `Impact Classifier Agent`: 참조를 코드, manifest, docs, script, generated artifact로 분류

병렬화:

- Scout는 검색 결과를 수집한다.
- Classifier는 결과를 migration priority로 나눈다.

검증:

- 이동 전 참조 목록 문서화
- 이동 후 남아도 되는 참조와 바꿔야 하는 참조 구분

### 2단계: 실제 앱 이동

작업 내용:

- `tools/agent-runtime-observer`를 `tools/agent-runtime-observer`로 이동
- package name을 `@collab/tool-agent-runtime-observer`로 변경
- relative import 경로 수정
- workspace root 계산을 새 경로 기준으로 수정
- `vite.config.ts`의 repoRoot, report path, alias path 수정

에이전트 아키텍처:

- `File Move Agent`: 파일 이동과 package metadata 수정
- `Path Rewrite Agent`: 상대 경로와 workspace path 수정

병렬화:

- File Move Agent가 물리 이동을 처리한다.
- Path Rewrite Agent가 검색 결과 기반으로 path patch 목록을 준비한다.

검증:

```sh
npm --prefix tools/agent-runtime-observer run typecheck
npm --prefix tools/agent-runtime-observer run build
```

### 3단계: Workspace와 TypeScript Project 연결

작업 내용:

- root `package.json` workspaces에서 기존 앱 경로 제거
- `tools/agent-runtime-observer` 추가
- root `tsconfig.json` references 갱신
- lockfile 갱신
- 다른 package dependency에서 기존 package name 참조가 있으면 새 이름으로 변경

에이전트 아키텍처:

- `Workspace Agent`: package workspace와 lockfile 관리
- `TypeScript Graph Agent`: project reference와 path alias 확인

병렬화:

- Workspace Agent는 npm install과 package graph를 담당한다.
- TypeScript Graph Agent는 `tsc -b` 관점에서 references를 정리한다.

검증:

```sh
npm install --ignore-scripts
npm --prefix tools/agent-runtime-observer run typecheck
npm --prefix tools/agent-runtime-observer run build
```

### 4단계: Tool Manifest 등록

작업 내용:

- `.collab.artifact/tools/tools/agent-runtime-observer.json` 추가
- `.collab.artifact/tools/manifest.json` tools 배열에 추가
- `.collab.artifact/tools/surfaces/agent-runtime-observer.json`의 `service`를 새 경로로 변경
- 필요 시 env placeholder 정리

에이전트 아키텍처:

- `Manifest Agent`: tool/surface manifest 작성
- `Registry Agent`: generated registry 갱신과 validate 담당

병렬화:

- Manifest Agent는 JSON manifest를 작성한다.
- Registry Agent는 design-tooling generate/validate 흐름을 확인한다.

검증:

```sh
npm --prefix apps/components/design-tooling run generate:registry
npm --prefix apps/components/design-tooling run typecheck
npm --prefix apps/components/design-tooling test
```

### 5단계: Standalone Tool 실행 지원

작업 내용:

- design-tooling 도메인에 standalone 실행 개념 추가
- compatible surface가 없어도 `launchBaseUrlEnvKey`가 있으면 실행 가능하게 수정
- install binding이 surface 없는 tool을 저장할 수 있도록 조정
- `resolveToolLaunch`가 surface 없이 URL을 생성하도록 보강
- `listPresetToolCards`가 standalone tool을 카드로 표시하도록 수정

에이전트 아키텍처:

- `Tool Domain Agent`: execution mode와 binding model 수정
- `Launch Use Case Agent`: resolve launch와 install flow 수정
- `Read Model Agent`: preset card 모델 수정

병렬화:

- Tool Domain Agent는 타입/도메인 규칙을 담당한다.
- Launch Use Case Agent는 URL 생성과 설치 로직을 담당한다.
- Read Model Agent는 UI read model을 담당한다.

검증:

```sh
npm --prefix apps/components/design-tooling run typecheck
npm --prefix apps/components/design-tooling test
```

### 6단계: Preset 도구 탭 UI 반영

작업 내용:

- standalone tool card가 linked application 없이도 실행 가능하도록 수정
- observer 카드에는 연동된 애플리케이션 섹션 숨김
- install/open/disable/remove 버튼이 global binding 또는 standalone binding 기준으로 동작하도록 수정
- 실행 시 displayPrefs를 observer launch URL에 포함
- popup target을 display runtime에 등록

에이전트 아키텍처:

- `Preset UI Agent`: ToolCard UI 조건 분기 수정
- `Preset Runtime Agent`: standalone binding과 display target 등록 수정

병렬화:

- UI Agent는 카드 렌더링을 담당한다.
- Runtime Agent는 install/open/remove 동작을 담당한다.

검증:

```sh
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run build
```

### 7단계: Design Editor Surface 호환성 검증

작업 내용:

- `design-editor`의 기본 preview URL과 observer URL env가 새 위치와 충돌하지 않는지 확인
- observer가 iframe preview host로 계속 handshake 가능한지 검증
- display-system message forward가 계속 동작하는지 확인

에이전트 아키텍처:

- `Preview Compatibility Agent`: design-preview host handshake 검증
- `Display Sync Agent`: display prefs query와 postMessage flow 검증

병렬화:

- Preview Compatibility Agent는 design-preview protocol을 점검한다.
- Display Sync Agent는 theme 실시간 동기화를 점검한다.

검증:

```sh
npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run build
npm --prefix tools/design-editor run smoke:preview-host
```

### 8단계: 경로 정리와 문서 갱신

작업 내용:

- 남은 `tools/agent-runtime-observer` 참조 제거 또는 의도적 문서 참조로 분류
- README, plan, script path 갱신
- generated artifacts에 오래된 경로가 있으면 재생성하거나 migration note 작성

에이전트 아키텍처:

- `Documentation Agent`: 문서와 계획 경로 수정
- `Cleanup Agent`: 오래된 경로 검색과 제거

병렬화:

- Documentation Agent는 docs/resources를 담당한다.
- Cleanup Agent는 code/scripts/manifests를 담당한다.

검증:

```sh
rg "tools/agent-runtime-observer|@collab/app-agent-runtime-observer" .
```

남는 참조는 migration note 또는 역사적 문서로 명시한다.

## 리스크와 대응

### 리스크: 경로 이동 영향 범위가 큼

대응:

- 먼저 전체 참조를 분류한다.
- source code, manifest, scripts를 우선 수정한다.
- runlog와 historical docs는 필요 시 후순위로 둔다.

### 리스크: preset tooling이 surface-bound만 지원

대응:

- standalone execution mode를 명시한다.
- global binding key를 사용한다.
- surface 없는 tool card UI를 따로 검증한다.

### 리스크: design-editor preview 연결이 깨짐

대응:

- surface manifest id는 유지한다.
- URL env key는 유지한다.
- service 경로만 새 위치로 바꾼다.
- smoke:preview-host를 필수 검증으로 둔다.

### 리스크: display-system 실시간 동기화가 경로 이동 후 끊김

대응:

- observer main entry에서 `getBrowserDisplayRuntime()`과 `startDisplayPreferencesHandshake()` 호출 유지
- standalone popup과 iframe 실행을 모두 검증한다.

## 완료 기준

- 실제 observer 앱 source가 `tools/agent-runtime-observer`에 있다.
- root workspace가 새 tool package를 인식한다.
- preset 도구 탭에 `Agent Runtime Observer`가 독립 도구로 표시된다.
- observer tool은 설치/실행/비활성화/제거할 수 있다.
- `design-editor`는 observer를 live preview surface로 계속 사용할 수 있다.
- observer direct popup 실행과 iframe 실행 모두 display-system 설정을 적용한다.
- `tools/agent-runtime-observer` source 경로는 제거되었거나 compatibility 목적이 명시되어 있다.
- 관련 typecheck/build/test/smoke 검증이 통과한다.
