# Agent

`features/agent-runtime`는 Collab의 Engineering Preset을 관리한다.  
AI 워크플로우 프레임워크 위에서 동작하는 **에이전트 정의**, **협업 플로우 선언**, **하네스 품질 지표 설정**을 담당한다.

> **`agent` vs `agent-workflow` 경계:**  
> `agent` — "어떤 에이전트가 어떻게 협업할 것인가"를 선언한다 (설정·구성·선언).  
> `agent-workflow` — "지금 어떤 에이전트가 무엇을 하고 있는가"를 추적한다 (실행 상태·조회 모델).

> **이 feature가 관리하지 않는 것:**  
> 모델 라이선스(API 키) — 상류에서 주입받아 사용한다.  
> 저장소 연결(Notion/GitHub) — 별도 관심사.  
> 지표 수집 — 기존 파이프라인(`services/reporting`, `services/provenance`)이 담당한다.

---

## 협력 구조

6개의 독립된 협력으로 기능을 분해한다.  
앞 3개는 프리셋 선언·설정 영역, 뒤 3개는 자동 품질 향상 루프를 구성한다.

```
┌──────────────────┐  ┌──────────────────────┐
│   Workflow 선언   │  │  에이전트 설정 동기화  │
│  (Declaration)   │  │ (Configuration Sync) │
└────────┬─────────┘  └──────────┬───────────┘
         └──────────┬────────────┘
                    ▼
         ┌──────────────────┐
         │   Workflow 조정  │◀─────────────────────┐
         │ (Coordination)   │                      │
         └────────┬─────────┘          (개선 적용 피드백)
                  │                               │
         ┌────────▼──────────────────────────────┐│
         │           품질 향상 루프               ││
         │                                       ││
         │  ┌────────────┐  ┌──────────────┐    ││
         │  │  실행 관찰  │─▶│  품질 진단   │    ││
         │  │(Observation│  │ (Diagnosis)  │    ││
         │  └────────────┘  └──────┬───────┘    ││
         │                         ▼             ││
         │                ┌──────────────┐       ││
         │                │  개선 순환   │───────┘│
         │                │  (Improvement│        │
         │                │   Cycle)    │─────────┘
         │                └──────────────┘
         └───────────────────────────────────────┘
```

| # | 협력 | 역할 | 핵심 도메인 개념 |
|---|---|---|---|
| 1 | Workflow 선언 | 에이전트 간 협업 플로우를 선언하고 실행 가능한 DSL 스크립트를 생성한다 | `WorkflowDeclaration`, `WorkflowSpec`, `WorkflowArtifacts` |
| 2 | 에이전트 설정 동기화 | 팀→개인 계층 상속을 관리하고 에이전트 정의의 생명주기를 담당한다 | `AgentDefinition`, `resolvedInstructions()` |
| 3 | Workflow 조정 | 선언된 플로우의 라우팅 조건과 실행 정책 제한을 조정한다 | `WorkflowSpec`, `ExecutionPolicy` |
| 4 | 실행 관찰 | 모든 워크플로우 실행에서 자동으로 품질 데이터를 수집하고 기존 파이프라인과 연결한다 | `WorkflowObservation`, `HarnessSignalGateway` |
| 5 | 품질 진단 | 수집된 관찰을 집계해 게이트별 신호를 계산하고 모듈 집중도 히트맵을 생성한다 | `QualitySignal`, `QualityHeatmap`, `HarnessQualityDashboard` |
| 6 | 개선 순환 | 품질 신호 기반 개선을 제안하고 정책에 따라 자동 적용하며 이력을 관리한다 | `ImprovementProposal`, `ImprovementPolicy`, `AppliedImprovement` |

---

## 도메인 언어 지침

| ❌ 기술 용어 | ✅ 도메인 용어 | 설명 |
|---|---|---|
| `agent config` | `AgentDefinition` | 에이전트 역할·지침·도구 정의 |
| `flow` / `edge` | `WorkflowDeclaration` | 에이전트 간 협업 플로우 선언 |
| `trigger rule` | `TriggerCondition` | 플로우 시작 조건 (프레임워크 호환) |
| `context window` | `ContextStrategy` | 다음 에이전트로 전달되는 기억 범위 |
| `handoff data` | `HandoffSpec` | 에이전트 전달 컨텍스트 사람이 읽는 명세 |
| `execution gate` | `ExecutionPolicy` | Collab 고유 SLA 제약 (대기·재협의 한도) |
| `coordination cap` | `CoordinationLimit` | 에이전트 간 재협의 최대 횟수 |
| `workflow script` | `WorkflowArtifacts.workflowScript` | AI 워크플로우 프레임워크가 파싱하는 DSL |
| `inherited agent` | `baseAgentId` | 개인 에이전트가 상속하는 팀 에이전트 참조 |
| `work category` | `WorkArea` | 에이전트가 담당하는 작업 범주 |
| `quality metric` | `HarnessMetricConfig` | 활성화된 하네스 품질 지표 설정 |
| `trace / span` | `WorkflowObservation` | SDK 실행 1회에서 수집된 품질 관찰 데이터 |
| `aggregated metric` | `QualitySignal` | 여러 관찰을 집계한 하네스 지표 신호 |
| `improvement suggestion` | `ImprovementProposal` | 품질 신호 기반 도메인 변경 제안 |
| `guardrail config` | `QualityGate` | 실행 중 실시간 품질 검증 규칙 |

### 도메인 함수 작성 원칙

```typescript
// ✅ 도메인 함수 — 비즈니스 지식 포함
const artifactsFor = (decl: WorkflowDeclaration): WorkflowArtifacts
// 설명: WorkflowSpec + ExecutionPolicy + HandoffSpec에서
//       프레임워크가 파싱할 수 있는 DSL 스크립트와 Markdown 문서를 계산한다.

const resolvedInstructions = (personal: AgentDefinition, base: AgentDefinition): AgentInstruction
// 설명: 팀 에이전트가 변경되면 개인 에이전트는 런타임에 baseAgent를 폴백으로 참조한다.
//       개인 에이전트 지침이 비어있으면 팀 에이전트 지침으로 대체한다.

// ❌ 일차 함수 — use case에서 직접 처리
const setAutoShare = (decl, value) => ({ ...decl, autoShare: value })
const setAgentName = (agent, name) => ({ ...agent, name })
```

| ❌ 기술 동작 | ✅ 비즈니스 이벤트 | 의미 |
|---|---|---|
| `createAgent` | `agentDefined` | 에이전트 정의가 생성됨 |
| `addSkill` | `skillAddedToAgent` | 스킬이 에이전트에 추가됨 |
| `createFlow` | `flowDeclared` | 협업 플로우가 선언됨 |
| `updateSpec` | `flowSpecAdjusted` | 플로우 라우팅 조건이 조정됨 |
| `updatePolicy` | `flowPolicyAdjusted` | 플로우 실행 정책이 조정됨 |
| `regenerateScript` | `flowArtifactsRefreshed` | 플로우 DSL 산출물이 갱신됨 |

---

## Structure

```
features/agent-runtime/
  index.ts                    # domain + application 공개 API
  engine.ts                   # engine adapter 공개 API (워크플로우 프레임워크 연동)
  README.md

  domain/
    agent-definition/
      agent-definition.ts           # AgentDefinition AR
    workflow-declaration/
      workflow-declaration.ts       # WorkflowDeclaration AR
      workflow-spec.ts              # WorkflowSpec VO (TriggerCondition, ContextStrategy)
      execution-policy.ts           # ExecutionPolicy VO (Collab 고유 SLA 제약)
      handoff-spec.ts               # HandoffSpec VO (사람이 읽는 전달 명세)
      workflow-artifacts.ts         # WorkflowArtifacts VO + artifactsFor()
    preset/
      work-area.ts                  # WorkArea VO
      harness-metric-config.ts      # HarnessMetricConfig VO (metrics.md 지표 활성화 설정)
    quality/
      workflow-observation.ts       # WorkflowObservation VO  — 협력 4: 실행 관찰
      quality-signal.ts             # QualitySignal VO        — 협력 5: 품질 진단
      quality-heatmap.ts            # QualityHeatmap VO + ModuleIntensity VO — 협력 5
      harness-quality-dashboard.ts  # HarnessQualityDashboard AR — 협력 5
      improvement-proposal.ts       # ImprovementProposal Entity — 협력 6
      improvement-policy.ts         # ImprovementPolicy VO    — 협력 6
      applied-improvement.ts        # AppliedImprovement VO   — 협력 6
      quality-gate.ts               # QualityGate VO (OutputGuardrail 설정)
      workflow-quality-profile.ts   # WorkflowQualityProfile AR
    index.ts

  application/
    ports/
      inbound/
        define-agent.ts
        declare-workflow.ts
        adjust-workflow-spec.ts       # 라우팅 조건 조정
        adjust-workflow-policy.ts     # 실행 정책 조정
        sync-agent-configuration.ts
        configure-harness-metrics.ts
        record-workflow-observation.ts   # 협력 4: SDK span → WorkflowObservation 기록
        compute-quality-heatmap.ts       # 협력 5: 신호 집계 → QualityHeatmap 갱신
        propose-improvement.ts           # 협력 6: QualitySignal → ImprovementProposal
        auto-apply-improvement.ts        # 협력 6: ImprovementPolicy 판단 → 자동 적용
        apply-improvement.ts             # 협력 6: 수동 수락 → 도메인 변경
        rollback-improvement.ts          # 협력 6: 잘못된 자동 적용 롤백
      outbound/
        repositories.ts
    use-cases/
      define-agent-use-case.ts
      declare-workflow-use-case.ts
      adjust-workflow-spec-use-case.ts
      adjust-workflow-policy-use-case.ts
      sync-agent-configuration-use-case.ts
      refresh-workflow-artifacts-use-case.ts
      configure-harness-metrics-use-case.ts
      record-workflow-observation-use-case.ts  # 협력 4
      compute-quality-heatmap-use-case.ts      # 협력 5
      propose-improvement-use-case.ts          # 협력 6
      auto-apply-improvement-use-case.ts       # 협력 6
      apply-improvement-use-case.ts            # 협력 6
      rollback-improvement-use-case.ts         # 협력 6
    index.ts

  adapters/
    inbound/
      react/
        agent-preset-ui-action.ts   # React 이벤트 타입
    outbound/
      framework/
        openai-agents/
          agent-factory.ts          # AgentDefinition → base / work-scoped / compiled Agent
          handoff-builder.ts        # WorkflowDeclaration → handoff() 연결
          context-filter.ts         # ContextStrategy → 컨텍스트 필터링
          mcp-server-registry.ts    # AgentMcp → MCPServerStdio | MCPServerStreamableHttp
          execution-policy-guard.ts # ExecutionPolicy 실행 SLA 강제
          workflow-runner.ts        # streaming 실행 + WorkflowStreamEvent emit
          quality-observer.ts       # TracingProcessor → WorkflowObservation 수집
          quality-gate-adapter.ts   # QualityGate → OutputGuardrail / InputGuardrail 변환
          improvement-applier.ts    # ImprovementProposal → WorkflowDeclaration / AgentDefinition 적용
          compile-workflow.ts       # 전체 조합 진입점
          types.ts                  # AgentRuntimeContext, WorkflowStreamEvent 등
        langgraph/                  # (미래) WorkflowSpec → LangGraph StateGraph
        strands/
          agent-factory.ts          # AgentDefinition → Strands Agent (new Agent 래핑)
          mcp-client-registry.ts    # AgentMcp → McpClient (StdioClientTransport / StreamableHTTPClientTransport)
          workflow-builder.ts       # WorkflowDeclaration[] → Graph (DAG) | Swarm (동적 라우팅) 분기
          workflow-runner.ts        # agent/graph/swarm.stream() → WorkflowStreamEvent emit
          quality-observer.ts       # AgentStreamEvent wrapper → WorkflowObservation 누적
          model-registry.ts         # StrandsModelConfig → BedrockModel | OpenAIModel 선택
          compile-workflow.ts       # 전체 조합 진입점 (createStrandsWorkflowEngine 구현)
          types.ts                  # StrandsModelConfig, CompiledOrchestration 등

  test/
```

---

## Domain Elements

### agent-definition.ts — AgentDefinition (AR)

팀 또는 개인 에이전트의 정의. 역할·지침·스킬·MCP·초기화 스크립트를 포함한다.  
`personal` tier 에이전트는 `baseAgentId`로 팀 에이전트를 런타임 폴백으로 참조한다.  
팀 에이전트가 변경되면 `resolvedInstructions()`를 통해 개인 에이전트에 즉시 반영된다.

