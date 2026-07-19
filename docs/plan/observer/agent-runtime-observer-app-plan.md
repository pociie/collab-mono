# Agent Runtime Observer App Plan

## 목적

`apps/web/agent-runtime-observer`에 새로운 독립 웹 애플리케이션을 만든다. 기존 `apps/web/metrix-observer`는 참고하거나 수정하지 않는다.

목표는 AI 실행이 어떤 컨텍스트, 라우팅, 정책, 승인, 품질 신호에 의해 진행되었는지 한 화면에서 진단하고, 정적 구조 품질과 리팩토링 우선순위까지 함께 판단할 수 있는 운영형 관측 도구를 제공하는 것이다.

이 앱은 다음 질문에 빠르게 답해야 한다.

- 현재 AI 실행은 충분한 context를 갖고 있는가?
- confidence가 낮아진 원인은 missing context, risky context, policy, approval, agent routing 중 무엇인가?
- 어떤 agent가 선택되었고 어떤 정책 조정이 발생했는가?
- coordination request는 어디에서 막혔고 어떤 응답이 누락되었는가?
- workflow 품질 지표는 개선되고 있는가?
- 어떤 module을 먼저 리팩토링해야 하는가?
- 정적 구조 품질과 runtime 실행 품질이 같은 원인을 가리키는가?

## 참고 스킬

이 계획은 현재 `artifacts/agent-loop/design/` 아래 design loop skill package를 우선 적용한다.

- `frontend-app-design-system-contract`
  - semantic token, component contract, state vocabulary, responsive density를 먼저 정의한다.
- `frontend-accessibility-ui-review`
  - keyboard, focus, semantic HTML, labels, contrast, status text, empty/loading/error/disconnected state를 구현 기준에 포함한다.
- `frontend-design-review-gate`
  - 구현 후 hierarchy, visual polish, anti-AI-slop, state coverage, responsiveness를 review gate로 확인한다.

보조로 사용할 기존 personal skill 초안은 현재 운영 경로가 아니다. 반복 가능한 디자인 운영 지침은 다음 artifact package에서 관리한다.

- `artifacts/agent-loop/design/frontend-design-source/skill/frontend-design-source-loop-operation/SKILL.md`
- `artifacts/agent-loop/design/visual-parity-remediation/skill/visual-parity-loop-operation/SKILL.md`
- `artifacts/agent-loop/design/design-editor/skill/functional-design-editor-ui/SKILL.md`

## 선택된 디자인 방향

visual design loop의 1차 탐색 결과 `Option E. Refactor Intelligence Board`를 primary direction으로 선택한다.

적용 기준:

- 앱 정체성은 `Agent Runtime Observer`로 유지한다.
- runtime trust, context readiness, execution confidence, coordination blocker, workflow quality, trace freshness를 첫 판단 영역에 둔다.
- static module quality와 refactor priority는 runtime/static evidence가 모인 결과로 보여준다.
- main overview는 `Synth E1. Runtime-Led Refactor Intelligence`를 기준으로 한다.
- module investigation/detail workspace는 `Synth E2. Evidence-First Refactor Workbench`를 참조한다.

참조 산출물:

- `resources/plan/observer/visual-design-loop/01-style-directions/option-e.png`
- `resources/plan/observer/visual-design-loop/02-direction-synthesis/synth-e1-runtime-led-refactor-intelligence.png`
- `resources/plan/observer/visual-design-loop/02-direction-synthesis/synth-e2-evidence-first-refactor-workbench.png`
- `resources/plan/observer/visual-design-loop/02-direction-synthesis/selected-direction-summary.md`

## 디자인 시스템 설계 단계

현재 활성 디자인 시스템 작업은 `resources/plan/observer/visual-design-loop/02-design-system/`에서 진행한다.

이 단계의 원칙:

- 추가 full application screen 시안은 생성하지 않는다.
- `token-board.png`를 기준 보드로 사용한다.
- 타이포그래피, 색상 테마, 상태 톤, 밀도/간격, 컴포넌트 foundation을 항목별 이미지 보드와 markdown 계약으로 검토한다.
- 이미지 보드는 시각 조율 자료이고, 최종 구현 기준은 `design-system-decisions.md`와 항목별 markdown 문서에 기록한다.

우선순위:

1. typography board
   - 보고서형 품질 리뷰와 운영형 dashboard scan 속도를 함께 만족하는지 검토한다.
2. color theme board
   - status 의미가 명확하면서도 장시간 사용 가능한 조합을 고른다.
3. status tone board
   - runtime, context, coordination, workflow, static quality 상태를 같은 언어로 정리한다.
4. density and spacing board
   - `Evidence Expanded`를 선택한다.
   - evidence detail, selected module investigation, raw trace review를 우선하는 밀도로 정한다.
5. component foundation board
   - 구현 전에 primitive component와 state vocabulary를 확정한다.
6. style effects board
   - `Evidence Inset`을 선택한다.
   - raw trace, evidence, source reference, selected detail surface를 inset-first 스타일로 정한다.
7. motion interaction board
   - live update, row-detail transition, drawer, stale/disconnected, severity change, reduced motion 규칙을 정한다.

다음 작업:

- `Status Tone`을 먼저 확정한다.
  - High Clarity와 low-badge 방향을 유지하면서 runtime/context/coordination/workflow/static quality 상태를 inline status text, marker, row treatment, detail copy로 표현한다.
- 이후 `Component Foundation`으로 넘어간다.
  - `Evidence Expanded`와 `Evidence Inset` 선택을 바탕으로 `StateIndicator`, `InlineStatusText`, `DataTable`, `DetailPane`, `RawTraceDrawer`, `EvidenceTimeline`, `RecommendationCard` 계약을 작성한다.

## 앱 범위

### 포함

- agent-runtime context inspection projection
- context sufficiency verdict projection
- execution confidence projection
- workflow quality profile projection
- harness workflow metric projection
- conversation routing observation projection
- agent configuration recommendation projection
- coordination request projection
- static refactor quality projection
- runtime trace event projection
- design system, primitive UI, responsive layout, accessibility states

### 제외

- `apps/web/metrix-observer` 수정
- backend protocol 자체 변경
- runtime socket schema 확정
- 실제 agent orchestration 정책 변경
- Figma 파일 생성
- production authentication

단, UI 구현에 필요한 local fixture, DTO adapter, view model, mock report는 앱 내부에 둘 수 있다.

## 데이터 개념

### Agent Runtime

#### `ContextInspectionReport`

표시 목적: context가 충분한지, 과하거나 잘못 배치되었는지, 예산/정책상 위험이 있는지 보여준다.

필드:

- `status`
- `missingContext`
- `riskyContext`
- `misplacedContext`
- `budget.usedByKind`
- `budget.exceededKinds`
- `recommendations`

UI 표현:

- context health summary tile
- missing/risky/misplaced ranked list
- budget by kind stacked bar or compact table
- exceeded kinds inline warning text or state column
- recommendation action queue

#### `ContextSufficiencyVerdict`

표시 목적: 실행을 계속해도 되는지, 어떤 context 후보가 더 필요한지 판단한다.

필드:

- `status`
- `missingContextCandidates`
- `rationale`
- `reviewed`

UI 표현:

- verdict state text: `sufficient`, `partial`, `insufficient`, `blocked`
- missing candidates table
- rationale detail panel
- reviewed source checklist

#### `ExecutionConfidenceReport`

표시 목적: 현재 실행 confidence와 threshold, decision, 위험 요인, 필요한 agent/approval을 보여준다.

필드:

- `score`
- `threshold`
- `decision`
- `missingContext`
- `risks`
- `recommendedAgents`
- `requiredApprovals`

UI 표현:

- confidence gauge or metric tile
- threshold comparison
- decision state text
- missing context and risk list
- recommended agents list
- required approval list

#### `WorkflowQualityProfile`

표시 목적: workflow 품질 저하의 관측값, 신호, 개선 제안을 보여준다.

필드:

- `observations`
- `signals`
- `proposals`

UI 표현:

- observations timeline
- signal severity table
- proposals queue
- proposal status detail

#### `HarnessMetricId`

표시 목적: workflow 품질의 추세와 개선 우선순위를 비교한다.

사용 지표:

- `workflow.low_confidence_ratio`
- `workflow.confidence_recovery_rate`
- `workflow.handoff_package_gap_ratio`
- `workflow.context_budget_warning_rate`
- `workflow.unresolved_skill_ref_count`
- `workflow.avg_evidence_per_step`
- `workflow.evidence_missing_refs_ratio`
- `workflow.feedback_resolution_rate`
- `workflow.approval_gate_ratio`

UI 표현:

- workflow metric board
- warning/recovery grouped metrics
- trend sparkline 또는 last/current delta
- threshold state text

### Conversation

#### `RoutingObservation`

표시 목적: routing이 어떤 topology와 confidence로 어떤 agent를 선택했는지 보여준다.

필드:

- `routeKind`
- `topology`
- `selectedAgentIds`
- `confidence`
- `policyAdjustmentCount`
- `outcome: 'context_requested'`

UI 표현:

- route contract summary
- selected agents list
- topology state text
- confidence and policy adjustment count
- context requested outcome warning

#### `AgentConfigurationRecommendation`

표시 목적: 어떤 agent 설정을 바꿔야 하는지 근거와 함께 보여준다.

필드:

- `target`
- `proposedChange`
- `rationale`
- `evidence`
- `confidence`

UI 표현:

- recommendation table
- target grouped list
- evidence detail pane
- confidence state text

#### `CoordinationRequest`

표시 목적: user/agent/human coordination이 어디서 멈췄고 어떤 action이 필요한지 보여준다.

필드:

- `kind`
- `status`
- `recommendedAction`
- `controlSurface`
- `responses`

UI 표현:

- open/stale/resolved coordination queue
- recommended action column
- response count and latest response
- control surface link/detail

## 정적 구조 품질 지표

정적 구조 품질은 리팩토링 우선순위를 판단하기 위한 별도 workspace로 둔다. runtime confidence와 같은 화면에서 교차 참조할 수 있어야 한다.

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

UI 표현:

- module priority table
- risk-first sort
- layer/fitness/search toolbar
- selected module detail
- hotspot/cycle/fitness evidence list
- source path preview hook

## Runtime Trace 진단 지표

AI 실행이 어떤 판단과 정책으로 진행됐는지 확인하는 진단 workspace를 둔다.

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

