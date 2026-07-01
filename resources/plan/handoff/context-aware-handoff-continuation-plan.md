# Context-Aware Handoff & Continuation Plan

작성일: 2026-06-28

## 배경

이 문서는 Collab의 `chat-gateway`, `features/agent-runtime`, `features/conversation` 사이에서
에이전트 handoff와 이전 세션의 작업 이어받기를 구조화하기 위한 계획이다.

기존 논의에서는 "이어서 해줘", "아까 작업 계속", "이전 컨텍스트 기준" 같은 표현을
`continue_task` 또는 `workflow_management` intent로 분류하는 방안을 검토했다. 하지만 현재 Collab의
`conversation` 모듈에서 intent routing은 사용자의 작업 범주를 식별하고, 그 범주에 맞는 skill, tool,
agent, policy를 선택하기 위한 제어 평면이다. 이전 세션이나 이전 handoff의 부수 산출물을 재사용하는
문제는 작업 범주 자체라기보다 **컨텍스트 복구와 실행 상태 이어받기 문제**에 가깝다.

따라서 이 계획은 다음 경계를 둔다.

- `conversation`은 사용자가 하려는 작업의 본래 범주를 판단한다.
- `agent-runtime`은 handoff package, session continuation state, context reuse policy를 정의하고 평가한다.
- `chat-gateway`는 활성 채팅 요청에서 필요한 이전 상태를 조회하고, runtime 실행에 필요한 package를 조립한다.

다만 사용자가 "워크플로를 재개해줘", "승인 대기 작업을 계속 실행해줘", "이전 run의 실패 지점부터 복구해줘"처럼
명시적으로 실행 상태 전환을 요청한 경우에는 `workflow_management` 또는 `failure_recovery`가 본래 작업 범주가 될 수 있다.

## 참조

- Blake Crosley, The Handoff Document: https://blakecrosley.com/ko/blog/the-handoff-document
- Blake Crosley, Agent Operators Handbook: https://blakecrosley.com/ko/blog/agent-operators-handbook
- Blake Crosley, Context Window Management: https://blakecrosley.com/ko/blog/context-window-management
- Blake Crosley, Context Is Architecture: https://blakecrosley.com/ko/blog/context-is-architecture
- `resources/plan/conversation/agent-workflow-routing-plan.md`
- `resources/plan/conversation/subagent-coordination-control-plane.md`
- `resources/plan/context/context-runtime-workflow-tools-plan.md`

## 목표

1. handoff를 "다음 agent에게 넘기는 요약"이 아니라 누적 진단, 잘못된 방향, 수정 이력, 증거, 다음 작업을 담는
   구조적 작업 상태로 관리한다.
2. 세션을 넘어서도 같은 조사를 반복하지 않도록 `SessionContinuationState`를 도입한다.
3. "이어서" 같은 표현을 곧바로 workflow intent로 고정하지 않고, continuation resolver가 이전 상태를 찾은 뒤
   본래 작업 intent와 결합한다.
4. 에이전트 간 context sharing을 무조건 전체 공유가 아니라 `initial`, `private`, `synthesis_only`,
   `never_propagate`로 분류한다.
5. 운영자 관점의 evidence gate, quality loop, hook/policy 갱신, session log를 handoff lifecycle에 포함한다.
6. runtime trace, manifest, observer metric에서 handoff와 continuation이 검증 가능하게 보이도록 한다.

## 비목표

- 모든 "계속", "이어서" 표현을 `workflow_management` intent로 라우팅하지 않는다.
- 전체 대화 로그를 다음 agent나 다음 세션에 그대로 전달하지 않는다.
- handoff 문서를 일반 티켓처럼 "해야 할 일" 목록만 담는 산출물로 축소하지 않는다.
- `chat-gateway`가 모든 handoff 판단 규칙을 소유하지 않는다.
- `.collab.artifact`에 있는 사용자 보조 skill/hook과 `agent-runtime`의 내장 정책 hook을 혼합하지 않는다.

## 핵심 해석

### 1. Intent routing과 continuation은 다른 축이다

사용자의 문장에는 작업 intent와 continuation signal이 동시에 들어갈 수 있다.

예:

```text
아까 작업 계속해서 observer 화면의 handoff trace를 구현해줘.
```