```typescript
type AgentTier = 'team' | 'personal';

type AgentInstruction = string;  // VO: 불변 지침 텍스트
type AgentSkill = string;        // VO: 스킬 식별자 (예: 'code-review')
type AgentMcp = string;          // VO: MCP 이름 (예: 'GitHub')
type InitScript = string;        // VO: 초기화 스크립트 텍스트

type AgentDefinition = {
  id: string;
  tier: AgentTier;
  name: string;
  role: string;
  scope: string[];               // WorkArea ID 목록 (ID만 참조)
  instructions: AgentInstruction;
  skills: AgentSkill[];
  mcps: AgentMcp[];
  initScript: InitScript;
  baseAgentId?: string;          // personal tier 전용: 상속 대상 팀 에이전트 ID
};
```

**export 함수:**

| 함수 | 유형 | 설명 |
|---|---|---|
| `agentDefined(id, tier, name, role)` | 팩토리 | 에이전트 정의를 생성한다 |
| `agentScopeExtended(agent, scopeId)` | 변환 | 작업 범주를 추가한다 |
| `agentScopeNarrowed(agent, scopeId)` | 변환 | 작업 범주를 제거한다 |
| `instructionOverridden(agent, instruction)` | 변환 | 지침을 교체한다 |
| `skillAddedToAgent(agent, skill)` | 변환 | 스킬을 추가한다 |
| `skillRemovedFromAgent(agent, skillId)` | 변환 | 스킬을 제거한다 |
| `mcpConnected(agent, mcp)` | 변환 | MCP를 연결한다 |
| `mcpDisconnected(agent, mcpId)` | 변환 | MCP를 제거한다 |
| `initScriptUpdated(agent, script)` | 변환 | 초기화 스크립트를 교체한다 |
| `resolvedInstructions(personal, base)` | 도메인 계산 | 팀 에이전트를 런타임 폴백으로 적용한 유효 지침을 반환한다 |
| `isPersonalOverride(agent)` | 가드 | 팀 에이전트를 상속하는 개인 에이전트인가? |
| `coversScope(agent, scopeId)` | 가드 | 에이전트가 해당 작업 범주를 담당하는가? |

---

### workflow-declaration.ts — WorkflowDeclaration (AR)

두 에이전트 사이의 협업 플로우 선언.  
`spec`은 프레임워크가 해석하는 라우팅 정보이고, `policy`는 Collab 고유 실행 SLA다.

```typescript
type WorkflowDeclaration = {
  id: string;
  fromAgentId: string;          // 송신 에이전트 ID
  toAgentId: string;            // 수신 에이전트 ID
  spec: WorkflowSpec;           // VO: 라우팅 조건 (프레임워크 호환)
  policy: ExecutionPolicy;      // VO: 실행 SLA (Collab 고유)
  handoff: HandoffSpec;         // VO: 사람이 읽는 전달 명세
  artifacts: WorkflowArtifacts; // VO: 생성된 DSL 스크립트 + Markdown 문서
};
```

**export 함수:**

| 함수 | 유형 | 설명 |
|---|---|---|
| `flowDeclared(id, fromId, toId, spec, policy, handoff)` | 팩토리 | 협업 플로우를 선언하고 기본 artifacts를 생성한다 |
| `flowSpecAdjusted(decl, spec)` | 변환 | 라우팅 조건을 조정한다 |
| `flowPolicyAdjusted(decl, policy)` | 변환 | 실행 정책을 조정한다 |
| `flowArtifactsRefreshed(decl)` | 변환 | 현재 spec + policy에서 DSL 스크립트를 재생성한다 |
| `workflowScriptEdited(decl, script)` | 변환 | DSL 스크립트를 직접 수정한다 |
| `markdownDocEdited(decl, doc)` | 변환 | Markdown 문서를 직접 수정한다 |
| `artifactsFor(decl)` | 도메인 계산 | spec + policy + handoff에서 WorkflowArtifacts를 계산한다 |
| `requiresApproval(decl)` | 가드 | 플로우 시작에 승인이 필요한가? |
| `isFullContextPass(decl)` | 가드 | 전체 미션 컨텍스트를 전달하는가? |

---

### workflow-spec.ts — WorkflowSpec (VO)

에이전트 간 라우팅 조건. AI 워크플로우 프레임워크(OpenAI Agents SDK, LangGraph 등)가 해석하는 구조다.

```typescript
// 플로우 시작 조건 — LangGraph conditional edge / OpenAI explicit delegation과 대응
type TriggerCondition =
  | 'approved_event_only'  // 승인된 이벤트만 (기본값)
  | 'approval_required'    // 사용자 승인 후
  | 'upstream_complete'    // 상위 에이전트 완료 후
  | 'blocking_issue'       // 블로킹 이슈 발생 시
  | 'always';              // 항상 허용

// 컨텍스트 전달 범위 — LangGraph state reducer / Anthropic context threading과 대응
type ContextStrategy =
  | 'recent_outputs'       // 최근 산출물 + 핵심 결정만 (기본값)
  | 'token_8k'
  | 'token_16k'
  | 'token_32k'
  | 'full_mission';        // 전체 미션 컨텍스트

type WorkflowSpec = {
  readonly trigger: TriggerCondition;
  readonly context: ContextStrategy;
  readonly autoRoute: boolean; // true: 조건 충족 시 자동 전달, false: 수동 확인 필요
                               // CrewAI allow_delegation / 명시적 위임과 대응
};

const defaultWorkflowSpec: WorkflowSpec = {
  trigger: 'approved_event_only',
  context: 'recent_outputs',
  autoRoute: true,
};
```

**프레임워크 대응표:**

| WorkflowSpec 필드 | OpenAI Agents SDK | LangGraph | CrewAI |
|---|---|---|---|
| `trigger: 'approval_required'` | `input_filter` (승인 gate) | conditional edge + human-in-the-loop | `human_input=True` |
| `trigger: 'upstream_complete'` | 이전 agent 완료 후 handoff | END → 다음 node | task dependency chain |
| `context: 'recent_outputs'` | `input_filter` (필터링) | state reducer (partial) | task context injection |
| `context: 'full_mission'` | full thread passthrough | full state passthrough | full crew context |
| `autoRoute: true` | 모델이 handoff 도구 호출 | 자동 conditional routing | `allow_delegation=True` |
| `autoRoute: false` | 명시적 handoff 도구 호출 | 수동 routing function | 명시적 task 위임 |

---

### execution-policy.ts — ExecutionPolicy (VO)

Collab 고유의 실행 SLA 제약. 프레임워크 표준에는 없는 비즈니스 제약이다.  
`WorkflowSpec`(라우팅)에서 분리하여 정책 계층을 명확히 한다.

```typescript
type SessionWait  = '30m' | '1h' | '4h' | '24h' | 'unlimited';
type CoordinationLimit = 1 | 2 | 3 | 5 | 'unlimited';

type ExecutionPolicy = {
  readonly maxSessionWait: SessionWait;       // 사람 응답 없이 대기할 최대 시간
  readonly maxCoordination: CoordinationLimit; // 에이전트 간 재협의 최대 횟수
};

const defaultExecutionPolicy: ExecutionPolicy = {
  maxSessionWait: '4h',
  maxCoordination: 3,
};
```

---

### handoff-spec.ts — HandoffSpec (VO)

에이전트 간 전달 컨텍스트의 사람이 읽는 명세.  
`WorkflowSpec`이 프레임워크용이라면, `HandoffSpec`은 팀 문서·리뷰용이다.

```typescript
type HandoffSpec = {
  readonly trigger: string;      // "PRD 섹션 승인 시"
  readonly content: string;      // "요구사항 + API 계약 + 보류 결정"
  readonly reviewGate: string;   // "코드 생성 전 확인"
  readonly conflictRule: string; // "스펙 우선"
};
```

---

### workflow-artifacts.ts — WorkflowArtifacts (VO) + `artifactsFor()`

AI 워크플로우 프레임워크가 파싱할 수 있는 DSL 스크립트와 팀 문서용 Markdown의 쌍.  
`artifactsFor()`는 이 feature의 핵심 도메인 계산이다.

```typescript
type WorkflowArtifacts = {
  readonly workflowScript: string; // 파싱 가능한 workflow DSL
  readonly markdownDoc: string;    // 팀 문서·PR 리포트용 Markdown
};

// WorkflowSpec + ExecutionPolicy + HandoffSpec → WorkflowArtifacts
const artifactsFor = (decl: WorkflowDeclaration): WorkflowArtifacts
```

**workflowScript DSL 구조:**

`workflowScript`는 다음 규칙으로 파싱된다.
- `from` / `to` — 에이전트 ID
- `trigger` — `TriggerCondition` 값 (라우팅 프레임워크가 해석)
- `context` — `ContextStrategy` 값 (컨텍스트 패싱 전략)
- `auto_route` — `true` / `false`
- `execution_policy` 블록 — Collab 고유 SLA (프레임워크는 이 블록을 무시해도 됨)

```
workflow "spec-code" {
  from "spec-agent"
  to   "code-agent"

  trigger  approval_required
  context  recent_outputs
  auto_route false

  execution_policy {
    max_session_wait "4h"
    max_coordination 3
  }
}
```

**engine.ts adapter의 역할:**  
`workflowScript`를 각 프레임워크 설정으로 변환하는 어댑터가 `engine.ts`를 통해 공개된다.

```typescript
// engine.ts — 프레임워크 어댑터 공개
import { toOpenAIHandoff }   from './adapters/outbound/framework/to-openai-handoff';
import { toLangGraphEdge }   from './adapters/outbound/framework/to-langgraph-edge';

export { toOpenAIHandoff, toLangGraphEdge };
```

```typescript
// to-openai-handoff.ts
// WorkflowDeclaration → OpenAI Agents SDK handoff 설정
export const toOpenAIHandoff = (decl: WorkflowDeclaration): OpenAIHandoffConfig => ({
  agent: decl.toAgentId,
  // trigger → input_filter 또는 human-in-the-loop 여부
  // context → input_type 스키마
});

// to-langgraph-edge.ts
// WorkflowDeclaration → LangGraph conditional edge 설정
export const toLangGraphEdge = (decl: WorkflowDeclaration): LangGraphEdgeConfig => ({
  source: decl.fromAgentId,
  target: decl.toAgentId,
  // trigger → condition function
  // context → state reducer strategy
});
```

---

### harness-metric-config.ts — HarnessMetricConfig (VO)

`resources/harness/metrics.md`에 정의된 품질 지표의 활성화 설정.  
이 feature는 **어떤 지표를 모니터링할지**만 설정한다. 지표 수집은 기존 파이프라인이 담당한다.

```typescript
// resources/harness/metrics.md의 지표 ID를 참조한다
type HarnessMetricId =
  // DOCS 게이트
  | 'docs.compile_errors'
  | 'docs.compile_warnings'
  | 'docs.fallback_ids'
  | 'docs.anchor_content_hash_changed'
  | 'docs.missing_source_anchors'
  | 'docs.compile_time_ms'
  // MISSION 게이트
  | 'mission.hierarchy_diagnostics'
  | 'mission.sequence_cycle'
  | 'mission.inferred_edge_ratio'
  | 'mission.lineage_depth'
  | 'mission.pre_deploy_goal_edits'
  | 'mission.clean_deploy_ratio'
  // GOAL 게이트
  | 'goal.completion_ratio'
  | 'goal.rejected_ratio'
  | 'goal.waiting_feedback_count'
  | 'goal.feedback_resolution_time_ms'
  | 'goal.workspace_materialization_failure'
  | 'goal.avg_steps_per_goal'
  | 'goal.no_adjustment_completion_ratio'
  // WORKFLOW 게이트
  | 'workflow.needs_review_ratio'
  | 'workflow.proposal_validation_failures'
  | 'workflow.avg_prompt_runs_per_step'
  | 'workflow.avg_evidence_per_step'
  | 'workflow.no_adjustment_step_ratio'
  | 'workflow.interaction_kind_distribution'
  | 'workflow.feedback_resolution_rate'
  | 'workflow.evidence_missing_refs_ratio'
  | 'workflow.alias_normalization_failures';

type MetricGate = 'Correctness' | 'Harness Behavior' | 'Safety' | 'Efficiency';

type HarnessMetricConfig = {
  readonly id: HarnessMetricId;
  readonly gate: MetricGate;     // metrics.md의 게이트 분류
  readonly mod: 'DOCS' | 'MISSION' | 'GOAL' | 'WORKFLOW';
  readonly label: string;
  readonly defaultWarnThreshold: string;
  enabled: boolean;
  warnThresholdOverride?: string; // 기본 threshold 재정의 (선택)
};
```

---

### work-area.ts — WorkArea (VO)

에이전트 scope와 개인 담당 범위의 참조 단위.  
`AgentDefinition.scope[]`와 개인 담당 범위는 WorkArea ID만 참조한다.