UI 표현:

- trace summary tiles
- route/model/policy contract panel
- event timeline with kind filters
- selected event detail
- raw JSON evidence drawer

## 지표 사용 목적과 의사결정 모델

이 앱의 지표는 단순히 값을 보여주는 것이 아니라, 사용자가 다음 행동을 결정하도록 돕는 판단 단위로 가공되어야 한다.

핵심 의사결정 질문:

- 실행을 계속해도 되는가?
- context를 더 가져와야 하는가?
- confidence 저하 원인은 context, routing, policy, approval, coordination 중 무엇인가?
- 어떤 agent 설정을 조정해야 하는가?
- 어떤 coordination request가 실행을 막고 있는가?
- workflow 품질은 개선되고 있는가?
- 어떤 module을 먼저 리팩토링해야 하는가?
- runtime 실행 품질과 정적 구조 품질이 같은 문제를 가리키는가?

### 목적별 지표 분류

#### 1. Readiness

실행 전에 현재 상태가 충분한지 판단한다.

사용 지표:

- `ContextInspectionReport.status`
- `ContextInspectionReport.missingContext`
- `ContextInspectionReport.riskyContext`
- `ContextInspectionReport.misplacedContext`
- `ContextInspectionReport.budget.exceededKinds`
- `ContextSufficiencyVerdict.status`
- `ContextSufficiencyVerdict.missingContextCandidates`
- `ContextSufficiencyVerdict.reviewed`

사용 목적:

- 실행 가능, 주의 필요, 차단 상태를 구분한다.
- 부족한 context와 위험한 context를 분리해 보여준다.
- context budget 초과가 실행 품질 저하의 원인인지 확인한다.
- 이미 검토된 context와 아직 검토되지 않은 후보를 구분한다.

사용자 행동:

- context import 또는 search를 수행한다.
- risky context를 제외하거나 검토 대상으로 표시한다.
- misplaced context를 적절한 workspace 또는 evidence detail로 이동한다.
- sufficiency가 낮으면 실행을 보류한다.

#### 2. Confidence Diagnosis

confidence가 낮아진 원인과 복구 가능성을 판단한다.

사용 지표:

- `ExecutionConfidenceReport.score`
- `ExecutionConfidenceReport.threshold`
- `ExecutionConfidenceReport.decision`
- `ExecutionConfidenceReport.missingContext`
- `ExecutionConfidenceReport.risks`
- `ExecutionConfidenceReport.recommendedAgents`
- `ExecutionConfidenceReport.requiredApprovals`
- `workflow.low_confidence_ratio`
- `workflow.confidence_recovery_rate`

사용 목적:

- confidence가 threshold보다 얼마나 낮은지 확인한다.
- 낮은 confidence가 일시적 상태인지 반복되는 workflow 문제인지 구분한다.
- confidence를 회복하려면 context 보강, agent 전환, approval 중 무엇이 필요한지 판단한다.
- confidence recovery rate를 통해 recommendation이 실제로 효과적인지 평가한다.

사용자 행동:

- missing context를 보강한다.
- recommended agent로 handoff를 준비한다.
- required approval을 요청한다.
- 반복적으로 낮은 confidence가 발생하는 workflow를 개선 backlog로 올린다.

#### 3. Routing and Policy Diagnosis

실행 경로와 정책 조정이 적절했는지 확인한다.

사용 지표:

- `RoutingObservation.routeKind`
- `RoutingObservation.topology`
- `RoutingObservation.selectedAgentIds`
- `RoutingObservation.confidence`
- `RoutingObservation.policyAdjustmentCount`
- `RoutingObservation.outcome`
- route contract
- selected agents
- model selection
- tool policy
- approval policy

사용 목적:

- 어떤 topology로 agent가 선택되었는지 확인한다.
- routing confidence와 execution confidence의 차이를 비교한다.
- policy adjustment가 자주 발생하는지 확인한다.
- 모델 선택, tool policy, approval policy가 confidence 저하나 coordination 증가와 관련 있는지 본다.

사용자 행동:

- route contract를 수정하거나 명확히 한다.
- agent selection rule을 개선한다.
- policy adjustment가 반복되는 경우 기본 정책을 재검토한다.
- approval policy가 과도하면 gate 조건을 분리한다.

#### 4. Coordination Recovery

사람, agent, control surface 사이에서 멈춘 작업을 다시 진행시키는 데 사용한다.

사용 지표:

- `CoordinationRequest.kind`
- `CoordinationRequest.status`
- `CoordinationRequest.recommendedAction`
- `CoordinationRequest.controlSurface`
- `CoordinationRequest.responses`
- `ExecutionConfidenceReport.requiredApprovals`
- `workflow.approval_gate_ratio`
- `workflow.feedback_resolution_rate`

사용 목적:

- 어떤 요청이 열려 있고, 누가 응답해야 하며, 어디에서 해결할 수 있는지 보여준다.
- approval, clarification, handoff, escalation을 구분한다.
- 오래된 request나 응답 없는 request를 드러낸다.
- feedback이 실제로 해결되고 있는지 확인한다.

사용자 행동:

- control surface로 이동해 승인 또는 응답을 처리한다.
- stale request를 escalation한다.
- 동일한 coordination 문제가 반복되면 workflow 또는 agent contract를 개선한다.

#### 5. Workflow Improvement

개별 실행이 아니라 반복되는 workflow 품질을 개선한다.

사용 지표:

- `WorkflowQualityProfile.observations`
- `WorkflowQualityProfile.signals`
- `WorkflowQualityProfile.proposals`
- `workflow.handoff_package_gap_ratio`
- `workflow.context_budget_warning_rate`
- `workflow.unresolved_skill_ref_count`
- `workflow.avg_evidence_per_step`
- `workflow.evidence_missing_refs_ratio`

사용 목적:

- 반복되는 품질 저하 패턴을 찾는다.
- handoff package, skill reference, evidence traceability, context budget 문제를 구분한다.
- proposal을 개선 backlog로 전환한다.
- workflow 개선 후 지표가 회복되는지 확인한다.

사용자 행동:

- proposal을 accepted, deferred, rejected로 분류한다.
- skill registry 또는 handoff template을 개선한다.
- evidence 누락이 반복되는 단계에 guardrail을 추가한다.
- context budget warning이 반복되는 source를 정리한다.

#### 6. Refactor Priority

정적 구조 품질을 기반으로 리팩토링 우선순위를 정한다.

사용 지표:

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

사용 목적:

- 구조적으로 위험한 모듈을 먼저 찾는다.
- 영향 범위가 큰 모듈과 변경 안전성이 낮은 모듈을 구분한다.
- cycle, hotspot, low test ratio가 동시에 나타나는 고위험 모듈을 찾는다.
- compatibility wrapper와 deprecated alias를 migration debt로 해석한다.
- domain/application/adapter 비율로 레이어 균형을 확인한다.

사용자 행동:

- high risk module을 리팩토링 후보로 등록한다.
- 테스트가 부족한 모듈은 리팩토링 전에 characterization test를 추가한다.
- cycle이 있는 모듈은 dependency direction을 먼저 정리한다.
- deprecated alias와 compatibility wrapper를 migration plan으로 묶는다.

#### 7. Audit and Traceability

AI 실행이 어떤 근거와 정책으로 진행됐는지 재구성한다.

사용 지표:

- manifestSnapshotCount
- runTraceEventCount
- contextAssembly events
- contextInspection events
- contextSufficiency events
- confidence events
- guardrail events
- coordination events

사용 목적:

- 실행 중 capability, policy, context 상태가 어떻게 바뀌었는지 확인한다.
- 특정 decision이 어떤 event와 evidence에서 나왔는지 추적한다.
- event가 너무 적어 관측성이 부족한지, 너무 많아 핵심 사건이 묻히는지 판단한다.
- guardrail과 approval이 실제 위험을 줄였는지 확인한다.

사용자 행동:

- selected event의 raw JSON evidence를 확인한다.
- 누락된 event type을 instrumentation backlog로 올린다.
- 과도하게 noisy한 event를 sampling 또는 grouping 대상으로 표시한다.

## 지표 가공과 파생 정보 설계

원천 데이터는 그대로 노출하기보다, 사용자 판단에 필요한 파생 정보로 한 번 가공한 뒤 화면에 전달한다. 이 가공은 `View Model 설계` 단계에서 수행한다.

### 가공 원칙

- 원천 값은 보존하고, UI에는 의미가 붙은 파생 필드를 우선 노출한다.
- 모든 파생 점수는 계산 근거를 detail 또는 evidence drawer에서 확인할 수 있어야 한다.
- 상태는 색상만이 아니라 label, helper text, action text를 함께 제공한다.
- metric은 단일 값보다 threshold, delta, trend, related risk와 함께 보여준다.
- raw JSON은 기본 화면에 두지 않고 selected detail 또는 drawer에서만 제공한다.

### 공통 파생 필드

대부분의 workspace view model은 다음 필드를 가질 수 있다.

- `tone`: `good`, `warn`, `danger`, `info`, `neutral`
- `severity`: `low`, `medium`, `high`, `critical`
- `priority`: 숫자 또는 rank label
- `summary`: 사용자가 바로 읽을 수 있는 한 줄 요약
- `recommendedAction`: 다음 행동
- `evidenceRefs`: 판단에 사용된 event, source, report field 참조
- `isActionable`: 사용자가 지금 처리할 수 있는지 여부
- `isStale`: 오래된 데이터인지 여부
- `blockingReason`: 실행을 막는 직접 원인

### Derived Signal 후보

#### `readinessScore`

목적:

- context readiness를 하나의 비교 가능한 점수로 만든다.

입력:

- `ContextInspectionReport.status`
- missing/risky/misplaced context count
- exceeded budget kind count
- `ContextSufficiencyVerdict.status`
- reviewed coverage

해석:

- 높을수록 실행 준비가 좋다.
- 낮을수록 context 보강 또는 검토가 필요하다.

UI 사용:

- Global Command Bar의 context health
- Risk Overview의 readiness card
- Context Readiness Workspace의 summary metric

#### `confidenceGap`

목적:

- confidence가 threshold와 얼마나 떨어져 있는지 명확히 보여준다.

입력:

- `ExecutionConfidenceReport.score`
- `ExecutionConfidenceReport.threshold`

계산:

- `score - threshold`

해석:

- 0 이상이면 threshold를 만족한다.
- 0 미만이면 실행 보강 또는 approval이 필요하다.

UI 사용:

- score vs threshold tile
- confidence below threshold risk card
- confidence trend detail

#### `confidenceRecoverySignal`

목적:

- 낮은 confidence가 보강 행동으로 회복되는 workflow인지 판단한다.

입력:

- `workflow.low_confidence_ratio`
- `workflow.confidence_recovery_rate`
- confidence events
- contextSufficiency events

해석:

- low confidence는 높지만 recovery도 높으면 self-correcting workflow로 볼 수 있다.
- low confidence가 높고 recovery가 낮으면 routing, context assembly, agent recommendation을 우선 개선한다.

UI 사용:

- Workflow Quality Workspace의 recovery group
- 개선 proposal 우선순위

#### `contextDebtIndex`

목적:

- context 관련 문제가 누적되어 workflow 품질을 저하시키는 정도를 보여준다.

입력:

- missing context count
- risky context count
- misplaced context count
- `workflow.context_budget_warning_rate`
- `workflow.evidence_missing_refs_ratio`
- exceeded budget kind count

해석:

- 값이 높을수록 context assembly와 evidence traceability 개선이 필요하다.

UI 사용:

- Risk Overview의 context debt card
- Context Readiness Workspace의 recommendation sort
- Workflow Quality proposal grouping

#### `handoffRisk`

목적:

- agent 간 handoff가 실패하거나 정보가 빠질 가능성을 보여준다.

입력:

- `workflow.handoff_package_gap_ratio`
- `RoutingObservation.selectedAgentIds`
- `RoutingObservation.policyAdjustmentCount`
- recommended agents count
- coordination request count

해석:

- selected agent가 많고 handoff gap이 높으면 coordination과 evidence packaging 문제가 커질 수 있다.

UI 사용:

- Routing & Coordination Workspace의 route summary
- unresolved coordination risk card
- handoff-related proposal priority

#### `coordinationBlockerScore`

목적:

- coordination request 중 실제 실행을 막는 항목을 우선순위화한다.

입력:

- coordination `status`
- required approvals count
- response count
- response age
- `workflow.approval_gate_ratio`
- `workflow.feedback_resolution_rate`

해석:

- open/stale 상태이고 response가 없으며 approval이 필요한 요청은 높은 priority를 갖는다.

UI 사용:

- Coordination request queue sort
- Global Command Bar의 unresolved count
- Risk Overview의 blocker card

#### `workflowHealthScore`

목적:

- workflow 품질을 넓은 관점에서 요약한다.

입력:

- low confidence ratio
- confidence recovery rate
- handoff package gap ratio
- context budget warning rate
- unresolved skill ref count
- avg evidence per step
- evidence missing refs ratio
- feedback resolution rate
- approval gate ratio

해석:

- recovery, feedback resolution, evidence coverage가 높으면 긍정적이다.
- low confidence, handoff gap, budget warning, missing refs, unresolved skill refs, approval gate가 높으면 부정적이다.

UI 사용:

- Workflow Quality Workspace의 top summary
- trend comparison
- release/readiness review

#### `refactorPriorityScore`

목적:

- 정적 구조 품질 지표를 리팩토링 우선순위로 변환한다.

입력:

- module score
- fan-in/fan-out
- instability
- cycle
- hotspot
- test ratio
- fitness status
- compatibility wrapper count
- deprecated alias count

해석:

- cycle + hotspot + low test ratio가 함께 있으면 critical priority로 본다.
- high fan-in 모듈은 영향 범위가 크므로 리팩토링 전에 테스트와 migration plan이 필요하다.
- high fan-out + instability는 설계 경계 재검토 후보가 된다.

UI 사용:

- Refactor Priority Workspace의 기본 정렬
- high risk module card
- selected module detail의 recommended action

#### `architectureDebtSignal`

목적:

- compatibility wrapper, deprecated alias, layer imbalance가 누적된 구조 부채를 보여준다.

입력:

- compatibility wrapper count
- deprecated alias count
- domain/application/adapter file count
- generated ignored count
- fitness status

해석:

- wrapper와 alias가 많으면 migration debt가 높다.
- adapter 파일이 과도하고 domain 파일이 적으면 외부 기술 중심 구조일 수 있다.
- generated ignored count가 높으면 score 해석에 주의가 필요하다.

UI 사용:

- Refactor Priority Workspace의 migration debt section
- module detail의 architecture note

#### `traceCompleteness`

목적:

- runtime trace가 실행 판단을 재구성하기에 충분한지 보여준다.

입력:

- manifestSnapshotCount
- runTraceEventCount
- contextAssembly/contextInspection/contextSufficiency/confidence/guardrail/coordination event count
- evidenceRefs coverage

해석:

- 필수 event type이 없으면 trace completeness가 낮다.
- event count가 많아도 evidence ref가 부족하면 감사 가능성은 낮다.

UI 사용:

- Runtime Trace Workspace의 trace quality tile
- selected event detail의 missing evidence warning

### Metric To Decision Mapping