이 요청의 본래 작업 intent는 `workspace_change_requested`이고, continuation signal은 "아까 작업 계속"이다.
따라서 route는 workspace edit 계열이 되어야 하며, 이전 상태 조회는 route를 대체하지 않고 route context를 보강한다.

반대로 다음 요청은 본래 작업 intent가 workflow 상태 전환이다.

```text
승인 대기 중인 run을 재개해줘.
```

이 경우에는 `workflow_management_requested`가 자연스럽다. 즉 "계속"이라는 단어가 아니라
목적어가 workflow/run/approval 상태인지, 아니면 이전 상태를 참고한 실제 작업인지가 중요하다.

### 2. Handoff는 티켓이 아니라 재발견 방지 장치다

`The Handoff Document`의 핵심은 handoff가 "무엇을 해야 하는가"만 적는 티켓이 아니라는 점이다.
handoff는 무엇을 시도했고, 무엇을 배웠고, 어떤 접근이 틀렸으며, 다음 agent가 어떤 결론을 재사용해야 하는지 보존한다.

Collab에서는 이를 다음 객체로 모델링한다.

- `HandoffContextPackage`: agent A에서 agent B로 넘어가는 실행 컨텍스트.
- `SessionContinuationState`: 세션 경계를 넘어 유지되는 작업 상태.
- `HandoffRevision`: handoff가 review나 구현 결과로 수정된 이력.
- `ContextMine`: 다음 agent가 피해야 하는 잘못된 방향, stale context, 위험한 가정.

### 3. 운영자 감독은 handoff lifecycle의 일부다

`Agent Operators Handbook`은 시작 전, 실행 중, 완료 후의 운영자 체크를 강조한다.
Collab handoff도 다음을 lifecycle에 넣어야 한다.

- 시작 전: spec, hook, budget, sandbox, 최신 handoff 확인.
- 실행 중: trace, resource usage, scope drift, permission escalation 감시.
- 완료 후: 파일 변경 검토, 독립 테스트, evidence gate 확인, 다음 context reload 요청 생성, 검증된 경우에만 handoff revision 반영, governance update.

이 관점에서는 handoff가 단순 저장물이 아니라 observer와 quality profile이 갱신하는 운영 상태가 된다.

## 현재 모듈 책임

### `features/conversation`

책임:

- 사용자 요청의 본래 작업 범주를 식별한다.
- 작업 범주에 맞는 route contract를 만든다.
- route contract에 필요한 agent capability, tool policy, context kind, approval policy를 담는다.
- routing observation을 통해 agent/workflow/tool policy recommendation을 만든다.

조정 필요:

- `이어서`, `계속`, `재개` 같은 단어만으로 `workflow_management_requested`를 확정하지 않는다.
- continuation signal은 별도 evidence 또는 resolver input으로 분리한다.
- `workflow_management_requested`는 명시적으로 run, approval, workflow state를 조작하는 요청에 한정한다.

제안 타입:

```ts
export interface ContinuationSignal {
  readonly present: boolean;
  readonly phrases: readonly string[];
  readonly scopeHint:
    | 'previous_session'
    | 'active_run'
    | 'previous_handoff'
    | 'previous_context'
    | 'unknown';
  readonly confidence: number;
}
```

`ContinuationSignal`은 route kind를 직접 결정하지 않는다. 대신 route contract compiler가
`contextPlan.optionalKinds` 또는 `contextPlan.requiredKinds`에 `session_continuation`을 추가할지 판단하는 입력이다.

### `features/agent-runtime`

책임:

- handoff package schema와 reuse policy를 소유한다.
- context sufficiency, budget, staleness, propagation scope를 평가한다.
- subagent 시작 직전 `HandoffContextPackage`를 필터링한다.
- runtime policy hook을 통해 위험한 handoff, stale context, 과도한 context sharing을 차단하거나 경고한다.

조정 필요:

- 현재 `HandoffSpec`은 `trigger`, `content`, `reviewGate`, `conflictRule` 중심이므로 session continuation과 revision history를 담기 부족하다.
- OpenAI Agents `inputFilter`는 최근 N개 item slice 수준이므로, kind/source/validity/provenance 기반 필터가 필요하다.

### `apps/services/chat-gateway`

책임:

- websocket command를 받고 use-case에 위임한다.
- team/personal agent settings, runtime artifact, session store, context refs를 읽어 runtime input을 조립한다.
- `HandoffContextPackage`와 `SessionContinuationState`를 manifest, trace, session persistence에 기록한다.
- observer metric과 client projection에 handoff/continuation 상태를 노출한다.

조정 필요:

- chat-gateway가 handoff 판단 규칙을 직접 소유하지 않고, agent-runtime use-case를 호출한다.
- route contract와 continuation state를 함께 넘기되, 전체 데이터를 무조건 전달하지 않는다.

## 도메인 모델

### 1. ContinuationSignal

사용자 입력에서 세션 이어받기 힌트를 추출한 결과다. intent와 다르게 이것은 작업 범주가 아니다.

```ts
export interface ContinuationSignal {
  readonly present: boolean;
  readonly phrases: readonly string[];
  readonly scopeHint:
    | 'previous_session'
    | 'active_run'
    | 'previous_handoff'
    | 'previous_context'
    | 'unknown';
  readonly confidence: number;
  readonly shouldRequireStateMatch: boolean;
}
```

### 2. SessionContinuationState

세션 경계를 넘어 다음 요청이 이어받을 수 있는 구조화 상태다.

```ts
export interface SessionContinuationState {
  readonly id: string;
  readonly requestRefId: string;
  readonly runId?: string;
  readonly projectId?: string;
  readonly missionId?: string;
  readonly status:
    | 'active'
    | 'paused'
    | 'blocked'
    | 'completed'
    | 'resolved'
    | 'superseded';
  readonly title: string;
  readonly summary: string;
  readonly currentDiagnosis?: string;
  readonly changedFiles: readonly {
    readonly path: string;
    readonly reason: string;
    readonly digest?: string;
  }[];
  readonly decisions: readonly {
    readonly id: string;
    readonly summary: string;
    readonly evidenceRefs: readonly string[];
    readonly madeAt: string;
  }[];
  readonly rejectedApproaches: readonly {
    readonly summary: string;
    readonly reason: string;
    readonly evidenceRefs: readonly string[];
  }[];
  readonly blockers: readonly {
    readonly kind: 'missing_context' | 'approval_required' | 'test_failure' | 'policy_block' | 'unknown';
    readonly summary: string;
    readonly requiredAction?: string;
  }[];
  readonly nextActions: readonly {
    readonly summary: string;
    readonly targetAgentHint?: string;
    readonly requiredContextKinds: readonly string[];
  }[];
  readonly reusableContextRefs: readonly HandoffContextRef[];
  readonly staleContextRefs: readonly HandoffContextRef[];
  readonly lastRouteContractId?: string;
  readonly lastHandoffPackageIds: readonly string[];
  readonly revision: HandoffRevision;
  readonly updatedAt: string;
}
```

### 3. HandoffContextPackage

특정 agent handoff에 필요한 즉시 실행 컨텍스트다.

```ts
export interface HandoffContextPackage {
  readonly id: string;
  readonly continuationStateId?: string;
  readonly routeContractId: string;
  readonly fromAgentId?: string;
  readonly toAgentId: string;
  readonly trigger: 'route_contract' | 'subagent_spawn' | 'review_gate' | 'failure_recovery' | 'operator_resume';
  readonly task: {
    readonly requestRefId: string;
    readonly instruction: string;
    readonly expectedOutput: 'text' | 'structured' | 'workspace_edit_plan' | 'review_packet';
  };
  readonly context: {
    readonly initial: readonly HandoffContextRef[];
    readonly private: readonly HandoffContextRef[];
    readonly reusable: readonly HandoffContextRef[];
    readonly synthesisOnly: readonly HandoffContextRef[];
    readonly neverPropagate: readonly HandoffContextRef[];
  };
  readonly diagnosis: {
    readonly currentUnderstanding: string;
    readonly rejectedApproaches: readonly string[];
    readonly contextMines: readonly string[];
  };
  readonly reviewGate: {
    readonly required: boolean;
    readonly criteria: readonly string[];
    readonly evidenceRequired: readonly string[];
  };
  readonly budget: {
    readonly estimatedTokens: number;
    readonly maxTokens: number;
    readonly compactAtRatio: number;
  };
  readonly status: 'ready' | 'needs_context' | 'needs_approval' | 'blocked';
}
```