```typescript
type WorkArea = {
  readonly id: string;
  readonly label: string;
  readonly desc: string;
  readonly isDefault: boolean;
  readonly isCustom?: boolean;
};
```

---

### workflow-observation.ts — WorkflowObservation (VO)

SDK 실행 1회에서 `TracingProcessor`가 수집한 품질 관찰 데이터.  
`HarnessMetricId`별 집계의 입력 단위다.

```typescript
// SDK Span 타입 → WorkflowObservation 매핑
// GenerationSpanData  → tokenCount, durationMs
// FunctionSpanData    → toolCalls, failedToolCalls
// HandoffSpanData     → handoffs
// GuardrailSpanData   → guardrailRejections (needs_review와 동등)
// AgentSpanData       → agentTurns (retry/loop 신호)

type WorkflowObservation = {
  readonly runId: string;
  readonly declarationId: string;  // 어떤 WorkflowDeclaration 실행인지
  readonly capturedAt: Date;
  readonly spans: {
    readonly agentTurns: number;           // AgentSpanData 수 (retry 신호)
    readonly toolCalls: number;            // FunctionSpanData 수
    readonly failedToolCalls: number;      // FunctionSpanData 오류 수
    readonly handoffs: number;             // HandoffSpanData 수
    readonly guardrailRejections: number;  // GuardrailSpanData 거부 수 (≈ needs_review)
    readonly totalTokens: number;          // GenerationSpanData 합산
    readonly durationMs: number;
  };
  readonly outcome: 'completed' | 'policy_exceeded' | 'approval_required' | 'error';
};
```

---

### quality-signal.ts — QualitySignal (VO)

여러 `WorkflowObservation`을 `HarnessMetricId` 기준으로 집계한 신호.  
`HarnessMetricConfig`의 threshold와 비교하여 `pass / warn / fail` 상태를 결정한다.

```typescript
type SignalStatus = 'pass' | 'warn' | 'fail';
type SignalTrend  = 'improving' | 'stable' | 'degrading';

type QualitySignal = {
  readonly metricId: HarnessMetricId;
  readonly gate: MetricGate;
  readonly currentValue: number;
  readonly threshold: string;         // HarnessMetricConfig.defaultWarnThreshold
  readonly status: SignalStatus;
  readonly trend: SignalTrend;        // 최근 N회 추세
  readonly observationCount: number;  // 집계에 사용된 관찰 수
};
```

**SDK Span → HarnessMetricId 매핑:**

| SDK Span 데이터 | 집계 방식 | HarnessMetricId |
|---|---|---|
| `GuardrailSpanData` 거부 수 / 전체 실행 | 비율 | `workflow.needs_review_ratio` |
| `FunctionSpanData` 오류 수 / 전체 tool 호출 | 비율 | `workflow.proposal_validation_failures` |
| `AgentSpanData` 수 / step 수 | 평균 | `workflow.avg_prompt_runs_per_step` |
| `HandoffSpanData` 성공 / `FunctionSpanData` resolved | 비율 | `workflow.feedback_resolution_rate` |
| 총 `FunctionSpanData` / step 수 | 평균 | `workflow.avg_evidence_per_step` |
| `GenerationSpanData` durationMs 합산 | 합산 | `docs.compile_time_ms` (유사) |

---

### improvement-proposal.ts — ImprovementProposal (Entity)

`QualitySignal` 기반으로 생성된 도메인 변경 제안.  
`WorkflowQualityProfile` 내부의 Entity로 존재한다.

```typescript
// 어떤 도메인 요소를 어떻게 바꿀 것인가
type ImprovementTarget =
  | {
      kind: 'workflow_spec';
      declarationId: string;
      field: 'trigger' | 'context' | 'autoRoute';
      current: string;
      suggested: string;
      rationale: string;  // 예: "needs_review_ratio 18% → trigger를 approval_required로"
    }
  | {
      kind: 'execution_policy';
      declarationId: string;
      field: 'maxCoordination' | 'maxSessionWait';
      current: string;
      suggested: string;
      rationale: string;  // 예: "waiting_feedback 평균 6회 → maxCoordination 5로 완화"
    }
  | {
      kind: 'agent_instruction';
      agentId: string;
      appendix: string;   // 기존 instructions에 추가할 지침
      rationale: string;  // 예: "GuardrailSpanData 거부 패턴: JSON 형식 누락"
    }
  | {
      kind: 'quality_gate';
      agentId: string;
      gate: QualityGate;
      rationale: string;  // 예: "출력 파싱 실패율 18% → OutputGuardrail 추가"
    };

type ImprovementProposal = {
  id: string;
  signalIds: HarnessMetricId[];   // 근거가 된 QualitySignal
  target: ImprovementTarget;
  confidence: number;             // 0–100
  status: 'pending' | 'accepted' | 'rejected';
};

// 비즈니스 이벤트
const improvementProposed = (
  id: string,
  signals: QualitySignal[],
  target: ImprovementTarget,
  confidence: number,
): ImprovementProposal

const improvementAccepted = (proposal: ImprovementProposal): ImprovementProposal
// 가드: status === 'pending'이어야 함

const improvementRejected = (proposal: ImprovementProposal): ImprovementProposal
// 가드: status === 'pending'이어야 함
```

---

### quality-gate.ts — QualityGate (VO)

실행 중 실시간 품질 검증 규칙. `QualitySignal` 기반으로 생성되며, SDK `OutputGuardrail` / `InputGuardrail`로 변환된다.

```typescript
type QualityGateKind =
  | 'output_format'   // 출력 JSON/Markdown 형식 검증 → needs_review_ratio 대응
  | 'scope_boundary'  // agent가 담당 scope 밖 파일 수정 시 차단 → sandbox_violation 대응
  | 'token_budget'    // 토큰 예산 초과 시 경고 → cost_per_task 대응
  | 'coordination_threshold'; // 재협의 횟수 경고 → maxCoordination 보완

type QualityGate = {
  readonly id: string;
  readonly kind: QualityGateKind;
  readonly agentId: string;
  readonly triggeredBy: HarnessMetricId; // 어떤 지표 신호에서 생성되었는가
  readonly config: Record<string, unknown>;
};
```

---

### workflow-quality-profile.ts — WorkflowQualityProfile (AR)

특정 `WorkflowDeclaration`의 품질 관찰 이력과 개선 제안을 관리한다.  
`assessQuality()`와 `proposeImprovements()`가 이 AR의 핵심 도메인 계산이다.

```typescript
type WorkflowQualityProfile = {
  id: string;
  declarationId: string;
  observations: WorkflowObservation[];  // 최근 N회 실행 관찰 (슬라이딩 윈도우)
  signals: QualitySignal[];             // 집계된 하네스 지표 신호
  gates: QualityGate[];                 // 현재 활성화된 품질 게이트
  proposals: ImprovementProposal[];     // 대기 중 개선 제안
};
```

**export 함수:**

| 함수 | 유형 | 설명 |
|---|---|---|
| `observationRecorded(profile, obs)` | 변환 | 새 관찰을 추가하고 슬라이딩 윈도우를 유지한다 |
| `assessQuality(profile, metrics)` | 도메인 계산 | observations + HarnessMetricConfig → QualitySignal[] 집계 |
| `proposeImprovements(profile, decl)` | 도메인 계산 | QualitySignal[] → ImprovementProposal[] 생성 |
| `improvementProposed(profile, proposal)` | 변환 | 개선 제안을 추가한다 |
| `improvementApplied(profile, id)` | 변환 | 제안을 accepted 상태로 전환한다 |
| `gateAdded(profile, gate)` | 변환 | 품질 게이트를 추가한다 |
| `hasBlockingSignals(profile)` | 가드 | fail 상태 신호가 있는가? |
| `isImprovable(profile)` | 가드 | pending 제안이 있는가? |

---

### quality-heatmap.ts — QualityHeatmap (VO) + ModuleIntensity (VO)

DOCS / MISSION / GOAL / WORKFLOW 4개 모듈 전체에 걸친 품질 집중도 뷰.  
`HarnessQualityDashboard`가 이 값을 보유하며, 사용자에게 "어디에 집중해야 하는가"를 알려준다.

```typescript
// 단일 모듈의 게이트별 warn/fail 카운트 + 집중도 점수
type ModuleIntensity = {
  readonly module: 'DOCS' | 'MISSION' | 'GOAL' | 'WORKFLOW';
  readonly correctness:    { warn: number; fail: number };
  readonly harnessBehavior:{ warn: number; fail: number };
  readonly safety:         { warn: number; fail: number };
  readonly efficiency:     { warn: number; fail: number };
  readonly totalSignals: number;
  readonly trend: 'improving' | 'stable' | 'degrading';
  // fail×3 + warn×1 + (trend=degrading)×2
  // 점수가 높을수록 지금 가장 주의가 필요한 모듈
  readonly focusScore: number;
};

type QualityHeatmap = {
  readonly computedAt: Date;
  readonly modules: ModuleIntensity[];
  readonly hottestModule: 'DOCS' | 'MISSION' | 'GOAL' | 'WORKFLOW';
  readonly criticalSignals: QualitySignal[]; // fail 상태 신호 전체
};

// 도메인 계산
const computeHeatmap = (
  profiles: WorkflowQualityProfile[],
  dashboardSignals: QualitySignal[], // HarnessSignalGateway에서 받은 기존 파이프라인 신호
): QualityHeatmap
```

**focusScore 해석:**

| focusScore | 상태 | 사용자에게 표시 |
|---|---|---|
| 0 | 정상 | 표시 없음 |
| 1–3 | 주의 | "DOCS 주의 중" (노랑) |
| 4–6 | 집중 | "WORKFLOW 집중" (주황) |
| 7+ | 긴급 | "GOAL 긴급 검토 필요" (빨강) |

---

### harness-quality-dashboard.ts — HarnessQualityDashboard (AR)

모듈 전체의 품질 상태를 한 곳에서 관리하는 글로벌 AR.  
`QualityHeatmap` 보유, 자동 적용 이력 추적, 긴급 신호 알림의 진입점이다.

```typescript
type HarnessQualityDashboard = {
  id: string;
  heatmap: QualityHeatmap;
  recentImprovements: AppliedImprovement[]; // 최근 자동·수동 적용 이력
  pendingProposals: ImprovementProposal[];   // 사용자 승인 대기 제안
  urgentSignals: QualitySignal[];            // Safety fail 또는 Correctness fail
  lastAssessedAt: Date;
};
```

**export 함수:**

| 함수 | 유형 | 설명 |
|---|---|---|
| `heatmapRefreshed(dashboard, heatmap)` | 변환 | 새 heatmap을 반영한다 |
| `improvementRecorded(dashboard, applied)` | 변환 | 적용 이력을 추가한다 |
| `urgentSignalRaised(dashboard, signal)` | 변환 | 긴급 신호를 등록한다 |
| `urgentSignalResolved(dashboard, metricId)` | 변환 | 긴급 신호를 해제한다 |
| `hasUrgentSignals(dashboard)` | 가드 | Safety fail 또는 Correctness fail 신호가 있는가? |
| `focusedModule(dashboard)` | 도메인 계산 | 가장 focusScore가 높은 모듈을 반환한다 |

---

### improvement-policy.ts — ImprovementPolicy (VO)

자동 적용과 사용자 제안의 경계를 정의하는 비즈니스 정책.  
Safety 게이트 신호는 정책 값과 무관하게 자동 적용 불가(`safetyGateAutoApply: false` 고정).

```typescript
type ImprovementPolicy = {
  readonly autoApplyThreshold: number;       // 이 확신도 이상 → 자동 적용 (기본 85)
  readonly proposeThreshold: number;         // 이 확신도 이상 → 사용자 제안 (기본 70)
  readonly coolingPeriodHours: number;       // 같은 필드 재변경 금지 시간 (기본 24)
  readonly maxAutoApplyPerDay: number;       // 일별 자동 적용 한도 (기본 3)
  readonly requiredObservationCount: number; // 제안 생성 최소 관찰 수 (기본 5)
  readonly safetyGateAutoApply: false;       // Safety 게이트는 항상 false (불변)
};

const defaultImprovementPolicy: ImprovementPolicy = {
  autoApplyThreshold: 85,
  proposeThreshold: 70,
  coolingPeriodHours: 24,
  maxAutoApplyPerDay: 3,
  requiredObservationCount: 5,
  safetyGateAutoApply: false,
};

// 비즈니스 가드
const autoApplyEligible = (
  proposal: ImprovementProposal,
  policy: ImprovementPolicy,
  appliedTodayCount: number,
  lastAppliedAt: Date | null,
): boolean
// → confidence ≥ threshold
// → safety gate 아님
// → 일별 한도 초과 안 함
// → cooling period 지남
```

