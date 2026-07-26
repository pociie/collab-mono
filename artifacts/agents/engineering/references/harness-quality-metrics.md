
하네스 품질 지표 — 모듈별 데이터 처리 의견
각 모듈이 이미 가진 데이터 계약(Diagnostic, ReportEvent, TraceGraph, CompiledAst 등)을 기반으로, 지금 수집 가능한 것과 추가로 처리하면 좋을 것을 구분해 제시합니다.

DOCS (features/document → engine/ast)
역할: .md + .collab.yaml 컴파일, anchor 무결성, sidecar 정규화

이 모듈은 하네스의 입력 게이트입니다. 여기서 발생하는 Diagnostic의 양과 종류가 하위 모든 모듈의 품질에 직결됩니다.

이미 존재하는 데이터

CompiledAst.diagnostics: Diagnostic[] — level, code, path 포함
MarkdownAnchor.contentHash — anchor 내용 변경 감지 가능
normalization 과정에서 적용된 fallback ID 수
수집을 권장하는 지표

지표	출처	게이트
diagnostics에서 error 수 / warning 수	CompiledAst.diagnostics	Correctness
anchor.contentHash 변경 여부 (이전 컴파일 대비)	AST compile 전후 비교	Harness Behavior
fallback ID 적용 횟수 (normalization 품질)	normalizeSidecarDocument 내부 카운터	Correctness
compile 소요 시간 (ms)	compileDocumentPair 래핑	Efficiency
anchor가 존재하지 않는 Mission sourceAnchor 수	document-integrity diagnostic 필터	Correctness
왜 이 데이터인가: Document는 Mission/Goal이 만들어지기 전 단계이므로, compile diagnostic이 많은 문서에서 시작된 Agent 작업은 이후 단계에서 참조 오류가 cascading됩니다. contentHash 변경은 "anchor가 사람에 의해 수정되었는지 Agent에 의해 수정되었는지"를 추적하는 기반이 됩니다.

MISSION (features/mission → ui/mission)
역할: Mission 초안 생성, 배포 전 Goal 편집, anchor-to-Mission 매핑

이 모듈은 작업 범위와 순서의 선언 게이트입니다. sequence edge(previous/next)의 정확도가 Agent가 작업 맥락을 올바르게 이어받는지를 결정합니다.

이미 존재하는 데이터

ProjectedGraph.adjacency — mission 간 previous/next adjacency
Graph diagnostic: edge.cycle, graph.hierarchy.order_duplicate
createReportSeed()의 previousMissionIds — lineage 수집 완료
SnapshotHierarchy — Mission 계층 스냅샷
수집을 권장하는 지표

지표	출처	게이트
Mission 초안 → 배포까지의 Goal 수정 횟수	Mission editor event (deploy 전 edit count)	Harness Behavior
previous/next edge의 confidence 분포 (manual vs inferred)	Edge.confidence 필드 집계	Correctness
Mission에 연결된 이전 Mission 수 (derived_from 깊이)	TraceGraph.derived_from 링크 체인	Harness Behavior
hierarchy diagnostic 발생 수 (graph.hierarchy.*)	validateHierarchy 결과	Correctness
sequence cycle 발생 여부 (edge.cycle)	validateGraph 결과	Safety
Goal 배포 시 Graph diagnostic이 0인 비율	compile + graph validate 통합 결과	Correctness
왜 이 데이터인가: Edge.confidence가 inferred인 관계가 많으면 Agent가 작업 순서를 추측한 것이고, 이후 WORKFLOW에서 잘못된 이전 맥락을 참조할 가능성이 높습니다. Mission lineage 깊이가 커질수록 traceBackward 탐색 비용도 늘어나므로 Efficiency 게이트와 연결됩니다.

GOAL (features/goal → ui/goal + GoalWorkspace)
역할: 배포 후 Goal 상태 정책, Workspace 완성도, 조정 요청 추적

이 모듈은 실행 상태와 블로킹 조건의 가시성 게이트입니다. goal-workspace-policy.ts의 상태 전이가 품질 지표의 핵심 원천입니다.

이미 존재하는 데이터