### 4. HandoffRevision

handoff는 수정 이력을 가져야 한다. 잘못된 진단이 review로 수정된 사실 자체가 다음 agent에게 중요한 정보다.

```ts
export interface HandoffRevision {
  readonly version: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly changes: readonly {
    readonly at: string;
    readonly author: 'user' | 'orchestrator' | 'subagent' | 'review_agent' | 'policy';
    readonly reason: string;
    readonly changedFields: readonly string[];
    readonly supersededAssumption?: string;
  }[];
}
```

### 5. HandoffContextRef

```ts
export interface HandoffContextRef {
  readonly id: string;
  readonly kind:
    | 'workspace_file'
    | 'workspace_diff'
    | 'tool_result'
    | 'session_summary'
    | 'handoff_document'
    | 'review_packet'
    | 'approval_record'
    | 'agent_instruction'
    | 'runtime_trace';
  readonly label: string;
  readonly source: 'user' | 'artifact' | 'session_store' | 'runtime_trace' | 'tool_runtime' | 'quality_observer';
  readonly path?: string;
  readonly digest?: string;
  readonly freshness: 'fresh' | 'possibly_stale' | 'stale';
  readonly propagation: 'initial' | 'private' | 'reusable' | 'synthesis_only' | 'never';
  readonly reason: string;
}
```

## Continuation Resolution Flow

```text
User Prompt
  -> Instruction Intent Classification
  -> Continuation Signal Extraction
  -> Route Contract Compilation
  -> SessionContinuationState Lookup
  -> State Match / Staleness Check
  -> Context Reuse Plan
  -> HandoffContextPackage Build
  -> Context Sufficiency Review
  -> Agent/Subagent Start
  -> Trace + Evidence Gate
  -> SessionContinuationState Revision
```

중요한 점은 `Continuation Signal Extraction`이 route를 대체하지 않는다는 것이다.
이 단계는 route contract가 어떤 이전 상태를 읽을 수 있는지 결정하는 보조 레이어다.

## Intent Routing 수정 원칙

### 잘못된 방향

```text
"이어서 해줘" -> workflow_management_requested
```

이 방식은 다음 문제가 있다.

- 사용자가 실제로 원하는 작업이 UI 구현, 리뷰, 문서 작성, 버그 수정일 수 있다.
- 이전 상태를 찾지 못했을 때 원래 작업 intent까지 잃어버린다.
- workflow management route가 handoff/context reuse의 책임을 과도하게 떠안는다.

### 수정 방향

```text
"이어서 observer 화면을 구현해줘"
  -> intent: workspace_change_requested
  -> continuationSignal: previous_session
  -> contextPlan: session_continuation optional 또는 required

"승인 대기 run을 계속 실행해줘"
  -> intent: workflow_management_requested
  -> continuationSignal: active_run
  -> contextPlan: approval_record + runtime_trace required
```

### 구현 지침

- `features/conversation/domain/input/instruction-intent.ts`
  - `WORKFLOW_MANAGEMENT_TERMS`에서 단독 continuation phrase를 빼거나 낮은 가중치 evidence로 분리한다.
  - `workflow`, `run`, `approval`, `subagent`, `승인 대기`, `실행 중인 작업` 같은 상태 대상이 함께 있을 때만 workflow management로 승격한다.
- `features/conversation/domain/execution/agent-workflow-route-contract.ts`
  - `ContinuationSignal`을 입력으로 받아 `contextPlan`에 반영한다.
  - route kind를 바꾸는 책임은 갖지 않는다.
- `apps/services/chat-gateway/application/use-cases/chat-prompt`
  - route contract와 continuation signal을 함께 runtime preparation에 전달한다.

## Context Reuse Policy

### Always Propagate

- 현재 사용자 요청
- route contract summary
- 안전 정책과 approval requirement
- 직접 언급된 파일 또는 문서
- agent별 필수 instruction descriptor

### Reusable

- 완료된 subagent summary
- 승인된 workspace edit plan
- 검증된 tool result
- 최신 session summary
- resolved handoff의 historical diagnosis

### Private

