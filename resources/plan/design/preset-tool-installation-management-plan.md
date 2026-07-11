# Preset Tool Installation Management Plan

작성일: 2026-07-11

## 목적

`apps/web/react/src/pages/preset/`의 `도구` 탭을 도구 설정 폼 중심 화면에서 **도구 설치, 연동 애플리케이션 확인, 활성화/비활성화, 제거를 관리하는 화면**으로 전환한다.

현재 도구 탭은 `.collab.artifact/tools/tools/`와 `.collab.artifact/tools/surfaces/`의 manifest를 읽어 설정 필드를 만들 수 있다. 다음 단계에서는 이 설정 필드를 첫 화면에 직접 노출하지 않고, 플러그인 카드와 유사하게 도구 자체를 설치/관리하는 UI를 우선 노출한다.

첫 대상은 `design-editor`와 `agent-runtime-observer` 조합이지만, 구조상 특정 도구나 앱에 고정되지 않아야 한다.

## 핵심 요구사항

1. 도구 탭의 기본 카드에는 최소한의 도구 정보만 표시한다.
2. `design-editor` 카드에는 아이콘, 도구 이름, 설명, author, service만 전면 노출한다.
3. 세부 설정 필드는 기본 화면에 펼치지 않는다.
4. 도구 아래에는 `연동된 애플리케이션` 영역을 표시한다.
5. `연동된 애플리케이션` 영역에는 앱 이름과 도구-앱 경계에서 사용되는 adapter 범주만 최소한으로 표시한다.
6. `작업 대상 URL 설정됨`, `Live preview host 준비됨` 같은 준비 상태 나열은 기본 화면에서 제거한다.
7. 사용자는 플러그인처럼 `도구 설치` 버튼으로 도구를 이용할 수 있어야 한다.
8. 설치된 도구는 `도구 열기`, `비활성화`, `제거` 액션을 제공한다.
9. 설정이 필요한 경우에는 별도 설정 패널, drawer, modal 또는 설치 단계 안에서만 manifest 기반 설정 폼을 노출한다.
10. `design-editor` MCP 도구를 통해 채팅 프롬프트에서 도구 설치와 설정이 자연스럽게 이루어져야 한다.
11. MCP와 preset이 같은 설정 모델을 사용해야 한다.
12. 구조는 `hexagonal-project-structure` 규칙에 맞춰 domain/application/adapters/composition 경계를 유지한다.

## 목표 UI

### 도구 카드 기본 표시

도구 카드 전면에는 다음만 표시한다.

```text
[icon] 디자인 편집기
실제 앱 미리보기에서 요소를 선택하고 AI 디자인 대안과 소스 후보를 검토합니다.

Collab Design
tools/design-editor

[도구 설치] 또는 [도구 열기] [비활성화] [제거]
```

### 연동된 애플리케이션 최소 표시

도구 카드 하단에는 연결된 앱을 다음처럼 표시한다.

```text
연동된 애플리케이션
Agent Runtime Observer
Preview host adapter · Selection adapter · Runtime preview adapter
```

이 영역에서 보여주지 않는다.

- 작업 대상 URL 설정됨
- Live preview host 준비됨
- 3/3 인터페이스 준비됨
- 연결 가능
- 실행 확인 필요
- 설정 필요

준비 상태는 액션 버튼의 enabled/disabled 상태와 설정 패널 내부에서만 다룬다.

### Adapter 범주 표현

앱과 도구 사이의 경계에서 어떤 범주가 붙었는지 표현한다.

권장 label:

| Capability | UI adapter label |
|---|---|
| `design-preview-host` | `Preview host adapter` |
| `selectable-elements` | `Selection adapter` |
| `preview-operation-apply` | `Runtime preview adapter` |
| `editable-design-model` | `Editable model adapter` |
| `source-apply-approval` | `Source approval adapter` |
| `mcp-tool-call` | `MCP adapter` |
| `workspace-context` | `Workspace context adapter` |

이 label은 readiness 상태가 아니라 **연결 경계의 성격**을 설명한다.

## 현재 구조 요약

| 영역 | 현재 상태 |
|---|---|
| `.collab.artifact/tools/tools/design-editor.json` | 도구 정보, required/optional interface, 설정 스키마 선언 |
| `.collab.artifact/tools/surfaces/agent-runtime-observer.json` | surface 정보, provided interface, 설정 스키마 선언 |
| `apps/components/design-tooling` | manifest registry, binding store, settings snapshot, launch resolver |
| `apps/web/react/src/pages/preset/panels/tools/ToolsPanel.tsx` | 도구 목록, 연결 설정 폼, 열기/저장/초기화 |
| `tools/design-editor` | URL query와 postMessage로 `ToolSettingsSnapshot` 연동 |

## 필요한 변경