GoalStatus: planned / running / waiting_feedback / rejected / done
GoalWorkspace.openAdjustmentRequestCount
ReportUiState.openFeedbackCount, acceptedDecisionCount
WorkSnapshot.goals[].status — snapshot 시점의 Goal 상태
수집을 권장하는 지표

지표	출처	게이트
Goal당 waiting_feedback 진입 횟수	GoalStatus 전이 이벤트	Harness Behavior
waiting_feedback → running 복귀 소요 시간	Report review.feedback_resolved 타임스탬프 차이	Efficiency
rejected 상태 Goal 비율	WorkSnapshot.goals 상태 집계	Correctness
done에 도달한 Goal 중 AdjustmentRequest가 0인 비율	acceptedDecisionCount 대비	Harness Behavior
Workspace materialization 실패 (Goal 수 불일치)	requireVertex 실패 시	Correctness
Goal 완료까지 평균 step 실행 횟수	StepSnapshot count per Goal	Harness Behavior
왜 이 데이터인가: waiting_feedback이 많은 Goal은 Agent가 스스로 결정을 내리지 못하고 있는 신호입니다. guideline.md의 "recovery success" 지표에 해당하며, feedback 해결 소요 시간은 사람과 Agent 사이의 협력 효율을 측정합니다. Workspace materialization 실패는 Graph hierarchy와 AST 선언이 어긋났다는 신호이므로 즉각적인 Correctness 경고입니다.

WORKFLOW (features/agent-runtime-workflow → engine/prompt → services/reporting)
역할: Agent workflow 실행, prompt 실행, AdjustmentRequest materialization, evidence 생성

이 모듈은 Agent 행동 품질의 직접 측정 지점입니다. guideline.md의 "도구 사용 품질", "실행 경로", "안전성" 지표가 여기 집중됩니다.

이미 존재하는 데이터

AdjustmentProvenance.promptRunId — prompt run 추적 키
PromptRun — 원문, 진단, trace ID 보관
AdjustmentRequest.status: waiting_feedback / materialized / needs_review
ReportEvent: workspace.workflow_snapshot_captured, workspace.result_submitted
Evidence.kind: diff, code, test_case, before_after 등
TraceGraph 링크: uses_prompt, raised_during, resolved_by, produced
수집을 권장하는 지표

지표	출처	게이트
needs_review 응답 비율 (AI 응답 decode 실패)	json-adjustment-response-decoder 결과	Correctness
validateAdjustmentProposal 실패 유형별 카운트	adjustment-proposal-policy 진단	Correctness
step당 평균 promptRunIds 수 (불필요한 재실행 탐지)	StepSnapshot.promptRunIds.length 평균	Harness Behavior
step당 evidence 생성 수 (evidenceIds.length)	StepSnapshot.evidenceIds	Harness Behavior
adjustment 없이 완료된 step 비율	adjustmentRequestIds.length === 0 비율	Efficiency
interaction kind 분포 (single_select / visual_select / qa_review 등)	AdjustmentInteraction.kind 집계	Harness Behavior
feedback → decision 해결률	responds_to / resolved_by 링크 커버리지	Safety
evidence에 beforeRef / afterRef 없는 비율	Evidence 필드 null 체크	Safety
interaction alias 정규화 실패 (alias → canonical 변환 실패)	InteractionNormalizerRegistry	Correctness
왜 이 데이터인가: needs_review는 AI가 파싱 불가능한 응답을 반환한 것으로, Prompt adapter의 alias 정규화 커버리지나 프롬프트 자체의 문제를 의미합니다. step당 promptRunIds 수가 많으면 Agent가 같은 step을 반복 실행하고 있다는 신호(guideline.md의 "retry count"와 동일)입니다. beforeRef/afterRef 누락은 Tracker의 비교 기능 자체를 무력화하므로 Safety 게이트에 해당합니다.

통합 관점: services/reporting와 services/provenance를 활용한 품질 루프
현재 Report의 append-only 이벤트 저장과 TraceGraph는 품질 지표를 소급해서 계산할 수 있는 구조를 이미 갖추고 있습니다. 추가 작업 없이 다음 처리 흐름을 만들 수 있습니다.


ReportEvent journal
  -> replayReport()
  -> buildTraceGraph()
  -> 지표 집계 함수 (per-mission, per-goal, per-step)
  -> 품질 카드 (guideline.md JSON 형식)