---

### applied-improvement.ts — AppliedImprovement (VO)

자동 또는 수동으로 적용된 개선의 이력 레코드.  
이 이력이 있어야 사용자가 "무엇이 왜 바뀌었는가"를 이해하고 rollback을 판단할 수 있다.

```typescript
type AppliedImprovement = {
  readonly id: string;
  readonly proposalId: string;
  readonly appliedAt: Date;
  readonly autoApplied: boolean;
  readonly target: ImprovementTarget;       // 무엇을 바꿨는가
  readonly signalIds: HarnessMetricId[];    // 어떤 지표 때문인가
  readonly changeDescription: string;
  // 예: "spec-code 플로우: needs_review 18% → OutputGuardrail(output_format) 추가"
  readonly rollbackSnapshot: {              // 이전 상태 스냅샷 (롤백용)
    declarationSnapshot?: WorkflowDeclaration;
    agentSnapshot?: AgentDefinition;
  };
};
```

---

## Application — Ports + Use Cases

### Inbound Ports

```typescript
// 에이전트를 정의한다 — 에이전트 설정 동기화 협력
export interface DefineAgent {
  conduct(input: {
    id: string;
    tier: AgentTier;
    name: string;
    role: string;
    baseAgentId?: string;
  }): AgentDefinitionOutcome;
}

// 에이전트 간 협업 플로우를 선언한다 — Workflow 선언 협력
export interface DeclareWorkflow {
  conduct(input: {
    id: string;
    fromAgentId: string;
    toAgentId: string;
    spec?: Partial<WorkflowSpec>;
    policy?: Partial<ExecutionPolicy>;
    handoff: HandoffSpec;
  }): WorkflowDeclarationOutcome;
}

// 라우팅 조건을 조정한다 — Workflow 조정 협력
export interface AdjustWorkflowSpec {
  conduct(input: {
    declarationId: string;
    spec: Partial<WorkflowSpec>;
  }): WorkflowDeclarationOutcome;
}

// 실행 정책을 조정한다 — Workflow 조정 협력
export interface AdjustWorkflowPolicy {
  conduct(input: {
    declarationId: string;
    policy: Partial<ExecutionPolicy>;
  }): WorkflowDeclarationOutcome;
}

// 팀 에이전트 변경을 개인 에이전트로 전파한다 — 에이전트 설정 동기화 협력
export interface SyncAgentConfiguration {
  conduct(input: {
    baseAgentId: string;
  }): SyncOutcome;
}

// 하네스 품질 지표 활성화를 설정한다
export interface ConfigureHarnessMetrics {
  conduct(input: {
    updates: { id: HarnessMetricId; enabled: boolean; warnThresholdOverride?: string }[];
  }): HarnessMetricConfigOutcome;
}

// ── 협력 4: 실행 관찰 ──────────────────────────────────────────────

// SDK 실행 관찰 데이터를 기록하고 진단을 트리거한다
// quality-observer.ts TracingProcessor가 실행 완료 후 자동 호출
export interface RecordWorkflowObservation {
  conduct(input: {
    declarationId: string;
    observation: WorkflowObservation;
  }): void;
  // → WorkflowQualityProfile에 관찰 추가
  // → 최소 관찰 수 충족 시 ComputeQualityHeatmap 자동 트리거
}

// ── 협력 5: 품질 진단 ──────────────────────────────────────────────

// 관찰 집계 → 신호 계산 → 히트맵 갱신
// RecordWorkflowObservation 완료 후 자동 트리거 (+ 스케줄 실행 가능)
export interface ComputeQualityHeatmap {
  conduct(input: {
    declarationIds?: string[]; // 특정 선언만 재계산 (없으면 전체)
  }): QualityHeatmap;
  // → 각 WorkflowQualityProfile에서 assessQuality() 실행
  // → HarnessSignalGateway에서 기존 파이프라인 신호 병합
  // → computeHeatmap() → HarnessQualityDashboard 갱신
  // → Safety/Correctness fail 발생 시 urgentSignalRaised() 호출
}

// ── 협력 6: 개선 순환 ──────────────────────────────────────────────

// 품질 신호 → 개선 제안 생성 (자동)
// ComputeQualityHeatmap 이후 자동 트리거
export interface ProposeImprovement {
  conduct(input: {
    declarationId: string;
  }): ImprovementProposalOutcome;
  // → proposeImprovements(profile, decl) → 4개 게이트별 규칙 적용
  // → confidence ≥ proposeThreshold인 제안만 생성
}

// ImprovementPolicy 평가 → 고확신도 제안 자동 적용 (자동)
// ProposeImprovement 이후 자동 트리거
export interface AutoApplyImprovement {
  conduct(input: {
    declarationId: string;
  }): AutoApplyOutcome;
  // → autoApplyEligible() 검사 (cooling, 일별 한도, safety gate)
  // → 조건 충족 시 ApplyImprovement 내부 실행
  // → AppliedImprovement 이력 기록
}

// 사용자 수동 수락 → 도메인 모델 적용
export interface ApplyImprovement {
  conduct(input: {
    proposalId: string;
  }): ApplyImprovementOutcome;
  // target.kind에 따라:
  // 'workflow_spec'     → flowSpecAdjusted() → WorkflowDeclarationRepository.save()
  // 'execution_policy'  → flowPolicyAdjusted() → WorkflowDeclarationRepository.save()
  // 'agent_instruction' → instructionOverridden() → AgentDefinitionRepository.save()
  // 'quality_gate'      → gateAdded() → WorkflowQualityProfileRepository.save()
  // → flowArtifactsRefreshed() (spec/policy 변경 시)
  // → AppliedImprovement rollbackSnapshot 저장
}

// 잘못된 자동 적용 롤백 (사용자 요청)
export interface RollbackImprovement {
  conduct(input: {
    appliedImprovementId: string;
  }): RollbackOutcome;
  // → rollbackSnapshot에서 이전 도메인 상태 복원
  // → ImprovementProposal status → 'rejected'
}
```

### Outbound Ports (구현 대상)

```typescript
interface AgentDefinitionRepository {
  findById(id: string): AgentDefinition;
  findByTier(tier: AgentTier): AgentDefinition[];
  findByBaseAgent(baseAgentId: string): AgentDefinition[];
  save(agent: AgentDefinition): void;
}

interface WorkflowDeclarationRepository {
  findById(id: string): WorkflowDeclaration;
  findAll(): WorkflowDeclaration[];
  save(decl: WorkflowDeclaration): void;
}

interface HarnessMetricConfigRepository {
  findAll(): HarnessMetricConfig[];
  saveAll(configs: HarnessMetricConfig[]): void;
}

interface WorkflowQualityProfileRepository {
  findByDeclaration(declarationId: string): WorkflowQualityProfile;
  findAll(): WorkflowQualityProfile[];
  save(profile: WorkflowQualityProfile): void;
}

interface HarnessQualityDashboardRepository {
  find(): HarnessQualityDashboard;
  save(dashboard: HarnessQualityDashboard): void;
}

// 기존 파이프라인 (services/provenance)에서 신호를 읽는 읽기 전용 포트
// features/agent-runtime는 이 포트를 통해서만 DOCS/MISSION/GOAL 신호에 접근한다
interface HarnessSignalGateway {
  fetchSignals(input: {
    modules: readonly ('DOCS' | 'MISSION' | 'GOAL' | 'WORKFLOW')[];
    metricIds: readonly HarnessMetricId[];
    since: Date;
  }): Promise<RawSignalData[]>;
}
```

---

## 협력별 상세

### 협력 1 — Workflow 선언 (Declaration)

**역할:** 에이전트 간 협업 관계를 선언하고, `artifactsFor()`가 AI 워크플로우 프레임워크가 파싱할 수 있는 DSL 스크립트와 팀 Markdown 문서를 생성한다.

**관련 도메인 요소:** `WorkflowDeclaration`, `WorkflowSpec`, `WorkflowArtifacts`, `artifactsFor()`

**주요 흐름 — `DeclareWorkflow`:**
```
1. fromAgentId, toAgentId 유효성 확인 (AgentDefinitionRepository)
2. flowDeclared(id, fromId, toId, spec, policy, handoff)
   → WorkflowDeclaration 생성 (defaultWorkflowSpec + defaultExecutionPolicy 포함)
3. artifactsFor() → DSL 스크립트 + Markdown 계산
4. WorkflowDeclarationRepository.save()
```

**주요 흐름 — "필드에서 다시 생성" (`RefreshWorkflowArtifacts`):**
```
1. WorkflowDeclarationRepository.findById()
2. artifactsFor() → 현재 spec + policy에서 새 artifacts 계산
3. flowArtifactsRefreshed() 적용
4. WorkflowDeclarationRepository.save()
```

---

### 협력 2 — 에이전트 설정 동기화 (Configuration Sync)

**역할:** 팀 에이전트와 개인 에이전트 사이의 런타임 상속을 관리한다.  
팀 에이전트가 변경되면 `SyncAgentConfiguration`이 호출되고, `resolvedInstructions()`가 개인 에이전트의 유효 지침을 즉시 업데이트한다.

**상속 방식: 런타임 폴백**  
개인 에이전트는 `baseAgentId`로 팀 에이전트를 참조한다.  
`resolvedInstructions(personal, base)`는 항상 최신 팀 에이전트 값을 기준으로 계산한다.

```
팀 에이전트 (tier: 'team', id: 'code')
  └── 개인 에이전트 (tier: 'personal', baseAgentId: 'code')
        instructions → 비어있으면 팀 지침으로 대체
        scope        → 비어있으면 팀 scope로 대체
        skills       → 팀 목록 ∪ 개인 추가 목록
        mcps         → 팀 목록 ∪ 개인 추가 목록
```

**주요 흐름 — `SyncAgentConfiguration` (팀 에이전트 변경 전파):**
```
1. AgentDefinitionRepository.findById(baseAgentId) → 변경된 팀 에이전트
2. AgentDefinitionRepository.findByBaseAgent(baseAgentId) → 상속 중인 개인 에이전트들
3. 각 개인 에이전트에 대해 resolvedInstructions() → 유효 지침 재계산
4. 변경된 경우 AgentDefinitionRepository.save()
```

---

### 협력 3 — Workflow 조정 (Coordination Config)

**역할:** 선언된 플로우의 라우팅 조건(`WorkflowSpec`)과 실행 정책(`ExecutionPolicy`)을 독립적으로 조정한다. 조정 후 `flowArtifactsRefreshed()`로 DSL 스크립트가 자동 갱신된다.

**`WorkflowSpec` vs `ExecutionPolicy` 분리의 이유:**
- `spec`은 AI 워크플로우 프레임워크가 해석한다 → 프레임워크 호환성 보존이 중요
- `policy`는 Collab 비즈니스 SLA다 → 독립적으로 조정 가능, 프레임워크에 영향 없음

**주요 흐름 — `AdjustWorkflowSpec`:**
```
1. WorkflowDeclarationRepository.findById()
2. flowSpecAdjusted(decl, newSpec)
3. flowArtifactsRefreshed() → 변경된 trigger/context가 DSL에 반영
4. WorkflowDeclarationRepository.save()
```

**주요 흐름 — `AdjustWorkflowPolicy`:**
```
1. WorkflowDeclarationRepository.findById()
2. flowPolicyAdjusted(decl, newPolicy)
3. flowArtifactsRefreshed() → execution_policy 블록 갱신
4. WorkflowDeclarationRepository.save()
```

**HarnessMetricConfig 조정 (`ConfigureHarnessMetrics`):**
```
1. HarnessMetricConfigRepository.findAll()
2. updates 적용 (enabled 토글, threshold 재정의)
3. HarnessMetricConfigRepository.saveAll()
```

---

### 협력 4 — 실행 관찰 (Execution Observation)

**역할:** 모든 워크플로우 실행에서 자동으로 품질 데이터를 수집한다.  
SDK `TracingProcessor`가 실행 span을 `WorkflowObservation`으로 변환하고, 기존 `services/provenance` 파이프라인의 DOCS·MISSION·GOAL 신호를 `HarnessSignalGateway`로 읽어온다.  
이 협력은 **순수 수집**이다. 분석도 판단도 하지 않는다.

**관련 도메인 요소:** `WorkflowObservation`, `WorkflowQualityProfile`, `HarnessSignalGateway`

**데이터 원천 분리:**

| 신호 출처 | 수집 방식 | 커버 모듈 |
|---|---|---|
| SDK `TracingProcessor` | `quality-observer.ts` 자동 수집 | WORKFLOW (실행 span) |
| `services/provenance` | `HarnessSignalGateway.fetchSignals()` | DOCS, MISSION, GOAL |

