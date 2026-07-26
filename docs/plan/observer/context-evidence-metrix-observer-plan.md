# Context Evidence Metrix Observer Plan

## 목적

`apps/web/metrix-observer`를 정적 리팩토링 지표 대시보드에서 한 단계 확장해, AI 작업이 멈추거나 품질이 낮아지는 원인이 **어떤 컨텍스트 증거 부족에서 발생했는지** 관측하고 보완 경로를 제안하는 도구로 만든다.

핵심은 특정 파일을 자동으로 하드코딩 주입하는 것이 아니다. `requiredContextKinds`가 발생했을 때 다음과 같은 확장 가능한 보완 수단을 관측하고 선택할 수 있어야 한다.

- workspace 설정에 등록된 context source
- 사용자가 첨부한 파일 또는 보완 문서
- routing knowledge/RAG 검색 결과
- 최근 runtime inspection, manifest, trace, coordination 응답
- module fitness, refactor metric, quality profile
- 작업별로 필요한 agent capability와 tool policy

즉, observer는 “이 파일을 넣어라”가 아니라 “현재 작업에 어떤 evidence kind가 부족하며, 어떤 보완 경로를 사용할 수 있는가”를 보여주는 control surface가 되어야 한다.

## 현재 확인된 문제

`http://127.0.0.1:5175/index.html`을 기준으로 실제 prompt를 실행했을 때 다음 흐름이 확인되었다.

1. router는 `requiredContextKinds: ['plan', 'front', 'test']`를 판단했다.
2. runtime은 해당 context를 자동으로 materialize하지 못했다.
3. 작업은 `waiting_coordination` 상태로 전환되었다.
4. 사용자가 조정 응답으로 필요한 자료를 명시해도, 원래 run이 보완 context를 사용해 재개되지 않았다.
5. 최종 응답은 “필수 컨텍스트가 부족합니다: plan, front, test.”로 종료되었다.
6. runtime inspection에는 `activeNegotiations`, `quality.profiles`, `recentCompleted` 정도만 보이고, 누락 context와 보완 응답이 어떻게 처리됐는지 충분히 드러나지 않았다.

이 문제는 context 자동 주입을 특정 값으로 고정해서 해결하면 안 된다. 다양한 작업에서 같은 구조가 반복될 수 있으므로, **Context Evidence 보완 매커니즘**과 이를 관측하는 observer UI가 필요하다.

## 설계 원칙

### 1. 지표는 기존 agent-runtime/conversation 지표를 우선 사용한다

새로운 별도 품질 체계를 만들지 않고, 현재 모듈에 이미 있는 지표와 도메인 개념을 observer projection으로 끌어올린다.

사용할 agent-runtime 개념:

- `ContextInspectionReport`
  - `status`
  - `missingContext`
  - `riskyContext`
  - `misplacedContext`
  - `budget.usedByKind`
  - `budget.exceededKinds`
  - `recommendations`
- `ContextSufficiencyVerdict`
  - `status`
  - `missingContextCandidates`
  - `rationale`
  - `reviewed`
- `ExecutionConfidenceReport`
  - `score`
  - `threshold`
  - `decision`
  - `missingContext`
  - `risks`
  - `recommendedAgents`
  - `requiredApprovals`
- `WorkflowQualityProfile`
  - `observations`
  - `signals`
  - `proposals`
- `HarnessMetricId`
  - `workflow.low_confidence_ratio`
  - `workflow.confidence_recovery_rate`
  - `workflow.handoff_package_gap_ratio`
  - `workflow.context_budget_warning_rate`
  - `workflow.unresolved_skill_ref_count`
  - `workflow.avg_evidence_per_step`
  - `workflow.evidence_missing_refs_ratio`
  - `workflow.feedback_resolution_rate`
  - `workflow.approval_gate_ratio`

사용할 conversation 개념:

- `RoutingObservation`
  - `routeKind`
  - `topology`
  - `selectedAgentIds`
  - `confidence`
  - `policyAdjustmentCount`
  - `outcome: 'context_requested'`
- `AgentConfigurationRecommendation`
  - `target`
  - `proposedChange`
  - `rationale`
  - `evidence`
  - `confidence`
- `CoordinationRequest`
  - `kind`
  - `status`
  - `recommendedAction`
  - `controlSurface`
  - `responses`

### 2. 자동 보완과 사용자 보완을 구분한다

`requiredContextKinds`가 발생했을 때 observer는 보완 후보를 다음 세 단계로 구분한다.

| 단계                | 의미                                             | 예시                                                          |
| ------------------- | ------------------------------------------------ | ------------------------------------------------------------- |
| `available`         | workspace/runtime 설정에서 즉시 materialize 가능 | workspace metric report, runtime inspection, known plan index |
| `attachable`        | 사용자가 파일 또는 문서를 추가하면 사용 가능     | 보완 markdown, design reference, test fixture                 |
| `requires_decision` | 어떤 자료를 쓸지 사용자 판단 필요                | 여러 design alternative, 권한 승인, 민감 파일 접근            |

중요한 점은 `requiredContextKinds: ['plan', 'front', 'test']` 자체가 파일 경로를 의미하지 않는다는 것이다. 이것은 context requirement이며, 실제 source는 workspace 설정과 작업 상태에 따라 달라져야 한다.

### 3. metrix-observer는 주입기가 아니라 관측/선택 화면이다

observer는 직접 파일을 무조건 주입하지 않는다. 대신 다음을 보여준다.

- 어떤 context kind가 필요하다고 판단되었는가
- 어떤 evidence source가 후보로 발견되었는가
- 어떤 후보가 예산/정책/권한 때문에 제외되었는가
- 어떤 후보가 실제 loaded context로 materialize되었는가
- 누락이 해소되지 않아 coordination이 발생했는가
- coordination response가 원래 run continuation에 반영되었는가

## Context Evidence 모델

### Context Requirement

작업이 요구하는 context의 추상 단위다.

```ts
export interface ContextRequirement {
  readonly id: string;
  readonly kind: string;
  readonly source: 'routing' | 'confidence' | 'inspection' | 'coordination' | 'user';
  readonly requiredBy: 'orchestrator' | 'sub_agent' | 'tool' | 'quality_gate';
  readonly reason: string;
  readonly status: 'satisfied' | 'missing' | 'partial' | 'blocked';
}
```