- 특정 subagent의 scratch reasoning
- review agent의 내부 평가 초안
- 아직 검증되지 않은 local tool output

### Synthesis Only

- 병렬 review/research agent의 발견 사항
- agent 간 disagreement note
- consensus report
- reviewer objection

### Never Propagate

- 전체 raw conversation log
- secret 후보, token, auth material
- stale handoff의 실행 지시
- 실패했지만 원인이 기록되지 않은 tool output
- 다른 agent의 미검증 결론

## Operator Gates

`Agent Operators Handbook`의 운영자 체크리스트를 Collab runtime gate로 바꾼다.

### Before Start

- route contract가 존재하는가
- handoff/continuation state가 최신인가
- budget과 spawn limit가 설정됐는가
- policy hook이 해당 작업 범주에 적용되는가
- sandbox/write root가 route와 일치하는가

### During Run

- subagent가 권한을 과도하게 요청하지 않는가
- context budget이 임계치를 넘지 않는가
- handoff package가 stale context를 포함하지 않는가
- trace가 spec 문구만 반복하지 않고 실제 의도에 맞게 진행되는가
- soft drift가 발생하면 coordination request로 전환되는가

### After Run

- 변경 파일과 reported output이 일치하는가
- evidence gate 기준을 만족하는가
- 테스트/검증 결과가 독립적으로 확인됐는가
- rejected approaches와 decisions가 다음 reload에서 다시 로드되도록 요청됐는가
- 새 장애 패턴이 hook 또는 policy proposal로 전환됐는가

## Evidence Gate

handoff를 소비한 agent는 완료 전에 다음 evidence를 남겨야 한다.

- 어떤 continuation state를 사용했는가
- 어떤 context ref를 재사용했고 어떤 ref를 제외했는가
- 어떤 rejected approach를 피했는가
- 어떤 파일을 변경했거나 변경하지 않았는가
- 어떤 검증을 실행했는가
- handoff revision이 필요한가

이 evidence는 `RunQualityObserverService`와 observer UI에서 확인 가능해야 한다. 다만 evidence gate는
handoff 문서나 continuation state를 현재 context 안에서 즉시 수정하지 않는다. 부족한 evidence가 발견되면
`HandoffReloadRequest`를 생성해 다음 context assembly/reload 시점에 어떤 자료를 다시 읽고 어떤 stale ref를
제외해야 하는지 명시한다. reload 결과가 검증된 뒤에만 handoff revision history에 반영한다.

### HandoffReloadRequest

```ts
export interface HandoffReloadRequest {
  readonly id: string;
  readonly handoffPackageId?: string;
  readonly continuationStateId?: string;
  readonly runId: string;
  readonly requestRefId?: string;
  readonly severity: 'info' | 'warning' | 'blocking';
  readonly reason:
    | 'missing_evidence'
    | 'stale_context_loaded'
    | 'filtered_context_unexplained'
    | 'verification_missing'
    | 'handoff_state_mismatch'
    | 'blocked_handoff_requires_review';
  readonly summary: string;
  readonly missingEvidence: readonly string[];
  readonly reloadPlan: {
    readonly requiredContextKinds: readonly string[];
    readonly includeRefs: readonly string[];
    readonly excludeRefs: readonly string[];
    readonly preferLatestHandoff: boolean;
    readonly requireOperatorReview: boolean;
  };
  readonly suggestedHandoffUpdate?: {
    readonly fields: readonly string[];
    readonly reason: string;
  };
  readonly status: 'open' | 'loaded' | 'resolved' | 'dismissed';
  readonly createdAt: string;
}
```

`suggestedHandoffUpdate`는 즉시 쓰기 지시가 아니라 reload 후 검증된 내용만 반영하기 위한 후보 메타데이터다.

### HandoffReloadPlan

`HandoffReloadRequest`는 observer가 발견한 문제 단위이고, `HandoffReloadPlan`은 다음 context assembly가 실제로
소비할 실행 계획이다. chat-gateway는 `.collab.artifact/session/reload-requests/*.json`에서 open request를
찾아 현재 request ref 또는 continuation state와 매칭하고, agent-runtime에는 병합된 reload plan만 넘긴다.