### 1. 도구 설치 상태 모델 추가

`apps/components/design-tooling/domain/`에 설치 상태를 명시한다.

예상 타입:

```ts
export type ToolInstallationStatus =
  | 'not-installed'
  | 'installed'
  | 'disabled'
  | 'needs-configuration';

export type ToolInstallation = {
  toolId: string;
  surfaceId?: string;
  status: ToolInstallationStatus;
  bindingId?: string;
};
```

판단 기준:

| 상태 | 조건 |
|---|---|
| `not-installed` | binding 없음 |
| `installed` | binding 있음, enabled true, 필수 launch 가능 |
| `disabled` | binding 있음, enabled false |
| `needs-configuration` | binding 있음, 필수 설정 부족 |

### 2. Binding store 기능 확장

현재 binding 저장소는 list/save 중심이다. 제거와 비활성화를 명시하려면 outbound port를 확장한다.

```ts
export type ToolBindingStorePort = {
  listBindings(): ToolBinding[];
  saveBinding(binding: ToolBinding): void;
  deleteBinding(input: { toolId: string; surfaceId: string }): void;
};
```

비활성화는 binding을 유지하고 `enabled: false`로 저장한다.

제거는 binding 삭제와 settings 삭제를 함께 수행한다.

### 3. Preset read model 분리

`PresetToolEntry`에 모든 UI 세부를 담기보다 도구 카드용 read model을 추가한다.

예상 구조:

```ts
export type PresetToolCardEntry = {
  id: string;
  label: string;
  description: string;
  author: string;
  service: string;
  accent: string;
  installStatus: ToolInstallationStatus;
  linkedApplications: PresetLinkedApplicationEntry[];
  actions: PresetToolAction[];
};

export type PresetLinkedApplicationEntry = {
  surfaceId: string;
  label: string;
  service: string;
  adapterLabels: string[];
  enabled: boolean;
};
```

`adapterLabels`는 tool required/optional capability와 surface provided capability의 교집합으로 만든다.

### 4. Adapter label mapper 추가

`apps/components/design-tooling/application/use-cases/`에 capability label을 adapter boundary label로 변환하는 작은 use case를 둔다.

예상 위치:

```text
apps/components/design-tooling/application/use-cases/describe-tool-surface-adapters/
  describe-tool-surface-adapters.ts
```

책임:

1. tool의 required/optional interface 수집
2. surface의 provided interface 수집
3. capability 교집합 계산
4. UI용 adapter label 반환

주의:

- readiness 상태를 반환하지 않는다.
- URL 설정 여부를 반환하지 않는다.
- 실행 중인지 확인하지 않는다.

### 5. ToolsPanel UI 리디자인

현재 `ToolsPanel.tsx`는 설정 폼을 카드 내부에 노출한다. 이를 다음 컴포넌트로 분리한다.

```text
apps/web/react/src/pages/preset/panels/tools/
  ToolsPanel.tsx
  ToolCard.tsx
  LinkedApplications.tsx
  ToolSetupPanel.tsx
  ToolSettingsForm.tsx
```

역할:

| 컴포넌트 | 역할 |
|---|---|
| `ToolsPanel` | 도구 목록과 선택 상태 orchestration |
| `ToolCard` | 최소 도구 정보와 설치/열기/비활성화/제거 액션 |
| `LinkedApplications` | 앱 이름과 adapter label만 표시 |
| `ToolSetupPanel` | 설치 또는 설정 필요 시 열리는 패널 |
| `ToolSettingsForm` | manifest-driven 설정 필드 렌더링 |

첫 화면 카드에서는 설정 필드를 렌더링하지 않는다.

### 6. 설치 버튼 동작

`도구 설치` 클릭 흐름:

1. compatible surface가 1개이면 자동 선택한다.
2. compatible surface가 여러 개이면 `ToolSetupPanel`에서 앱 선택을 요청한다.
3. binding을 생성한다.
4. manifest defaultValue 기반 `ToolSettingsSnapshot`을 생성한다.
5. 필수 설정이 비어 있으면 설정 패널을 유지한다.
6. 필수 설정이 준비되면 카드 액션을 `도구 열기`로 전환한다.

### 7. 비활성화와 제거

비활성화:

- binding 유지
- settings 유지
- `enabled: false`
- linked application은 흐리게 표시하거나 `비활성화됨`만 작게 표시
- 다시 설치/활성화하면 기존 설정 복원

제거:

- binding 삭제
- settings 삭제
- linked application 목록에서 제거
- 도구 상태는 `not-installed`

### 8. 설정 패널의 역할 축소

설정 패널은 다음 경우에만 열린다.

- 설치 중 필수 값이 부족한 경우
- 사용자가 `설정` 또는 `편집` 액션을 선택한 경우
- MCP가 설정 초안을 만들었고 사용자 확인이 필요한 경우

