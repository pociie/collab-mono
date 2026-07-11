# Design Editor Element Edit Mode Plan

작성일: 2026-07-12

## 목적

`tools/design-editor/`의 live preview를 단순 선택/검토 도구에서, iframe 위의 편집 오버레이를 통해 레이아웃과 컴포넌트 구성 요소를 직접 조작해볼 수 있는 시각적 편집 도구로 확장한다.

기존 `요소 선택`, `제품 사용` 모드에 `요소 편집` 모드를 추가하고, 사용자가 preview에서 다음 작업을 수행할 수 있게 한다.

- 선택한 요소를 드래그해 위치 이동
- 마우스 드래그로 크기 조절
- 요소 숨김/삭제 preview
- 텍스트, 이미지, 아이콘, 구성 요소 대체 후보 생성
- flex/grid/container 안에서 요소 배치 변경
- preview operation을 source candidate와 source patch plan으로 연결
- 실제 source 반영은 승인 기반으로 유지

이 계획은 `agent-runtime-observer`만을 대상으로 하는 기능이 아니라, 이후 추가되는 preview surface 앱도 같은 SDK/operation/model을 통해 편집될 수 있도록 설계한다.

## 현재 상태

### 이미 있는 것

| 영역 | 위치 | 상태 |
|---|---|---|
| preview iframe shell | `tools/design-editor/src/preview/PreviewFrame.tsx` | 있음 |
| 요소 선택 모드 | `tools/design-editor/src/preview/PreviewFrame.tsx` | hover/selection overlay 있음 |
| 제품 사용 모드 | `PreviewInteractionMode` | iframe interaction 통과 |
| preview request factory | `tools/design-editor/src/preview/previewRuntimeClient.ts` | handshake, measure, apply, reset, interaction mode 있음 |
| preview host | `tools/agent-runtime-observer/src/design-preview-host/RuntimeDesignBridge.tsx` | 앱 전용 구현 있음 |
| editable model | `tools/agent-runtime-observer/src/contracts/editableDesignModel.ts` | 컴포넌트/selector/제어 정보 있음 |
| source candidate | `tools/design-editor/src/source/sourceCandidateModel.ts` | preview request 기반 후보 생성 있음 |
| source patch plan | `tools/agent-runtime-observer/src/components/design-editor/sourcePatchPlan.ts` | 일부 CSS variable plan 있음 |
| display iframe sync | `apps/components/display-system/composition/display-frame-host.ts` | iframe target bridge 있음 |

### 부족한 것

| 부족한 항목 | 영향 |
|---|---|
| `edit-elements` interaction mode | 편집 모드와 선택 모드 책임이 섞인다. |
| edit overlay layer | iframe 내부 DOM을 직접 조작하거나 임시 style 적용에 의존하게 된다. |
| drag move operation | 위치 변경이 source candidate로 안정적으로 남지 않는다. |
| resize operation | 현재 width 조절 일부 흐름만 있고 범용 resize handle이 없다. |
| layout context model | flex/grid/absolute/table 같은 배치 방식을 구분하지 못한다. |
| replace/delete operation | 텍스트/이미지/요소 삭제를 안전하게 표현하는 protocol이 없다. |
| edit history | 사용자가 변경을 되돌리거나 비교하기 어렵다. |
| generic host SDK 확장 | 새 preview surface가 동일 편집 기능을 재사용하기 어렵다. |
| validation gate | 편집 operation이 위험한 source patch로 승격되는 것을 막기 어렵다. |

## 핵심 원칙

1. 편집은 먼저 runtime preview operation으로만 적용한다.
2. source 변경은 항상 candidate, approval, patch plan 단계를 거친다.
3. iframe 내부 DOM을 직접 끌고 다니지 않고 design-editor overlay에서 조작한다.
4. preview host는 DOM 측정과 reversible operation 적용을 담당한다.
5. design-editor는 조작 UX, operation 생성, source candidate aggregation을 담당한다.
6. preset/display-system 테마 동기화와 충돌하지 않는다.
7. 앱별 hardcoded selector logic은 surface host 또는 editable model에 남긴다.
8. 공통 프로토콜과 operation 타입은 `apps/components/design-preview/`로 승격 가능한 구조로 작성한다.

## 목표 UX

### 모드