```ts
export interface HandoffReloadPlan {
  readonly requestIds: readonly string[];
  readonly includeRefIds: readonly string[];
  readonly excludeRefIds: readonly string[];
  readonly requiredContextKinds: readonly HandoffContextRefKind[];
  readonly requiresOperatorReview: boolean;
}
```

적용 규칙:

- `includeRefIds`는 기본 initial context가 아니더라도 다음 handoff package의 initial load 후보로 승격한다.
- `excludeRefIds`는 handoff package에서 `neverPropagate`로 이동하고, 다음 agent가 다시 신뢰하지 않도록 stale ref로 남긴다.
- `requiredContextKinds`가 현재 context load에서 충족되지 않으면 package status를 `needs_context`로 둔다.
- `requiresOperatorReview`가 있으면 package status를 `needs_approval`로 두고 실행 전 review gate를 통과해야 한다.
- reload request는 현재 handoff 문서를 즉시 수정하지 않고, 다음 assembly에서 로드된 뒤 검증 결과가 생겼을 때만 revision 후보가 된다.

## Persistence Plan

### 저장 위치

초기 구현은 workspace local artifact를 사용한다.

```text
.collab.artifact/
  session/
    handoffs/
      {handoff-id}.json
      {handoff-id}.md
    continuation/
      {request-ref-id}.json
      active-index.json
    reload-requests/
      {reload-request-id}.json
      active-index.json
```

장기적으로는 `features/agent-runtime/session-store`와 연결해 SQLite-backed recall로 확장한다.

### Markdown mirror

JSON이 runtime 계약이라면 markdown mirror는 사람이 읽는 운영 문서다.
`The Handoff Document`의 장점을 살려 다음 섹션을 포함한다.

```md
# Handoff: {title}

Status:
Diagnosis:
Files changed:
Decisions:
Rejected approaches:
Context mines:
Next actions:
Verification:
Revision history:
Reload requests:
```

## WebSocket / UI Projection

### Runtime trace event

```ts
type HandoffTraceEvent =
  | { type: 'continuation_loaded'; stateId: string; status: string; reusedRefs: number; staleRefs: number }
  | { type: 'handoff_package_created'; packageId: string; toAgentId: string; status: string }
  | { type: 'handoff_context_filtered'; packageId: string; removedRefs: number; reasons: string[] }
  | { type: 'handoff_revision_recorded'; stateId: string; version: number; reason: string }
  | { type: 'handoff_reload_requested'; requestId: string; severity: string; missingEvidence: string[] }
  | {
      type: 'handoff_reload_loaded';
      requestIds: string[];
      includeRefs: string[];
      excludeRefs: string[];
      requiredContextKinds: string[];
      requiresOperatorReview: boolean;
      resultingHandoffPackageId?: string;
    };
```

### Observer metrics

- `continuationStateLoadedCount`
- `handoffPackageCreatedCount`
- `staleContextRejectedCount`
- `reusedContextRefCount`
- `rejectedApproachAvoidedCount`
- `handoffRevisionCount`
- `evidenceGateMissingCount`
- `operatorInterventionCount`
- `pendingHandoffReloadRequestCount`
- `blockingHandoffReloadRequestCount`

### UI 반영

- `RuntimeTraceItem`은 handoff trace event를 별도 card로 표시한다.
- `WorkflowAgentPanel`은 agent handoff edge에 context package status를 표시한다.
- subagent page는 coordination request와 handoff review를 같은 approval queue에 섞지 않고 구분 표시한다.

## 구현 단계

### Phase 1. Domain Contract 정리

- `features/agent-runtime`에 `SessionContinuationState`, `HandoffContextPackage`, `HandoffRevision`, `HandoffContextRef` 타입 추가.
- 기존 `HandoffSpec`은 workflow declaration의 간단한 edge rule로 유지하고, runtime package와 분리한다.
- `ContextAssemblyPlan.handoff`를 새 package contract와 정렬한다.

### Phase 2. Continuation Signal 분리

- `features/conversation`에서 continuation phrase를 workflow intent evidence와 분리한다.
- `ContinuationSignal` 추출 함수를 추가한다.
- route contract compiler에 continuation signal 입력을 추가하되 route kind를 직접 바꾸지 않는다.
- 명시적 run/workflow/approval 상태 전환 요청만 `workflow_management_requested`로 유지한다.