| 지표/파생 신호             | 답하는 질문                          | UI 위치                               | 사용자 행동                    |
| -------------------------- | ------------------------------------ | ------------------------------------- | ------------------------------ |
| `readinessScore`           | 지금 실행 가능한가?                  | Global Command Bar, Context Readiness | context 보강, 실행 보류        |
| `confidenceGap`            | confidence가 threshold를 만족하는가? | Risk Overview, Execution Confidence   | agent 추천 확인, approval 요청 |
| `contextDebtIndex`         | context 문제가 누적되고 있는가?      | Risk Overview, Workflow Quality       | context assembly 개선          |
| `handoffRisk`              | agent handoff가 안전한가?            | Routing & Coordination                | handoff package 보강           |
| `coordinationBlockerScore` | 무엇이 실행을 막는가?                | Coordination queue                    | 승인, 응답, escalation         |
| `workflowHealthScore`      | workflow 품질은 개선 중인가?         | Workflow Quality                      | proposal triage                |
| `refactorPriorityScore`    | 어떤 module을 먼저 고칠까?           | Refactor Priority                     | 테스트 추가, cycle 제거        |
| `architectureDebtSignal`   | migration debt가 어디에 쌓였는가?    | Refactor Priority detail              | wrapper/alias migration plan   |
| `traceCompleteness`        | 실행 판단을 감사할 수 있는가?        | Runtime Trace                         | instrumentation 보강           |

### 파생 정보의 표시 규칙

- overview는 결론과 위험만 보여준다.
- workspace는 원인, 비교, 필터링, 정렬을 제공한다.
- detail은 evidence, 원천 필드, raw JSON을 제공한다.
- 파생 점수는 단독 숫자로 두지 않고 `why`, `because`, `next action`을 함께 표시한다.
- 위험도가 높은 항목은 항상 관련 workspace로 이동할 수 있어야 한다.
- 동일한 문제를 여러 지표가 가리키면 하나의 grouped issue로 응집한다.
- 상충되는 지표가 있으면 contradiction 또는 needs review 상태로 표시한다.

### Cross-Signal Correlation

서로 다른 영역의 지표가 같은 원인을 가리키는지 확인한다.

예시:

- `confidenceGap < 0` + high `contextDebtIndex`
  - confidence 저하의 주요 원인은 context 부족일 가능성이 높다.
- high `handoffRisk` + high `workflow.handoff_package_gap_ratio`
  - agent handoff contract 또는 package template 개선이 필요하다.
- high `coordinationBlockerScore` + high `workflow.approval_gate_ratio`
  - approval policy가 workflow 병목을 만들고 있을 수 있다.
- low `traceCompleteness` + high `evidence_missing_refs_ratio`
  - 실행 감사와 회고가 어려우므로 instrumentation을 우선 보강한다.
- high `refactorPriorityScore` + low `test ratio`
  - 리팩토링보다 characterization test가 먼저 필요하다.
- high `architectureDebtSignal` + high compatibility wrapper/deprecated alias count
  - compatibility layer migration 계획이 필요하다.

이 correlation은 Risk Overview에서 grouped issue로 표시하고, 각 workspace detail에서 근거를 분해해 보여준다.

## 정보 구조

앱은 사용자의 판단 흐름을 기준으로 구성한다.

```text
App Shell
  Global Command Bar
    run status, freshness, confidence, context health, primary refresh/import action

  Risk Overview
    low confidence, missing context, exceeded budget, unresolved coordination,
    approval gates, refactor hotspots

  Investigation Workspaces
    Context Readiness
      inspection -> sufficiency -> candidates -> recommendations

    Execution Confidence
      confidence -> risks -> recommended agents -> required approvals

    Routing & Coordination
      routing observation -> agent recommendations -> coordination requests

    Workflow Quality
      harness metrics -> quality profile -> proposals

    Refactor Priority
      module score -> coupling -> hotspot -> fitness -> migration debt

    Runtime Trace
      manifest -> route contract -> policy -> event timeline -> raw evidence

  Detail Surface
    selected context candidate, selected risk, selected module,
    selected event, selected coordination, selected recommendation
```

## 화면 설계

### 1. Global Command Bar

역할:

- 현재 report freshness와 run state를 보여준다.
- 사용자가 앱의 전체 상태를 5초 안에 파악하게 한다.

포함:

- title: `Agent Runtime Observer`
- inline run state: live, stale, fixture, disconnected, error
- confidence score
- context status
- unresolved coordination count
- refresh/import fixture action

### 2. Risk Overview

역할:

- 가장 먼저 봐야 할 위험 신호를 모은다.

카드:

- confidence below threshold
- missing context count
- exceeded context budget kinds
- required approvals
- unresolved coordination
- low refactor score modules
- unresolved skill references
- handoff package gap ratio

규칙:

- 색만 쓰지 않고 label과 action text를 함께 표시한다.
- risk card는 관련 workspace anchor로 이동해야 한다.

### 3. Context Readiness Workspace

역할:

- context가 충분한지, 무엇이 부족하고 어떤 후보가 있는지 보여준다.

구성:

- ContextInspection summary
- Sufficiency verdict panel
- missing/risky/misplaced context tables
- budget by kind table
- exceeded kinds list
- recommendation queue
- selected candidate detail

상호작용:

- status filter
- kind filter
- search by kind/source/recommendation
- selected row detail