**주요 흐름 — 자동 (실행 완료 시):**
```
SDK 실행 완료
  ↓ quality-observer.ts TracingProcessor
WorkflowObservation 생성
  (agentTurns, toolCalls, failedToolCalls, handoffs,
   guardrailRejections, totalTokens, durationMs, outcome)
  ↓ RecordWorkflowObservation use case
WorkflowQualityProfile.observationRecorded()
  → 슬라이딩 윈도우 유지 (최근 N회)
  → 최소 관찰 수(requiredObservationCount) 충족 시
    → ComputeQualityHeatmap 자동 트리거
```

**주요 흐름 — 기존 파이프라인 신호 수집:**
```
ComputeQualityHeatmap 트리거 시
  ↓ HarnessSignalGateway.fetchSignals()
DOCS: compile_errors, fallback_ids, anchor_content_hash, compile_time_ms
MISSION: hierarchy_diagnostics, inferred_edge_ratio, sequence_cycle
GOAL: waiting_feedback_count, rejected_ratio, feedback_resolution_time_ms
  → QualitySignal[] 로 변환 (기존 파이프라인 신호 병합)
```

---

### 협력 5 — 품질 진단 (Quality Diagnosis)

**역할:** 수집된 관찰 데이터와 기존 파이프라인 신호를 집계하여 게이트별 `QualitySignal`을 계산하고, 모듈 집중도 `QualityHeatmap`을 생성한다.  
이 협력은 **순수 분석**이다. 개선 판단은 하지 않는다.

**관련 도메인 요소:** `QualitySignal`, `QualityHeatmap`, `ModuleIntensity`, `HarnessQualityDashboard`, `assessQuality()`, `computeHeatmap()`

**주요 흐름 — `ComputeQualityHeatmap`:**
```
1. 모든 WorkflowQualityProfile 조회
2. 각 profile에서 assessQuality(profile, enabledMetrics) 실행
   → WorkflowObservation[] + HarnessMetricConfig 기준으로 QualitySignal[] 집계
   → SDK span → HarnessMetricId 매핑:
     GuardrailSpanData 거부율   → workflow.needs_review_ratio
     AgentSpanData 수 / step   → workflow.avg_prompt_runs_per_step
     HandoffSpanData 성공률    → workflow.feedback_resolution_rate
     FunctionSpanData 오류율   → workflow.proposal_validation_failures
3. HarnessSignalGateway.fetchSignals() → DOCS/MISSION/GOAL 신호 병합
4. computeHeatmap(profiles, gatewaySignals) → QualityHeatmap 계산
   → 각 모듈 ModuleIntensity 계산: fail×3 + warn×1 + degrading×2 = focusScore
   → hottestModule 결정
5. HarnessQualityDashboard 갱신:
   - heatmapRefreshed()
   - Safety/Correctness fail → urgentSignalRaised()
6. HarnessQualityDashboardRepository.save()
```

**QualitySignal 상태 결정 규칙:**

| HarnessMetricId | warn 기준 | fail 기준 |
|---|---|---|
| `workflow.needs_review_ratio` | 10% 이상 | 30% 이상 |
| `workflow.avg_prompt_runs_per_step` | 평균+1 초과 | 평균+3 초과 |
| `mission.inferred_edge_ratio` | 50% 이상 | 80% 이상 |
| `goal.waiting_feedback_count` | 2회 이상 | 5회 이상 |
| `goal.feedback_resolution_time_ms` | 30분 초과 | 2시간 초과 |
| `mission.sequence_cycle` | — | 발생 즉시 fail |
| `workflow.feedback_resolution_rate` | 80% 미만 | 50% 미만 |

---

### 협력 6 — 개선 순환 (Improvement Cycle)

**역할:** `QualitySignal` 기반으로 게이트별 규칙을 적용해 `ImprovementProposal`을 생성하고, `ImprovementPolicy`에 따라 자동 적용하거나 사용자에게 제안하며, 이력을 관리하고 롤백을 지원한다.

**관련 도메인 요소:** `ImprovementProposal`, `ImprovementPolicy`, `AppliedImprovement`, `proposeImprovements()`, `autoApplyEligible()`

**4개 게이트별 개선 규칙 (`proposeImprovements()` 내부):**

| 게이트 | 신호 패턴 | 생성되는 ImprovementTarget | 확신도 | 자동 적용 |
|---|---|---|---|---|
| Correctness | `needs_review_ratio` ≥ 10% | `quality_gate`: output_format Guardrail 추가 | 80 | 제안 |
| Correctness | `needs_review_ratio` ≥ 30% | `agent_instruction`: 출력 형식 지침 추가 | 90 | 자동 |
| Correctness | `compile_errors` ≥ 1 | `workflow_spec`: trigger → approval_required | 95 | 자동 |
| Correctness | `inferred_edge_ratio` ≥ 50% | `agent_instruction`: 명시적 의존 선언 지침 | 75 | 제안 |
| Harness Behavior | `avg_prompt_runs_per_step` ≥ 평균+1 | `agent_instruction`: LoopDetection 지침 추가 | 85 | 자동 |
| Harness Behavior | `waiting_feedback_count` ≥ 2 (degrading) | `workflow_spec`: context → token_16k | 80 | 제안 |
| Harness Behavior | `no_adjustment_completion_ratio` < 50% | `workflow_spec`: context → recent_outputs | 85 | 자동 |
| Safety | `sequence_cycle` 발생 | `quality_gate`: scope_boundary 차단 게이트 | — | **자동 차단 (policy 무관)** |
| Safety | `feedback_resolution_rate` < 80% | `workflow_spec`: trigger → approval_required | 75 | 제안만 |
| Safety | `evidence_missing_refs_ratio` ≥ warn | `quality_gate`: evidence_completeness 검증 | 70 | 제안만 |
| Efficiency | `feedback_resolution_time_ms` ≥ 60분 | `execution_policy`: maxSessionWait 증가 | 88 | 자동 |
| Efficiency | `no_adjustment_step_ratio` < 50% | `workflow_spec`: context → recent_outputs | 85 | 자동 |
| Efficiency | `compile_time_ms` ≥ 300ms | `workflow_spec`: context → token_8k | 75 | 제안 |

> **Safety 게이트 원칙:** `sequence_cycle`은 즉시 자동 차단하되, 다른 Safety 신호는 절대 자동 적용하지 않는다.

**주요 흐름 — `ProposeImprovement` + `AutoApplyImprovement` (자동 순환):**
```
ComputeQualityHeatmap 완료 후 자동 트리거
  ↓ ProposeImprovement use case
1. WorkflowQualityProfileRepository.findByDeclaration()
2. proposeImprovements(profile, decl)
   → 위 규칙 테이블 순회 → 해당 신호 pattern matching
   → confidence 계산 (신호 강도 × 연속 발생 횟수 × trend 가중치)
   → proposeThreshold(70) 이상만 ImprovementProposal 생성
3. WorkflowQualityProfileRepository.save()
  ↓ AutoApplyImprovement use case
4. 각 proposal에 대해 autoApplyEligible() 검사:
   - confidence ≥ autoApplyThreshold(85)?
   - safety gate 아님?
   - 오늘 자동 적용 수 < maxAutoApplyPerDay(3)?
   - 같은 필드 coolingPeriodHours(24) 이내 변경 없음?
5. 조건 충족 시 → ApplyImprovement 내부 실행
   → rollbackSnapshot 저장
   → improvementRecorded(dashboard, appliedImprovement)
6. 미충족 시 → pendingProposals로 이동 (사용자 제안 대기)
```

**주요 흐름 — `RollbackImprovement` (안전망):**
```
사용자가 "자동 적용이 잘못됨" 판단
  ↓ RollbackImprovement use case
1. AppliedImprovement.rollbackSnapshot 조회
2. rollbackSnapshot.declarationSnapshot 있으면
   → WorkflowDeclarationRepository.save(snapshot)
3. rollbackSnapshot.agentSnapshot 있으면
   → AgentDefinitionRepository.save(snapshot)
4. ImprovementProposal.status → 'rejected'
5. ImprovementPolicy.coolingPeriod 재시작 (같은 target 재시도 방지)
```

---

### 협력 4 — 품질 향상 (Quality Improvement)

**역할:** SDK 실행에서 수집된 관찰 데이터를 하네스 지표로 집계하고, 품질 신호 기반으로 `WorkflowDeclaration`·`AgentDefinition`의 개선 제안을 생성·적용한다.  
OpenAI Agents SDK의 `TracingProcessor`와 `OutputGuardrail`이 기술적 기반이다.

**전체 루프:**

```
SDK 실행 (workflow-runner.ts)
  ↓ quality-observer.ts (TracingProcessor)
WorkflowObservation (1회 실행 span 데이터)
  ↓ RecordWorkflowObservation use case
WorkflowQualityProfile.observations 추가
  ↓ assessQuality() (도메인 계산)
QualitySignal[] (HarnessMetricConfig 기준 집계)
  ↓ ProposeImprovement use case
  ↓ proposeImprovements() (도메인 계산)
ImprovementProposal[] (pending)
  ↓ 사용자 검토 (workspace.jsx 또는 preset.jsx)
  ↓ ApplyImprovement use case
WorkflowDeclaration / AgentDefinition 업데이트
  → 다음 실행에 반영
```

**주요 흐름 — `RecordWorkflowObservation`:**
```
1. quality-observer.ts가 SDK 실행 완료 후 span 데이터 수집
2. WorkflowQualityProfileRepository.findByDeclaration(declarationId)
3. observationRecorded(profile, observation) → 슬라이딩 윈도우 유지
4. HarnessMetricConfigRepository.findAll() → 활성화된 지표 목록
5. assessQuality(profile, enabledMetrics) → QualitySignal[] 재계산
6. WorkflowQualityProfileRepository.save(updatedProfile)
```

**주요 흐름 — `ProposeImprovement`:**
```
1. WorkflowQualityProfileRepository.findByDeclaration(declarationId)
2. WorkflowDeclarationRepository.findById(declarationId)
3. proposeImprovements(profile, decl) → ImprovementProposal[] 생성
   - QualitySignal.status === 'fail' → 높은 confidence 제안
   - QualitySignal.status === 'warn' + trend === 'degrading' → 중간 confidence 제안
4. ImprovementProposal마다 improvementProposed() 적용
5. WorkflowQualityProfileRepository.save()
```

---

## Public API

```typescript
// index.ts — domain + application 공개 (adapter 미공개)

// ─ 협력 1·2·3: 선언·동기화·조정
export type {
  AgentDefinition, AgentTier, AgentInstruction, AgentSkill, AgentMcp,
  WorkflowDeclaration, WorkflowSpec, ExecutionPolicy, HandoffSpec, WorkflowArtifacts,
  TriggerCondition, ContextStrategy,
  WorkArea, HarnessMetricConfig, HarnessMetricId,
};
export {
  agentDefined, agentScopeExtended, agentScopeNarrowed,
  instructionOverridden, skillAddedToAgent, skillRemovedFromAgent,
  mcpConnected, mcpDisconnected, initScriptUpdated,
  resolvedInstructions, isPersonalOverride, coversScope,

  flowDeclared, flowSpecAdjusted, flowPolicyAdjusted,
  flowArtifactsRefreshed, workflowScriptEdited, markdownDocEdited,
  artifactsFor, requiresApproval, isFullContextPass,

  defaultWorkflowSpec, defaultExecutionPolicy,
};
export type {
  DefineAgent, DeclareWorkflow,
  AdjustWorkflowSpec, AdjustWorkflowPolicy,
  SyncAgentConfiguration, ConfigureHarnessMetrics,
};

// ─ 협력 4: 실행 관찰
export type { WorkflowObservation };
export type { RecordWorkflowObservation };

// ─ 협력 5: 품질 진단
export type { QualitySignal, QualityHeatmap, ModuleIntensity, HarnessQualityDashboard };
export { computeHeatmap, assessQuality, focusedModule, hasUrgentSignals };
export type { ComputeQualityHeatmap };

// ─ 협력 6: 개선 순환
export type {
  ImprovementProposal, ImprovementTarget, ImprovementPolicy,
  AppliedImprovement, QualityGate,
  WorkflowQualityProfile,
};
export {
  improvementProposed, improvementAccepted, improvementRejected,
  autoApplyEligible, observationRecorded, gateAdded,
  proposeImprovements,
  defaultImprovementPolicy,
};
export type {
  ProposeImprovement, AutoApplyImprovement,
  ApplyImprovement, RollbackImprovement,
};

// engine.ts — OpenAI Agents SDK 어댑터 공개
export { createOpenAIWorkflowEngine } from './adapters/outbound/framework/openai-agents/compile-workflow';
export type { AgentRuntimeContext, WorkflowStreamEvent, GuardedWorkflowResult }
  from './adapters/outbound/framework/openai-agents/types';
```