특히 추가하면 즉시 활용 가능한 단일 처리 포인트는 다음 두 곳입니다.

createReportSeed() 호출 시점 — promptRunIds, adjustmentRequestIds, evidenceIds를 수집하는 시점이므로 여기에 Harness Behavior 지표 스냅샷을 함께 생성할 수 있습니다.

buildTraceGraph() 직후 — 링크 타입별 카운트(uses_prompt, raised_during, resolved_by 등)를 집계하면 guideline.md의 "tool call count", "failed tool call count", "recovery success" 지표를 별도 instrumentation 없이 계산할 수 있습니다.


# Harness Quality Metrics

guideline.md의 4개 품질 게이트(Correctness / Harness Behavior / Safety / Efficiency)를 Collab 모듈 구조에 맞게 매핑한 지표 정의와 UI 제공 방안이다.

모든 지표는 이미 존재하는 데이터 계약(`Diagnostic`, `ReportEvent`, `TraceGraph`, `CompiledAst`, `WorkSnapshot` 등)에서 집계하거나, 단일 처리 포인트를 추가해 수집할 수 있다.

---

## 모듈별 지표 정의

### DOCS (`features/document` → `engine/ast`)

역할: `.md + .collab.yaml` 컴파일, anchor 무결성, sidecar 정규화.
DOCS는 하네스의 **입력 게이트**다. 여기서 발생하는 Diagnostic의 양과 종류가 하위 모든 모듈의 품질에 직결된다.

**데이터 출처**

| 출처 | 설명 |
| --- | --- |
| `CompiledAst.diagnostics` | `level`, `code`, `path` 포함 |
| `MarkdownAnchor.contentHash` | anchor 내용 변경 감지 |
| `normalizeSidecarDocument` | fallback ID 적용 횟수 |
| `compileDocumentPair` 래핑 | compile 소요 시간 |

**수집 지표**

| 지표 | 집계 방법 | 게이트 |
| --- | --- | --- |
| compile error 수 | `diagnostics.filter(d => d.level === 'error').length` | Correctness |
| compile warning 수 | `diagnostics.filter(d => d.level === 'warning').length` | Correctness |
| anchor 무결성 통과 여부 | `error` 수 === 0 | Correctness |
| anchor contentHash 변경 수 | 이전 compile 결과와 hash 비교 | Harness Behavior |
| fallback ID 적용 횟수 | normalization 내부 카운터 | Correctness |
| compile 소요 시간 (ms) | `compileDocumentPair` 전후 타임스탬프 | Efficiency |
| 존재하지 않는 `sourceAnchor` 참조 수 | `MISSING_SOURCE_ANCHOR` diagnostic 필터 | Correctness |

---

### MISSION (`features/mission` → `ui/mission`)

역할: Mission 초안 생성, 배포 전 Goal 편집, anchor-to-Mission 매핑, sequence edge 선언.
MISSION은 **작업 범위와 순서의 선언 게이트**다. sequence edge의 정확도가 Agent가 작업 맥락을 올바르게 이어받는지를 결정한다.

**데이터 출처**

| 출처 | 설명 |
| --- | --- |
| `ProjectedGraph.adjacency` | mission 간 previous/next adjacency |
| `Edge.confidence` | `manual` / `inferred` / `low` / `medium` / `high` |
| `validateHierarchy` 결과 | hierarchy diagnostic |
| `validateGraph` 결과 | sequence cycle diagnostic |
| `TraceGraph.derived_from` 링크 | lineage 깊이 |
| Mission editor 이벤트 | 배포 전 Goal 수정 횟수 |

**수집 지표**

| 지표 | 집계 방법 | 게이트 |
| --- | --- | --- |
| hierarchy diagnostic 발생 수 | `graph.hierarchy.*` code 필터 | Correctness |
| sequence cycle 발생 여부 | `edge.cycle` diagnostic 존재 여부 | Safety |
| `inferred` edge 비율 | `Edge.confidence === 'inferred'` / 전체 edge | Correctness |
| Mission lineage 깊이 | `derived_from` 링크 체인 길이 | Harness Behavior |
| 배포 전 Goal 수정 횟수 | Mission editor 이벤트 카운터 | Harness Behavior |
| Graph diagnostic 없이 배포된 비율 | compile + graph validate 통합 결과 | Correctness |