### 4. Execution Confidence Workspace

역할:

- confidence score와 threshold 사이의 차이, decision, risk 원인을 분석한다.

구성:

- score vs threshold metric
- decision state text
- missing context list
- risks table
- recommended agents list
- required approvals list

상호작용:

- risk severity filter
- agent filter
- approval required toggle

### 5. Routing & Coordination Workspace

역할:

- routing, policy adjustment, coordination request를 같은 흐름에서 보여준다.

구성:

- routing observation summary
- selected agents and topology
- agent configuration recommendations
- coordination request queue
- response detail panel

상호작용:

- coordination status filter
- recommendation confidence sort
- selected request detail

### 6. Workflow Quality Workspace

역할:

- harness metrics와 quality profile을 결합해 workflow 개선 우선순위를 보여준다.

구성:

- harness metric board
- warning/recovery ratios
- observations list
- signals table
- proposals queue

상호작용:

- metric group filter
- proposal status filter
- selected signal detail

### 7. Refactor Priority Workspace

역할:

- 정적 구조 품질과 리팩토링 우선순위를 보여준다.

구성:

- module table
- layer/fitness/search toolbar
- selected module detail
- hotspot/cycle/fitness evidence
- migration debt signals

상호작용:

- risk-first sort
- score/fan-out/LOC/module sort
- selected module detail

### 8. Runtime Trace Workspace

역할:

- AI 실행 이벤트와 route/model/tool/approval policy를 추적한다.

구성:

- manifest and event count tiles
- route contract detail
- model selection
- tool policy
- approval policy
- event timeline grouped by:
  - contextAssembly
  - contextInspection
  - contextSufficiency
  - confidence
  - guardrail
  - coordination
- selected event detail
- raw JSON drawer

상호작용:

- event kind filter
- search by event id/kind/agent/context
- selected event detail

## 디자인 시스템 계약

`frontend-app-design-system-contract`를 따른다.

### Semantic Tokens

색상:

- `background`
- `surface`
- `surface-muted`
- `surface-raised`
- `surface-inset`
- `text`
- `muted`
- `quiet`
- `border`
- `border-strong`
- `accent`
- `success`
- `warning`
- `danger`
- `info`

상태 tone:

- `good`
- `warn`
- `danger`
- `info`
- `neutral`

간격:

- `4`
- `8`
- `12`
- `16`
- `24`
- `32`

radius:

- `4`: tight inline element
- `6`: button/input/functional control
- `8`: panel/table/detail surface
- `12`: overlay/drawer only when needed

typography:

- page title
- workspace title
- section title
- metric value
- body
- label
- helper
- code/path

### Primitive Components

초기 primitive:

- `Button`
- `StateIndicator`
- `InlineStatusText`
- `MetricTile`
- `DataTable`
- `Toolbar`
- `EmptyState`
- `DetailPane`
- `JsonBlock`
- `Timeline`
- `RiskCard`

규칙:

- primitive는 runtime/conversation domain 타입을 알지 않는다.
- domain workspace는 view model projection을 받는다.
- table/list에는 search/filter/sort/reset/result count/empty state가 있어야 한다.
- raw JSON은 기본 화면이 아니라 evidence drawer 또는 details에 둔다.

## 접근성 계약

`frontend-accessibility-ui-review`를 따른다.

필수:

- 모든 status는 색상과 텍스트를 함께 제공한다.
- 모든 form control은 label을 갖는다.
- 모든 button/link는 키보드로 접근 가능해야 한다.
- focus-visible 스타일을 제거하지 않는다.
- table row 선택은 pointer-only가 아니어야 한다.
- empty/loading/error/stale/disconnected 상태를 명시한다.
- icon-only control을 쓰면 accessible name을 제공한다.
- mobile viewport에서 text/button/control clipping이 없어야 한다.
- raw JSON, path, ids는 wrap 규칙을 갖는다.

검증:

- keyboard tab order smoke
- desktop/mobile screenshot
- horizontal overflow check
- selected row/detail focus behavior check

## View Model 설계

`data-heavy-react-view-model-design`을 따른다.

원칙:

- runtime DTO를 React component가 직접 탐색하지 않는다.
- `src/app/observer-view-model.ts` 또는 feature별 view model 파일에서 projection을 만든다.
- workspace component는 `summary`, `rows`, `selected`, `actions`, `filters` 중심의 props를 받는다.
- status/tone mapping은 domain별 helper로 모은다.
- fixture와 live projection을 같은 UI contract로 맞춘다.

초기 projection:

- `ContextReadinessViewModel`
- `ExecutionConfidenceViewModel`
- `RoutingCoordinationViewModel`
- `WorkflowQualityViewModel`
- `RefactorPriorityViewModel`
- `RuntimeTraceViewModel`
- `GlobalRiskOverviewViewModel`

## 파일 구조 계획