---

## OpenAI Agents SDK 통합 설계

`features/agent-runtime`의 도메인 모델이 OpenAI Agents SDK (`@openai/agents`) TypeScript 런타임으로 연결되는 방식을 기술한다.  
구현은 `adapters/outbound/framework/openai-agents/`에 위치하며, **도메인은 SDK를 알지 못한다**.

### 전체 변환 흐름

```
AgentDefinition (도메인 템플릿)
  ↓ agent-factory.ts
  createBaseAgent()        ← name, instructions, model, tools, mcps 적용
  withWorkScope()          ← 현재 미션 WorkArea scope 적용 (instructions 확장)
  withHandoffs()           ← handoff() 연결 주입
  ↓
Compiled Agent<AgentRuntimeContext>
  ↓ workflow-runner.ts
  streamWorkflow()         ← Runner.stream() + ExecutionPolicy 강제
  ↓
AsyncIterable<WorkflowStreamEvent>
  ↓
features/agent-runtime-workflow 업데이트 → workspace.jsx 실시간 반영
```

---

### 1. Agent Clone 패턴

`AgentDefinition`은 팀/개인 preset에 저장된 **불변 템플릿**이다.  
실행 시 어댑터는 이를 기반으로 작업 컨텍스트가 적용된 구체적인 SDK `Agent` 인스턴스를 **단계별로 생성**한다.

```
AgentDefinition (preset 저장 템플릿)
       │
       ▼ createBaseAgent()
base Agent          ← name, instructions, model, tools, mcps
       │
       ▼ withWorkScope()          ← 미션의 WorkArea scope 적용
work-scoped Agent   ← instructions에 "Current domain: payment. Only modify src/modules/payment." 추가
       │
       ▼ withHandoffs()           ← WorkflowDeclaration 기반 handoff() 연결
compiled Agent      ← handoffs[] 주입 완료, 실행 가능한 최종 인스턴스
```

**agent-factory.ts 설계 (타입 수준):**

```typescript
// 1단계: AgentDefinition → 기본 SDK Agent 템플릿
// model, mcpServers는 상류 주입 (domain은 이를 모름)
const createBaseAgent = (
  def: AgentDefinition,
  model: string,
  mcpServers: (MCPServerStdio | MCPServerStreamableHttp)[],
): Agent<AgentRuntimeContext>

// 2단계: 현재 작업 범위(WorkArea scope) 적용
// instructions에 domain-specific 지침을 추가한 새 Agent를 반환
// 예: "Current domain: payment. Only modify files under src/modules/payment."
const withWorkScope = (
  base: Agent<AgentRuntimeContext>,
  scope: WorkScopeContext,
): Agent<AgentRuntimeContext>
// → new Agent({ ...base.config, instructions: `${base.config.instructions}\n${scope.guidance}` })

// 3단계: WorkflowDeclaration 기반 handoff() 연결 주입
// 이 단계에서 에이전트 간 라우팅이 완성됨
const withHandoffs = (
  base: Agent<AgentRuntimeContext>,
  handoffs: Handoff<AgentRuntimeContext>[],
): Agent<AgentRuntimeContext>
// → new Agent({ ...base.config, handoffs })
```

**clone 패턴의 도메인 의미:**

| 단계 | 생성 주체 | 도메인 개념 |
|---|---|---|
| `createBaseAgent()` | `AgentDefinition` | 팀/개인 preset 설정 그대로 |
| `withWorkScope()` | 실행 시 미션 컨텍스트 | `AgentDefinition.scope[]` + 현재 WorkArea |
| `withHandoffs()` | `WorkflowDeclaration` 목록 | `WorkflowSpec.trigger` + `WorkflowSpec.context` |

**compile-workflow.ts의 역할:**  
세 단계를 조합하여 `WorkflowDeclaration[]`과 `AgentDefinition[]`에서 실행 가능한 에이전트 그래프를 완성한다.

```typescript
// compile-workflow.ts — 전체 조합 진입점
const compileWorkflow = (
  declarations: WorkflowDeclaration[],
  agentDefs: AgentDefinition[],
  model: string,
  mcpServers: (MCPServerStdio | MCPServerStreamableHttp)[],
  scopeContext: WorkScopeContext,
): CompiledWorkflow
// 1. 각 AgentDefinition → createBaseAgent() → withWorkScope()
// 2. WorkflowDeclaration 순회 → handoff-builder.ts로 handoff() 생성
// 3. 각 fromAgent에 withHandoffs() 적용
// 4. entryAgent 결정 (inbound 선언 없는 에이전트)
```

---

### 2. Streaming 실행

workspace.jsx에서 에이전트 진행 상태를 실시간으로 표시하기 위해 `Runner.stream()`을 사용한다.  
SDK의 스트리밍 이벤트를 Collab 도메인 이벤트(`WorkflowStreamEvent`)로 변환하여 `features/agent-runtime-workflow`로 전달한다.

**types.ts — 런타임 타입:**

```typescript
// 워크플로우 전반에 흐르는 런타임 컨텍스트
// AgentDefinition에 없는 실행 시 정보를 담는다
type AgentRuntimeContext = {
  missionId: string;
  workAreaIds: string[];
  contextItems: WorkflowContextItem[]; // WorkflowDeclaration의 HandoffSpec 기반
  coordinationCount: number;           // ExecutionPolicy.maxCoordination 추적
  sessionStartedAt: Date;              // ExecutionPolicy.maxSessionWait 추적
};

type WorkflowContextItem = {
  missionId: string;
  name: string;
  detail: string;
  use: string;
  prior: boolean; // workspace.jsx의 contexts[].prior에 대응
};

// SDK 스트리밍 이벤트 → Collab 도메인 이벤트
type WorkflowStreamEvent =
  | { kind: 'agent_started';       agentId: string }
  | { kind: 'text_delta';          agentId: string; delta: string }
  | { kind: 'tool_called';         agentId: string; toolName: string }
  | { kind: 'handoff_initiated';   fromAgentId: string; toAgentId: string }
  | { kind: 'approval_required';   declarationId: string }     // TriggerCondition: approval_required
  | { kind: 'policy_exceeded';     reason: 'max_coordination' | 'max_session_wait' }
  | { kind: 'workflow_completed';  finalOutput: string };

// 실행 결과 (streaming 완료 후)
type GuardedWorkflowResult =
  | { kind: 'completed';           finalOutput: string }
  | { kind: 'policy_exceeded';     reason: 'max_coordination' | 'max_session_wait' }
  | { kind: 'approval_required';   declarationId: string };
```

**workflow-runner.ts 설계 (타입 수준):**

```typescript
// execution-policy-guard와 Runner.stream()을 합성한 streaming 실행기
const streamWorkflow = (
  workflow: CompiledWorkflow,
  input: string,
  ctx: AgentRuntimeContext,
  policy: ExecutionPolicy,
): AsyncIterable<WorkflowStreamEvent>
// → SDK RunStreamedResult 이벤트를 WorkflowStreamEvent로 변환하며 yield
// → maxCoordination 초과 시 'policy_exceeded' yield 후 종료
// → maxSessionWait 초과 시 'policy_exceeded' yield 후 종료
// → approval_required trigger 도달 시 'approval_required' yield 후 일시 중단
```

**workspace.jsx 연동 매핑:**

| `WorkflowStreamEvent` | workspace.jsx 반영 |
|---|---|
| `agent_started` | `WORKFLOW_AGENT_META[agentId]` 상태 → `'진행'` |
| `handoff_initiated` | 해당 플로우 `status` → `'accepted'` |
| `approval_required` | 해당 플로우 `status` → `'needs-adjust'` |
| `policy_exceeded` | 해당 플로우 `status` → `'needs-adjust'`, `risk` 업데이트 |
| `workflow_completed` | 에이전트 상태 → `'완료'`, 미션 `progress` → `100` |

---

### 3. MCP 서버 이중 지원 (Stdio + Streamable HTTP)

`AgentMcp` 도메인 타입은 MCP 이름만 참조한다. 어댑터가 **어떤 transport로 연결할지**를 결정한다.  
`MCPServerStdio`(로컬, 저지연)와 `MCPServerStreamableHttp`(원격)를 모두 지원한다.

**mcp-server-registry.ts 설계 (타입 수준):**

```typescript
type MCPTransport = 'stdio' | 'streamable-http';

// AgentMcp 이름과 transport 방식을 매핑하는 설정
// 상류(runtime config, 개인 설정)에서 주입 — domain은 transport를 알지 못함
type MCPServerConfig =
  | {
      name: string;
      transport: 'stdio';
      command: string;         // 예: 'npx'
      args: string[];          // 예: ['-y', '@github/mcp']
      env?: Record<string, string>;
    }
  | {
      name: string;
      transport: 'streamable-http';
      url: string;             // 예: 'https://mcp.notion.so/sse'
      headers?: Record<string, string>;
    };

// AgentMcp[] + MCPServerConfig[] → 활성화된 MCP 서버 인스턴스
// connectMcpServers() 헬퍼로 연결 상태를 추적
const resolveMcpServers = (
  mcpNames: AgentMcp[],
  registry: MCPServerConfig[],
): Promise<{
  active: (MCPServerStdio | MCPServerStreamableHttp)[];
  failed: string[];  // 연결 실패한 MCP 이름 목록
  close: () => Promise<void>;
}>
```

**연결 전략:**

| 사용 시점 | transport | 이유 |
|---|---|---|
| 로컬 개발 / 저지연 MCP (Filesystem, Terminal) | `MCPServerStdio` | 같은 머신, 서브프로세스로 실행 |
| 원격 서비스 MCP (Notion, GitHub, SonarQube) | `MCPServerStreamableHttp` | 네트워크 연결, 인증 헤더 필요 |
| 연결 실패한 MCP | 해당 에이전트에서 제외 | `failed` 목록 반환, agent-workflow에 경고 |

**생명주기 관리 원칙:**  
`resolveMcpServers()`가 반환한 `close()`를 워크플로우 실행 완료 또는 오류 시 반드시 호출한다.  
`compile-workflow.ts`가 MCP 서버 연결을 `CompiledWorkflow` 생명주기와 함께 관리한다.

---

### 4. 품질 관찰 — SDK TracingProcessor 연동

`quality-observer.ts`는 `TracingProcessor`를 구현하여 실행 중 emit되는 span을 `WorkflowObservation`으로 변환한다.  
실행이 완료되면 자동으로 `RecordWorkflowObservation` use case를 호출한다.

```typescript
// quality-observer.ts 설계 (타입 수준)

// TracingProcessor 구현 — addTraceProcessor()로 글로벌 등록
const createQualityObserver = (
  onObservation: (obs: WorkflowObservation) => void,
): TracingProcessor
// → SDK가 에이전트 실행마다 onSpanStart/onSpanEnd 콜백 호출
// → 각 Span 타입별로 WorkflowObservation.spans 필드를 누적
// → 실행 완료(AgentSpan 종료) 시 onObservation() 호출

// Span 타입 → WorkflowObservation 필드 매핑
// GenerationSpanData  → totalTokens, durationMs
// FunctionSpanData    → toolCalls, failedToolCalls (status === 'error')
// HandoffSpanData     → handoffs
// GuardrailSpanData   → guardrailRejections (result.passed === false)
// AgentSpanData       → agentTurns (count per agent run)
```

**품질 게이트 (실시간 OutputGuardrail):**

`QualityGate` → `OutputGuardrail` 변환은 `quality-gate-adapter.ts`가 담당한다.  
`agent-factory.ts`의 `withHandoffs()` 단계에서 활성화된 `QualityGate`를 Agent에 주입한다.

```typescript
// quality-gate-adapter.ts 설계 (타입 수준)
const toOutputGuardrail = (gate: QualityGate): OutputGuardrail<AgentRuntimeContext>
// 예: gate.kind === 'output_format' → JSON 파싱 검증 guardrail
//     gate.kind === 'scope_boundary' → agentId의 scope[] 밖 경로 접근 차단
//     gate.kind === 'token_budget' → totalTokens 초과 시 경고
//     gate.kind === 'coordination_threshold' → coordinationCount 경고

// compile-workflow.ts에서 WorkflowQualityProfile.gates를 읽어 Agent에 주입
// withHandoffs(base, handoffs, activeGates) → outputGuardrails 포함 Agent 반환
```

**개선 적용 — `improvement-applier.ts`:**

```typescript
// improvement-applier.ts 설계 (타입 수준)
// ImprovementProposal.target → 도메인 모델 업데이트를 위한 delta 반환
const computeImprovementDelta = (
  proposal: ImprovementProposal,
  declarations: WorkflowDeclaration[],
  agents: AgentDefinition[],
): ImprovementDelta
// ImprovementDelta: 어떤 AR을 어떻게 바꿔야 하는지의 패치
// ApplyImprovement use case가 이 delta를 각 Repository에 적용
```