---

### GOAL (`features/goal` → `ui/goal`)

역할: 배포 후 Goal 상태 정책, Workspace 완성도, 조정 요청 추적.
GOAL은 **실행 상태와 블로킹 조건의 가시성 게이트**다. `goal-workspace-policy.ts`의 상태 전이가 품질 지표의 핵심 원천이다.

**데이터 출처**

| 출처 | 설명 |
| --- | --- |
| `GoalStatus` | `planned` / `running` / `waiting_feedback` / `rejected` / `done` |
| `GoalWorkspace.openAdjustmentRequestCount` | 미해결 조정 요청 수 |
| `ReportUiState.openFeedbackCount` | 미해결 feedback 수 |
| `ReportUiState.acceptedDecisionCount` | 확정된 decision 수 |
| `WorkSnapshot.goals[].status` | snapshot 시점 상태 |
| Report `review.feedback_resolved` 타임스탬프 | feedback 해결 소요 시간 |

**수집 지표**

| 지표 | 집계 방법 | 게이트 |
| --- | --- | --- |
| Goal 완료율 (`done` 비율) | `done` 수 / 전체 Goal 수 | Correctness |
| `rejected` Goal 비율 | `rejected` 수 / 전체 Goal 수 | Correctness |
| `waiting_feedback` 진입 횟수 | GoalStatus 전이 이벤트 카운터 | Harness Behavior |
| feedback 해결 소요 시간 (평균 ms) | `feedback_resolved` - `session_opened` 타임스탬프 차이 | Efficiency |
| Workspace materialization 실패 여부 | `requireVertex` 실패 시 | Correctness |
| Goal당 평균 step 실행 횟수 | `StepSnapshot` count / Goal count | Harness Behavior |
| AdjustmentRequest 없이 완료된 Goal 비율 | `adjustmentRequestIds.length === 0` 비율 | Efficiency |

---

### WORKFLOW (`features/agent-runtime-workflow` → `engine/prompt` → `services/reporting`)

역할: Agent workflow 실행, prompt 실행, AdjustmentRequest materialization, evidence 생성.
WORKFLOW는 **Agent 행동 품질의 직접 측정 지점**이다. guideline.md의 "도구 사용 품질", "실행 경로", "안전성" 지표가 여기 집중된다.

**데이터 출처**

| 출처 | 설명 |
| --- | --- |
| `AdjustmentRequest.status` | `waiting_feedback` / `materialized` / `needs_review` |
| `PromptRun` | 원문, 진단, trace ID |
| `StepSnapshot.promptRunIds` | step당 prompt 실행 수 |
| `StepSnapshot.adjustmentRequestIds` | step당 조정 요청 수 |
| `StepSnapshot.evidenceIds` | step당 evidence 수 |
| `Evidence.beforeRef` / `afterRef` | 비교 가능한 revision 주소 |
| `AdjustmentInteraction.kind` | interaction 유형 |
| `TraceGraph` 링크 | `uses_prompt`, `raised_during`, `resolved_by`, `produced` |
| `json-adjustment-response-decoder` 결과 | `needs_review` 비율 |
| `validateAdjustmentProposal` 결과 | proposal 검증 실패 유형 |

**수집 지표**

| 지표 | 집계 방법 | 게이트 |
| --- | --- | --- |
| `needs_review` 응답 비율 | `needs_review` 수 / 전체 AdjustmentRequest | Correctness |
| proposal 검증 실패 유형별 카운트 | `validateAdjustmentProposal` diagnostic 집계 | Correctness |
| step당 평균 prompt 실행 수 | `promptRunIds.length` 평균 | Harness Behavior |
| step당 evidence 생성 수 | `evidenceIds.length` 평균 | Harness Behavior |
| adjustment 없이 완료된 step 비율 | `adjustmentRequestIds.length === 0` 비율 | Efficiency |
| interaction kind 분포 | `AdjustmentInteraction.kind` 집계 | Harness Behavior |
| feedback → decision 해결률 | `resolved_by` 링크 / `raised_during` 링크 | Safety |
| `beforeRef` / `afterRef` 누락 비율 | `Evidence` 필드 null 체크 | Safety |
| interaction alias 정규화 실패 수 | `InteractionNormalizerRegistry` 오류 | Correctness |