예:

- `plan`
- `front`
- `test`
- `workspace_metric`
- `runtime_trace`
- `approval_policy`
- `design_reference`
- `domain_guideline`

### Evidence Candidate

요구사항을 만족시킬 수 있는 후보 자료다.

```ts
export interface EvidenceCandidate {
  readonly id: string;
  readonly requirementId: string;
  readonly kind:
    | 'workspace_setting'
    | 'workspace_file'
    | 'workspace_directory'
    | 'attached_file'
    | 'runtime_inspection'
    | 'runtime_manifest'
    | 'trace_event'
    | 'quality_profile'
    | 'metric_report'
    | 'routing_knowledge'
    | 'coordination_response';
  readonly label: string;
  readonly path?: string;
  readonly sourceRef?: string;
  readonly confidence: number;
  readonly policyStatus: 'allowed' | 'needs_approval' | 'blocked';
  readonly budgetStatus: 'within_budget' | 'compact_required' | 'over_budget';
  readonly materializationStatus: 'candidate' | 'selected' | 'loaded' | 'rejected';
}
```

### Evidence Resolution

후보가 실제 context로 들어갔는지 또는 왜 실패했는지 기록한다.

```ts
export interface EvidenceResolution {
  readonly requirementId: string;
  readonly selectedCandidateIds: readonly string[];
  readonly loadedContextIds: readonly string[];
  readonly unresolvedReason?: string;
  readonly nextAction:
    | 'continue'
    | 'ask_user_to_attach'
    | 'ask_user_to_choose'
    | 'request_permission'
    | 'update_workspace_setting'
    | 'stop';
}
```

## Workspace 설정 확장

workspace 설정은 “context kind → source resolver”를 표현해야 한다.

예시:

```json
{
  "contextEvidence": {
    "plan": [
      {
        "kind": "workspace_directory",
        "path": "resources/plan",
        "label": "Planning documents"
      },
      {
        "kind": "routing_knowledge",
        "collection": "collab-plan-corpus",
        "label": "Plan RAG corpus"
      }
    ],
    "front": [
      {
        "kind": "workspace_directory",
        "path": "apps/web",
        "label": "Frontend workspace"
      },
      {
        "kind": "workspace_file",
        "path": "apps/web/metrix-observer/public/metrics/refactor-coupling-report.json",
        "label": "Metrix observer report"
      }
    ],
    "test": [
      {
        "kind": "workspace_directory",
        "path": "e2e",
        "label": "E2E tests"
      },
      {
        "kind": "workspace_file",
        "path": "package.json",
        "label": "Workspace scripts"
      }
    ]
  }
}
```

이 설정은 특정 프롬프트에 강제 주입되는 값이 아니라, `EvidenceCandidate`를 만들기 위한 resolver 입력이다.

## metrix-observer 단일 페이지 UI 계획

### 기본 방향

`metrix-observer`는 탭으로 정보를 숨기지 않는다. 개발 중에는 리팩토링 품질, context engineering, 조정 상태, 검증 수단을 동시에 비교해야 하므로 **한 페이지 안에서 모든 정보를 볼 수 있어야 한다.**

다만 현재처럼 정보가 기준 없이 흩어져 보이면 판단 비용이 커진다. 따라서 화면은 단일 페이지를 유지하되, 의도에 따라 영역을 구분하는 **관제형 band layout**으로 구성한다.

원칙:

- 모든 주요 정보는 한 페이지에서 스크롤만으로 접근 가능해야 한다.
- 탭 전환으로 정보를 숨기지 않는다.
- 별도 route/page로 이동하지 않아도 리팩토링, context evidence, coordination, runtime trace, validation을 동시에 비교할 수 있어야 한다.
- 영역 이동은 anchor/scroll navigation만 사용하고, 정보 자체를 숨기는 tab view는 사용하지 않는다.
- 각 영역은 “무엇을 판단하기 위한 정보인가”를 제목과 카드 구조로 드러낸다.
- 상단에는 전체 health와 즉시 행동해야 하는 queue를 둔다.
- 중단/승인/조정처럼 사용자의 행동이 필요한 정보는 항상 첫 화면 가까이에 둔다.
- 긴 trace나 JSON은 접힌 상세 영역 또는 고정 높이 scroll panel에 넣는다.
- refactor metric과 context evidence는 분리해서 보이되, 서로 연결되는 action item을 공유한다.
- 각 band는 독립 대시보드가 아니라 같은 작업 상태를 다른 관점에서 보는 section이어야 한다. 같은 `requestRefId`, `runId`, `moduleId`, `requirementId`가 여러 band에 나타나면 동일한 label/badge로 연결한다.

### Single-Page Observability Canvas

최종 화면은 여러 기능을 모아둔 “카드 묶음”이 아니라, 작업 시작 전과 리팩토링 중에 계속 열어두는 **single-page observability canvas**가 되어야 한다.

핵심 경험:

1. 상단에서 현재 위험과 즉시 행동을 본다.
2. 같은 화면에서 context 부족, 조정 대기, refactor 위험, runtime 판단, 검증 수단을 비교한다.
3. 어떤 action item을 눌러도 화면 밖으로 이동하지 않고 같은 페이지 안의 관련 band로 이동한다.
4. 상세 정보가 길어질 때만 band 내부에서 고정 높이 scroll/detail 영역을 사용한다.

정보 노출 단계:

| 단계         | 목적                                    | 표현 방식                                 |
| ------------ | --------------------------------------- | ----------------------------------------- |
| Overview     | 지금 위험한 것이 무엇인지 확인          | Global Status, Action Queue, 핵심 score   |
| Decision     | 사용자가 선택/승인/보완해야 하는지 확인 | Context Evidence, Coordination & Approval |
| Diagnosis    | 왜 이런 판단이 나왔는지 확인            | Runtime Trace, route contract, manifest   |
| Refactor     | 구조 품질을 어떤 순서로 개선할지 확인   | Refactor Quality, hotspot, fitness        |
| Verification | 무엇으로 검증할지 확인                  | Validation command/status                 |