---

### `createOpenAIWorkflowEngine` — 외부 소비자 진입점

```typescript
// engine.ts를 통해 공개되는 단일 팩토리
// 상류가 model, mcpRegistry, scopeContext를 주입한다
const createOpenAIWorkflowEngine = (input: {
  agents: AgentDefinition[];
  declarations: WorkflowDeclaration[];
  model: string;                  // 모델 라이선스 (상류 주입)
  mcpRegistry: MCPServerConfig[]; // MCP transport 설정 (상류 주입)
  scopeContext: WorkScopeContext; // 현재 미션 WorkArea (실행 시 주입)
}) => ({
  // streaming 실행 — workspace.jsx 실시간 업데이트용
  stream: (
    entryInput: string,
    ctx: Omit<AgentRuntimeContext, 'coordinationCount' | 'sessionStartedAt'>,
    declarationId?: string,       // 특정 플로우만 실행할 때
  ) => AsyncIterable<WorkflowStreamEvent>,

  // 단일 결과 실행 — 테스트 / 배치용
  run: (
    entryInput: string,
    ctx: Omit<AgentRuntimeContext, 'coordinationCount' | 'sessionStartedAt'>,
  ) => Promise<GuardedWorkflowResult>,
})
```

---

## Strands Agents SDK 통합 설계

`features/agent-runtime`의 도메인 모델이 Strands Agents SDK (`@strands-agents/sdk`) TypeScript 런타임으로 연결되는 방식을 기술한다.  
구현은 `adapters/outbound/framework/strands/`에 위치하며, **도메인은 SDK를 알지 못한다**.

### 전체 변환 흐름

```
AgentDefinition (도메인 템플릿)
  ↓ agent-factory.ts
  createStrandsAgent()     ← name, systemPrompt, tools, mcpClients, model 적용
  withWorkScope()          ← 현재 미션 WorkArea scope 적용 (systemPrompt 확장)
  ↓ workflow-builder.ts
  buildGraph()             ← TriggerCondition: upstream_complete → 결정적 DAG
  buildSwarm()             ← TriggerCondition: always → 모델 주도 동적 라우팅
  ↓ workflow-runner.ts
  streamWorkflow()         ← agent/graph/swarm.stream() + ExecutionPolicy 강제
  ↓
AsyncGenerator<WorkflowStreamEvent>
  ↓
features/agent-runtime-workflow 업데이트 → workspace.jsx 실시간 반영
```

---

### 1. Agent 생성 패턴

Strands SDK는 `new Agent(config)` 단일 생성자를 사용한다.  
도메인 `AgentDefinition`을 SDK 인스턴스로 변환할 때 OpenAI SDK의 단계 분리 방식을 동일하게 적용한다.

**agent-factory.ts 설계 (타입 수준):**

```typescript
import { Agent, BedrockModel } from '@strands-agents/sdk';
import { OpenAIModel } from '@strands-agents/sdk/models/openai';

// 1단계: AgentDefinition → 기본 Strands Agent
// model은 상류 주입 — domain은 모델 선택을 모름
const createStrandsAgent = (
  def: AgentDefinition,
  model: BedrockModel | OpenAIModel,
  mcpClients: McpClient[],  // tools[]에 직접 전달 (OpenAI SDK와 차이)
): Agent

// 2단계: 현재 작업 범위(WorkArea scope) 적용 — systemPrompt 확장
const withWorkScope = (
  base: Agent,
  scope: WorkScopeContext,
): Agent
// → new Agent({ ...base.config, systemPrompt: `${base.config.systemPrompt}\n${scope.guidance}` })
```

**실제 SDK 생성 예시:**

```typescript
const agent = new Agent({
  model: new BedrockModel({ region: 'us-east-1', modelId: 'anthropic.claude-...' }),
  // 또는: new OpenAIModel({ api: 'chat' })   OPENAI_API_KEY 환경변수 사용
  systemPrompt: def.instructions,
  tools: [...skillTools, ...mcpClients],  // McpClient를 tools에 직접 전달
  id: def.id,
  name: def.name,
  description: def.role,
  printer: false,
});
```

---

### 2. MCP 연결 방식 — `tools` 배열 직접 전달

OpenAI SDK와의 핵심 차이: Strands SDK는 `mcpServers` 프로퍼티가 없고, `McpClient` 인스턴스를 **`tools` 배열에 직접 전달**한다.

**mcp-client-registry.ts 설계 (타입 수준):**

```typescript
import { McpClient } from '@strands-agents/sdk';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

// AgentMcp[] + MCPServerConfig[] → McpClient[] (Strands tools)
const resolveMcpClients = (
  mcpNames: AgentMcp[],
  registry: MCPServerConfig[],
): Promise<{
  active: McpClient[];
  failed: string[];  // 연결 실패한 MCP 이름 목록
  disconnect: () => Promise<void>;
}>
```

**MCPServerConfig → Strands transport 대응:**

| MCPServerConfig.transport | Strands transport | 패키지 |
|---|---|---|
| `'stdio'` | `new StdioClientTransport({ command, args })` | `@modelcontextprotocol/sdk/client/stdio.js` |
| `'streamable-http'` | `new StreamableHTTPClientTransport(new URL(url))` | `@modelcontextprotocol/sdk/client/streamableHttp.js` |

```typescript
// 사용 예
const localMcp = new McpClient({
  transport: new StdioClientTransport({ command: config.command, args: config.args }),
});
const remoteMcp = new McpClient({
  transport: new StreamableHTTPClientTransport(new URL(config.url)),
});
// agent = new Agent({ tools: [...skillTools, localMcp, remoteMcp] })
```

---

### 3. 다중 에이전트 오케스트레이션 — Graph vs Swarm

`WorkflowDeclaration`의 `TriggerCondition`에 따라 두 오케스트레이션 방식 중 하나를 선택한다.

```typescript
import { Graph, Swarm } from '@strands-agents/sdk/multiagent';
```

**workflow-builder.ts 설계 (타입 수준):**

```typescript
// WorkflowDeclaration[] 분석 → Graph 또는 Swarm 결정
const selectStrategy = (declarations: WorkflowDeclaration[]): 'graph' | 'swarm'
// TriggerCondition.upstream_complete → 'graph'  (결정적 순서)
// TriggerCondition.always            → 'swarm'  (모델 주도 라우팅)
// 혼합                               → 'graph' 우선 (예측 가능성)

// Graph — 결정적 DAG
const buildGraph = (
  declarations: WorkflowDeclaration[],
  agents: Map<string, Agent>,
): Graph
// → new Graph({ nodes: [...agents.values()], edges: declarations.map(d => [d.fromAgentId, d.toAgentId]) })

// Swarm — 모델 주도 동적 라우팅
const buildSwarm = (
  declarations: WorkflowDeclaration[],
  agents: Map<string, Agent>,
  policy: ExecutionPolicy,
): Swarm
// → new Swarm({ nodes: [...agents.values()], start: entryAgentId, maxSteps: policy.maxCoordination })
```

**TriggerCondition → 오케스트레이션 전략 대응표:**

| TriggerCondition | 오케스트레이션 | 이유 |
|---|---|---|
| `'upstream_complete'` | `Graph` edge | 결정적 순서 보장 |
| `'always'` | `Swarm` (model-driven) | AI가 라우팅 판단 |
| `'approval_required'` | `Graph` + ExecutionPolicy 중단 | 승인 전까지 다음 단계 대기 |
| `'blocking_issue'` | `Swarm` + coordinationCount 추적 | 이슈 발생 시 재협의 |
| `'approved_event_only'` | `Graph` + 이벤트 게이트 | 명시적 승인 이벤트 후 진행 |

---

### 4. Streaming 실행 — `stream()` 이벤트

Strands SDK의 `agent.stream()` / `graph.stream()` / `swarm.stream()`은 `AsyncGenerator<AgentStreamEvent>`를 반환한다.  
`workflow-runner.ts`가 이를 Collab 도메인 이벤트(`WorkflowStreamEvent`)로 변환한다.

**workflow-runner.ts 설계 (타입 수준):**

```typescript
// graph.stream() / swarm.stream() → WorkflowStreamEvent
const streamWorkflow = (
  orchestration: Graph | Swarm,
  entryInput: string,
  ctx: AgentRuntimeContext,
  policy: ExecutionPolicy,
): AsyncGenerator<WorkflowStreamEvent>
// → maxSteps 초과 시 'policy_exceeded' yield 후 종료
// → approval_required trigger 도달 시 'approval_required' yield 후 중단
```

**AgentStreamEvent → WorkflowStreamEvent 매핑:**

| AgentStreamEvent | WorkflowStreamEvent | 변환 조건 |
|---|---|---|
| `afterInvocationEvent` | `agent_started` | 에이전트 invocation 시작 |
| `modelStreamUpdateEvent` + `textDelta` | `text_delta` | 텍스트 스트리밍 delta |
| `toolResultEvent` | `tool_called` | 도구 호출 완료 |
| `nodeResultEvent` (Graph) | `handoff_initiated` | Graph 노드 전환 |
| Swarm 에이전트 전환 | `handoff_initiated` | Swarm routing 결과 |
| `maxSteps` 도달 | `policy_exceeded` (max_coordination) | ExecutionPolicy 강제 |
| 최종 완료 | `workflow_completed` | 모든 에이전트 완료 |

---

### 5. 관찰 수집 — `stream()` 이벤트 기반

OpenAI SDK가 `TracingProcessor`(글로벌 훅)를 사용하는 반면, Strands SDK는 `stream()` 이벤트를 감싸는 wrapper generator로 관찰 데이터를 수집한다.

**quality-observer.ts 설계 (타입 수준):**

```typescript
// AsyncGenerator<AgentStreamEvent>를 감싸 ObservationBuilder에 누적
const observeStrandsWorkflow = (
  gen: AsyncGenerator<AgentStreamEvent>,
  declarationId: string,
  onObservation: (obs: WorkflowObservation) => void,
): AsyncGenerator<AgentStreamEvent>
// → 각 이벤트 통과시키면서 ObservationBuilder 누적:
//   toolResultEvent        → toolCalls / failedToolCalls
//   afterInvocationEvent   → agentTurns
//   nodeResultEvent/swarm  → handoffs
//   contentBlockEvent      → totalTokens
//   stream 완료            → durationMs, outcome
// → 완료 시 onObservation() 호출 (RecordWorkflowObservation use case 트리거)
```

**AgentStreamEvent → WorkflowObservation.spans 매핑:**

| AgentStreamEvent | WorkflowObservation 필드 |
|---|---|
| `toolResultEvent` | `toolCalls += 1` |
| `toolResultEvent` (status: error) | `failedToolCalls += 1` |
| `afterInvocationEvent` | `agentTurns += 1` |
| `nodeResultEvent` / Swarm 전환 | `handoffs += 1` |
| `contentBlockEvent` | `totalTokens += n` |

---

### 6. 모델 선택 — `BedrockModel` vs `OpenAIModel`

Strands SDK는 모델 프로바이더를 명시적으로 분리한다.  
`AgentDefinition`은 모델을 모른다. `model-registry.ts` 어댑터가 런타임 설정에서 모델을 선택한다.

```typescript
// domain 타입 — SDK 모름
type StrandsModelConfig = {
  readonly provider: 'bedrock' | 'openai';
  readonly modelId: string;
  readonly region?: string;    // Bedrock 전용
  readonly maxTokens?: number;
};

// model-registry.ts — 어댑터에서만 SDK import
import { BedrockModel } from '@strands-agents/sdk';
import { OpenAIModel } from '@strands-agents/sdk/models/openai';

const resolveModel = (config: StrandsModelConfig): BedrockModel | OpenAIModel
// → config.provider === 'bedrock' → new BedrockModel({ region, modelId, maxTokens })
// → config.provider === 'openai'  → new OpenAIModel({ api: 'chat' })
```

---

### `createStrandsWorkflowEngine` — 외부 소비자 진입점

```typescript
// engine.ts를 통해 공개되는 Strands 팩토리
const createStrandsWorkflowEngine = (input: {
  agents: AgentDefinition[];
  declarations: WorkflowDeclaration[];
  modelConfig: StrandsModelConfig;    // Bedrock / OpenAI 선택 (상류 주입)
  mcpRegistry: MCPServerConfig[];     // MCP transport 설정 (상류 주입)
  scopeContext: WorkScopeContext;      // 현재 미션 WorkArea (실행 시 주입)
}) => ({
  stream: (
    entryInput: string,
    ctx: Omit<AgentRuntimeContext, 'coordinationCount' | 'sessionStartedAt'>,
    declarationId?: string,
  ) => AsyncGenerator<WorkflowStreamEvent>,

  run: (
    entryInput: string,
    ctx: Omit<AgentRuntimeContext, 'coordinationCount' | 'sessionStartedAt'>,
  ) => Promise<GuardedWorkflowResult>,
})
```