기본 도구 카드에서는 보여주지 않는다.

## MCP 연동 계획

### 목표

채팅에서 다음처럼 말하면 MCP 도구가 manifest와 settings snapshot을 이용해 설정할 수 있어야 한다.

```text
디자인 편집기를 Agent Runtime Observer에 연결해줘.
도구 URL은 http://127.0.0.1:5180 이고 미리보기 URL은 http://127.0.0.1:5176 이야.
```

### MCP tool 후보

```ts
install_design_tool({
  toolId: string;
  surfaceId?: string;
})
```

```ts
configure_design_tool({
  toolId: string;
  surfaceId: string;
  settings: ToolSettingsSnapshot | Partial<ToolSettingsSnapshot>;
})
```

```ts
disable_design_tool({
  toolId: string;
  surfaceId: string;
})
```

```ts
remove_design_tool({
  toolId: string;
  surfaceId: string;
})
```

```ts
list_design_tools()
```

```ts
list_design_tool_surfaces({
  toolId: string;
})
```

### 저장소 전략

브라우저 localStorage만으로는 MCP가 설정을 쓰기 어렵다. 따라서 MCP가 다룰 수 있는 artifact 기반 저장소가 필요하다.

권장 구조:

```text
.collab.artifact/tools/
  bindings/
    local-bindings.json
  settings/
    design-editor--agent-runtime-observer.json
```

MCP는 artifact 파일을 읽고 쓴다.

Preset은 다음 순서로 설정을 해석한다.

1. browser localStorage의 사용자 override
2. `.collab.artifact/tools/settings/*.json`의 workspace 설정
3. `.collab.artifact/tools/bindings/local-bindings.json`의 binding 기본값
4. manifest defaultValue
5. env fallback

### 자연어 설정의 책임 경계

MCP는 다음을 한다.

- manifest에서 tool/surface 존재 여부 확인
- capability compatibility 확인
- binding 생성/수정
- settings snapshot 생성/수정
- 필요한 필드가 빠졌는지 진단

MCP는 다음을 하지 않는다.

- 브라우저 UI state 직접 조작
- iframe DOM 직접 탐색
- preview host runtime operation 수행
- source apply 승인 우회

## Hexagonal Architecture 적용

이 작업은 `hexagonal-project-structure` 기준으로 진행한다.

### `apps/components/design-tooling`

| Layer | 책임 |
|---|---|
| domain | tool, surface, binding, settings, installation status, adapter boundary label |
| application | list card entries, install tool, disable tool, remove tool, describe linked apps |
| adapters outbound | browser binding store, browser settings store, artifact settings store, generated registry |
| adapters inbound | react preset read model mapper, MCP command adapter |
| composition | browser preset tooling, MCP tooling composition |

### `apps/web/react/src/pages/preset`

React preset은 inbound consumer다.

허용:

- `@collab/app-design-tooling`
- `@collab/app-design-tooling/composition`

금지:

- `@collab/app-design-tooling/domain/**`
- `@collab/app-design-tooling/application/**`
- `@collab/app-design-tooling/adapters/**`
- `.collab.artifact/tools/**` 직접 import

### MCP 서버

MCP 서버는 design-tooling application port를 소비하는 inbound adapter로 둔다.

권장 위치:

```text
artifacts/mcp/collab-agent-mcp/src/design-editor/
  design-tooling-mcp-tools.ts
  design-tooling-mcp-handlers.ts
```

도메인 판단은 MCP handler 내부에 직접 두지 않는다.

## 병렬 에이전트 아키텍처

작업 속도와 안정성을 위해 **Coordinator + Parallel Specialist Agents** 구조를 사용한다.

### Coordinator Agent

책임:

- 전체 목표와 순서 관리
- public contract 결정
- 병합 순서 결정
- 최종 검증 실행
- UI/도메인/MCP 결과 정합성 확인

### Agent A: Manifest & Domain Agent

작업 범위:

- `.collab.artifact/tools` schema 정리
- `ToolInstallationStatus` 도메인 추가
- adapter boundary label 모델 추가
- manifest validation 보강
- generated registry 갱신

검증:

- `npm --prefix apps/components/design-tooling run typecheck`
- `npm --prefix apps/components/design-tooling run test`

### Agent B: Preset UI Agent

작업 범위:

- `ToolsPanel` 카드형 UI 리팩터링
- `ToolCard`, `LinkedApplications`, `ToolSetupPanel`, `ToolSettingsForm` 분리
- 설정 폼 기본 노출 제거
- 연동 앱 최소 정보와 adapter label 표시
- 설치/열기/비활성화/제거 UI 연결

검증:

- `npm --prefix apps/web/react run typecheck`
- `npm --prefix apps/web/react run build`