추가 UX 기준:

- 화면은 크게 `Context Engineering`과 `Refactor Metrics` 두 목적 영역으로 읽히게 한다.
- 두 목적 영역은 tab으로 숨기지 않고 같은 페이지 안의 anchor/band header로 구분한다.
- `Context Engineering`은 prompt 실행, workspace evidence 추가, coordination 응답, runtime trace 확인을 같은 작업 흐름으로 묶는다.
- `Refactor Metrics`는 coupling, fitness, hotspot, module health를 구조 품질 판단 흐름으로 묶는다.
- prompt에 직접 붙이는 evidence 입력은 `workspace_file`, `workspace_directory` 경로 설정만 허용한다.
- evidence 추가 UI에서는 별도 `label` 입력과 임의 text evidence 입력을 제공하지 않는다. kind와 workspace path 자체가 사용자가 확인하는 식별 정보가 된다.
- live/runtime projection에서 받은 후보의 표시도 가능한 한 path, sourceRef, kind를 우선 노출하고, 별도 표시 이름은 보조 정보로만 취급한다.
- 파일 또는 문서 경로가 화면에 표시되는 경우에는 단순 텍스트로 끝내지 않고 source preview panel을 열 수 있어야 한다.
- source preview는 workspace 내부 경로만 허용하고, 파일은 텍스트 미리보기, 디렉터리는 entry 목록으로 표시한다.
- 앱은 문서형 스크롤 페이지가 아니라 좌측 navigation, 상단 command header, KPI rail, operational panel grid를 가진 SaaS command-center 형태로 구성한다.
- 주요 정보는 `Overview`, `Context`, `Coordination`, `Refactor`, `Runtime`, `Validation` 앱 내비게이션으로 접근할 수 있어야 한다.

이 구조에서는 모든 정보가 같은 페이지에 존재하지만, 중요도와 판단 목적에 따라 위에서 아래로 읽히도록 배치한다.

### 페이지 정보 구조

권장 배치:

```txt
┌──────────────────────────────────────────────────────────────┐
│ 0. Sticky Summary Rail                                       │
│    health / missing context / approvals / refactor score     │
├──────────────────────────────────────────────────────────────┤
│ 1. Global Status & Action Queue                              │
│    connection / active runs / active negotiations / warnings │
├──────────────────────────────┬───────────────────────────────┤
│ 2. Context Evidence           │ 3. Coordination & Approval    │
│    missing requirements       │    user/subagent decisions    │
│    candidates / loaded refs   │    continuation status        │
├──────────────────────────────┴───────────────────────────────┤
│ 4. Refactor Quality                                           │
│    module score / hotspots / test & fitness / migration debt  │
├──────────────────────────────┬───────────────────────────────┤
│ 5. Runtime Trace              │ 6. Validation                 │
│    manifest / route / events  │    scripts / fixtures / gates │
└──────────────────────────────┴───────────────────────────────┘
```

`Sticky Summary Rail`은 별도 페이지가 아니라 화면 상단에 붙는 compact 요약이다. 사용자가 아래로 스크롤해도 다음 정보는 계속 확인할 수 있어야 한다.

- selected runtime/run status
- missing requirement count
- pending approval/coordination count
- average refactor score
- cycle/hotspot count
- validation failure count

이 구조는 한 페이지를 유지하면서도 사용자의 의도를 다음과 같이 분리한다.

| 영역                         | 사용자가 알고 싶은 것                | 대표 정보                                           |
| ---------------------------- | ------------------------------------ | --------------------------------------------------- |
| Global Status & Action Queue | 지금 당장 무엇을 봐야 하는가         | active negotiations, missing context, refactor risk |
| Context Evidence             | 작업이 왜 멈췄고 무엇이 부족한가     | requirements, candidates, loaded context, budget    |
| Coordination & Approval      | 내가 수락/거절/보완해야 하는가       | coordination status, responses, recommendedAction   |
| Refactor Quality             | 어디부터 리팩토링해야 하는가         | score, cycle, hotspot, test ratio, fitness          |
| Runtime Trace                | AI가 어떤 판단과 정책으로 실행됐는가 | route contract, manifest, selected agents, events   |
| Validation                   | 무엇으로 안전하게 검증할 수 있는가   | scripts, smoke fixtures, fitness status             |

### 1. Global Status & Action Queue

첫 화면 상단에 배치한다.

표시 정보:

- Runtime connection
- Active orchestrator/subagent runs
- Active negotiations
- Pending approvals
- Missing requirements
- Manifest snapshot missing
- Refactor score
- Fitness coverage
- Cycle count
- Baseline regressions

Action Queue는 다음 소스를 합쳐 우선순위를 만든다.

- context evidence unresolved
- active coordination
- approval gate
- refactor hotspot
- missing fitness
- runtime manifest missing
- failed smoke assertion

Action Queue의 각 항목은 같은 페이지 안의 관련 band로 이동하는 anchor를 가진다.

예:

- `Context: plan missing` → Context Evidence band의 `plan` requirement row
- `Coordination: continuation failed` → Coordination & Approval band의 해당 coordination item
- `Refactor: cycle detected` → Refactor Quality band의 module row
- `Validation: observer metrics stale` → Validation band의 command row

예시:

| Priority | Source       | Action                                          |
| -------- | ------------ | ----------------------------------------------- |
| `now`    | Context      | `plan/front/test` 후보 source를 설정하거나 첨부 |
| `now`    | Coordination | `request_context` 응답 후 continuation 미완료   |
| `next`   | Refactor     | `app-web-react` cycle 제거                      |
| `next`   | Validation   | `app-web-react` fitness command 추가            |

### 2. Context Evidence 영역

작업이 멈추거나 품질이 낮은 이유를 설명하는 영역이다.

상단 카드:

- Missing Requirements
- Satisfied Requirements
- Evidence Candidates
- Loaded Context
- Context Budget Warnings
- Manifest Snapshot Count

Requirement 테이블 컬럼:

- Requirement
- Source
- Required By
- Status
- Candidate Count
- Loaded Count
- Next Action

예시 row:

| Requirement | Source  | Status    | Next Action                       |
| ----------- | ------- | --------- | --------------------------------- |
| `plan`      | routing | partial   | update workspace setting          |
| `front`     | routing | satisfied | continue                          |
| `test`      | routing | missing   | attach file or configure resolver |

Evidence Candidate 목록:

- candidate label/path
- confidence
- policy status
- budget status
- materialization status
- source type
- reason

디자인:

- Requirement table은 좌측 또는 상단에 compact하게 둔다.
- Candidate 목록은 카드 리스트가 아니라 밀도 높은 list/table로 둔다.
- `missing`, `blocked`, `over_budget` 상태만 강조한다.
- 충분한 후보는 접거나 작은 badge로 표시한다.
- candidate를 선택/승인하는 흐름이 추가되더라도 modal 중심이 아니라 같은 band 내부의 inline editor 또는 side detail로 표현한다.
- workspace 설정 후보, 첨부 후보, RAG 후보, coordination response 후보는 같은 Evidence Candidate table에서 `kind`와 `materializationStatus`로 구분한다.
- 이미 loaded 된 context는 Candidate table에서 사라지지 않고 `loaded` 상태로 남아야 한다. 그래야 “무엇이 실제 작업에 들어갔는지”를 같은 화면에서 추적할 수 있다.

### 3. Coordination & Approval 영역

사용자 또는 orchestrator가 결정을 내려야 하는 상태를 보여준다.

표시 정보:

- coordination id
- kind
- status
- recommendedAction
- proposal count
- response count
- last response summary
- approval requirement
- continuation status
  - `not_started`
  - `queued`
  - `continued`
  - `completed`
  - `failed`
- unresolved reason

디자인:

- 승인/조정 대기 항목은 일반 metric보다 시각적으로 더 강하게 표시한다.
- 상태는 `open`, `resolved`, `stale`, `completed`를 badge로 구분한다.
- 조정 응답이 있는데 continuation이 되지 않은 경우 `now` priority로 올린다.
- 권한 수락/거절, 추가 정보 요청, 대안 선택은 같은 영역 안에서 inline action으로 표현한다.
- action 실행 후 Runtime Trace와 Context Evidence band에 연결 trace가 생겼는지 같은 페이지에서 확인할 수 있어야 한다.
- 사용자가 조정 응답을 제출한 뒤에는 해당 응답이 `coordination_response` candidate로 보이는지, continuation이 `queued/continued/completed/failed` 중 어디에 있는지 한 줄에서 확인할 수 있어야 한다.

### 4. Refactor Quality 영역

정적 구조 품질과 리팩토링 우선순위를 보여준다.

표시 정보:

- module score
- fan-in/fan-out
- instability
- cycle
- hotspot
- test file count / test ratio
- fitness status
- generated ignored count
- compatibility wrapper count
- deprecated alias count
- domain/application/adapter file count

디자인:

- 현재 `Refactor Queue`는 유지하되 Global Action Queue에도 핵심 항목을 올린다.
- module table은 넓은 full-width table로 둔다.
- 필터는 탭이 아니라 inline control로 제공한다.
  - layer
  - fitness
  - risk
  - missing tests
- generated source ignored는 경고가 아니라 measurement hygiene 정보로 표시한다.
- module row는 Context Evidence와 연결될 수 있어야 한다. 예를 들어 `front` requirement는 frontend module row와 연결되고, `domain_guideline` requirement는 domain module row와 연결된다.
- 리팩토링 후보는 “점수 낮음”만으로 표시하지 않고, 어떤 context/test/fitness가 보완되어야 작업을 시작할 수 있는지 함께 보여준다.

### 5. Runtime Trace 영역

AI 실행이 어떤 판단과 정책으로 진행됐는지 확인하는 진단 영역이다.

표시 정보:

- manifestSnapshotCount
- runTraceEventCount
- route contract
- selected agents
- model selection
- tool policy
- approval policy
- contextAssembly events
- contextInspection events
- contextSufficiency events
- confidence events
- guardrail events
- coordination events

디자인:

- 긴 trace는 높이 제한 scroll panel에 둔다.
- 기본적으로 event summary와 route contract 핵심만 보이고, raw JSON은 아래에 둔다.
- manifest snapshot이 없으면 이 영역 상단에 명확한 warning을 표시한다.
- trace event는 Context Evidence, Coordination, Validation과 같은 용어를 사용한다.
- route contract, context assembly, tool execution, confidence evaluation, coordination event를 시간순 timeline으로 보여주되, raw payload는 행 단위 detail로 제한한다.
- 같은 `requestRefId` 또는 `runId`의 event는 하나의 group으로 묶어, 사용자가 “왜 이 작업이 멈췄는지”를 한 흐름으로 따라갈 수 있어야 한다.

### 6. Validation 영역

개발자가 “이제 무엇으로 확인하지?”를 고민하지 않도록 검증 수단을 모은다.

표시 정보:

- `npm run observer:metrics`
- `npm run typecheck --workspace @collab/app-metrix-observer`
- `npm run build --workspace @collab/app-metrix-observer`
- prompt smoke fixture 경로
- last smoke assertion result
- module fitness command coverage

디자인:

- 명령어는 복사 가능한 monospace block이 아니라, 상태와 연결된 command row로 표시한다.
- 마지막 실행 결과가 있으면 pass/fail/not-run badge를 붙인다.
- 실패한 assertion은 Context Evidence 또는 Runtime Trace 영역의 action queue와 연결한다.
- Validation은 페이지의 끝에만 고립되지 않는다. 실패 또는 미실행 상태는 상단 Action Queue와 Sticky Summary Rail에도 축약되어 표시한다.

### 같은 페이지 안의 상호참조 규칙

한 페이지에 모든 정보가 함께 보이려면 band 간 연결 규칙이 필요하다.

| 연결 키          | 연결되는 영역                                             | 용도                                 |
| ---------------- | --------------------------------------------------------- | ------------------------------------ |
| `requestRefId`   | Context Evidence, Coordination, Runtime Trace, Validation | 같은 사용자 요청의 흐름 추적         |
| `runId`          | Runtime Trace, Context Evidence, Coordination             | orchestrator/subagent 실행 상태 추적 |
| `requirementId`  | Context Evidence, Action Queue, Validation                | context requirement 해결 여부 추적   |
| `moduleId`       | Refactor Quality, Context Evidence, Validation            | 리팩토링 대상과 필요한 자료 연결     |
| `coordinationId` | Coordination, Context Evidence, Runtime Trace             | 조정 응답과 continuation 연결        |