---

## 통합 처리 포인트

지표를 소급 계산하거나 실시간 수집하는 두 가지 경로가 있다.

### 소급 계산 (Report replay)

```
ReportEvent journal
  -> replayReport()
  -> buildTraceGraph()
  -> aggregateQualityMetrics(report, graph)
  -> QualityCard (guideline.md JSON 형식)
```

`buildTraceGraph()` 직후 링크 타입별 카운트를 집계하면 별도 instrumentation 없이 다음을 계산할 수 있다.

- `uses_prompt` 링크 수 → step당 prompt 실행 수
- `raised_during` 링크 수 → step당 조정 요청 수
- `resolved_by` / `raised_during` 비율 → feedback 해결률
- `produced` 링크 수 → evidence 생성 수

### 실시간 수집 (처리 포인트 2곳)

**1. `createReportSeed()` 호출 시점**

Mission 배포와 동시에 Harness Behavior 지표 스냅샷을 생성한다.

```ts
const seed = createReportSeed({ prepared, missionId, snapshotId, capturedAt });

const harnessSnapshot = {
  missionId,
  snapshotId,
  capturedAt,
  docDiagnosticCount: prepared.diagnostics.length,
  hierarchyDiagnosticCount: /* validateHierarchy 결과 */,
  inferredEdgeRatio: /* Edge.confidence 집계 */,
  goalCount: seed.sections.length,
};
```

**2. `runAdjustment()` 완료 시점**

prompt run이 끝날 때마다 Workflow 지표를 누적한다.

```ts
const result = await runAdjustment({ agent, input, materialization });

const workflowMetric = {
  promptRunId: result.promptRunId,
  status: result.status, // materialized | needs_review
  interactionKind: result.adjustmentRequest?.interaction.kind,
  proposalValidationPassed: result.status !== 'needs_review',
};
```

---

## UI 제공 방안

각 feature 화면에서 **지금 이 작업이 얼마나 잘 진행되고 있는지**를 한눈에 확인할 수 있도록 제공한다. 화면별 진입점이 다르므로 공통 컴포넌트를 공유하되 표시하는 지표 집합은 다르게 구성한다.

---

### 공통 원칙

**게이트 배지 (Gate Badge)**

4개 게이트 각각을 `pass` / `warn` / `fail` 세 가지 상태로 표시한다.

```
[ ✓ Correctness ]  [ ✓ Harness ]  [ ⚠ Safety ]  [ ✓ Efficiency ]
```

- `pass` (초록): 모든 지표가 기준 이하
- `warn` (노랑): 일부 지표가 기준 초과, 작업 진행 가능
- `fail` (빨강): 하나 이상의 지표가 블로킹 수준

배지를 누르면 해당 게이트의 세부 지표가 드로어 또는 툴팁으로 펼쳐진다.

**수치 표시 규칙**

- 정수 카운트는 숫자 그대로 표시한다 (`3개 오류`).
- 비율은 퍼센트로 표시한다 (`12% needs_review`).
- 시간은 초 단위로 환산한다 (`평균 48s`).
- 기준치(threshold)를 초과하면 수치 옆에 `↑` 또는 빨간 텍스트로 강조한다.

---

### DOCS 화면 (Active DOCS 패널)

DOCS 화면은 문서 전체의 **컴파일 건강도**를 보여준다. 사용자가 anchor를 수정하거나 sidecar를 편집할 때 즉각 피드백을 받을 수 있어야 한다.

**배치 위치:** Active DOCS 패널 우상단 또는 문서 헤더 아래

**표시 구성**

```
┌─────────────────────────────────────────────┐
│  sprint-w22.md                              │
│  [ ✓ Correctness ]  [ ✓ Efficiency ]        │
├─────────────────────────────────────────────┤
│  컴파일 결과                                 │
│  ● 오류 0  ⚠ 경고 2  ℹ 정보 1              │
│                                             │
│  ⚠ MISSING_SOURCE_ANCHOR  mission-payments  │
│  ⚠ ORDER_DUPLICATE        goal-recovery     │
│                                             │
│  compile 38ms  │  anchor 12개  │  fallback 0 │
└─────────────────────────────────────────────┘
```