```text
요소 선택
  - hover boundary
  - click target selection
  - measurement display

제품 사용
  - iframe pointer events passthrough
  - 앱의 실제 UI 조작

요소 편집
  - iframe pointer events blocked
  - edit overlay active
  - drag move
  - resize handles
  - hide/delete/replace actions
  - edit history and source candidates
```

### 요소 편집 모드 기본 흐름

```text
1. 요소 편집 클릭
2. hover/click으로 대상 선택
3. 선택 박스와 resize handles 표시
4. 드래그하면 overlay 위치가 먼저 이동
5. drag end 시 preview operation 생성
6. iframe host에 apply request 전송
7. source candidate 생성
8. 우측 패널에서 변경 목록 검토
9. 승인 시 source patch plan 생성
```

## 대상 아키텍처

### design-editor

```text
tools/design-editor/src/
  preview/
    PreviewFrame.tsx
    edit-mode/
      EditOverlayLayer.tsx
      editInteractionModel.ts
      editOperationBuilder.ts
      editHistoryStore.ts
      layoutConstraintModel.ts

  source/
    sourceCandidateModel.ts
    editOperationSourceCandidate.ts

  panels/
    ElementEditPanel.tsx
```

### design-preview SDK 후보 구조

초기에는 `tools/design-editor`와 `tools/agent-runtime-observer`에서 구현하되, stable해지면 아래로 승격한다.

```text
apps/components/design-preview/
  domain/
    preview-operation/
      edit-preview-operation.ts
    preview-layout-context/
      layout-context.ts

  application/
    use-cases/
      build-edit-preview-operation/
      resolve-layout-edit-strategy/

  adapters/
    outbound/
      dom-layout-context-reader/
      dom-edit-operation-applier/
```

### Hexagonal 책임 배치

`hexagonal-project-structure` 기준으로 편집 기능은 아래처럼 나누어 둔다.

| 모듈 | Layer | 책임 | 외부 공개 여부 |
|---|---|---|---|
| `apps/components/design-preview/domain` | domain | preview protocol, operation, layout context, capability type | package facade로 type 공개 |
| `apps/components/design-preview/application` | application | operation 생성, message validation, layout strategy resolution | use-case facade로 공개 |
| `apps/components/design-preview/adapters` | adapters | DOM measurement, DOM operation applier, postMessage client | 직접 deep import 금지 |
| `apps/components/design-preview/composition` | composition | host/client wiring, runtime factory | 도구와 앱이 사용하는 진입점 |
| `tools/design-editor/src/preview` | UI composition | mode 전환, iframe shell, overlay interaction | 도구 내부 전용 |
| `tools/design-editor/src/source` | application/UI boundary | preview operation을 source candidate로 변환 | 도구 내부 전용 |
| `tools/*/src/design-preview-host` | app adapter | 실제 앱 DOM과 design-preview protocol 연결 | 각 도구 내부 전용 |

원칙:

- 공통 protocol과 message shape은 `apps/components/design-preview`에 둔다.
- React overlay와 사용자 조작 UI는 `tools/design-editor`에 둔다.
- 특정 앱 selector, editable model, source scope는 각 surface host 또는 해당 도구의 adapter에 둔다.
- `design-editor`가 `agent-runtime-observer`의 내부 컴포넌트 파일을 직접 참조하지 않게 한다.
- source patch는 preview operation에서 바로 생성하지 않고 candidate/approval/use-case를 거친다.

### preview operation 확장

초기 MVP는 기존 operation과 호환되도록 `inline-style`, `attribute-toggle`을 사용한다.

장기적으로는 다음 semantic operation을 추가한다.

```ts
type EditPreviewOperation =
  | {
      kind: 'move-element';
      selector: string;
      delta: { x: number; y: number };
      strategy: 'transform' | 'position' | 'flex-order' | 'grid-placement';
    }
  | {
      kind: 'resize-element';
      selector: string;
      size: { width?: number; height?: number };
      strategy: 'width-height' | 'min-max' | 'grid-span';
    }
  | {
      kind: 'replace-element';
      selector: string;
      replacement: { kind: 'text' | 'image' | 'icon' | 'component'; value: string };
    }
  | {
      kind: 'remove-element';
      selector: string;
      strategy: 'display-none' | 'visibility-hidden' | 'structural-delete-proposal';
    };
```

## Layout Context 모델

요소 편집이 안전하려면 target과 parent layout을 알아야 한다.