UI 규칙:

- 같은 키를 가진 항목은 동일한 축약 label을 사용한다.
- Action Queue 항목에는 대상 band로 이동하는 anchor를 둔다.
- band 내부 상세 패널은 현재 선택된 키를 기준으로 관련 event/candidate/check를 함께 보여준다.
- 선택 상태는 URL query 또는 hash로 표현할 수 있어야 한다. 예: `#context-plan`, `#run-orch-123`, `#module-conversation`.

### 정보 밀도와 디자인 기준

한 페이지에 모든 정보를 두되, 화면이 과밀해지지 않도록 다음 기준을 적용한다.

- 상단 summary는 숫자와 badge 중심으로 구성한다.
- 판단이 필요한 항목은 list/table로 밀도 있게 배치한다.
- 반복되는 상세 설명 문구는 제거하고, label/action/status 조합으로 표현한다.
- raw JSON, 긴 trace, 긴 file path는 기본적으로 한 줄 요약 후 detail 영역에 둔다.
- viewport 폭이 넓을 때는 2-column band를 사용하고, 좁을 때는 band 순서를 유지한 단일 column으로 흐르게 한다.
- 중요도가 낮은 history는 숨기지 않고 고정 높이 scroll 영역에 둔다.
- 사용자가 지금 해야 할 행동은 항상 `now`, `next`, `watch` 중 하나로 표시한다.

### 레이아웃 세부 기준

- 카드 안에 카드를 중첩하지 않는다.
- 페이지 section은 full-width band 또는 2-column band로 나눈다.
- 반복 항목만 카드/리스트를 사용한다.
- 상단 통계 카드는 8개 이상이 되면 2줄 grid로 흐르게 한다.
- 테이블은 full-width horizontal scroll을 허용하되, 첫 컬럼은 정보 밀도를 높인다.
- 색상은 상태 의미에만 사용한다.
  - `good`: 충분/완료
  - `warn`: 부족/대기/경고
  - `neutral`: 정보/미구성
- 화면 설명 문구를 길게 넣지 않는다. label, badge, action summary로 이해되게 한다.

## 메트릭 매핑

observer에서 새 계산을 만들기 전에 다음 기존 지표를 우선 노출한다.

| 화면 항목                | 기반 지표/개념                                                           | 의미                             |
| ------------------------ | ------------------------------------------------------------------------ | -------------------------------- |
| Low Confidence           | `workflow.low_confidence_ratio`, `ExecutionConfidenceReport.score`       | 작업 판단 신뢰도 부족            |
| Recovery                 | `workflow.confidence_recovery_rate`                                      | 보완 후 confidence 회복 여부     |
| Evidence Gap             | `workflow.avg_evidence_per_step`, `workflow.evidence_missing_refs_ratio` | 근거 수집 부족                   |
| Context Budget           | `workflow.context_budget_warning_rate`, `ContextInspectionReport.budget` | context window 오염/초과         |
| Handoff Gap              | `workflow.handoff_package_gap_ratio`                                     | subagent 전달 context 누락       |
| Skill/MCP Gap            | `workflow.unresolved_skill_ref_count`                                    | 필요한 skill/tool context 미해결 |
| Coordination Load        | `workflow.feedback_resolution_rate`, `CoordinationRequest.status`        | 조정이 해결되는지                |
| Approval Load            | `workflow.approval_gate_ratio`                                           | 권한 게이트 반복 여부            |
| Routing Context Requests | `RoutingObservation.outcome = context_requested`                         | route별 반복 context 부족        |

## 런타임 흐름 계획

### Phase 1. Observation projection 확장

목표:

- chat runtime inspection에서 context evidence 상태를 읽을 수 있게 한다.

작업:

1. chat-gateway public inspection projection에 다음 항목 추가
   - recent route contracts
   - requiredContextKinds
   - missingContextKinds
   - loadedContext count
   - manifest snapshot count
   - active/stale coordination count
2. `metrix-observer` 타입에 projection 반영
3. 현재 prompt smoke fixture를 기준으로 missing context와 stale negotiation이 화면에 표시되는지 확인

검증:

- `node apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs --inspect --assert-quality-snapshot`
- observer 화면에서 active negotiation과 missing context가 함께 보일 것

### Phase 2. Evidence resolver 설정 도입

목표:

- `requiredContextKinds`를 workspace 설정 기반 후보로 변환한다.

작업:

1. workspace 설정 파일 또는 service 설정에 `contextEvidence` 섹션 추가
2. resolver는 후보만 생성하고 즉시 주입하지 않는다.
3. candidate에는 policy/budget/materialization status를 기록한다.
4. observer는 candidate list와 미해결 reason을 표시한다.

검증:

- `plan/front/test` requirement가 각각 후보 source를 가진다.
- 설정이 없으면 `update_workspace_setting` nextAction이 표시된다.

### Phase 3. Context sufficiency와 후보 선택 연결

목표:

- `InspectContext`와 `EvaluateContextSufficiency` 결과가 candidate 선택에 사용되도록 한다.

작업:

1. loaded context와 candidate context를 함께 inspection한다.
2. 결정론적 inspection이 sufficient면 LLM reviewer 생략
3. insufficient면 reviewer가 `missingContextCandidates`를 구체화
4. 후보가 예산 초과면 compact/summary 후보로 전환

검증:

- `ContextInspectionReport.status`
- `ContextSufficiencyVerdict.reviewed`
- `budget.exceededKinds`
- `missingContextCandidates`

### Phase 4. Coordination continuation 계약 보강

목표:

- 사용자가 조정 응답을 제출하면 원래 run이 해당 응답을 context evidence로 사용해 재개된다.

작업:

1. `chat.submitCoordinationResponse`는 응답을 `EvidenceCandidate(kind: coordination_response)`로 기록한다.
2. `chat.resolveNegotiation`은 세션을 닫는 것에서 끝나지 않고 continuation command를 생성한다.
3. continuation command는 원래 requestRefId/orchestratorRunId를 유지한다.
4. 재개된 run은 route contract의 missing context를 다시 평가한다.
5. 여전히 부족하면 같은 질문을 반복하지 않고 unresolved reason을 구체화한다.