- diagnostic 목록은 `error` → `warning` → `info` 순으로 정렬한다.
- 항목을 누르면 해당 anchor 또는 sidecar 위치로 스크롤한다.
- `fallback > 0`이면 "ID가 자동 생성된 항목이 있습니다" 안내를 함께 표시한다.
- compile 시간이 길면 (예: 200ms 초과) Efficiency 배지를 `warn`으로 전환한다.

---

### MISSION 화면 (Mission 카드 / 에디터)

MISSION 화면은 **배포 준비 상태**와 **작업 순서 신뢰도**를 보여준다. 배포 버튼 근처에 배치하여 오류 있는 상태로 배포하는 것을 방지한다.

**배치 위치:** Mission 에디터 하단 또는 배포 버튼 좌측

**표시 구성**

```
┌────────────────────────────────────────────────────┐
│  mission-payments  배포 준비 상태                   │
│  [ ✓ Correctness ]  [ ⚠ Harness ]  [ ✓ Safety ]   │
├────────────────────────────────────────────────────┤
│  Goal 구성      4개  모두 계층 유효                  │
│  Edge 신뢰도    manual 2  inferred 3  →  60% 추론  │
│  수정 횟수      배포 전 Goal 편집 5회                │
│  이전 Mission   2단계 lineage                       │
│                                                    │
│  ⚠ inferred edge가 50% 이상입니다.                  │
│     작업 순서를 수동으로 확인하세요.                  │
└────────────────────────────────────────────────────┘
```

- `inferred` edge가 전체의 50%를 초과하면 Harness 배지를 `warn`으로 전환하고 인라인 안내를 표시한다.
- hierarchy diagnostic이 `error`이면 배포 버튼을 비활성화하고 오류 목록을 표시한다.
- lineage 깊이가 3 이상이면 "이전 Mission이 깊습니다. Agent 맥락이 길어질 수 있습니다"를 안내한다.
- 배포 전 수정 횟수가 많으면 (예: 10회 초과) "작업 범위가 여러 번 바뀌었습니다"를 표시한다.

---

### GOAL 화면 (Goal Workspace)

GOAL 화면은 **진행 중인 작업의 상태 분포**와 **블로킹 조건**을 보여준다. 사용자가 어느 Goal이 막혀 있고 얼마나 오래 대기 중인지 한눈에 파악해야 한다.

**배치 위치:** Workspace 패널 상단 요약 바

**표시 구성 (상단 요약 바)**

```
┌─────────────────────────────────────────────────────────────┐
│  mission-payments  Workspace                                │
│  Goal 4개  │  done 1  running 1  waiting 1  planned 1      │
│  [ ✓ Correctness ]  [ ⚠ Harness ]  [ ✓ Safety ]           │
│                                                             │
│  ⚠ feedback 대기 중  goal-recovery-ui  →  48분 경과         │
└─────────────────────────────────────────────────────────────┘
```

**표시 구성 (Goal 카드 인라인)**

각 Goal 카드 오른쪽 하단에 소형 지표 뱃지를 붙인다.

```
┌─────────────────────────────────────┐
│  goal-recovery-ui                   │
│  ● waiting_feedback                 │
│                          step 3/5   │
│                          adj 2개    │
│                          48분 경과 ↑ │
└─────────────────────────────────────┘
```

- `waiting_feedback` 상태이면 카드 테두리를 노랑으로 강조한다.
- feedback 대기 시간이 임계치(예: 30분) 초과 시 `↑`와 함께 빨간 텍스트로 표시한다.
- `rejected` Goal이 있으면 Correctness 배지를 `fail`로 전환한다.
- Workspace materialization 실패 시 "일부 Goal을 불러오지 못했습니다. Graph 오류를 확인하세요" 배너를 표시한다.

**상태 분포 미니 차트**

Goal 수가 5개 이상이면 상단 요약 바 안에 작은 가로 막대로 상태 비율을 시각화한다.

```
done ████░░░░░░░░  25%
running ██████░░░░  50%
waiting ██░░░░░░░░  25%
```

---

### WORKFLOW 화면 (Agent Workflow 타임라인)