---

## SDK 비교 — OpenAI Agents vs Strands

도메인 계약(`WorkflowDeclaration`, `AgentDefinition`, `WorkflowStreamEvent`, `WorkflowObservation`, `MCPServerConfig`)은 양쪽에서 동일하다.  
SDK 차이는 어댑터 레이어(`adapters/outbound/framework/`)에서만 나타난다.

| 항목 | OpenAI Agents SDK (`@openai/agents`) | Strands Agents SDK (`@strands-agents/sdk`) |
|---|---|---|
| MCP 연결 | `Agent({ mcpServers: [MCPServerStdio, ...] })` | `Agent({ tools: [new McpClient(...), ...] })` |
| 에이전트 라우팅 | `handoff(agent)` + `handoffs[]` | `Graph({ edges })` / `Swarm({ nodes, start })` |
| 결정적 DAG | 직접 지원 없음 (handoff 체인) | `Graph` (명시적 DAG) |
| 동적 라우팅 | `handoff()` + LLM 판단 | `Swarm` (model-driven) |
| 모델 선택 | `model` 문자열 (OpenAI 전용) | `BedrockModel` / `OpenAIModel` (multi-provider) |
| 관찰 수집 | `TracingProcessor` (글로벌 훅) | `stream()` 이벤트 직접 소비 |
| 출력 검증 | `OutputGuardrail` | `structuredOutputSchema` (Zod) |
| Streaming API | `run(agent, input, { stream: true })` → AsyncIterable | `agent.stream(input)` → AsyncGenerator |
| TriggerCondition 대응 | `input_filter` / human-in-the-loop | `Graph` edge / `Swarm` routing |
| 진입점 | `createOpenAIWorkflowEngine()` (engine.ts) | `createStrandsWorkflowEngine()` (engine.ts) |
| 어댑터 경로 | `adapters/outbound/framework/openai-agents/` | `adapters/outbound/framework/strands/` |

---

## 구현 순서

**협력 1·2·3 — 선언·동기화·조정 도메인 (1–6):**

| 단계 | 항목 | 협력 |
|---|---|---|
| 1 | `WorkflowSpec` VO (`TriggerCondition`, `ContextStrategy`) | 1 선언 |
| 2 | `ExecutionPolicy` VO + `HandoffSpec` VO | 1 선언 |
| 3 | `WorkflowArtifacts` VO + `artifactsFor()` | 1 선언 |
| 4 | `WorkflowDeclaration` AR + 도메인 함수 | 1 선언 |
| 5 | `AgentDefinition` AR + `resolvedInstructions()` | 2 동기화 |
| 6 | `HarnessMetricConfig` VO + `WorkArea` VO | 3 조정 |

**협력 1·2·3 — 애플리케이션 계층 (7–9):**

| 단계 | 항목 | 협력 |
|---|---|---|
| 7 | `DeclareWorkflow`, `AdjustWorkflowSpec`, `AdjustWorkflowPolicy` 포트 + use case | 1·3 |
| 8 | `DefineAgent`, `SyncAgentConfiguration`, `ConfigureHarnessMetrics` 포트 + use case | 2·3 |
| 9 | Repository 포트 전체 + in-memory 구현 (테스트용) | 공통 |

**협력 4 — 실행 관찰 도메인 + 어댑터 (10–12):**

| 단계 | 항목 | 이유 |
|---|---|---|
| 10 | `WorkflowObservation` VO + `WorkflowQualityProfile` AR | 협력 4의 데이터 모델 |
| 11 | `HarnessSignalGateway` outbound port 정의 | 기존 파이프라인 연결 계약 |
| 12 | `quality-observer.ts` TracingProcessor + `RecordWorkflowObservation` use case | SDK span 자동 수집 |

**협력 5 — 품질 진단 도메인 + 어댑터 (13–15):**

| 단계 | 항목 | 이유 |
|---|---|---|
| 13 | `QualitySignal` VO + `assessQuality()` | 관찰 → 신호 집계 핵심 계산 |
| 14 | `ModuleIntensity` VO + `QualityHeatmap` VO + `computeHeatmap()` | 모듈 집중도 계산 |
| 15 | `HarnessQualityDashboard` AR + `ComputeQualityHeatmap` use case | 진단 결과 관리 진입점 |

**협력 6 — 개선 순환 도메인 + 어댑터 (16–20):**

| 단계 | 항목 | 이유 |
|---|---|---|
| 16 | `ImprovementPolicy` VO + `autoApplyEligible()` | 자동화 제어 없이 규칙 적용은 위험 |
| 17 | `ImprovementProposal` Entity + `proposeImprovements()` (Correctness 규칙 우선) | Fowler: computational sensor부터 |
| 18 | `ProposeImprovement` + `AutoApplyImprovement` use case | 자동 순환 완성 |
| 19 | `AppliedImprovement` VO + `ApplyImprovement` + `RollbackImprovement` use case | 안전망 + 이력 |
| 20 | `QualityGate` VO + `quality-gate-adapter.ts` + `improvement-applier.ts` | Harness Behavior·Safety·Efficiency 규칙 |

**OpenAI Agents SDK 어댑터 계층 (21–24):**

| 단계 | 항목 | 이유 |
|---|---|---|
| 21 | `openai-agents/types.ts` — 런타임 컨텍스트 타입 | 어댑터 전체 공유 기반 |
| 22 | `openai-agents/mcp-server-registry.ts` + `agent-factory.ts` | MCPServerStdio/Http 이중 지원 + Agent clone 패턴 |
| 23 | `openai-agents/handoff-builder.ts` + `context-filter.ts` + `execution-policy-guard.ts` | handoff() 라우팅 + SLA 강제 |
| 24 | `openai-agents/workflow-runner.ts` + `compile-workflow.ts` + `engine.ts` (createOpenAIWorkflowEngine) | streaming 실행 + 진입점 완성 |

**Strands Agents SDK 어댑터 계층 (25–28):**

| 단계 | 항목 | 이유 |
|---|---|---|
| 25 | `strands/types.ts` + `strands/model-registry.ts` | StrandsModelConfig + BedrockModel/OpenAIModel 선택 기반 |
| 26 | `strands/mcp-client-registry.ts` + `strands/agent-factory.ts` | McpClient → tools 전달 방식 + Agent 생성 |
| 27 | `strands/workflow-builder.ts` (Graph/Swarm) + `strands/workflow-runner.ts` | TriggerCondition → 오케스트레이션 분기 + streaming |
| 28 | `strands/quality-observer.ts` + `strands/compile-workflow.ts` + `engine.ts` 업데이트 (createStrandsWorkflowEngine) | 관찰 수집 + Strands 진입점 추가 |

**UI 연결 계층 (29):**

| 단계 | 항목 | 이유 |
|---|---|---|
| 29 | React adapter (`agent-preset-ui-action.ts`) | preset.jsx·workspace.jsx UI 이벤트 연결 |

---

## 하네스 품질 지표 설정 참조

이 feature의 `HarnessMetricConfig`는 `resources/harness/metrics.md`에 정의된 지표를 활성화·비활성화한다.  
지표 수집 파이프라인은 기존 모듈이 담당한다.

```
resources/harness/
  guideline.md   — 하네스 엔지니어링 지표 분류 (4개 게이트)
  metrics.md     — Collab 모듈별 지표 정의 (데이터 출처 + 집계 방법)

features/agent-runtime/
  domain/preset/
    harness-metric-config.ts  — 어떤 지표를 모니터링할지 설정
    
services/reporting/              — 지표 수집 파이프라인 (이 feature 범위 밖)
services/provenance/             — 지표 집계 + QualityCard 생성 (이 feature 범위 밖)
```

| 게이트 | mod | 지표 수 | 대표 지표 |
|---|---|---|---|
| Correctness | DOCS | 7 | compile_errors, fallback_ids, anchor_content_hash_changed |
| Correctness | MISSION | 6 | hierarchy_diagnostics, inferred_edge_ratio, clean_deploy_ratio |
| Correctness | GOAL | 4 | completion_ratio, rejected_ratio, workspace_materialization_failure |
| Correctness | WORKFLOW | 3 | needs_review_ratio, proposal_validation_failures, alias_normalization_failures |
| Harness Behavior | MISSION | 3 | lineage_depth, pre_deploy_goal_edits |
| Harness Behavior | GOAL | 3 | waiting_feedback_count, avg_steps_per_goal |
| Harness Behavior | WORKFLOW | 4 | avg_prompt_runs_per_step, avg_evidence_per_step, interaction_kind_distribution |
| Safety | MISSION | 1 | sequence_cycle |
| Safety | WORKFLOW | 2 | feedback_resolution_rate, evidence_missing_refs_ratio |
| Efficiency | DOCS | 1 | compile_time_ms |
| Efficiency | GOAL | 2 | feedback_resolution_time_ms, no_adjustment_completion_ratio |
| Efficiency | WORKFLOW | 2 | no_adjustment_step_ratio |

---

## 캡슐화 구조

`features/agent-runtime`는 헥사고날 아키텍처로 캡슐화된다. 외부에서 이 모듈을 사용할 때는 root barrel이 아니라 목적별 public subpath를 참조한다. `index.ts`는 feature boundary marker만 공개하고, 도메인 내부 함수와 use case factory를 다시 노출하지 않는다.

### 진입점

| 파일 | 역할 | 포함 내용 |
|---|---|---|
| `index.ts` | Feature boundary marker | `AGENT_RUNTIME_FEATURE_ID`, type-only public facade |
| `inbound.ts` | Inbound port contract | 외부 orchestrator가 호출하는 use-case port type |
| `read-model.ts` | Read/projection contract | runtime output, trace, context/handoff, driver read type |
| `composition/index.ts` | Composition contract | feature 내부 use-case/adapter 조립 entry |

### Composition Root (engine.ts)

`createAgentComposition(gateway)`가 In-Memory 구현체를 직접 생성하고 모든 use case를 조립한다.

```typescript
import { createAgentComposition } from './engine.js';
import type { HarnessSignalGateway } from './engine.js';

// 프로토타입: stub gateway (빈 응답)
const stubGateway: HarnessSignalGateway = {
  fetchSignals: async () => [],
};

const agent = createAgentComposition(stubGateway);

// 런타임 A: 설정 UI 액션
agent.defineAgent.conduct({ id: 'spec', tier: 'team', name: 'Spec', role: '요구사항 분석' });
agent.declareWorkflow.conduct({ id: 'spec-code', fromAgentId: 'spec', toAgentId: 'code', handoff: { ... } });

// 런타임 B: 품질 향상 루프 (Worker Thread에서 호출)
agent.recordWorkflowObservation.conduct({ declarationId: 'spec-code', observation: { ... } });
await agent.computeQualityHeatmap.conduct({});
```

`AgentComposition` 타입이 런타임 A·B 각 use case를 명시적으로 구분한다.

### In-Memory Repository 구현체

| 파일 | 구현 포트 | 영속성 | 전환 조건 |
|---|---|---|---|
| `in-memory-agent-definition-repository.ts` | `AgentDefinitionRepository` | 없음 | localStorage (설정 보존 필요 시) |
| `in-memory-workflow-declaration-repository.ts` | `WorkflowDeclarationRepository` | 없음 | localStorage (설정 보존 필요 시) |
| `in-memory-harness-metric-config-repository.ts` | `HarnessMetricConfigRepository` | 없음 → DEFAULT_HARNESS_METRICS 초기화 | localStorage |
| `in-memory-workflow-quality-profile-repository.ts` | `WorkflowQualityProfileRepository` | 없음 (손실 허용) | IndexedDB (번들러 도입 후) |
| `in-memory-harness-quality-dashboard-repository.ts` | `HarnessQualityDashboardRepository` | 없음 (재계산 가능) | 서버 DB |

포트(`AgentDefinitionRepository` 등) 인터페이스는 변경 없이 구현체만 교체한다.

### 모듈 경계 규칙

```
금지: domain/ + application/ 에서 features/conversation, features/goal import
허용: adapters/outbound/framework/openai-agents/ 에서 @openai/agents (SDK)
허용: adapters/outbound/framework/strands/ 에서 @strands-agents/sdk (SDK)
허용: adapters/outbound/framework/strands/ 에서 @modelcontextprotocol/sdk (MCP transport)
허용: engine.ts 에서 adapters/ 직접 생성 (Composition Root)
금지: engine.ts 외부에서 InMemory* 직접 인스턴스화
```