```ts
type PreviewLayoutContext = {
  selector: string;
  target: {
    display: string;
    position: string;
    width: number;
    height: number;
    transform?: string;
  };
  parent: {
    selector?: string;
    display: string;
    position: string;
    flexDirection?: string;
    gridTemplateColumns?: string;
    gridTemplateRows?: string;
    gap?: string;
    alignItems?: string;
    justifyContent?: string;
  };
  siblings: Array<{
    selector: string;
    rect: { x: number; y: number; width: number; height: number };
  }>;
};
```

### Strategy 선택

| parent/target 상태 | move 전략 | resize 전략 |
|---|---|---|
| `position:absolute` | `left/top` | `width/height` |
| 일반 block/card | `transform` preview first | `width/height` |
| flex container | `order` 또는 `transform` | `width/min-width` |
| grid container | `grid-column/grid-row` 후보 | `grid span` 후보 |
| table row/cell | 제한적 preview only | row height/cell padding 후보 |
| runtime data row | source apply 제한 | preview only |

## 단계별 작업 계획

### Phase 0. 구조 고정과 Baseline 수집

목표: 편집 기능을 추가하기 전에 현재 preview, selection, display sync, source candidate 동작의 기준점을 확보한다.

작업:

- `design-preview` protocol/public facade/export 구조 확인
- `design-editor` preview shell과 source candidate 흐름 확인
- `agent-runtime-observer` host adapter의 editable node contract 확인
- 기존 select/use-product smoke 기준 저장
- display-system runtime bridge가 iframe과 별도 window tool에 모두 적용되는지 확인

완료 기준:

- 공통 타입을 둘 위치와 도구 내부 타입을 둘 위치가 분리된다.
- 변경 전 select/use-product/theme sync baseline이 기록된다.
- 이후 Phase에서 deep import가 늘어나지 않는지 확인할 기준이 생긴다.

### Phase 1. 모드와 Overlay MVP

목표: `요소 편집` 모드를 추가하고 선택된 요소를 overlay에서 이동/크기 조절할 수 있게 한다.

작업:

- `PreviewInteractionMode`에 `edit-elements` 추가
- PreviewFrame mode button에 `요소 편집` 추가
- `EditOverlayLayer` 생성
- 선택 요소 rect를 overlay box로 표시
- drag start/move/end 모델 추가
- resize handle 8방향 중 우선 right/bottom/corner 3개 구현
- iframe pointer event 차단 규칙 추가
- ESC/reset으로 overlay edit 취소

완료 기준:

- 편집 모드에서 iframe UI 대신 overlay가 이벤트를 받는다.
- 선택된 요소를 드래그하면 preview에서 위치가 바뀐다.
- 선택된 요소를 resize하면 preview에서 크기가 바뀐다.
- 기존 `요소 선택`, `제품 사용` 동작이 깨지지 않는다.

### Phase 2. Preview Operation 정규화

목표: drag/resize/delete/replace를 source candidate로 보존 가능한 operation으로 정리한다.

작업:

- `editOperationBuilder.ts` 추가
- move는 MVP에서 `transform: translate(...)` inline style로 적용
- resize는 `width`, `height` inline style로 적용
- delete는 `display: none` preview operation과 structural proposal을 분리
- operation id naming 규칙 고정
- operation reset/replace 누적 정책 정의
- source candidate 변환 함수 추가

완료 기준:

- drag/resize/delete preview가 `SourceCandidatePanel`에 후보로 쌓인다.
- reset 시 active edit operation이 제거된다.
- 같은 target의 연속 drag는 하나의 candidate로 merge된다.

### Phase 3. Layout Context와 Strategy

목표: flex/grid/container 상황에서 무조건 transform을 쓰지 않고 적절한 후보 전략을 제안한다.

작업:

- preview host measurement response에 layout context 추가
- DOM layout context reader 구현
- parent display 기반 edit strategy 선택
- flex order 후보 생성
- grid placement 후보 생성
- table/list/data row는 preview-only guard 적용

완료 기준:

- flex/grid 내부 요소를 이동할 때 source candidate에 strategy가 표시된다.
- 위험한 target은 preview-only로 제한된다.
- 사용자에게 왜 source apply가 제한되는지 보여줄 수 있다.

### Phase 4. Replace/Delete UX

목표: 요소 대체와 삭제를 안전한 제안 워크플로로 제공한다.

작업:

- edit toolbar 추가: 이동, 크기, 대체, 숨김, 삭제 제안
- text target replace
- image target src replace 후보
- icon/button label replace 후보
- delete는 바로 source 삭제가 아니라 `structural-delete-proposal`
- runtime data text는 기본 replace 비활성화