### Phase 3. Runtime Package Builder

- `agent-runtime` use-case로 `BuildHandoffContextPackageUseCase`를 추가한다.
- 입력: route contract, selected agent, continuation state, context refs, runtime artifact policy.
- 출력: package, filtered refs, sufficiency result, budget summary.

### Phase 4. Chat Gateway Integration

- chat prompt workflow에서 continuation state lookup을 수행한다.
- manifest snapshot에 `continuationStateId`, `handoffPackageId`, `handoffRevision`을 기록한다.
- session persistence adapter가 JSON과 markdown mirror를 함께 저장한다.
- pending `HandoffReloadRequest`를 다음 context assembly input으로 변환하고, 로드 후 `loaded` 상태로 갱신한다.

### Phase 5. Coordination / Operator Gate

- `subagent-coordination-control-plane.md`의 `handoff_review` coordination kind와 연결한다.
- package status가 `needs_context`, `needs_approval`, `blocked`이면 바로 실행하지 않고 coordination request를 만든다.
- evidence gate 실패는 quality observer warning과 `HandoffReloadRequest`로 전환한다.
- blocking reload request는 `handoff_review` coordination으로 승격한다.
- handoff revision은 reload 결과가 검증된 이후에만 기록한다.
- `handoff_reload_loaded` trace는 reload request가 실제 handoff package에 반영됐다는 증거로 저장한다.

### Phase 6. Observer / Harness 검증

- MCP smoke에서 `inspect_runtime` projection에 handoff/continuation metric이 포함되는지 확인한다.
- 실제 chat prompt로 "아까 작업 계속해서 ..." 요청을 보내고 route가 본래 작업 intent를 유지하는지 검증한다.
- stale context가 포함된 fixture를 만들어 package builder가 제외하는지 테스트한다.
- evidence gate가 누락 evidence를 handoff 수정이 아니라 reload request로 전환하는지 테스트한다.

## 테스트 계획

### Unit

- continuation phrase만 있는 요청은 route를 강제로 workflow management로 바꾸지 않는다.
- workflow/run/approval 상태 대상이 있으면 workflow management로 분류한다.
- continuation signal은 context plan에 `session_continuation`을 추가한다.
- stale ref는 `neverPropagate` 또는 rejected list로 이동한다.

### Integration

- chat dry-run projection에 `routeContract`, `continuationSignal`, `handoffPlan`이 노출된다.
- dynamic workflow companion run이 handoff package id를 manifest에 기록한다.
- session persistence가 JSON과 markdown mirror를 생성한다.

### UI

- runtime trace에서 continuation loaded, handoff created, stale context rejected가 표시된다.
- runtime trace에서 handoff reload requested가 표시된다.
- runtime trace에서 handoff reload loaded가 표시되고, observer pending count가 감소한다.
- handoff review coordination이 approval과 분리되어 보인다.

## 리스크

- continuation signal을 너무 적극적으로 적용하면 오래된 작업 상태가 현재 요청을 오염시킬 수 있다.
- markdown mirror와 JSON contract가 어긋나면 사람이 보는 문서와 runtime 실행이 달라진다.
- handoff package가 너무 커지면 context window 관리 목적을 잃는다.
- review agent의 finding을 너무 일찍 공유하면 독립적인 검토가 무너진다.

대응:

- state match score와 freshness를 필수로 둔다.
- JSON을 source of truth로 두고 markdown은 projection으로 생성한다.
- budget gate를 package builder에 포함한다.
- parallel agent output은 synthesis-only로 기본 분류한다.

## 완료 기준

- "이어서 구현해줘"가 본래 작업 intent를 유지하면서 이전 continuation state를 로드한다.
- "승인 대기 run을 재개해줘"는 workflow management로 분류된다.
- handoff package가 trace와 manifest에 기록된다.
- session continuation state가 실행 종료 후 revision history와 함께 갱신된다.
- observer UI에서 reused/stale/blocked context를 확인할 수 있다.
- quality observer가 evidence gate 누락과 handoff reload 필요성을 기록한다.
- 다음 context assembly가 pending reload request를 로드하고 `include/exclude/required kind/operator review` 정책을 package에 반영한다.
- handoff revision은 reload 후 검증된 결과가 있을 때만 기록된다.