검증:

- 조정 응답 후 finalContent가 “컨텍스트 부족”으로 끝나지 않는다.
- `continuation status = continued/completed`가 observer에 보인다.
- stale activeNegotiations가 남지 않는다.

### Phase 5. metrix-observer Context Evidence UI

목표:

- 개발자가 작업 시작 전 부족한 근거, 조정 상태, 리팩토링 위험, 검증 수단을 **한 페이지 안에서** 판단한다.
- 이 Phase의 핵심은 기능별 화면을 늘리는 것이 아니라, 이미 존재하는 refactor/context/runtime/validation 정보를 같은 관측 화면에서 의도별로 재배치하는 것이다.

작업:

1. 단일 페이지 `observability canvas`로 화면 구조를 재배치한다.
   - route/page 분리 없음
   - tab view 없음
   - anchor/scroll navigation만 허용
   - 긴 detail만 band 내부 scroll/detail 영역으로 제한
2. Sticky Summary Rail 또는 동일 역할의 compact summary를 추가한다.
   - health
   - missing context
   - pending approval/coordination
   - refactor score
   - validation failure
3. 단일 페이지 band layout을 구성한다.
   - Global Status & Action Queue
   - Context Evidence
   - Coordination & Approval
   - Refactor Quality
   - Runtime Trace
   - Validation
4. Context Evidence summary cards를 추가한다.
5. Requirement table을 추가한다.
6. Evidence Candidate list/table을 추가한다.
7. Coordination Continuation panel을 추가한다.
8. Runtime Manifest/Trace panel을 추가한다.
9. Validation command/status panel을 추가한다.
10. Refactor Queue와 Context Evidence Queue를 Global Action Queue로 합친다.
11. `requestRefId`, `runId`, `requirementId`, `moduleId`, `coordinationId` 기반 상호참조를 추가한다.
12. 각 영역은 같은 페이지에서 동시에 보이되, 긴 trace/raw JSON은 고정 높이 scroll panel로 제한한다.

검증:

- `npm run typecheck --workspace @collab/app-metrix-observer`
- `npm run build --workspace @collab/app-metrix-observer`
- `npm run observer:metrics`
- prompt smoke fixture 기반 화면 확인
- 첫 화면에서 active negotiation, missing context, refactor risk가 동시에 확인될 것
- 탭 전환 없이 Context Evidence와 Refactor Quality를 함께 비교할 수 있을 것
- Runtime Trace와 Validation을 확인하기 위해 다른 페이지로 이동하지 않을 것
- Action Queue 항목이 같은 페이지의 관련 band로 연결될 것

### Phase 6. Routing recommendation과 workspace 설정 피드백

목표:

- 같은 route에서 context 부족이 반복되면 workspace/team 설정 개선 제안으로 바꾼다.

작업:

1. `RoutingObservation.outcome = context_requested`를 누적한다.
2. `proposeRoutingRecommendations`가 `requiredContext: strengthen` 제안을 만든다.
3. observer는 이 제안을 “workspace contextEvidence 설정 추가 후보”로 보여준다.
4. 수락 시 실제 설정 변경은 별도 승인/작업으로 진행한다.

검증:

- 반복 context request가 recommendation으로 나타난다.
- recommendation evidence에 requestRefId가 포함된다.

## 사용자 첨부/보완 파일 흐름

사용자가 파일을 첨부하거나 보완 문서를 지정하는 흐름은 다음과 같다.

1. observer가 `attachable` requirement를 표시한다.
2. 사용자는 파일/문서/URL 또는 workspace path를 선택한다.
3. 선택 결과는 `EvidenceCandidate(kind: attached_file | workspace_file)`가 된다.
4. policy/budget inspection을 통과해야 loaded context가 된다.
5. loaded context가 된 뒤에만 run continuation에 사용된다.

이 방식은 특정 파일명을 코드에 하드코딩하지 않고, 작업별로 부족한 지표와 자료를 보완할 수 있게 한다.

## 리팩토링 품질과의 연결

현재 refactor report는 다음 지표를 제공한다.

- module score
- fan-in/fan-out
- cycle
- hotspot
- test file count
- fitness coverage
- generated source ignored
- compatibility wrapper count
- deprecated alias count

Context Evidence observer는 이 정적 지표를 다음 의사결정으로 연결한다.

| Refactor signal        | 필요한 context requirement | 보완 경로                                                                                                        |
| ---------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| large file             | `plan`, `domain_guideline` | 관련 plan/skill 문서 후보                                                                                        |
| missing fitness        | `test`                     | package scripts, e2e docs, fitness files                                                                         |
| frontend hotspot       | `front`                    | app source, UI report, screenshot/fixture                                                                        |
| route/coordination bug | `runtime_trace`            | prompt fixture, run trace, inspection                                                                            |
| DDD naming/refactor    | `domain_guideline`         | `artifacts/agents/engineering/skill/source-driven-development/references/typescript-interface-usecase-design.md` |

## 완료 조건

- metrix-observer에서 context requirement와 evidence candidate를 볼 수 있다.
- 모든 주요 관측 정보는 한 페이지 안에서 확인할 수 있다.
- 정보는 Global Status, Context Evidence, Coordination, Refactor Quality, Runtime Trace, Validation 영역으로 의도별 분류되어 보인다.
- 화면은 별도 route/page로 분리하지 않고, tab 전환으로 주요 정보를 숨기지 않는다.
- 상단 Sticky Summary Rail 또는 동등한 compact summary를 통해 스크롤 중에도 핵심 상태를 확인할 수 있다.
- Action Queue는 같은 페이지 안의 관련 band로 이동할 수 있는 상호참조를 제공한다.
- `requiredContextKinds`가 발생해도 즉시 사용자 질문으로만 가지 않고, workspace 설정 기반 후보를 먼저 보여준다.
- candidate가 없는 경우에는 어떤 설정/첨부가 필요한지 표시한다.
- 정적 fixture/report는 현재 runtime 상태로 보이지 않는다. live projection이 비어 있으면 fallback 값을 기본값처럼 보여주지 않고 empty state를 표시한다.
- coordination response가 원래 run continuation으로 연결되는지 관측 가능하다.
- agent-runtime/conversation의 기존 metric과 observation을 재사용한다.
- 새로운 metric 체계를 중복 생성하지 않는다.