완료 기준:

- 텍스트 요소를 선택하고 다른 문구로 preview 대체 가능
- 이미지/아이콘은 placeholder replace 후보 생성 가능
- 삭제는 승인 대기 source candidate로만 생성된다.

### Phase 5. Source Patch Plan 연결

목표: 편집 operation을 실제 source patch proposal로 승격할 수 있게 한다.

작업:

- `editOperationSourceCandidate.ts` 작성
- CSS style 변경 후보와 JSX 구조 변경 후보 분리
- source scope가 없는 요소는 source apply 비활성화
- source patch plan schema 확장 필요 여부 검토
- `agent-runtime-observer` pilot source map 업데이트

완료 기준:

- move/resize는 CSS patch candidate로 표현된다.
- replace/delete는 JSX 또는 component contract 기반 후보로 표현된다.
- 승인 없이는 파일 변경이 발생하지 않는다.

### Phase 6. 검증과 시각 회귀

목표: 편집 기능이 preview 선택, 제품 사용, 테마 동기화, source candidate 흐름을 깨지 않음을 확인한다.

검증:

- `npm --prefix tools/design-editor run typecheck`
- `npm --prefix tools/agent-runtime-observer run typecheck`
- `npm --prefix apps/components/design-preview run typecheck`
- `npm --prefix apps/components/display-system run typecheck`
- Playwright smoke
  - select mode hover boundary
  - use-product mode pointer passthrough
  - edit mode drag move
  - edit mode resize
  - delete preview/reset
  - source candidate 생성
  - preset theme change after edit mode

## 에이전트 아키텍처

첨부된 Pre Route Agent Workflow Framework의 Phase candidate 관점에 맞춰, 이 작업은 `supervisor + fan_out_fan_in + generator_validator` 조합이 적합하다.

### 전체 패턴

```text
Supervisor
  ├─ Protocol/Model Agent
  ├─ Preview UX Agent
  ├─ Host SDK Agent
  ├─ Source Mapping Agent
  └─ Validation Agent

Fan-out
  각 agent가 독립 영역 조사/설계/구현

Fan-in
  Supervisor가 operation contract와 UX 흐름으로 통합

Generator-Validator
  구현 agent가 생성한 변경을 validation agent가 검증
```

### 역할 분리

| Agent | Primary pattern | 책임 | 병렬 가능 여부 | 산출물 |
|---|---|---|---|---|
| Supervisor Agent | `supervisor` | 범위 조정, contract 결정, 충돌 해결 | 기준 역할 | 통합 plan, merge decision |
| Protocol/Model Agent | `pipeline` | interaction mode, edit operation type, layout context model | 병렬 가능 | type/model 변경 |
| Preview UX Agent | `generator_validator` | EditOverlayLayer, drag/resize UI, toolbar | 병렬 가능 | React UI, interaction model |
| Host SDK Agent | `pipeline` | preview host measurement/layout context 확장 | 병렬 가능 | host adapter 변경 |
| Source Mapping Agent | `expert_pool` | edit operation → source candidate/patch plan | 병렬 가능 | source candidate mapper |
| Validation Agent | `generator_validator` | typecheck, tests, Playwright, visual regression | fan-in 이후 | validation report |

### Pre-route Phase Candidate 구성

이 계획은 route contract나 runtime driver를 즉시 바꾸지 않고, Phase별 evidence를 모아 실행 가능한 작업 후보로 다룬다.

| Phase | Owner | Primary pattern | Input evidence | Output contract | Governance |
|---|---|---|---|---|---|
| Phase 0 | Supervisor | `expert_pool` | 현재 protocol, preview shell, host adapter, smoke baseline | 구조 결정 기록 | read-only/report-only |
| Phase 1 | Preview UX Agent | `generator_validator` | mode contract, selected node measurement | edit mode UI contract | 기존 select/use-product 보존 |
| Phase 2 | Protocol/Model Agent | `pipeline` | operation 요구사항 | edit operation schema | reversible operation only |
| Phase 3 | Host SDK Agent | `pipeline` | DOM measurement, layout CSS | layout context contract | backward-compatible payload |
| Phase 4 | Preview UX + Source Mapping | `fan_out_fan_in` | selected target, replacement request | replace/delete candidate | source write 금지 |
| Phase 5 | Source Mapping Agent | `generator_validator` | operation + source scope | source candidate/patch intent | approval required |
| Phase 6 | Validation Agent | `evaluator_feedback` | 구현 결과 | validation report | failure 시 fan-in 차단 |