### Agent C: Tooling Application Agent

작업 범위:

- install/disable/remove use case 추가
- `deleteBinding` port 추가
- browser binding/settings store 확장
- card read model 생성 use case 추가
- launch readiness와 install status 연결

검증:

- `apps/components/design-tooling` tests
- preset integration typecheck

### Agent D: MCP Integration Agent

작업 범위:

- MCP tool schema 설계
- `install_design_tool`, `configure_design_tool`, `disable_design_tool`, `remove_design_tool` 구현
- artifact settings store 연결
- 자연어 프롬프트에서 필요한 인자 설명 보강

검증:

- MCP handler unit/smoke test
- artifact 파일 round-trip test

### Agent E: QA & Architecture Agent

작업 범위:

- hexagonal import boundary 점검
- public facade export 점검
- UI text 최소 노출 점검
- setup panel과 card state visual audit
- docs 업데이트

검증:

- `rg` 기반 forbidden import 검사
- 관련 package typecheck/build
- 필요 시 Playwright 또는 smoke script

## 병렬 진행 순서

### Phase 1: Contract Freeze

Coordinator가 다음 contract를 먼저 확정한다.

- install status 타입
- linked application read model
- adapter label mapping
- MCP tool input/output schema
- artifact settings file shape

이 phase는 병렬화하지 않는다.

### Phase 2: Parallel Implementation

다음 작업은 병렬 진행 가능하다.

| Agent | 병렬 가능 이유 |
|---|---|
| A | domain/manifest 중심 |
| B | UI 컴포넌트 구조 중심, mock/read-model 타입 기준으로 진행 가능 |
| C | application use case와 port 중심 |
| D | MCP adapter 중심, 확정된 application port 기준으로 진행 가능 |
| E | 중간 산출물 기준 감사 가능 |

### Phase 3: Integration

Coordinator가 다음 순서로 병합한다.

1. Agent A domain/read-model
2. Agent C application/composition
3. Agent B preset UI
4. Agent D MCP tools
5. Agent E validation fixes

### Phase 4: Verification

필수 검증:

```bash
npm --prefix apps/components/design-tooling run typecheck
npm --prefix apps/components/design-tooling run test
npm --prefix apps/components/design-tooling run build
npm --prefix apps/web/react run typecheck
npm --prefix apps/web/react run build
npm --prefix tools/design-editor run typecheck
npm --prefix tools/design-editor run build
```

MCP 작업이 포함되면 추가한다.

```bash
npm --prefix artifacts/mcp/collab-agent-mcp run typecheck
npm --prefix artifacts/mcp/collab-agent-mcp run test
```

## 완료 기준

1. 도구 탭 첫 화면에서 `design-editor` 카드가 최소 정보만 표시한다.
2. 카드 안에 설정 입력 필드가 기본으로 노출되지 않는다.
3. 연동된 애플리케이션 영역은 `Agent Runtime Observer`와 adapter label만 표시한다.
4. readiness 문구는 기본 linked application 영역에 나타나지 않는다.
5. 설치 전에는 `도구 설치`가 보인다.
6. 설치 후에는 `도구 열기`, `비활성화`, `제거`가 보인다.
7. 비활성화 시 binding/settings가 보존된다.
8. 제거 시 binding/settings가 제거된다.
9. 설정이 필요한 경우에만 설정 패널이 열린다.
10. MCP 도구로 동일한 설치/설정을 수행할 수 있다.
11. MCP와 preset은 같은 `ToolSettingsSnapshot` 계약을 사용한다.
12. `apps/web/react`는 `.collab.artifact/tools`를 직접 읽지 않는다.
13. 관련 typecheck/build/test가 통과한다.

## 리스크와 대응

| 리스크 | 대응 |
|---|---|
| localStorage와 artifact settings가 충돌 | 우선순위 규칙을 명시하고 UI에 workspace/user override 구분을 둔다. |
| 설치/설정/실행 개념이 섞임 | install status, launch readiness, health check를 별도 모델로 분리한다. |
| linked application 정보가 다시 과해짐 | 앱 이름과 adapter label만 기본 노출한다. 상태 상세는 setup panel 안에 둔다. |
| MCP가 브라우저 상태와 불일치 | artifact store를 MCP source of truth로 두고 preset은 reload/sync 액션을 제공한다. |
| 도구별 UI 하드코딩 재발 | manifest-driven settings form을 유지하고 카드 UI는 generic read model만 소비한다. |

## 후속 확장

- 여러 surface를 한 도구에 동시에 연결
- 도구별 권한/보안 정책 표시
- workspace별 도구 profile
- MCP가 설정 초안을 만들고 preset에서 승인하는 flow
- linked application adapter label의 한글/영문 locale 전환