WORKFLOW 화면은 **Agent의 행동 경로**와 **각 step의 품질 신호**를 보여준다. 사용자가 어떤 step에서 문제가 있었는지, prompt 재실행이 많은지, evidence가 추적 가능한지를 확인한다.

**배치 위치:** Workflow 타임라인 헤더 + 각 step 항목 우측

**표시 구성 (타임라인 헤더)**

```
┌──────────────────────────────────────────────────────────────┐
│  workflow-payment-validation                                 │
│  [ ✓ Correctness ]  [ ⚠ Harness ]  [ ✓ Safety ]            │
│                                                              │
│  step 5개  │  prompt runs 7  │  adj 2  │  evidence 3        │
│  needs_review 1개 (14%)  │  feedback 해결률 100%             │
│                                                              │
│  ⚠ step-implement-validator  prompt run 3회 (평균 1.4회 초과) │
└──────────────────────────────────────────────────────────────┘
```

**표시 구성 (step 항목 인라인)**

각 step 항목 오른쪽에 소형 지표를 표시한다.

```
┌──────────────────────────────────────────────────────┐
│  ▶  step: implement-validator      ● running         │
│                                                      │
│     prompt ×3 ↑   adj ×1   evidence ×1              │
│                                                      │
│     [ needs_review ]  ⚠ AI 응답을 파싱하지 못했습니다  │
└──────────────────────────────────────────────────────┘
```

- `needs_review`인 AdjustmentRequest가 있으면 step 항목에 `[ needs_review ]` 뱃지를 표시하고 원인 메시지를 함께 제공한다.
- prompt run 수가 평균을 초과하면 `↑` 표시와 함께 "이 step이 반복 실행되었습니다"를 안내한다.
- evidence에 `beforeRef` / `afterRef`가 없으면 "비교 불가" 아이콘을 붙여 Tracker에서 before-after를 제공할 수 없음을 미리 알린다.
- interaction kind 분포는 타임라인 헤더의 접이식 영역에 표시한다.

```
interaction 분포
  single_select  ████████  80%
  qa_review      ██        20%
```

---

## 지표 threshold 기준 (초기값)

실제 운영 데이터 없이는 정확한 기준을 정하기 어렵다. 초기 배포에서는 아래 값으로 시작하고 production 피드백을 받아 조정한다.

| 지표 | warn 기준 | fail 기준 |
| --- | --- | --- |
| compile error 수 | 1개 이상 | 3개 이상 |
| `inferred` edge 비율 | 50% 이상 | 80% 이상 |
| `needs_review` 비율 | 10% 이상 | 30% 이상 |
| step당 prompt run 수 | 평균 + 1 초과 | 평균 + 3 초과 |
| `waiting_feedback` 경과 시간 | 30분 초과 | 2시간 초과 |
| `rejected` Goal 비율 | 25% 이상 | 50% 이상 |
| feedback 해결률 | 80% 미만 | 50% 미만 |
| evidence `beforeRef` 누락 비율 | 30% 이상 | 60% 이상 |

---

## 데이터 흐름 요약

```
DOCS
  compileDocumentPair()
    -> CompiledAst.diagnostics
    -> anchor contentHash
          |
          v
MISSION
  prepareDocumentGraph()
    -> validateHierarchy diagnostics
    -> Edge.confidence 분포
          |
          v
GOAL
  GoalWorkspace (goal-workspace-policy)
    -> GoalStatus 전이
    -> openAdjustmentRequestCount
          |
          v
WORKFLOW
  runAdjustment()
    -> AdjustmentRequest.status
    -> PromptRun provenance
          |
          v
services/reporting
  createReportSeed()  → Harness 스냅샷
  buildTraceGraph()   → TraceGraph 링크 집계
          |
          v
services/provenance
  aggregateQualityMetrics()
    -> QualityCard (guideline.md JSON 형식)
    -> 각 feature UI 지표 공급
```

Report의 append-only 이벤트와 TraceGraph는 **소급 계산** 경로를 제공한다. 특정 Mission의 품질을 과거 시점으로 재계산하거나 여러 Mission의 지표를 비교할 때 `replayReport()` → `buildTraceGraph()` → `aggregateQualityMetrics()` 파이프라인을 그대로 재사용할 수 있다.