Workflow candidate는 아래 정보를 문서 또는 작업 ticket 단위로 남긴다.

```ts
type EditModeWorkflowCandidate = {
  phaseRef: string;
  primaryPattern:
    | 'pipeline'
    | 'fan_out_fan_in'
    | 'expert_pool'
    | 'generator_validator'
    | 'supervisor';
  ownerRole: string;
  inputEvidenceRefs: string[];
  outputContractRefs: string[];
  allowedToolScopes: string[];
  validationRefs: string[];
  fanInGate: string;
};
```

### 병렬 작업 패킷

동시에 진행 가능한 작업은 파일 책임이 겹치지 않게 나눈다.

| Work packet | 담당 Agent | 변경 영역 | 병렬 가능 대상 | Fan-in gate |
|---|---|---|---|---|
| WP-A Protocol Contract | Protocol/Model Agent | `apps/components/design-preview/domain`, tests | WP-B, WP-C | typecheck, protocol tests |
| WP-B Edit Overlay UX | Preview UX Agent | `tools/design-editor/src/preview`, styles | WP-A skeleton 이후 WP-C와 병렬 | drag/resize smoke |
| WP-C Host Measurement | Host SDK Agent | `apps/components/design-preview/adapters`, `tools/*/design-preview-host` | WP-B | measurement compatibility smoke |
| WP-D Source Candidate Mapping | Source Mapping Agent | `tools/design-editor/src/source`, MCP export | WP-B operation id 확정 후 병렬 | candidate tests |
| WP-E Display Sync Regression | Validation Agent | smoke scripts only | WP-B, WP-C, WP-D 이후 | theme sync smoke |
| WP-F Docs/Governance | Supervisor | `resources/plan/design`, architecture notes | 전 Phase 병렬 | plan consistency review |

병렬화 규칙:

- WP-A가 operation type 이름을 확정하기 전에는 WP-B/WP-D가 임시 type을 공개 API로 굳히지 않는다.
- WP-B는 UI state와 overlay 이벤트만 담당하고 source mapping을 직접 구현하지 않는다.
- WP-C는 DOM 측정과 reversible DOM 적용만 담당하고 React UI 결정을 하지 않는다.
- WP-D는 source candidate와 MCP payload를 담당하되 실제 파일 쓰기 기능은 추가하지 않는다.
- WP-E는 구현 코드를 수정하지 않고 실패 evidence를 만들어 fan-in에 전달한다. 단순 smoke fixture 보강은 허용한다.

### Phase별 병렬 구조

#### Phase 0 병렬화

```text
Supervisor Agent:
  - module boundary audit
  - public facade/export 확인

Protocol/Model Agent:
  - design-preview protocol 현재 타입 확인

Preview UX Agent:
  - PreviewFrame interaction flow 확인

Validation Agent:
  - select/use-product/theme sync baseline smoke 확인
```

fan-in 조건:

- 공통 protocol 승격 대상과 도구 내부 구현 대상이 분리되어야 한다.
- baseline smoke가 없으면 최소 확인 절차를 문서화해야 한다.

#### Phase 1 병렬화

```text
Protocol/Model Agent:
  - PreviewInteractionMode 확장
  - edit target state type 정의

Preview UX Agent:
  - EditOverlayLayer skeleton
  - mode button UI

Validation Agent:
  - 기존 select/use-product smoke baseline 작성
```

fan-in 조건:

- mode type과 UI prop naming이 일치해야 한다.
- 기존 PreviewFrame public props가 깨지지 않아야 한다.

#### Phase 2 병렬화

```text
Protocol/Model Agent:
  - edit operation builder contract

Preview UX Agent:
  - drag/resize event handling

Source Mapping Agent:
  - operation → source candidate skeleton
```

fan-in 조건:

- operation id, selector, reset policy가 같아야 한다.
- source candidate가 preview operation을 손실 없이 참조해야 한다.

#### Phase 3 병렬화

```text
Host SDK Agent:
  - layout context reader
  - measurement payload 확장

Protocol/Model Agent:
  - layout strategy resolver

Validation Agent:
  - flex/grid/table fixture smoke
```

fan-in 조건:

- host payload가 기존 design-editor와 backward-compatible 해야 한다.
- layout context가 없는 surface에서도 edit mode가 preview-only로 동작해야 한다.

#### Phase 4-5 병렬화

```text
Preview UX Agent:
  - replace/delete toolbar

Source Mapping Agent:
  - structural proposal candidate
  - CSS patch candidate

Validation Agent:
  - approval-required guard 검증
```

fan-in 조건:

- delete는 직접 source 삭제로 이어지지 않는다.
- runtime data replace는 기본 비활성화된다.

#### Phase 6 병렬화

```text
Validation Agent:
  - typecheck/test/smoke 실행
  - theme sync after edit mode 검증

Supervisor Agent:
  - 실패 항목을 Phase별 owner에게 재분배

Preview UX/Host/Source Agents:
  - 실패 원인별 최소 수정
```

fan-in 조건:

- 편집 모드 진입 후에도 preset/display-system 테마 변경 이벤트가 도구와 preview iframe에 반영되어야 한다.
- source candidate 생성 이후 reset이 preview operation과 candidate state를 모두 일관되게 정리해야 한다.
- smoke 결과는 `resources/artifacts/design-editor/runs/` 아래에 남긴다.

## 진행 중인 작업에 반영해야 할 변경점

현재 계획대로 진행할 때 기존 설명에서 다음 내용을 명시적으로 고정한다.

1. `요소 편집`은 `요소 선택`의 확장이 아니라 별도 interaction mode로 둔다.
2. drag/resize는 iframe DOM 직접 드래그가 아니라 overlay event로 조작하고, host에는 operation만 전달한다.
3. text/image/icon/component replace는 초기에는 preview 후보와 source candidate로 제한한다.
4. component registry 기반 교체는 별도 slice로 분리하고, MVP에서는 텍스트/이미지/아이콘/삭제 제안을 우선한다.
5. flex/grid/table/data-row는 layout context에 따라 source apply 가능 여부를 다르게 표시한다.
6. preset theme sync는 edit mode smoke에 포함한다.
7. 추후 생성되는 도구는 `design-preview` composition 진입점과 display-system runtime client를 붙이면 같은 protocol을 재사용할 수 있어야 한다.

## Governance와 Guardrails

### 허용

- reversible preview operation
- source candidate 생성
- approval-required patch plan 생성
- iframe overlay 기반 조작
- layout context 기반 strategy suggestion

### 금지

- 사용자 승인 없는 source file 변경
- runtime data row의 구조 삭제 자동 적용
- iframe 내부 앱 state를 직접 mutate하는 비가역 조작
- source scope가 없는 요소의 source apply 활성화
- design-editor가 특정 앱 파일 구조를 하드코딩

### 중단 조건

- 기존 `요소 선택` hover/selection이 깨짐
- `제품 사용` 모드에서 iframe pointer passthrough가 깨짐
- preset theme sync가 edit mode에서 끊김
- preview operation reset이 동작하지 않음
- source candidate가 실제 selector/source scope를 잃음

## 구현 우선순위

1. `edit-elements` 모드와 overlay skeleton
2. drag move preview operation
3. resize preview operation
4. source candidate 연결
5. delete/hide preview
6. layout context payload
7. flex/grid strategy
8. replace UX
9. source patch plan 확장
10. Playwright visual smoke 자동화

## Open Questions

1. `요소 편집` 모드에서 hover selection을 유지할지, 먼저 선택 모드에서 선택한 요소만 편집할지 결정해야 한다.
2. 자유 배치를 source patch로 승격할 때 `transform`을 기본으로 할지, parent layout strategy를 필수로 요구할지 결정해야 한다.
3. delete UX의 label은 `삭제`보다 `삭제 제안`으로 표현하는 것이 안전한지 검토해야 한다.
4. replace component 기능은 초기에는 text/image/icon에 한정할지, component registry 기반 교체까지 포함할지 결정해야 한다.
5. edit history를 local React state로 시작할지, queue/source candidate store와 통합할지 결정해야 한다.

## 첫 구현 Slice

가장 작은 안전한 slice는 다음이다.

```text
Slice A: Edit Mode MVP
  - interactionMode: edit-elements
  - mode button: 요소 편집
  - selected target overlay
  - drag move with transform
  - resize with width/height
  - reset active edit operation
  - source candidate 생성
```

이 slice가 통과하면 다음 slice에서 replace/delete/layout strategy를 확장한다.