## 첫 구현 우선순위

1. `metrix-observer`의 현재 단일 페이지를 `observability canvas`로 재배치한다.
2. 상단에 Sticky Summary Rail 또는 동일 역할의 compact summary를 둔다.
3. 기존 Refactor Architecture section을 `Refactor Quality` band로 정리한다.
4. runtime inspection과 prompt fixture에서 `requiredContextKinds`, `missingKinds`, `coordination_requested`, `activeNegotiations`를 추출해 `Context Evidence`와 `Coordination & Approval` band에 표시한다.
5. Global Action Queue를 만들어 refactor risk, missing context, active coordination, validation gap을 한 곳에 모은다.
6. Action Queue 항목이 같은 페이지의 관련 band로 이동하도록 `requestRefId`, `requirementId`, `moduleId`, `coordinationId` 기반 anchor를 붙인다.
7. workspace 설정 기반 `contextEvidence` 후보 스키마를 문서화하고, UI에는 candidate 상태를 표시할 자리부터 만든다.
8. chat-gateway public inspection projection에 context requirement/candidate/continuation 상태 추가를 진행한다.
9. coordination response가 continuation evidence로 기록되는지 테스트 작성한다.

## 구현 현황

- 초기 완료: `apps/web/metrix-observer/scripts/context-evidence-report.mjs`가 prompt/inspection fixture를 읽어 Context Requirement, Evidence Candidate, Evidence Resolution, Coordination Continuation, Validation projection을 생성한다.
- 초기 완료: `npm run observer:metrics`가 refactor coupling report, fitness merge, context evidence report를 함께 갱신한다.
- 초기 완료: `metrix-observer`는 한 페이지 안에서 Global Status & Action Queue, Context Evidence, Coordination & Approval, Refactor Quality, Runtime Trace, Validation band를 표시한다.
- 추가 완료: 단일 페이지 원칙을 `observability canvas`로 명확히 했고, `metrix-observer` 상단에 Sticky Summary Rail을 추가했다. Health, Missing Context, Coordination, Refactor Score, Validation 요약이 스크롤 중에도 같은 화면에서 유지된다.
- 추가 완료: Global Action Queue 항목은 source에 따라 같은 페이지의 Context Evidence, Coordination & Approval, Refactor Quality, Runtime Trace, Validation band로 이동하는 anchor를 제공한다.
- 추가 완료: `metrix-observer`는 runtime inspection의 `contextEvidence`가 비어 있으면 정적 `/metrics/context-evidence-report.json` report를 현재 live state로 승격하지 않는다. live evidence가 없으면 Context Evidence 영역은 empty state를 표시하고, 정적 report는 Validation의 offline fixture reference로만 보여준다.
- 추가 완료: prompt 실행 중 `chat_reply_started`, `chat_trace_event`, `negotiation_session_started`, `coordination_requested`, `run_trace_event`, `runtime_manifest_snapshot` live event를 Prompt Events/Runtime Trace timeline과 Coordination queue에 반영한다.
- 추가 완료: `coordination_requested`, `negotiation_session_started`, `runtime_manifest_snapshot`, 주요 context/routing trace가 들어오면 `inspect_runtime`을 silent refresh로 다시 호출해 public projection을 최신화한다.
- 추가 완료: `metrix-observer`의 Run Prompt 버튼을 상단 toolbar에서 Runtime Trace/Prompt 영역으로 이동했다. prompt textarea, Run Prompt, Inspect Runtime, attached evidence count가 같은 작업 범주 안에 배치된다.
- 추가 완료: Context Evidence 영역에 Workspace Evidence 패널을 추가했다. 사용자는 `workspace_file`, `workspace_directory` 경로만 현재 prompt의 `contextRefs`로 올릴 수 있다. 이 값은 team setting 저장값이 아니라 이번 prompt 실행에만 전달되는 manual workspace context다.
- 추가 완료: Workspace Evidence 입력에서는 별도 `label`, requirement kind, 임의 text evidence, content override를 받지 않는다. 경로와 kind 자체가 evidence 식별 정보가 되며, UI도 path/source/kind 중심으로 표시한다.
- 추가 완료: `metrix-observer` 화면은 `Context Engineering`과 `Refactor Metrics` 목적 anchor를 제공한다. 주요 정보는 여전히 한 페이지에 모두 노출되고, 목적 구분은 band header와 scroll navigation으로만 표현한다.
- 추가 완료: `metrix-observer`에 workspace source preview panel을 추가했다. manual evidence, context candidate, module root, hotspot file 경로를 클릭하면 Vite dev middleware의 `/__metrix/source`를 통해 workspace 내부 파일/디렉터리 내용을 확인할 수 있다.
- 추가 완료: Dribbble의 Sales Command Center 참고 디자인에서 확인되는 짙은 indigo/lavender command-center 팔레트와 높은 밀도의 KPI card 구성을 반영해 observer 화면을 재스타일링했다.
- 추가 완료: Dribbble의 AI/operations dashboard reference를 기준으로 좌측 앱 내비게이션, compact command header, sticky KPI rail, source preview drawer를 갖춘 앱형 layout으로 전면 개편했다.
- 추가 완료: Coordination & Approval 영역에서 live/projection coordination에 응답 textarea와 Submit Response 버튼을 제공한다. 제출 시 `submit_coordination_response`와 `resolve_coordination`을 호출하고, 이후 silent `inspect_runtime`으로 projection을 갱신한다.
- 범위 제외: `back`, `front`, `test`, `plan`, `design` 같은 agent role 기반 기본 resolver 확장은 이번 작업 범위에서 다루지 않는다. role requirement가 발생하면 현재는 workspace/team `contextEvidence` 설정 또는 사용자 선택/첨부 흐름으로 해결한다.
- 추가 완료: `chat-gateway` public runtime inspection projection은 `contextEvidence`를 포함한다. 이 projection은 기존 run trace, route contract, runtime manifest, coordination/negotiation session, quality snapshot을 재사용해 Context Requirement, Evidence Candidate, Evidence Resolution, Coordination Continuation, Action Queue를 만든다.
- 추가 완료: `metrix-observer`는 `inspect_runtime` 응답의 `status.contextEvidence`에 실제 signal(requirement/candidate/coordination/trace/manifest)이 있을 때만 live Context Evidence로 표시한다. `/metrics/context-evidence-report.json`은 fallback 기본값이 아니라 offline validation/debug reference로만 표시한다.
- 추가 완료: `apps/services/chat-gateway/application/services/context/context-evidence-projection.test.ts`는 route contract 기반 missing context projection과 coordination response 후 continuation 실패 projection을 검증한다.
- 추가 완료: `submit_coordination_response`는 사용자 응답을 원 sub-agent run의 `context_resolved` trace로 남기며, detail에는 `kind: 'coordination_response'`, `materializationStatus: 'candidate'`, `coordinationId`, `requestRefId`, `responderId`를 포함한다. observer는 이 trace와 coordination responses를 evidence candidate/continuation 상태 판단에 사용할 수 있다.
- 추가 완료: team/workspace 설정 계약에 `contextEvidence` source map을 추가했다. `team-api`는 local 기본 설정과 Obsidian 저장소 설정을 보존하고, `chat-gateway`는 prompt 실행 시 `TeamModelSettings.contextEvidence`를 route trace에 snapshot으로 남긴다.
- 추가 완료: runtime inspection projection은 trace에 남은 `contextEvidenceSettings`를 우선 사용해 Evidence Candidate를 만들고, 설정이 없는 경우에만 기본 후보를 fallback으로 사용한다.
- 추가 완료: 설정 기반 후보 우선순위는 `context-evidence-projection.test.ts`에서 검증한다.
- 추가 완료: `request_context` coordination이 사용자 응답을 가진 상태로 resolve되면 `NegotiationResolutionWorkflowService`가 `continuation_loaded` trace를 생성하고, sub-agent output data에 `continuationCommand(kind: 'resume_with_context_evidence')`를 기록한다.
- 추가 완료: 이 경우 final answer는 더 이상 “추가 컨텍스트가 필요합니다”로 끝나지 않고, “조정 응답을 보완 컨텍스트로 반영”했다는 상태를 반환한다. observer projection은 `continuation_loaded` trace를 기준으로 해당 coordination을 `completed` continuation으로 본다.
- 추가 완료: continuation command 생성과 projection 상태 전환은 `negotiation-resolution-workflow.service.test.ts`와 `context-evidence-projection.test.ts`에서 검증한다.
- 추가 완료: `ChatPromptWorkflowService`는 requestRef 기준 원 요청 snapshot을 보관하고, `resumeWithContextEvidence`에서 `continuationCommand`의 coordination response를 `chat_message` context ref로 붙여 기존 `send` runtime pipeline을 다시 실행한다.
- 추가 완료: `ChatGateway.resolve_coordination`은 `NegotiationResolutionWorkflowService.apply`가 반환한 `continuationCommand`를 받아 `ChatPromptWorkflowService.resumeWithContextEvidence`로 전달한다.
- 추가 완료: `collab-agent-mcp`에 `preset.getContextEvidenceSettings`, `preset.updateContextEvidenceSettings` 도구를 추가했다. 사용자는 MCP를 통해 team `contextEvidence` resolver map을 조회하고 requirement kind별 source를 갱신할 수 있다.
- 추가 완료: `context-evidence-materializer`를 추가했다. `routeContract.contextPlan.missingKinds`와 team `contextEvidence` 설정을 기준으로 `workspace_file`, `workspace_directory`, `attached_file`, `routing_knowledge`, 일부 `workspace_setting` source를 기존 `ChatContextRefDto`로 변환한다.
- 추가 완료: materializer는 `blocked`, `needs_approval` source를 runtime context에 싣지 않고 decision으로 남긴다. `compact_required` source는 기존 `compactChatRuntimeContextRefs` 경로를 통과하도록 loaded ref로 넘긴다.
- 추가 완료: `over_budget` source는 단순 skip하지 않고 compacted evidence summary를 `chat_message` context ref로 변환해 로드한다. 원본 `path/sourceRef/sourceKind`는 materialization decision에 남겨 observer가 provenance와 예산 판단을 추적할 수 있다.
- 추가 완료: `ChatPromptWorkflowService.send`는 structured router 이후 확정된 route contract의 missing context를 materialize하고, hydration/continuation/runtime 실행은 기존 context refs와 materialized refs를 합친 목록을 사용한다.
- 추가 완료: materialization 결과는 orchestrator `context_assembly` trace의 `kind: 'context_evidence_materialized'` detail로 기록된다. observer projection은 이 trace를 읽어 configured candidate의 `materializationStatus`를 `loaded`로 표시하고 requirement를 satisfied로 판단할 수 있다.
- 추가 완료: `context-evidence-materializer.test.ts`와 `context-evidence-projection.test.ts`가 workspace/RAG/첨부 source materialization, 정책 skip, over-budget compacted summary 로드, 중복 skip, materialization trace projection을 검증한다.
- 남은 작업: band 간 anchor navigation은 구현되었지만, 다음 단계에서는 `requestRefId/runId/requirementId/moduleId/coordinationId`를 URL hash와 선택 상태로 더 세밀하게 연결해야 한다.
- 남은 작업: metrix-observer UI에서도 `contextEvidence` 설정 후보를 편집/승인할 수 있는 화면 흐름을 붙일 수 있다.
- 남은 작업: `over_budget` source는 compacted summary ref로 전환되지만, 다음 단계에서는 실제 파일/디렉터리 내용 기반 요약, token budget 기반 keep ratio, LLM/heuristic summary provider 선택을 고도화해야 한다.
- 남은 작업: RAG resolver는 현재 `RoutingKnowledgeContextDto.documents`를 `mission_doc` context로 싣는 경로까지 구현되어 있다. 다음 단계에서는 collection별 재검색, sourceRef 우선순위, retrieval provenance를 observer에 더 자세히 노출할 수 있다.