```text
apps/web/agent-runtime-observer/
  package.json
  index.html
  vite.config.ts
  tsconfig.json
  tsconfig.app.json
  tsconfig.node.json
  public/
    fixtures/
      runtime-observer-report.json
  src/
    main.tsx
    styles.css
    app/
      AgentRuntimeObserverApp.tsx
      observer-view-model.ts
      useObserverReport.ts
      report-fixtures.ts
    design/
      tokens.css
      base.css
      layout.css
      components.css
    components/
      primitives/
        Button.tsx
        StateIndicator.tsx
        InlineStatusText.tsx
        MetricTile.tsx
        DataTable.tsx
        Toolbar.tsx
        EmptyState.tsx
        DetailPane.tsx
        JsonBlock.tsx
        Timeline.tsx
        RiskCard.tsx
      layout/
        AppShell.tsx
        CommandBar.tsx
        WorkspaceNav.tsx
      context-readiness/
        ContextReadinessWorkspace.tsx
      execution-confidence/
        ExecutionConfidenceWorkspace.tsx
      routing-coordination/
        RoutingCoordinationWorkspace.tsx
      workflow-quality/
        WorkflowQualityWorkspace.tsx
      refactor-priority/
        RefactorPriorityWorkspace.tsx
      runtime-trace/
        RuntimeTraceWorkspace.tsx
```

## 구현 순서

### 1. 앱 scaffold

- `apps/web/agent-runtime-observer` Vite React 앱 생성
- package name: `@collab/app-agent-runtime-observer`
- dev port: `5176`
- build/typecheck scripts 추가
- fixture 기반으로 먼저 동작하게 구성

완료 기준:

- `npm --prefix apps/web/agent-runtime-observer run typecheck`
- `npm --prefix apps/web/agent-runtime-observer run build`
- dev server에서 empty shell 렌더링

### 2. 디자인 시스템 foundation

- `tokens.css`
- `base.css`
- `layout.css`
- `components.css`
- primitive component 작성

완료 기준:

- semantic token만으로 primary surface를 스타일링한다.
- 반복 button/state-indicator/table/toolbar 상태가 primitive로 분리된다.

### 3. Fixture and view model

- agent-runtime/conversation/refactor/harness fixture 작성
- DTO type 정의
- workspace별 view model projection 작성
- tone/status mapping 작성

완료 기준:

- component가 raw fixture를 직접 탐색하지 않는다.
- view model unit helper는 순수 함수로 유지한다.

### 4. App shell and overview

- command bar
- risk overview
- workspace nav
- responsive shell

완료 기준:

- 첫 화면에서 confidence, context health, coordination, approval, refactor risk가 보인다.

### 5. Context and confidence workspaces

- Context Readiness
- Execution Confidence

완료 기준:

- missing context와 confidence decision의 원인 연결이 보인다.

### 6. Routing, coordination, workflow quality

- Routing & Coordination
- Workflow Quality

완료 기준:

- route observation, selected agents, coordination request, workflow metric이 하나의 판단 흐름으로 연결된다.

### 7. Refactor priority and runtime trace

- Refactor Priority
- Runtime Trace

완료 기준:

- module risk와 runtime event/policy/context event를 별도 workspace에서 비교 가능하다.

### 8. Accessibility and review gate

- `frontend-accessibility-ui-review` 적용
- `frontend-design-review-gate` 적용
- screenshot 검증

완료 기준:

- keyboard/focus/contrast/state coverage가 점검된다.
- design review finding이 plan에 기록된다.

## 검증 계획

정적 검증:

```bash
npm --prefix apps/web/agent-runtime-observer run typecheck
npm --prefix apps/web/agent-runtime-observer run build
```

브라우저 검증:

```bash
npm --prefix apps/web/agent-runtime-observer run dev
```

viewport:

- desktop: 1440 x 1000
- tablet: 900 x 1100
- mobile: 390 x 844

Playwright smoke:

- title exists
- command bar exists
- risk cards count
- workspace nav count
- table toolbar count
- selected detail count
- empty/loading/error state count
- no horizontal document overflow
- keyboard focus visible on primary controls

디자인 리뷰:

- purpose clarity
- information hierarchy
- layout rhythm
- typography
- color discipline
- component consistency
- interaction state coverage
- accessibility
- responsiveness
- implementation fit

## 스킬 개선 운영

작업 중 다음이 반복되면 스킬을 추가/개선한다.

- context readiness table/detail 패턴이 다른 앱에도 재사용될 때
- runtime trace event timeline/filter/detail 패턴이 반복될 때
- confidence score/threshold/decision 시각화가 여러 화면에서 반복될 때
- agent recommendation/coordination request review flow가 반복될 때

후보:

- `agent-runtime-observer-dashboard-design`
- `runtime-trace-timeline-design`
- `confidence-risk-visualization-design`
- `coordination-request-control-surface-design`

스킬 작성 기준은 `artifacts/loop-architecture/skill/skill-extraction/SKILL.md`를 따른다.

## 완료 기준

- `apps/web/agent-runtime-observer`가 metrix-observer와 독립적으로 존재한다.
- fixture 기반으로 모든 workspace가 렌더링된다.
- runtime/conversation/refactor/harness 개념이 view model로 projection된다.
- design token과 primitive component가 분리되어 있다.
- search/filter/sort/reset/result count/empty state가 필요한 table/list에 적용된다.
- 접근성 상태와 keyboard/focus 검증이 수행된다.
- desktop/tablet/mobile에서 clipping, overlap, document-level horizontal overflow가 없다.
- raw JSON은 보조 evidence drawer에만 표시된다.
- typecheck/build/browser smoke/design review gate를 통과한다.
