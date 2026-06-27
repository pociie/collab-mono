# AI 에이전트 채팅 오케스트레이터 구조

대시보드에서 선택된 미션을 기반으로 팀/개인 에이전트 설정을 사용하여 실시간 AI 워크플로를 실행하는 오케스트레이터 채팅 구조를 정의한다.

> **선행 완료 항목 (`micro-service-components.md` 참조):**
> - Phase 1–5 EventBus, Dapr pubsub, feature-workspace 통합 완료
> - chat ↔ workspace 이벤트 동기화 (`WorkflowAdjustmentSettled`) 완료
> - workspace NestJS REST 서버 (port 3002), team NestJS REST 서버 완료
> - personal-settings YAML 저장/로드 완료

---

## 1. 현재 상태와 문제 정의

### 완료된 것

```
infrastructure
  ✅ EventBus (Dapr pubsub) — chat ↔ workspace 이벤트 동기화
  ✅ feature-workspace 단일 헥사고날 모듈 (@collab/feature-workspace)
  ✅ apps/services/workspace-api — NestJS REST (port 3002)
  ✅ apps/services/team-api — NestJS REST (team YAML 읽기/개인 설정 YAML 저장)
  ✅ Mission/Goal DTO 계약 정의 (WorkspaceDataMissionDto, WorkspaceDataGoalDto)

features/agent-runtime 도메인 (이미 구현됨, 수정 없음)
  ✅ AgentDefinition (tier: 'team'|'personal', role, scope[], instructions, skills, mcps)
  ✅ WorkflowDeclaration (fromAgentId, toAgentId, spec, policy, handoff, artifacts)
  ✅ ExecutionPolicy (maxSessionWait, maxCoordination)
  ✅ WorkflowSpec (trigger: TriggerCondition, context: ContextStrategy, autoRoute)
  ✅ requiresApproval() — spec.trigger === 'approval_required'
  ✅ AgentDefinitionRepository 포트 (application/ports/outbound/repositories.ts)
  ✅ WorkflowDeclarationRepository 포트 (application/ports/outbound/repositories.ts)
  ✅ SyncAgentConfiguration use-case
  ✅ BUILT_IN_WORK_AREAS (plan|design|front|back|data|devops|review|doc)
  ✅ 14개 use-case (declare-workflow, define-agent, apply-improvement, execute-workflow 등)

features/conversation 도메인 (이미 구현됨, 수정 없음)
  ✅ Channel (mode: realtime|comment|sequential|concurrent)
  ✅ WorkflowDefinition (steps: WorkflowStep[], agentKind, instructions, dependsOn)
  ✅ PlanExecution (lifecycle: proposed→confirmed→conducting→concluded)
  ✅ AdjustmentSurface (CoordinationKind, blocking, options)
  ✅ WorkflowRegistry 포트 (findDefinition(workflowId))
  ✅ InstructionProcessor 포트 (conductPlan(execution, recipe, memory, handle))
  ✅ bindWorkflowToChannel(channel, workflow) — concurrent 채널 전용
  ✅ ExecuteWorkflow 포트 (stream / run)
  ✅ WorkflowExecutionEngine 포트 (OpenAI / Strands adapter)
  ✅ create-goal-workflow-registry.ts — goal ACL 어댑터 (chat/adapters/outbound/goal/)

workspace UI (이미 구현됨, 데이터 연결만 필요)
  ✅ WorkspaceBoard.client.tsx — selectedMissionId 연결, 레이아웃 전환, 드로어/모달
  ✅ OrchestratorChat.client.tsx — WebSocket chat 세션, 미션 요약 표시
  ✅ WorkflowAgentPanel.tsx — 패널 구조 완성 (STATIC_FLOWS 하드코딩 상태)
  ✅ ActiveAgentPanel.tsx — 패널 구조 완성 (STATIC AGENT_META 하드코딩 상태)
  ✅ 3가지 레이아웃 모드 (execution/focus/review) panel 분할 완성
  ✅ missionFromEditor 플래그로 dashboard → workspace 진입 경로 존재

preset 페이지 (이미 구현됨, 서버 연동만 필요)
  ✅ apps/web/react/src/pages/preset/ — 에이전트/하네스/개인 설정 UI 완성
  ✅ preset-store.ts — teamAgents, personalAgents, harnessFlows, modelAuth (메모리 전용)
  ✅ HarnessFlow.markdown — .md 형식 워크플로 표현 생성 (makeMarkdown 함수)
  ✅ HarnessFlow.limits — maxSessionWait, maxCoordination, triggerLimit, contextLimit
  ✅ BUILT_IN_WORK_AREAS — features/agent-runtime 도메인과 동일 정의

data
  ✅ 팀 설정: Obsidian vault collab/settings/{teams,users,memberships,projects,work-areas}.collab.yaml
  ✅ 개인 설정: collab/settings/personal-settings.collab.yaml
```

### 남은 것 (이 문서의 구현 대상)

```
agent settings 영속화
  ❌ AgentDefinition 저장 없음 — preset-store.ts 메모리 전용 (앱 재시작 시 초기화)
  ❌ agents.collab.yaml 미존재 — team-obsidian.adapter가 AgentDefinitionRepository 미구현
  ❌ HarnessFlow → WorkflowDeclaration 변환/저장 경로 없음
  ❌ 팀 에이전트 정책 (allowModelOverride, allowInstructionAppend) 미저장
  ❌ 개인 에이전트 오버라이드 미저장

workflow 생성 (features/agent-runtime use-case)
  ❌ GenerateWorkflowPlan use-case 미구현 — features/agent-runtime에 없음
  ❌ WorkflowAIClient 아웃바운드 포트 미구현 — features/agent-runtime/application/ports/outbound/에 없음
  ❌ WorkflowPlannerPrompt 미구현 — 설정 전체 → structured LLM output 경로 없음

AI 클라이언트 계층 (apps/web/react)
  ❌ WorkflowAIClient 어댑터 미구현 (Anthropic/OpenAI/Ollama)
  ❌ ModelProvider 설정 + 클라이언트 팩토리 없음

workflow 병합/검증 (apps/web/react)
  ❌ WorkflowMerger (WorkflowPlan + settings → MergedWorkflowStep[]) 미구현
  ❌ WorkflowValidator (DAG + scope + HarnessMetrics) 미구현
  ❌ MissionWorkflowRegistry 어댑터 미구현 (features/conversation WorkflowRegistry 포트 구현)
  ❌ to-workflow-definition.ts 미구현 (MergedWorkflowStep → WorkflowDefinition)

React 상태 관리
  ❌ useWorkflowStore 미구현 (WorkflowPlan, goalStatusMap, adjustmentHistory)
  ❌ goalStatusMap — ExecutionEvent에서 Goal 상태 실시간 업데이트 없음

채팅 기반 실시간 워크플로 조정
  ❌ 채팅 의도 분류 없음 (classifyIntent — 브라우저 측)
  ❌ parse_workflow_modification WebSocket 메시지 타입 없음
  ❌ WorkflowDiffBubble 컴포넌트 없음 (채팅 내 diff 확인 + 수락/거부)

workspace live 연결
  ❌ WorkflowAgentPanel STATIC_FLOWS → useWorkflowStore.workflowSteps 교체 필요
  ❌ ActiveAgentPanel STATIC AGENT_META → 실제 AgentDefinition[] 교체 필요
  ❌ OrchestratorChat — goal 전환 시 systemPrompt 주입 경로 없음
```

---

## 2. 도메인 경계와 책임 분리

### 핵심 원칙

```
features/agent-runtime          WorkflowPlan 생성 책임 소유 (GenerateWorkflowPlan use-case)
                        WorkflowAIClient 아웃바운드 포트 정의
                        AgentDefinition / WorkflowDeclaration 관리

features/conversation           실행 채널 + 지시 처리 책임 소유
                        WorkflowRegistry 포트 정의 (findDefinition만 알고 있음)
                        MergedWorkflowStep / WorkflowPlan을 절대 알지 못함

apps/web/react          features/agent-runtime + features/conversation를 조합하는 컴포지션 루트
  lib/ai/               WorkflowAIClient 포트 구현 (Anthropic/OpenAI/Ollama)
  application/workflows/ WorkflowMerger, WorkflowValidator
                         MissionWorkflowRegistry (features/conversation 포트 구현, 웹 앱 레이어)
                         to-workflow-definition.ts (MergedWorkflowStep → WorkflowDefinition 변환)
  stores/               useWorkflowStore (React 클라이언트 상태)
  pages/preset/         기존 UI 유지, 서버 동기화 추가
```

### 계층별 파일 배치

```
features/agent-runtime/
  application/
    use-cases/
      generate-workflow-plan-use-case.ts  ← 신규: WorkflowPlan 생성 (C-1)
    ports/outbound/
      repositories.ts                     ← 기존 유지
      workflow-execution-engine.ts        ← 기존 유지
      workflow-ai-client.ts               ← 신규: WorkflowAIClient 포트 (C-1)
      workflow-ai-client-schema.ts        ← 신규: WorkflowPlan JSON Schema (LLM 구조화 출력)

apps/services/team-api/                       ← NestJS REST (port 3001)
  store/
    team-obsidian.adapter.ts              ← 수정: agents.collab.yaml 읽기/쓰기 추가
    personal-settings.service.ts          ← 수정: workflowOverrides 추가
  team.controller.ts                      ← 수정: 4개 엔드포인트 추가
  contracts/
    agent-settings.ts                     ← 신규: DTO + WorkflowPlan + WorkflowModification

apps/web/react/src/
  lib/ai/                                 ← 신규: AI 클라이언트 계층 (Phase I)
    workflow-ai-client.ts                 ← WorkflowAIClient 인터페이스 (포트 재수출)
    model-provider.config.ts              ← ModelProvider 설정 + 팩토리
    providers/
      anthropic.client.ts                 ← AnthropicWorkflowAIClient
      openai.client.ts                    ← OpenAIWorkflowAIClient
      ollama.client.ts                    ← OllamaWorkflowAIClient

  application/workflows/
    merge-workflow.ts                     ← 신규: WorkflowPlan + settings → MergedWorkflowStep[]
    workflow-validator.ts                 ← 신규: DAG + scope + HarnessMetrics 검증
    mission-workflow-registry.ts          ← 신규: MissionWorkflowRegistry (WorkflowRegistry 포트 구현)
    to-workflow-definition.ts             ← 신규: MergedWorkflowStep → WorkflowDefinition
    workflow-modification.ts              ← 신규: WorkflowModification 타입 + applyModification
    use-workflow-context.ts               ← 신규: 생성 트리거 + 서버 데이터 조합 훅
    intent-classifier.ts                  ← 신규: classifyIntent() (패턴 매칭, LLM 불필요)
    use-workflow-context.ts               ← 신규: 서버 데이터 병렬 조회 + 생성 트리거

  stores/
    useWorkflowStore.ts                   ← 신규: WorkflowPlan + GoalStatus + 조정 이력

  pages/preset/
    store/preset-store.ts                 ← 수정: teamAgentPolicies + hydrateFromServer
    preset-slots.tsx                      ← 수정: 마운트 시 서버 hydrate

  pages/workspace/components/
    chat/WorkflowDiffBubble.tsx           ← 신규: diff 렌더링 + 수락/거부
    chat/OrchestratorChat.client.tsx      ← 수정: classifyIntent + parse_modification WS 메시지
```

### 의존 방향 — 허용 경계

```
features/agent-runtime/domain, application
  → WorkflowAIClient 포트만 정의 (어댑터 구현 모름)
  ← apps/web/react/lib/ai/ 어댑터가 포트를 구현 (역방향 주입)

features/conversation/domain, application
  → WorkflowRegistry 포트만 정의 (MissionWorkflowRegistry 구현 모름)
  ← apps/web/react/application/workflows/mission-workflow-registry.ts 구현

apps/web/react/application/workflows/
  → features/agent-runtime 포트 (GenerateWorkflowPlan 인바운드 포트) 호출
  → features/conversation 포트 (WorkflowRegistry, WorkflowDefinition 타입) 참조
  ← WorkflowAIClient 구현체를 lib/ai/ 에서 주입받음

금지 방향:
  features/conversation/domain or application → MergedWorkflowStep, WorkflowPlan 참조 금지
  features/agent-runtime/domain or application → features/conversation 타입 참조 금지
  features/conversation/adapters/outbound/goal/ 기존 ACL 어댑터 수정 금지 (goal 경로 유지)
```

### WorkAreaRole — 정렬 기준

```
BUILT_IN_WORK_AREAS.id (WorkAreaRole) — workflow 생성/병합의 기준
  plan    design    front    back    data    devops    review    doc

SCOPE_META 주의: spec, test, refactor → UI 전용 (agents.collab.yaml 저장 불가)

WorkAreaRole → features/conversation AgentKind 매핑 (to-workflow-definition.ts):
  plan         → 'spec'
  design       → 'design'
  front, back  → 'code'
  data, devops, review → 'qa'
  doc          → 'doc'
```

---

## 3. 데이터 계약 정의

### 3-1. 팀 에이전트 설정 (`agents.collab.yaml`)

```yaml
kind: collab-agents
version: 1
defaultModel: gpt-4o
modelProviders:
  - id: anthropic
    kind: anthropic
    baseUrl: https://api.anthropic.com/v1
    models: [claude-opus-4-8, claude-sonnet-4-6, claude-haiku-4-5-20251001]
  - id: openai
    kind: openai
    models: [gpt-4o, gpt-4o-mini]
  - id: ollama-local
    kind: ollama
    baseUrl: http://localhost:11434/v1
    models: [llama3.2, qwen2.5-coder, mistral]
agents:
  - id: plan-agent
    role: plan
    tier: team
    name: Plan Agent
    scope: [plan]
    instructions: |
      요구사항을 구조화된 형태로 분석하세요.
      누락된 비기능 요구사항을 명시적으로 도출하세요.
    skills: [prd-template, user-story, gap-analysis]
    mcps: [Notion API, Linear]
    initScript: ''
    policy:
      allowModelOverride: true
      allowInstructionAppend: true
      requiresApproval: false
      preferredModel: claude-sonnet-4-6
      preferredProvider: anthropic
workflows:
  - id: plan-to-back
    from: plan-agent
    to: back-agent
    spec:
      trigger: approval_required
      context: recent_outputs
      autoRoute: false
    policy:
      maxSessionWait: 4h
      maxCoordination: 3
    markdown: |
      # plan-agent -> back-agent
      ## Limits
      - 트리거 제한: 사용자 승인 후
      - 세션 대기 시간 제한: 4시간
```

### 3-2. TypeScript 계약 (`services/team-contracts/contracts/agent-settings.ts`)

```typescript
import type { AgentDefinition, WorkflowDeclaration } from '@collab/feature-agent';

export interface TeamAgentPolicy {
  allowModelOverride: boolean;
  allowInstructionAppend: boolean;
  requiresApproval: boolean;
  preferredModel: string;
  preferredProvider?: string;          // 'anthropic' | 'openai' | 'ollama-local' | ...
}

export interface CollabAgentEntry {
  agent: AgentDefinition;
  policy: TeamAgentPolicy;
}

export interface ModelProvider {
  id: string;
  kind: 'anthropic' | 'openai' | 'ollama';
  baseUrl?: string;                    // Ollama 또는 프록시 URL 오버라이드 시
  models: string[];
}

export interface TeamAgentSettingsDto {
  teamId: string;
  defaultModel: string;
  modelProviders: ModelProvider[];
  entries: CollabAgentEntry[];
  declarations: WorkflowDeclaration[];
}

export type WorkAreaRole = 'plan' | 'design' | 'front' | 'back'
                         | 'data' | 'devops' | 'review' | 'doc';

export interface PersonalAgentOverride {
  agentRole: WorkAreaRole;
  preferredModel?: string;
  preferredProvider?: string;
  additionalInstructions?: string;
}

export interface ModelAuthEntry {
  providerId: string;                  // ModelProvider.id와 매핑
  apiKey?: string;
  baseUrl?: string;                    // 개인 Ollama 주소 등 오버라이드
  organization?: string;
}

export interface PersonalAgentSettingsDto {
  userId: string;
  overrides: PersonalAgentOverride[];
  modelAuth: ModelAuthEntry[];
}

// ── WorkflowAIClient 포트 타입 ────────────────────────────────────────
// features/agent-runtime/application/ports/outbound/workflow-ai-client.ts 에서 정의
// 여기서는 참조용으로만 기술

export interface WorkflowAIClientInput {
  system: string;
  user: string;
  schema: Record<string, unknown>;    // JSON Schema
  model?: string;
  provider?: string;
}

// ── WorkflowPlan — GenerateWorkflowPlan use-case 출력 ─────────────────

export type WorkflowPlanTrigger = 'always' | 'upstream_complete' | 'approval_required';
export type WorkflowPlanGate    = 'auto' | 'confirm';

export interface WorkflowPlanStep {
  goalId:         string;
  agentId:        string;
  agentRole:      WorkAreaRole;
  parallelWith:   string[];
  trigger:        WorkflowPlanTrigger;
  decisionGate:   WorkflowPlanGate;
  harnessFlowId?: string;
  reasoning:      string;
}

export interface WorkflowWarning {
  kind:    'scope_gap' | 'no_harness_flow' | 'low_confidence' | 'cycle_detected';
  message: string;
  goalId?: string;
}

export interface WorkflowPlan {
  missionId:   string;
  generatedAt: string;
  source:      'llm' | 'fallback' | 'manual';
  reasoning:   string;
  steps:       WorkflowPlanStep[];
  confidence:  number;
  risks:       string[];
  warnings:    WorkflowWarning[];
}

// ── MergedWorkflowStep — WorkflowMerger 출력 ─────────────────────────

export type WorkflowValidationStatus = 'approved' | 'approval_required' | 'blocked';

export interface MergedWorkflowStep {
  goalId:            string;
  goalTitle:         string;
  agentRole:         WorkAreaRole;
  agentId:           string;
  model:             string;
  provider:          string;
  systemPrompt:      string;
  trigger:           WorkflowPlanTrigger;
  requiresApproval:  boolean;
  maxCoordination:   number;
  parallelWith:      string[];
  validationStatus:  WorkflowValidationStatus;
  isModelOverridden: boolean;
  policySource:      'team' | 'personal';
}

// ── StepContextDto — WebSocket parse_workflow_modification 메시지에 포함 ──

export interface StepContextDto {
  goalId:    string;
  goalTitle: string;
  agentId:   string;
  agentRole: WorkAreaRole;
  index:     number;
}
```

### 3-3. WorkflowModification — 채팅 조정 타입

```typescript
// apps/web/react/src/application/workflows/workflow-modification.ts

export type WorkflowModification =
  | { kind: 'reorder';           goalId: string; newIndex: number }
  | { kind: 'set_parallel';      goalId1: string; goalId2: string }
  | { kind: 'unset_parallel';    goalId: string }
  | { kind: 'toggle_approval';   goalId: string; requiresApproval: boolean }
  | { kind: 'change_agent';      goalId: string; newAgentId: string }
  | { kind: 'append_instruction';goalId: string; text: string }
  | { kind: 'change_model';      goalId: string; model: string; provider?: string }
  | { kind: 'remove_step';       goalId: string };

export function applyModification(
  steps: MergedWorkflowStep[],
  mod: WorkflowModification,
): MergedWorkflowStep[] {
  switch (mod.kind) {
    case 'reorder': {
      const idx = steps.findIndex(s => s.goalId === mod.goalId);
      if (idx < 0) return steps;
      const next = [...steps];
      const [item] = next.splice(idx, 1);
      next.splice(mod.newIndex, 0, item);
      return next;
    }
    case 'set_parallel': return steps.map(s =>
      s.goalId === mod.goalId1 ? { ...s, parallelWith: [...s.parallelWith, mod.goalId2] }
      : s.goalId === mod.goalId2 ? { ...s, parallelWith: [...s.parallelWith, mod.goalId1] }
      : s
    );
    case 'toggle_approval': return steps.map(s =>
      s.goalId === mod.goalId
        ? { ...s, requiresApproval: mod.requiresApproval,
            validationStatus: mod.requiresApproval ? 'approval_required' : 'approved' }
        : s
    );
    case 'append_instruction': return steps.map(s =>
      s.goalId === mod.goalId
        ? { ...s, systemPrompt: s.systemPrompt + '\n' + mod.text }
        : s
    );
    case 'change_model': return steps.map(s =>
      s.goalId === mod.goalId
        ? { ...s, model: mod.model, provider: mod.provider ?? s.provider,
            isModelOverridden: true, policySource: 'personal' }
        : s
    );
    case 'remove_step': return steps.filter(s => s.goalId !== mod.goalId);
    default: return steps;
  }
}
```

### 3-4. 개인 설정 확장 (`personal-settings.collab.yaml`)

```yaml
kind: collab-personal-settings
version: 1
settings:
  - userId: test.collab
    activeTeamId: product
    activeProjectId: collab-app
    assignedWorkAreaIds: []
    workflowOverrides:
      - agentRole: plan
        preferredModel: claude-sonnet-4-6
        preferredProvider: anthropic
        additionalInstructions: "간결하게 작성하세요"
    modelAuth:
      - providerId: anthropic
        apiKey: "sk-ant-..."
      - providerId: openai
        apiKey: "sk-..."
      - providerId: ollama-local
        baseUrl: "http://my-ollama:11434/v1"
```

---

## 4. Phase A — 에이전트 설정 서비스 계층

**목표**: `features/agent-runtime` 포트를 구현해 팀/개인 에이전트 설정과 WorkflowDeclaration을 Obsidian vault에서 읽고 쓰는 경로 완성

### 수정 파일 목록

**`apps/services/team-api/store/team-obsidian.adapter.ts`** 수정

기존 5개 YAML에 `agents.collab.yaml` 추가:

```typescript
const [teamsRaw, usersRaw, membershipsRaw, projectsRaw, workAreasRaw, agentsRaw] =
  await Promise.all([
    this.tryReadYaml('collab/settings/teams.collab.yaml'),
    this.tryReadYaml('collab/settings/users.collab.yaml'),
    this.tryReadYaml('collab/settings/memberships.collab.yaml'),
    this.tryReadYaml('collab/settings/projects.collab.yaml'),
    this.tryReadYaml('collab/settings/work-areas.collab.yaml'),
    this.tryReadYaml<CollabAgentsFile>('collab/settings/agents.collab.yaml'),
  ]);

const agentEntries: CollabAgentEntry[] = agentsRaw?.agents ?? [];
const declarations: WorkflowDeclaration[] = agentsRaw?.workflows ?? [];
const modelProviders: ModelProvider[] = agentsRaw?.modelProviders ?? [];
```

쓰기 경로:
```typescript
async writeAgentSettings(dto: TeamAgentSettingsDto): Promise<void> {
  const file: CollabAgentsFile = {
    kind: 'collab-agents', version: 1,
    defaultModel: dto.defaultModel,
    modelProviders: dto.modelProviders,
    agents: dto.entries,
    workflows: dto.declarations,
  };
  await this.client.writeFile('collab/settings/agents.collab.yaml', stringify(file));
}
```

**`apps/services/team-api/store/personal-settings.service.ts`** 수정

```typescript
interface CollabPersonalSettings {
  userId: string;
  activeTeamId: string;
  activeProjectId: string;
  assignedWorkAreaIds: string[];
  slotPluginMap?: Record<string, string[]>;
  workflowOverrides?: PersonalAgentOverride[];
  modelAuth?: ModelAuthEntry[];
}
```

**`apps/services/team-api/team.controller.ts`** — 4개 엔드포인트 추가:

```typescript
@Get('agent-settings')
getAgentSettings(@Query('teamId') teamId: string): Promise<TeamAgentSettingsDto>

@Patch('agent-settings')
updateAgentSettings(@Query('teamId') t: string, @Body() body: Partial<TeamAgentSettingsDto>)

@Get('personal-agent-settings')
getPersonalAgentSettings(@Query('userId') userId: string): Promise<PersonalAgentSettingsDto>

@Patch('personal-agent-settings')
updatePersonalAgentSettings(@Query('userId') u: string, @Body() body: Partial<PersonalAgentSettingsDto>)
```

---

## 5. Phase B — Preset 페이지 서버 동기화

**목표**: 기존 preset 페이지의 인메모리 상태를 API와 동기화. 새 UI를 만들지 않는다.

### preset-store 기존 타입 ↔ 서버 타입 매핑

```
preset-store.ts (UI)                   services/team-contracts/contracts (전송)
─────────────────────────────          ─────────────────────────────────────
Agent { id, name, color, icon,    ↔   CollabAgentEntry {
  role, scope[], instructions,           agent: AgentDefinition,
  skills[], mcps[], script, enabled }    policy: TeamAgentPolicy }

HarnessFlow { from, to,           ↔   WorkflowDeclaration {
  limits, autoShare, markdown }          spec, policy }
```

**`apps/web/react/src/pages/preset/store/preset-store.ts`** 수정

기존 타입 유지, 아래 필드 추가:
```typescript
interface PresetStore {
  teamAgentPolicies: Map<string, TeamAgentPolicy>;   // agentId → policy
  modelProviders: ModelProvider[];                   // agents.collab.yaml에서 로드
  settingsLoaded: boolean;
  isSaving: boolean;
  hydrateFromServer(team: TeamAgentSettingsDto, personal: PersonalAgentSettingsDto): void;
  saveTeamSettings(teamId: string): Promise<void>;
  savePersonalSettings(userId: string): Promise<void>;
}
```

**`apps/web/react/src/pages/preset/preset-slots.tsx`** 수정

```typescript
const { data: teamSettings }     = useTeamAgentSettings(activeTeamId);
const { data: personalSettings } = usePersonalAgentSettings(currentUserId);

useEffect(() => {
  if (teamSettings && personalSettings) hydrateFromServer(teamSettings, personalSettings);
}, [teamSettings, personalSettings]);
```

팀 에이전트 카드에 `TeamAgentPolicy` 표시 추가 (`allowModelOverride`, `requiresApproval`).
개인 탭에서 팀 정책 `allowModelOverride: false` 시 모델 선택 비활성화.

---

## 6. Phase C — features/agent-runtime WorkflowGenerator + 웹 앱 병합 레이어

**목표**: WorkflowPlan 생성 책임은 `features/agent-runtime`가 갖는다. 병합/검증은 웹 앱 레이어에서 처리한다.

### C-1: GenerateWorkflowPlan — features/agent-runtime use-case

WorkflowPlan 생성은 에이전트 도메인의 책임이다. `features/agent-runtime/application/` 내에 새 use-case와 포트를 추가한다.

**신규 아웃바운드 포트: `features/agent-runtime/application/ports/outbound/workflow-ai-client.ts`**

```typescript
// features/agent-runtime는 구체 AI SDK를 모른다 — 포트만 정의

export interface WorkflowAIClientInput {
  system: string;
  user: string;
  schema: Record<string, unknown>;   // JSON Schema for structured output
  model?: string;
  provider?: string;
}

export interface WorkflowAIClient {
  generateStructured<T>(input: WorkflowAIClientInput): Promise<T>;
}
```

**신규 use-case: `features/agent-runtime/application/use-cases/generate-workflow-plan-use-case.ts`**

```typescript
import type { WorkflowAIClient } from '../ports/outbound/workflow-ai-client';
import type { AgentDefinitionRepository, WorkflowDeclarationRepository }
  from '../ports/outbound/repositories';
import type { WorkflowPlan, WorkflowPlanStep, WorkflowWarning } from './types';
import { WORKFLOW_PLAN_SCHEMA } from './workflow-ai-client-schema';

export interface GenerateWorkflowPlanInput {
  missionId: string;
  goals: GoalSummaryItem[];             // goalId, title, category, suggestedAgentKinds
  teamAgentEntries: CollabAgentEntry[];
  declarations: WorkflowDeclaration[];
  harnessContext: HarnessContextItem;   // harnessFlows + harnessSettings
  personalOverrides: PersonalOverrideItem[];
  model?: string;
  provider?: string;
}

// 최대 재시도 횟수와 각 시도 전 대기 시간 (ms)
const MAX_RETRIES = 3;
const RETRY_DELAYS_MS = [0, 1000, 2000] as const;  // 즉시 → 1초 → 2초 (지수 백오프)

// 모든 재시도 소진 후 던지는 도메인 에러
export class WorkflowGenerationError extends Error {
  constructor(
    message: string,
    public readonly cause: unknown,
    public readonly attempts: number,
  ) {
    super(message);
    this.name = 'WorkflowGenerationError';
  }
}

export interface GenerateWorkflowPlanOptions {
  // 각 시도 시작 시 호출 — UI 진행 상태 표시용 (attempt: 1-based)
  onAttempt?: (attempt: number, maxAttempts: number) => void;
}

export function createGenerateWorkflowPlanUseCase(
  aiClient: WorkflowAIClient,
) {
  return {
    async execute(
      input: GenerateWorkflowPlanInput,
      options: GenerateWorkflowPlanOptions = {},
    ): Promise<WorkflowPlan> {
      const { system, user } = buildWorkflowPlannerPrompt(input);
      let lastError: unknown;

      for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        // 재시도 전 대기 (첫 시도는 0ms이므로 즉시 실행)
        if (RETRY_DELAYS_MS[attempt - 1] > 0) {
          await new Promise(resolve => setTimeout(resolve, RETRY_DELAYS_MS[attempt - 1]));
        }

        options.onAttempt?.(attempt, MAX_RETRIES);

        try {
          const raw = await aiClient.generateStructured<Omit<WorkflowPlan, 'missionId' | 'generatedAt' | 'source'>>({
            system, user, schema: WORKFLOW_PLAN_SCHEMA,
            model: input.model, provider: input.provider,
          });
          return {
            missionId: input.missionId,
            generatedAt: new Date().toISOString(),
            source: 'llm',
            ...raw,
          };
        } catch (err) {
          lastError = err;
          // 마지막 시도가 아니면 다음 루프로 계속
        }
      }

      // MAX_RETRIES 모두 소진 — 폴백 없이 에러를 던진다
      throw new WorkflowGenerationError(
        `워크플로를 생성하지 못했습니다. AI가 ${MAX_RETRIES}회 시도 후 응답하지 않았습니다.`,
        lastError,
        MAX_RETRIES,
      );
    },
  };
}

// ── 프롬프트 빌더 ──────────────────────────────────────────────────────

function buildWorkflowPlannerPrompt(input: GenerateWorkflowPlanInput): { system: string; user: string } {
  const system = `
당신은 AI 에이전트 워크플로 설계자입니다.
주어진 에이전트 설정과 Goal 목록을 분석해 최적의 실행 계획을 JSON으로 반환하세요.

# 사용 가능한 에이전트
${input.teamAgentEntries.map(e => `
- ID: ${e.agent.id}  scope: [${e.agent.scope}]  skills: [${e.agent.skills ?? []}]
  지침: ${e.agent.instructions?.slice(0, 120) ?? '없음'}
  정책: requiresApproval=${e.policy.requiresApproval}, allowModelOverride=${e.policy.allowModelOverride}
  모델: ${e.policy.preferredModel}  provider: ${e.policy.preferredProvider ?? 'team default'}
`).join('')}

# 등록된 Harness Flow (에이전트 핸드오프 규칙)
${input.harnessContext.harnessFlows.map(f => `
- ID: ${f.id}  ${f.from} → ${f.to}
  트리거: ${f.trigger}  게이트: ${f.reviewGate}  최대 조정: ${f.limits.maxCoordination}
`).join('')}

# 실행 환경 제약
- AI 자동 판단 임계값: ${input.harnessContext.harnessSettings['judge.결정 자동화'] ?? '확신도 ≥ 85%'}
- 런타임: ${input.harnessContext.harnessSettings['code.언어 / 런타임'] ?? 'TypeScript 5.x · Node 20'}

# 개인 선호
${input.personalOverrides.map(o =>
  `- ${o.agentRole}: 모델 = ${o.preferredModel ?? '팀 기본값'}`
).join('\n')}

# 출력 JSON 스키마
{
  "reasoning": "전체 계획 선택 근거",
  "confidence": 0.0~1.0,
  "steps": [{
    "goalId": "...",
    "agentId": "반드시 제공된 에이전트 ID 중 선택",
    "agentRole": "plan|design|front|back|data|devops|review|doc",
    "parallelWith": ["데이터 의존성이 없는 goalId"],
    "trigger": "always|upstream_complete|approval_required",
    "decisionGate": "auto|confirm",
    "harnessFlowId": "기존 HarnessFlow ID 또는 null",
    "reasoning": "이 에이전트를 선택한 이유"
  }],
  "risks": ["위험 항목"],
  "warnings": [{ "kind": "scope_gap|no_harness_flow|low_confidence|cycle_detected", "message": "...", "goalId": "..." }]
}
`;

  const user = `
# 미션 ID: ${input.missionId}
${input.goals.map((g, i) => `
${i + 1}. [${g.goalId}] ${g.title}
   카테고리: ${g.category}  제안 scope: ${g.suggestedAgentKinds.join(', ') || '없음'}
`).join('')}
`;
  return { system, user };
}

// ── 폴백 — 사용자가 수동으로 '기본 계획으로 진행'을 선택할 때 호출 ──
// createGenerateWorkflowPlanUseCase 에서 자동 호출하지 않는다
// WorkflowGenerationError 발생 후 UI 버튼을 통해서만 실행

export function buildFallbackPlan(
  goals: GoalSummaryItem[],
  entries: CollabAgentEntry[],
  missionId: string,
): WorkflowPlan {
  const steps: WorkflowPlanStep[] = goals.map(g => {
    const role = toWorkAreaRole(g.suggestedAgentKinds[0]) ?? 'plan';
    const entry = entries.find(e => e.agent.scope.includes(role));
    return {
      goalId:       g.goalId,
      agentId:      entry?.agent.id ?? `${role}-agent`,
      agentRole:    role,
      parallelWith: [],
      trigger:      entry?.policy.requiresApproval ? 'approval_required' : 'upstream_complete',
      decisionGate: entry?.policy.requiresApproval ? 'confirm' : 'auto',
      reasoning:    'suggestedAgentKinds 기반 폴백',
    };
  });
  return { missionId, generatedAt: new Date().toISOString(), source: 'fallback',
           reasoning: 'LLM 불가, suggestedAgentKinds 기반 자동 배치',
           steps, confidence: 0.5, risks: ['LLM 정제 미적용'], warnings: [] };
}
```

> `features/agent-runtime`는 `WorkflowAIClient` 포트만 알고 있고, 어떤 AI 제공자인지 모른다.
> 어댑터(Anthropic/OpenAI/Ollama)는 **웹 앱 레이어**에서 구현해서 주입한다 — Phase I 참조.

### C-2: WorkflowMerger — 웹 앱 레이어

```typescript
// apps/web/react/src/application/workflows/merge-workflow.ts

export function mergeWorkflow(
  plan: WorkflowPlan,
  goals: GoalWorkspaceSummaryDto[],
  team: TeamAgentSettingsDto,
  personal: PersonalAgentSettingsDto,
): MergedWorkflowStep[] {
  const goalMap = new Map(goals.map(g => [g.id, g]));

  return plan.steps.map(planStep => {
    const goal    = goalMap.get(planStep.goalId)!;
    const entry   = team.entries.find(e => e.agent.id === planStep.agentId);
    const policy  = entry?.policy;
    const agent   = entry?.agent;
    const override = personal.overrides.find(o => o.agentRole === planStep.agentRole);

    // ── Planner: 모델/프롬프트 결합 ─────────────────────────────────
    const systemPrompt = [
      agent?.instructions ?? '',
      ...(policy?.allowInstructionAppend && override?.additionalInstructions
        ? [override.additionalInstructions] : []),
    ].filter(Boolean).join('\n');

    const baseModel    = policy?.preferredModel ?? team.defaultModel;
    const baseProvider = policy?.preferredProvider ?? team.modelProviders[0]?.id ?? 'openai';
    const model    = policy?.allowModelOverride && override?.preferredModel
                     ? override.preferredModel : baseModel;
    const provider = policy?.allowModelOverride && override?.preferredProvider
                     ? override.preferredProvider : baseProvider;

    const requiresApproval = policy?.requiresApproval ?? planStep.decisionGate === 'confirm';

    const candidate: Omit<MergedWorkflowStep, 'validationStatus'> = {
      goalId: planStep.goalId, goalTitle: goal.title,
      agentRole: planStep.agentRole, agentId: planStep.agentId,
      model, provider, systemPrompt,
      trigger: requiresApproval ? 'approval_required' : planStep.trigger,
      requiresApproval, maxCoordination: 3,
      parallelWith: planStep.parallelWith,
      isModelOverridden: model !== baseModel,
      policySource: (override?.preferredModel && policy?.allowModelOverride)
                    ? 'personal' : 'team',
    };

    return { ...candidate, validationStatus: validateStep(candidate) };
  });
}

function validateStep(
  step: Omit<MergedWorkflowStep, 'validationStatus'>,
): WorkflowValidationStatus {
  const validRoles = BUILT_IN_WORK_AREAS.map(w => w.id);
  if (!validRoles.includes(step.agentRole)) return 'blocked';
  if (!step.systemPrompt.trim())            return 'blocked';
  if (step.requiresApproval)                return 'approval_required';
  return 'approved';
}
```

### C-3: WorkflowValidator — DAG + 커버리지 + HarnessMetrics 검사

```typescript
// apps/web/react/src/application/workflows/workflow-validator.ts

export interface WorkflowValidationResult {
  valid: boolean;
  warnings: WorkflowWarning[];
  blockedSteps: MergedWorkflowStep[];
}

export function validateWorkflowPlan(
  plan: WorkflowPlan,
  mergedSteps: MergedWorkflowStep[],
  team: TeamAgentSettingsDto,
): WorkflowValidationResult {
  const warnings: WorkflowWarning[] = [...plan.warnings];

  if (hasCycle(mergedSteps))
    warnings.push({ kind: 'cycle_detected', message: 'parallelWith에 순환 의존 발생' });

  mergedSteps.forEach(step => {
    const covered = team.entries.some(e => e.agent.scope.includes(step.agentRole));
    if (!covered)
      warnings.push({ kind: 'scope_gap',
        message: `${step.agentRole} scope를 커버하는 에이전트 없음`, goalId: step.goalId });
  });

  for (let i = 0; i < mergedSteps.length - 1; i++) {
    const cur = mergedSteps[i], next = mergedSteps[i + 1];
    if (cur.parallelWith.includes(next.goalId)) continue;
    const hasFlow = team.declarations.some(
      d => d.fromAgentId === cur.agentId && d.toAgentId === next.agentId
    );
    if (!hasFlow)
      warnings.push({ kind: 'no_harness_flow',
        message: `${cur.agentId} → ${next.agentId} HarnessFlow 미등록`, goalId: next.goalId });
  }

  const blockedSteps = mergedSteps.filter(s => s.validationStatus === 'blocked');
  return { valid: blockedSteps.length === 0, warnings, blockedSteps };
}
```

### C 신규 파일 목록

```
features/agent-runtime/application/
  use-cases/generate-workflow-plan-use-case.ts   GenerateWorkflowPlan use-case + 프롬프트 빌더
  ports/outbound/workflow-ai-client.ts           WorkflowAIClient 포트 인터페이스
  ports/outbound/workflow-ai-client-schema.ts    WORKFLOW_PLAN_SCHEMA (JSON Schema)

apps/web/react/src/application/workflows/
  merge-workflow.ts          WorkflowMerger (C-2)
  workflow-validator.ts      WorkflowValidator (C-3)
  mission-workflow-registry.ts  MissionWorkflowRegistry (features/conversation 포트 구현)
  to-workflow-definition.ts     MergedWorkflowStep[] → WorkflowDefinition
  workflow-modification.ts      WorkflowModification 타입 + applyModification
  intent-classifier.ts          classifyIntent() 패턴 매칭 (LLM 불필요)
  use-workflow-context.ts       생성 트리거 + 서버 데이터 조합 훅
```

---

## 7. Phase D — 대시보드 진입점 연결

**목표**: `deployed` 미션에서 워크스페이스 AI 워크플로 실행 진입점 추가

**`apps/web/react/src/stores/useProjectWorkspaceStore.ts`** 수정:

```typescript
interface ProjectWorkspaceStore {
  launchOrchestratorOnEnter: boolean;
  setLaunchOrchestratorOnEnter(v: boolean): void;
}
```

**`apps/web/react/src/pages/dashboard/components/workspace/mission-editor-modal.tsx`** 수정:

```typescript
{(missionStatus === 'draft' || missionStatus === 'ready') && (
  <button type="button" onClick={() => {
    // useWorkflowStore.generateWorkflow() 호출 → WorkflowPlanPreviewModal
  }}>
    AI 워크플로 생성
  </button>
)}
{missionStatus === 'deployed' && (
  <button type="button" onClick={() => {
    setSelectedMission(missionId);
    setLaunchOrchestratorOnEnter(true);
    router.push('/workspace');
  }}>
    AI 워크플로 실행
  </button>
)}
```

---

## 8. Phase E — Workspace Live 데이터 연결

**목표**: 정적 하드코딩 데이터를 `useWorkflowStore` live 데이터로 교체. 컴포넌트 신규 생성 없음.

**WorkflowAgentPanel**: `STATIC_FLOWS` → `useWorkflowStore().workflowSteps` + 생성 상태 배너

WorkflowAgentPanel은 `generationStatus`에 따라 패널 상단을 다음과 같이 전환한다:

```typescript
export function WorkflowAgentPanel() {
  const {
    generationStatus, generationError, workflowSteps,
    retryAttempt, maxRetries, retryGeneration, validationResult,
  } = useWorkflowStore();

  // ── 상태별 상단 배너 ─────────────────────────────────────────────
  if (generationStatus === 'generating') {
    return <WorkflowGeneratingBanner label="워크플로 생성 중…" />;
  }

  if (generationStatus === 'retrying') {
    return (
      <WorkflowGeneratingBanner
        label={`재시도 중 (${retryAttempt}/${maxRetries})…`}
        subLabel="AI가 응답하지 않아 재시도합니다."
      />
    );
  }

  if (generationStatus === 'error') {
    return (
      <WorkflowErrorBanner
        message={generationError ?? '알 수 없는 오류가 발생했습니다.'}
        onRetry={retryGeneration}
      />
    );
  }

  // generationStatus === 'ready' — 정상 렌더링
  if (validationResult?.blockedSteps.length) {
    return <WorkflowBlockedBanner steps={validationResult.blockedSteps} />;
  }

  return (
    <div>
      {workflowSteps.map((step, idx) => (
        <MergedStepCard key={step.goalId} step={step} stepIndex={idx + 1} />
      ))}
    </div>
  );
}
```

`WorkflowErrorBanner` 구조 (신규, WorkflowAgentPanel 전용 내부 컴포넌트):

```
┌──────────────────────────────────────────────────┐
│  ⚠  워크플로를 생성하지 못했습니다.             │
│     AI가 3회 시도 후 응답하지 않았습니다.        │
│                                                  │
│  [다시 시도]         [Preset 설정으로 이동]      │
└──────────────────────────────────────────────────┘
```

- **[다시 시도]**: `retryGeneration()` 호출 → `generationStatus: 'idle'` 리셋
  → `use-workflow-context` useEffect 재트리거 → 새 3회 재시도 사이클 시작
- **[Preset 설정으로 이동]**: `router.push('/preset')` — 모델/API 키 재설정 유도
- 에러 메시지는 `WorkflowGenerationError.message`를 그대로 표시
- 추후 앱 전체 에러 UI 디자인 시스템과 통합 예정 (D-12)

**ActiveAgentPanel**: `STATIC AGENT_META` → `teamSettings.entries`
**OrchestratorChat**: `selectedGoalId` 전환 시 `sendSystemContext()` 호출

`workspace-session.ts` 최소 추가:
```typescript
isWorkflowRunning: boolean;
workflowError: string | undefined;
```

---

## 9. Phase F — features/conversation + features/agent-runtime 실행 연결

**목표**: `MergedWorkflowStep[]` → `WorkflowDefinition` → features/conversation 실행 채널 연결

### MissionWorkflowRegistry — 웹 앱 레이어 어댑터

```typescript
// apps/web/react/src/application/workflows/mission-workflow-registry.ts
// features/conversation의 WorkflowRegistry 포트를 웹 앱 레이어에서 구현
// chat 도메인은 이 어댑터의 존재를 모름

import type { WorkflowRegistry, WorkflowDefinition } from '@collab/feature-chat';

export class MissionWorkflowRegistry implements WorkflowRegistry {
  private definitions = new Map<string, WorkflowDefinition>();

  register(missionId: string, definition: WorkflowDefinition): void {
    this.definitions.set(missionId, definition);
  }

  findDefinition(workflowId: string): WorkflowDefinition | undefined {
    return this.definitions.get(workflowId);
  }
}
```

### to-workflow-definition.ts

```typescript
// apps/web/react/src/application/workflows/to-workflow-definition.ts

import type { WorkflowDefinition } from '@collab/feature-chat';
import type { MergedWorkflowStep } from '@collab/service-team/contracts';

const WORK_AREA_TO_AGENT_KIND: Record<WorkAreaRole, AgentKind> = {
  plan: 'spec', design: 'design', front: 'code', back: 'code',
  data: 'qa', devops: 'qa', review: 'qa', doc: 'doc',
};

export function toWorkflowDefinition(
  missionId: string,
  missionTitle: string,
  steps: MergedWorkflowStep[],
): WorkflowDefinition {
  return {
    id: missionId, title: missionTitle, description: '',
    steps: steps.map((step, idx) => ({
      id: step.goalId,
      agentKind: WORK_AREA_TO_AGENT_KIND[step.agentRole],
      instructions: step.systemPrompt,
      tools: [],
      requiredApproval: step.requiresApproval,
      dependsOn: step.parallelWith.length > 0
        ? [] : idx === 0 ? [] : [steps[idx - 1].goalId],
    })),
  };
}
```

### 실행 연결 흐름

```
useWorkflowStore.workflowSteps
    ↓ toWorkflowDefinition()
WorkflowDefinition
    ↓
MissionWorkflowRegistry.register(missionId, def)
    ↓ (web app이 registry를 chat에 주입)
features/conversation: WorkflowRegistry.findDefinition(missionId)
    ↓ bindWorkflowToChannel(channel, workflowDefinition)
features/conversation: InstructionProcessor.conductPlan()
    ↓ ExecuteWorkflow.stream()
WorkflowExecutionEvent → useWorkflowStore.setGoalStatus() (실시간 업데이트)
```

```
workflowSteps가 채팅 조정으로 변경될 때마다:
  toWorkflowDefinition(updatedSteps) → registry.register() 재호출
  (bindWorkflowToChannel도 재호출 — 채널이 이미 열려 있으면 업데이트)
```

### Runner 정책

```
step.validationStatus
  'blocked'           → 실행 금지, WorkflowBlockedBanner, 워크플로 중단
  'approval_required' → AdjustmentSurface → 승인 시 ExecuteWorkflow.stream
  'approved'          → 즉시 ExecuteWorkflow.stream
```

---

## 10. Phase G — React 상태 관리 (useWorkflowStore)

**목표**: WorkflowPlan, Goal 실행 상태, 채팅 조정 이력을 단일 Zustand 스토어로 관리

### 상태 소유 경계

```
React Query (useWorkflowContext)         useWorkflowStore
────────────────────────────             ──────────────────────────────────────
서버 데이터 (읽기 전용)                  클라이언트 상태 (쓰기 가능)
  GoalWorkspaceSummaryDto[]        →     workflowSteps: MergedWorkflowStep[]
  TeamAgentSettingsDto             →       (WorkflowPlan + 설정 병합 + 채팅 조정 반영)
  PersonalAgentSettingsDto               goalStatusMap: Record<goalId, GoalStatus>
                                           (ExecutionEvent 수신 시 실시간 업데이트)
WorkflowPlan (C-1 생성)            →     workflowPlan: WorkflowPlan | null
```

### useWorkflowStore

**`apps/web/react/src/stores/useWorkflowStore.ts`** (신규):

```typescript
import { create } from 'zustand';
import type { WorkflowPlan, MergedWorkflowStep, WorkflowModification,
              WorkflowValidationResult } from '@collab/service-team';
import { applyModification } from '@/application/workflows/workflow-modification';

// 'retrying': 재시도 대기 중 또는 재시도 호출 중
type GenerationStatus = 'idle' | 'generating' | 'retrying' | 'ready' | 'error';
type GoalStatus       = 'planned' | 'executing' | 'waiting_approval' | 'fulfilled' | 'rejected';

interface WorkflowStore {
  workflowPlan:      WorkflowPlan | null;
  generationStatus:  GenerationStatus;
  generationError:   string | undefined;
  validationResult:  WorkflowValidationResult | undefined;
  workflowSteps:     MergedWorkflowStep[];
  goalStatusMap:     Record<string, GoalStatus>;
  activeGoalId:      string | undefined;
  pendingAdjustment: WorkflowModification | null;
  adjustmentHistory: WorkflowModification[];

  // 재시도 진행 상태 — WorkflowAgentPanel 배너에 "재시도 중 (N/3)" 표시용
  retryAttempt: number;   // 현재 시도 번호 (1-based), 0이면 시도 전
  maxRetries:   number;   // 항상 3

  startGeneration(): void;
  setRetryAttempt(attempt: number): void;    // onAttempt 콜백에서 호출
  setWorkflowReady(plan: WorkflowPlan, steps: MergedWorkflowStep[], validation: WorkflowValidationResult): void;
  setGenerationError(error: string): void;
  retryGeneration(): void;                   // 에러 배너 "다시 시도" 버튼 → idle로 리셋
  setGoalStatus(goalId: string, status: GoalStatus): void;
  setActiveGoal(goalId: string | undefined): void;
  proposeAdjustment(mod: WorkflowModification): void;
  confirmAdjustment(): void;
  rejectAdjustment(): void;
  resetWorkflow(): void;
}

export const useWorkflowStore = create<WorkflowStore>()((set) => ({
  workflowPlan: null, generationStatus: 'idle', generationError: undefined,
  validationResult: undefined, workflowSteps: [], goalStatusMap: {},
  activeGoalId: undefined, pendingAdjustment: null, adjustmentHistory: [],
  retryAttempt: 0, maxRetries: 3,

  startGeneration: () => set({
    generationStatus: 'generating', generationError: undefined, retryAttempt: 0,
  }),

  setRetryAttempt: (attempt) => set({
    retryAttempt: attempt,
    // 2번째 시도부터 'retrying' — 1번째는 'generating' 유지
    generationStatus: attempt > 1 ? 'retrying' : 'generating',
  }),

  setWorkflowReady: (plan, steps, validation) => set({
    workflowPlan: plan, workflowSteps: steps, validationResult: validation,
    generationStatus: 'ready', retryAttempt: 0,
  }),

  setGenerationError: (error) => set({ generationStatus: 'error', generationError: error }),

  // "다시 시도" 버튼 → generationStatus를 'idle'로 리셋
  // use-workflow-context의 useEffect가 'idle' 감지 시 generateUseCase.execute() 재호출
  retryGeneration: () => set({
    generationStatus: 'idle', generationError: undefined, retryAttempt: 0,
  }),

  setGoalStatus: (goalId, status) =>
    set(s => ({ goalStatusMap: { ...s.goalStatusMap, [goalId]: status } })),

  setActiveGoal: (goalId) => set({ activeGoalId: goalId }),

  proposeAdjustment: (mod) => set({ pendingAdjustment: mod }),

  confirmAdjustment: () => set(s => {
    if (!s.pendingAdjustment) return s;
    return {
      workflowSteps:     applyModification(s.workflowSteps, s.pendingAdjustment),
      adjustmentHistory: [...s.adjustmentHistory, s.pendingAdjustment],
      pendingAdjustment: null,
    };
  }),

  rejectAdjustment: () => set({ pendingAdjustment: null }),

  resetWorkflow: () => set({
    workflowPlan: null, generationStatus: 'idle', generationError: undefined,
    validationResult: undefined, workflowSteps: [], goalStatusMap: {},
    activeGoalId: undefined, pendingAdjustment: null, adjustmentHistory: [],
    retryAttempt: 0,
  }),
}));
```

### use-workflow-context.ts — 생성 트리거

```typescript
// apps/web/react/src/application/workflows/use-workflow-context.ts

export function useWorkflowContext(missionId: string | undefined) {
  const aiClient   = useWorkflowAIClient();       // Phase I: 팩토리에서 생성
  const { harnessFlows, harnessSettings, modelProviders } = usePresetStore();
  const { data: missionSummary }   = useMissionSummaryQuery(missionId);
  const { data: teamSettings }     = useTeamAgentSettings(activeTeamId);
  const { data: personalSettings } = usePersonalAgentSettings(currentUserId);
  const {
    startGeneration, setRetryAttempt, setWorkflowReady, setGenerationError, generationStatus,
  } = useWorkflowStore();

  useEffect(() => {
    if (!missionSummary || !teamSettings || !personalSettings) return;
    // 'idle'일 때만 실행 — retryGeneration()이 'idle'로 리셋하면 자동 재트리거
    if (generationStatus !== 'idle') return;

    startGeneration();

    const generateUseCase = createGenerateWorkflowPlanUseCase(aiClient);
    generateUseCase.execute(
      {
        missionId: missionSummary.missionId,
        goals: missionSummary.goals,
        teamAgentEntries: teamSettings.entries,
        declarations: teamSettings.declarations,
        harnessContext: { harnessFlows, harnessSettings },
        personalOverrides: personalSettings.overrides,
      },
      {
        // use-case 내부의 각 시도 시작 시 store 업데이트
        // attempt=1 → 'generating' 유지, attempt=2,3 → 'retrying' + 배너 카운터 갱신
        onAttempt: (attempt, max) => setRetryAttempt(attempt),
      },
    )
    .then(plan => {
      const steps = mergeWorkflow(plan, missionSummary.goals, teamSettings, personalSettings);
      const validation = validateWorkflowPlan(plan, steps, teamSettings);
      setWorkflowReady(plan, steps, validation);
    })
    .catch((err: unknown) => {
      // WorkflowGenerationError에 attempts 정보가 담겨 있음
      const msg = err instanceof Error ? err.message : String(err);
      setGenerationError(msg);
    });
  }, [missionId, missionSummary, teamSettings, personalSettings, generationStatus]);

  return {
    missionSummary,
    isLoading: generationStatus === 'generating' || generationStatus === 'retrying',
  };
}
```

---

## 11. Phase H — 채팅 기반 실시간 워크플로 조정

**목표**: 채팅으로 워크플로를 수정한다. 의도 분류는 브라우저에서, 자연어 파싱은 WebSocket으로 서버에 위임한다.

### 의도 분류 — 브라우저 (LLM 불필요)

```typescript
// apps/web/react/src/application/workflows/intent-classifier.ts

export type ChatIntent =
  | 'workflow_modify'   // 에이전트 순서/병렬/게이트 변경
  | 'step_adjust'       // 특정 step 모델/지침 변경
  | 'agent_instruction' // 일반 AI 작업 지시
  | 'status_query';     // 현재 진행 상태 조회

const WORKFLOW_MODIFY_PATTERNS = [
  /순서/, /바꿔/, /먼저/, /나중에/, /병렬/, /동시에/, /변경/, /수정/, /재배치/,
];
const STEP_ADJUST_PATTERNS = [
  /지침/, /추가해줘/, /모델/, /claude/, /gpt/, /llama/, /ollama/, /instruction/i,
];
const STATUS_PATTERNS = [/지금/, /현재/, /몇 번째/, /완료/, /진행/, /상태/];

export function classifyIntent(text: string): ChatIntent {
  if (STATUS_PATTERNS.some(p => p.test(text)))          return 'status_query';
  if (WORKFLOW_MODIFY_PATTERNS.some(p => p.test(text))) return 'workflow_modify';
  if (STEP_ADJUST_PATTERNS.some(p => p.test(text)))     return 'step_adjust';
  return 'agent_instruction';
}
```

### WebSocket 새 메시지 타입 — 서버 측 자연어 파싱

`useChatSession` 훅에 새 메시지 타입 추가:

```typescript
// useChatSession 확장 (parse_workflow_modification)

interface ParseModificationRequest {
  kind: 'parse_workflow_modification';
  text: string;
  stepContext: StepContextDto[];  // goalId, goalTitle, agentId, agentRole, index
}

interface ParseModificationResponse {
  kind: 'workflow_modification_proposed';
  modification: WorkflowModification | null;
}

// 훅에서 노출:
sendParseModification(text: string, steps: MergedWorkflowStep[]): void
```

서버(chat WebSocket 게이트웨이)가 `parse_workflow_modification` 수신 시:
1. `stepContext`를 바탕으로 현재 워크플로 상황 파악
2. AI 클라이언트(Phase I)로 `WorkflowModification` 파싱
3. `workflow_modification_proposed` 이벤트로 클라이언트에 반환

서버가 `WorkflowModification`을 파싱하므로 브라우저에서 LLM을 직접 호출하지 않는다.

### OrchestratorChat 조정 흐름

```typescript
async function handleSubmit(e: React.FormEvent) {
  e.preventDefault();
  const text = chatDraft.trim();
  if (!text || status !== 'connected') return;

  const intent = classifyIntent(text);

  if (intent === 'status_query') {
    const msg = buildStatusSummary(workflowSteps, goalStatusMap);
    addLocalMessage({ role: 'system', content: msg });
    setChatDraft('');
    return;
  }

  if (intent === 'workflow_modify' || intent === 'step_adjust') {
    // 서버에 파싱 위임 (WebSocket)
    sendParseModification(text, workflowSteps);
    setChatDraft('');
    return;
  }

  // agent_instruction: 기존 경로
  sendInstruction(text);
  setChatDraft('');
}

// WebSocket에서 'workflow_modification_proposed' 수신 시
useEffect(() => {
  return onWorkflowModificationProposed((mod: WorkflowModification | null) => {
    if (!mod) {
      addLocalMessage({ role: 'system', content: '워크플로 수정 내용을 파악하지 못했습니다.' });
      return;
    }
    proposeAdjustment(mod);
    addLocalMessage({ role: 'assistant', content: '__workflow_diff__', modification: mod });
  });
}, []);
```

### WorkflowDiffBubble

```typescript
// apps/web/react/src/pages/workspace/components/chat/WorkflowDiffBubble.tsx

export function WorkflowDiffBubble({
  modification, currentSteps, onConfirm, onReject,
}: {
  modification: WorkflowModification;
  currentSteps: MergedWorkflowStep[];
  onConfirm: () => void;
  onReject: () => void;
}) {
  const previewSteps = applyModification(currentSteps, modification);
  const changedGoalIds = getChangedGoalIds(modification);

  return (
    <div className={styles.workflowDiffBubble}>
      <p className={styles.diffTitle}>워크플로 변경 제안</p>
      {changedGoalIds.map(goalId => {
        const before = currentSteps.find(s => s.goalId === goalId);
        const after  = previewSteps.find(s => s.goalId === goalId);
        return (
          <div key={goalId} className={styles.diffRow}>
            <span className={styles.diffBefore}>{before ? formatStep(before) : '(제거)'}</span>
            <span className={styles.diffArrow}>→</span>
            <span className={styles.diffAfter}>{after  ? formatStep(after)  : '(제거)'}</span>
          </div>
        );
      })}
      <div className={styles.diffActions}>
        <button type="button" onClick={onConfirm} className={styles.confirmBtn}>수락</button>
        <button type="button" onClick={onReject}  className={styles.rejectBtn}>거부</button>
      </div>
    </div>
  );
}
```

### 채팅 조정 적용 후 효과

```
confirmAdjustment() 호출 시:
  1. workflowSteps 업데이트 (applyModification)
  2. adjustmentHistory에 기록
  3. WorkflowAgentPanel 즉시 재렌더링
  4. toWorkflowDefinition(steps) → MissionWorkflowRegistry.register() 재호출 (useEffect)
  5. selectedGoalId step이 바뀌면 sendSystemContext() 재호출
  6. 시스템 메시지: "워크플로가 업데이트되었습니다."

실행 중 step 조정:
  model/agent 변경 → "다음 step부터 적용됩니다."
  remove_step     → "현재 실행 완료 후 건너뜁니다."
```

---

## 12. Phase I — AI 클라이언트 계층

**목표**: `WorkflowAIClient` 포트를 구현하는 Anthropic / OpenAI / Ollama 어댑터를 웹 앱 레이어에 구축한다. 현재는 브라우저에서 직접 호출하며 (프로토타입 트레이드오프), 포트/어댑터 구조로 인해 추후 서버 이전이 어댑터 교체만으로 가능하다.

### 파일 구조

```
apps/web/react/src/lib/ai/
  workflow-ai-client.ts          WorkflowAIClient 인터페이스 (features/agent-runtime 포트 재수출)
  model-provider.config.ts       ModelProvider[] 설정 + useWorkflowAIClient() 훅
  providers/
    anthropic.client.ts          AnthropicWorkflowAIClient
    openai.client.ts             OpenAIWorkflowAIClient (Codex CLI 호환)
    ollama.client.ts             OllamaWorkflowAIClient
```

### 3개 Provider 구현

**Anthropic (Claude CLI 호환)**:

```typescript
// providers/anthropic.client.ts

import Anthropic from '@anthropic-ai/sdk';

export class AnthropicWorkflowAIClient implements WorkflowAIClient {
  private client: Anthropic;

  constructor(private readonly config: { apiKey: string; baseUrl?: string }) {
    this.client = new Anthropic({
      apiKey: config.apiKey,
      baseURL: config.baseUrl ?? 'https://api.anthropic.com',
      dangerouslyAllowBrowser: true,   // 프로토타입 — 추후 서버 프록시로 교체
    });
  }

  async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
    const response = await this.client.messages.create({
      model: input.model ?? 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: input.system,
      messages: [{ role: 'user', content: input.user }],
    });

    const text = response.content[0].type === 'text' ? response.content[0].text : '';
    const jsonMatch = text.match(/```json\n?([\s\S]*?)\n?```/) ?? text.match(/(\{[\s\S]*\})/);
    if (!jsonMatch) throw new Error('Anthropic: JSON 블록 없음');
    return JSON.parse(jsonMatch[1]) as T;
  }
}
```

**OpenAI (Codex CLI 호환)**:

```typescript
// providers/openai.client.ts

import OpenAI from 'openai';

export class OpenAIWorkflowAIClient implements WorkflowAIClient {
  private client: OpenAI;

  constructor(private readonly config: { apiKey: string; baseUrl?: string; organization?: string }) {
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseUrl ?? 'https://api.openai.com/v1',
      organization: config.organization,
      dangerouslyAllowBrowser: true,   // 프로토타입
    });
  }

  async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
    const response = await this.client.responses.create({
      model: input.model ?? 'gpt-4o',
      instructions: input.system,
      input: input.user,
      text: { format: { type: 'json_schema', json_schema: {
        name: 'workflow_plan', schema: input.schema, strict: true,
      }}},
    });

    return JSON.parse(response.output_text) as T;
  }
}
```

**Ollama (로컬 / 원격)**:

```typescript
// providers/ollama.client.ts
// Ollama는 OpenAI 호환 API (/v1) 제공 — 동일 클라이언트 재사용 가능

export class OllamaWorkflowAIClient implements WorkflowAIClient {
  private client: OpenAI;

  constructor(private readonly config: {
    baseUrl: string;   // ex) 'http://localhost:11434/v1' 또는 원격 주소
    apiKey?: string;   // 로컬: 임의값('ollama'). 원격 프록시: 실제 토큰
  }) {
    this.client = new OpenAI({
      apiKey: config.apiKey ?? 'ollama',      // Ollama는 아무 값 허용
      baseURL: config.baseUrl,
      dangerouslyAllowBrowser: true,
    });
  }

  async generateStructured<T>(input: WorkflowAIClientInput): Promise<T> {
    const response = await this.client.chat.completions.create({
      model: input.model ?? 'llama3.2',
      messages: [
        { role: 'system', content: input.system },
        { role: 'user',   content: `${input.user}\n\nJSON으로만 응답하세요.` },
      ],
      // Ollama structured output 지원 모델: qwen2.5-coder, llama3.2 등
      response_format: { type: 'json_object' },
    });

    const text = response.choices[0]?.message?.content ?? '{}';
    return JSON.parse(text) as T;
  }
}
```

### ModelProvider 팩토리

```typescript
// apps/web/react/src/lib/ai/model-provider.config.ts

export function createWorkflowAIClient(
  providers: ModelProvider[],
  auth: ModelAuthEntry[],
  preferredProviderId?: string,
): WorkflowAIClient {
  const providerId = preferredProviderId ?? providers[0]?.id;
  const provider = providers.find(p => p.id === providerId);
  const authEntry = auth.find(a => a.providerId === providerId);
  if (!provider) throw new Error(`Provider not found: ${providerId}`);

  switch (provider.kind) {
    case 'anthropic':
      return new AnthropicWorkflowAIClient({
        apiKey: authEntry?.apiKey ?? '',
        baseUrl: authEntry?.baseUrl ?? provider.baseUrl,
      });
    case 'openai':
      return new OpenAIWorkflowAIClient({
        apiKey: authEntry?.apiKey ?? '',
        baseUrl: authEntry?.baseUrl ?? provider.baseUrl,
        organization: authEntry?.organization,
      });
    case 'ollama':
      return new OllamaWorkflowAIClient({
        baseUrl: authEntry?.baseUrl ?? provider.baseUrl ?? 'http://localhost:11434/v1',
        apiKey: authEntry?.apiKey,
      });
  }
}

// React 훅: preset-store의 modelProviders + modelAuth에서 생성
export function useWorkflowAIClient(): WorkflowAIClient {
  const { modelProviders, modelAuth, personalOverrides } = usePresetStore();
  const preferredProviderId = personalOverrides[0]?.preferredProvider;
  return useMemo(
    () => createWorkflowAIClient(modelProviders, modelAuth, preferredProviderId),
    [modelProviders, modelAuth, preferredProviderId],
  );
}
```

### WebSocket 서버 측 AI 클라이언트 (parse_workflow_modification)

채팅 WebSocket 게이트웨이가 `parse_workflow_modification` 메시지를 처리할 때도 동일한 `WorkflowAIClient` 포트를 사용한다. 서버 측 구현체는 `apps/services/team-api` 또는 `apps/services/workspace-api`에 동일한 포트를 구현해 주입한다.

```typescript
// apps/services/chat-gateway/ai/workflow-modification-parser.ts (서버 측)
// WorkflowAIClient 포트를 서버에서 구현 (API 키 서버 보관)

async function parseWorkflowModification(
  text: string,
  stepContext: StepContextDto[],
  aiClient: WorkflowAIClient,
): Promise<WorkflowModification | null> {
  const stepsDesc = stepContext.map(s =>
    `- goalId: ${s.goalId}  title: ${s.goalTitle}  agent: ${s.agentId} (${s.agentRole})`
  ).join('\n');

  return aiClient.generateStructured<WorkflowModification | null>({
    system: `현재 워크플로:\n${stepsDesc}\n사용자 요청을 WorkflowModification JSON으로 변환하세요.
null을 반환하면 수정 불가로 처리됩니다.`,
    user: text,
    schema: WORKFLOW_MODIFICATION_SCHEMA,
  });
}
```

---

## 13. 실행 흐름 전체

```
[대시보드]
  deployed 미션 → "AI 워크플로 실행" 클릭
    setSelectedMission(missionId), setLaunchOrchestratorOnEnter(true)
    router.push('/workspace')

[워크스페이스 진입 — WorkspaceBoard 마운트]
  useWorkflowContext(missionId) 호출

  [병렬 React Query]
  ├─ GET /workspace/mission-summary       → GoalWorkspaceSummaryDto[]
  ├─ GET /team/agent-settings             → TeamAgentSettingsDto (modelProviders 포함)
  └─ GET /team/personal-agent-settings    → PersonalAgentSettingsDto
  + preset-store: harnessFlows, harnessSettings, modelAuth

  [Phase I] useWorkflowAIClient()
    createWorkflowAIClient(modelProviders, modelAuth, preferredProviderId)
    → AnthropicWorkflowAIClient | OpenAIWorkflowAIClient | OllamaWorkflowAIClient

[Phase C-1: GenerateWorkflowPlan — features/agent-runtime use-case]
  createGenerateWorkflowPlanUseCase(aiClient).execute(input)
  → buildWorkflowPlannerPrompt(goals, teamEntries, harnessContext, personalOverrides)
  → aiClient.generateStructured(system, user, WORKFLOW_PLAN_SCHEMA)
  → WorkflowPlan { source: 'llm', steps[], confidence, risks, warnings }
  (LLM 실패 시 → buildFallbackPlan: suggestedAgentKinds 기반)

[Phase C-2: WorkflowMerger — 웹 앱 레이어]
  mergeWorkflow(plan, goals, teamSettings, personalSettings)
  → MergedWorkflowStep[] (model + provider 결합)

[Phase C-3: WorkflowValidator — 웹 앱 레이어]
  validateWorkflowPlan(plan, steps, teamSettings)
  → WorkflowValidationResult { valid, warnings, blockedSteps }

  useWorkflowStore.setWorkflowReady(plan, steps, validation)

[blockedSteps > 0] → WorkflowBlockedBanner, 실행 중단

[blockedSteps = 0]
  toWorkflowDefinition(steps) → WorkflowDefinition
  MissionWorkflowRegistry.register(missionId, def)
  bindWorkflowToChannel(channel, def)

[UI 표시]
  WorkflowAgentPanel: workflowSteps + goalStatusMap 시각화
  ActiveAgentPanel:   teamSettings.entries 시각화

[Goal 실행]
  selectGoal(goalId) → sendSystemContext(step 정보)
  InstructionProcessor.conductPlan()
  ExecuteWorkflow.stream() → WorkflowExecutionEvent
  → useWorkflowStore.setGoalStatus(goalId, ...) 실시간 업데이트

[채팅 기반 워크플로 조정]
  사용자 입력: "back 에이전트 먼저 실행해줘"
  → classifyIntent() → 'workflow_modify'
  → sendParseModification(text, workflowSteps)  [WebSocket → 서버]
  서버: parseWorkflowModification() → WorkflowModification
  → 클라이언트 수신: workflow_modification_proposed
  → proposeAdjustment(mod) → WorkflowDiffBubble 렌더링
  → 사용자 [수락] → confirmAdjustment()
  → workflowSteps 업데이트 → MissionWorkflowRegistry 재등록

[approval_required]
  AdjustmentSurface → SubmitAdjustment
  → WorkflowAdjustmentSettled (Dapr pubsub, 기존 Phase 3)
  → GoalWorkspaceCache.invalidate() → React Query 재조회
  → setGoalStatus('fulfilled') → 다음 step 진행

[완료]
  GoalFulfilled → ReportEvidenceFlusher.flush() (기존 Phase 4)
```

---

## 14. Preset 페이지 — 에이전트 설정 서버 동기화

기존 `apps/web/react/src/pages/preset/` UI 유지. 새 탭/컴포넌트 미생성.

```
HarnessFlow 편집 (Preset 페이지)
  → regenerateFlowArtifacts()
  → HarnessFlow.markdown 갱신
  → saveTeamSettings()
  → toWorkflowDeclaration(flow) → PATCH /team/agent-settings
  → agents.collab.yaml 저장
  → 다음 WorkflowGenerator 호출 시 갱신된 HarnessFlow 반영

ModelProvider 설정 (Preset 페이지 개인 탭)
  → modelAuth (providerId + apiKey) 편집
  → savePersonalSettings()
  → personal-settings.collab.yaml 저장
  → useWorkflowAIClient() 재생성 (useMemo deps 변경)
```

---

## 15. 피트니스 함수 (아키텍처 경계 검증)

```bash
# ── features/agent-runtime 경계 ──────────────────────────────────────────────
# features/agent-runtime가 features/conversation 타입 참조 금지
grep -rn "from.*features/conversation" features/agent-runtime/domain features/agent-runtime/application --include="*.ts"

# ── features/conversation 경계 ───────────────────────────────────────────────
# MergedWorkflowStep / WorkflowPlan이 chat domain/application에 없어야 함
grep -rn "MergedWorkflowStep\|WorkflowPlan\|WorkflowGenerator" \
  features/conversation/domain features/conversation/application --include="*.ts"

# ── WorkflowRegistry 포트 구현 위치 ──────────────────────────────────
# implements WorkflowRegistry는 adapters/ 또는 apps/web/react/ 에만 있어야 함
grep -rn "implements WorkflowRegistry" features/conversation/domain features/conversation/application --include="*.ts"

# ── WorkflowAIClient 포트 구현 위치 ──────────────────────────────────
# implements WorkflowAIClient는 apps/web/react/lib/ai/ 에만 있어야 함
grep -rn "implements WorkflowAIClient" features/agent-runtime/domain features/agent-runtime/application --include="*.ts"

# ── STATIC 하드코딩 제거 확인 ─────────────────────────────────────────
grep -rn "STATIC_FLOWS\|AGENT_META.*const" \
  apps/web/react/src/pages/workspace/components --include="*.tsx"

# ── blocked step 실행 도달 금지 ──────────────────────────────────────
grep -rn "ExecuteWorkflow\|executeWorkflow" \
  apps/web/react/src/pages/workspace --include="*.tsx" --include="*.ts"

# ── to-workflow-definition.ts 위치 확인 ──────────────────────────────
# apps/web/react/src/application/workflows/ 에만 있어야 함
find features/ -name "to-workflow-definition.ts"

# ── Ollama/OpenAI/Anthropic SDK 직접 사용 위치 ───────────────────────
# features/ 아래에서 직접 import 금지 (lib/ai/ 어댑터에서만)
grep -rn "from 'openai'\|from '@anthropic-ai/sdk'\|from 'ollama'" \
  features/ --include="*.ts"
```

---

## 16. 구현 순서

| # | Phase | 파일 | 작업 종류 | 비고 |
|---|-------|------|---------|------|
| 1 | A | `services/team-contracts/contracts/agent-settings.ts` | 신규 | DTO + WorkflowPlan + ModelProvider |
| 2 | A | `apps/services/team-api/store/team-obsidian.adapter.ts` | 수정 | agents.collab.yaml + modelProviders |
| 3 | A | `apps/services/team-api/store/personal-settings.service.ts` | 수정 | workflowOverrides + modelAuth |
| 4 | A | `apps/services/team-api/store/team-read.repository.ts` | 수정 | findAgentSettings / update |
| 5 | A | `apps/services/team-api/team.controller.ts` | 수정 | 4개 엔드포인트 |
| 6 | B | `apps/web/react/src/application/queries/use-agent-settings.ts` | 신규 | React Query 훅 |
| 7 | B | `apps/web/react/src/pages/preset/store/preset-store.ts` | 수정 | teamAgentPolicies + modelProviders + hydrateFromServer |
| 8 | B | `apps/web/react/src/pages/preset/preset-slots.tsx` | 수정 | 마운트 시 hydrate |
| 9 | C | `features/agent-runtime/application/ports/outbound/workflow-ai-client.ts` | 신규 | WorkflowAIClient 포트 |
| 10 | C | `features/agent-runtime/application/ports/outbound/workflow-ai-client-schema.ts` | 신규 | WORKFLOW_PLAN_SCHEMA |
| 11 | C | `features/agent-runtime/application/use-cases/generate-workflow-plan-use-case.ts` | 신규 | GenerateWorkflowPlan use-case + 프롬프트 빌더 + 폴백 |
| 12 | I | `apps/web/react/src/lib/ai/providers/anthropic.client.ts` | 신규 | AnthropicWorkflowAIClient |
| 13 | I | `apps/web/react/src/lib/ai/providers/openai.client.ts` | 신규 | OpenAIWorkflowAIClient |
| 14 | I | `apps/web/react/src/lib/ai/providers/ollama.client.ts` | 신규 | OllamaWorkflowAIClient |
| 15 | I | `apps/web/react/src/lib/ai/model-provider.config.ts` | 신규 | 팩토리 + useWorkflowAIClient() |
| 16 | C | `apps/web/react/src/application/workflows/merge-workflow.ts` | 신규 | WorkflowMerger (C-2) |
| 17 | C | `apps/web/react/src/application/workflows/workflow-validator.ts` | 신규 | WorkflowValidator (C-3) |
| 18 | C | `apps/web/react/src/application/workflows/to-workflow-definition.ts` | 신규 | MergedWorkflowStep → WorkflowDefinition |
| 19 | F | `apps/web/react/src/application/workflows/mission-workflow-registry.ts` | 신규 | MissionWorkflowRegistry |
| 20 | C | `apps/web/react/src/application/workflows/workflow-modification.ts` | 신규 | WorkflowModification + applyModification |
| 21 | H | `apps/web/react/src/application/workflows/intent-classifier.ts` | 신규 | classifyIntent() |
| 22 | D | `apps/web/react/src/stores/useProjectWorkspaceStore.ts` | 수정 | launchOrchestratorOnEnter |
| 23 | D | `apps/web/react/src/pages/workspace/workspace-board.client.tsx` | 수정 | 진입 시 처리 |
| 24 | D | `mission-editor-modal.tsx` | 수정 | 생성 + 실행 버튼 |
| 25 | G | `apps/web/react/src/stores/useWorkflowStore.ts` | 신규 | WorkflowPlan + GoalStatus + 조정 이력 |
| 26 | G | `apps/web/react/src/application/workflows/use-workflow-context.ts` | 신규 | 생성 트리거 + 서버 데이터 조합 |
| 27 | E | `WorkflowAgentPanel.tsx` | 수정 | STATIC_FLOWS → useWorkflowStore |
| 28 | E | `ActiveAgentPanel.tsx` | 수정 | AGENT_META → teamSettings |
| 29 | E | `OrchestratorChat.client.tsx` | 수정 | ExecutionEvent + GoalStatus 업데이트 |
| 30 | E | `workspace-session.ts` | 수정 | isWorkflowRunning + workflowError |
| 31 | F | `use-workflow-context.ts` | 수정 | bindWorkflowToChannel + Registry 등록 |
| 32 | H | `OrchestratorChat.client.tsx` | 수정 | classifyIntent + sendParseModification |
| 33 | H | `WorkflowDiffBubble.tsx` | 신규 | 채팅 내 diff 렌더링 + 수락/거부 |
| 34 | H | WebSocket 게이트웨이 (서버) | 수정 | parse_workflow_modification 메시지 타입 + AI 파싱 |

---

## 17. 아키텍처 결정 목록

| # | 결정 | 내용 | 상태 |
|---|---|---|---|
| AC-1 | 에이전트 설정 저장소 | 팀: `agents.collab.yaml`. 개인: `personal-settings.collab.yaml` 확장 | ✅ 확정 |
| AC-2 | 병합 우선순위 | 팀 instructions·requiresApproval 강제. 개인은 허용 범위 내에서만 | ✅ 확정 |
| AC-3 | modelAuth 저장 위치 | 개인 설정 YAML. team service 경유 | ✅ 확정 |
| AC-4 | mergeWorkflow 순수성 | 순수 함수. DTO 타입만 의존. store·API·React 금지 | ✅ 확정 |
| AC-5 | 오케스트레이터 진입점 | `launchOrchestratorOnEnter` 플래그 | ✅ 확정 |
| AC-6 | AdjustmentSurface 재사용 | 기존 `features/conversation` AdjustmentSurface 재사용 | ✅ 확정 |
| AC-7 | modelAuth 암호화 | 프로토타입 평문 허용. 서버 이전 시 AES-256 또는 OS keychain | 🔜 보류 |
| AC-8 | Notion team adapter | Obsidian adapter 먼저. Notion은 스키마 확정 후 | 🔜 보류 |
| AC-9 | AgentDefinition 재사용 | features/agent-runtime 도메인 타입 재수출. 독립 정의 금지 | ✅ 확정 |
| AC-10 | WorkAreaRole = BUILT_IN_WORK_AREAS.id | AgentKind 독립 enum 금지 | ✅ 확정 |
| AC-11 | activeMissionId 불추가 | useProjectWorkspaceStore.selectedMissionId 사용 | ✅ 확정 |
| AC-12 | Phase E = 정적 데이터 교체 | 컴포넌트 신규 생성 없음. STATIC_FLOWS 교체 | ✅ 확정 |
| AC-13 | WorkflowDeclaration 호환 출력 | MergedWorkflowStep.trigger가 TriggerCondition과 호환 | ✅ 확정 |
| AC-14 | WorkAreaRole → AgentKind 매핑 | to-workflow-definition.ts의 매핑 테이블 | ✅ 확정 |
| AC-15 | HarnessFlow ↔ WorkflowDeclaration 양방향 | toWorkflowDeclaration / toHarnessFlow 어댑터 | ✅ 확정 |
| AC-16 | AI 워크플로 실행 정책 | blocked step은 Runner 도달 금지. AI가 팀 정책 우회 불가 | ✅ 확정 |
| AC-17 | Preset 페이지 UI 불추가 | 기존 preset/ 유지. 새 탭/컴포넌트 미생성 | ✅ 확정 |
| AC-18 | concurrent 채널 전용 | bindWorkflowToChannel은 concurrent 채널에서만 호출 | ✅ 확정 |
| AC-19 | chat systemContext 프로토콜 | sendSystemContext WebSocket 타입. chat service 확인 후 결정 | 🔜 검토 |
| AC-20 | WorkflowGenerator 책임 위치 | features/agent-runtime use-case에 위치. 도메인 책임 적합. WorkflowAIClient 포트로 AI 제공자 추상화 | ✅ 확정 |
| AC-21 | useWorkflowStore — 클라이언트 상태 소유 | WorkflowPlan, goalStatusMap, adjustmentHistory는 useWorkflowStore 소유. React Query는 읽기 전용 | ✅ 확정 |
| AC-22 | 채팅 조정 확인 필수 | WorkflowModification은 WorkflowDiffBubble 확인 후 적용. 즉시 적용 없음 | ✅ 확정 |
| AC-23 | 실행 중 step 조정 | 현재 executing step 변경 시 다음 step부터 반영. 실행 중단 없음 | ✅ 확정 |
| AC-24 | HarnessContext → WorkflowGenerator 입력 | HarnessFlow.markdown이 LLM 프롬프트의 에이전트 핸드오프 컨텍스트로 사용 | ✅ 확정 |
| AC-25 | WorkflowRegistry 실시간 재등록 | workflowSteps 변경 시 MissionWorkflowRegistry.register() 재호출 | ✅ 확정 |
| AC-26 | MissionWorkflowRegistry 위치 | apps/web/react/src/application/workflows/ — 웹 앱 컴포지션 루트. features/conversation 포트를 구현하지만 chat 도메인/애플리케이션은 모름 | ✅ 확정 |
| AC-27 | to-workflow-definition.ts 위치 | apps/web/react/src/application/workflows/ — 웹 앱 레이어. features/agent-runtime/application에 없음 (chat 타입 의존 방향 문제 방지) | ✅ 확정 |
| AC-28 | WorkflowAIClient 어댑터 위치 | apps/web/react/src/lib/ai/providers/ — 프로토타입에서 브라우저 직접 호출 허용. 포트/어댑터 구조로 추후 서버 이전 시 어댑터만 교체 | ✅ 확정 |
| AC-29 | 채팅 조정 파싱 — WebSocket | classifyIntent는 브라우저 (패턴 매칭, LLM 불필요). WorkflowModification 파싱은 `parse_workflow_modification` WebSocket 메시지로 서버 위임 | ✅ 확정 |
| AC-30 | Ollama HTTP 인증 | 로컬: apiKey='ollama' (임의값). 원격: nginx 프록시 + Authorization Bearer 토큰. baseUrl 오버라이드로 처리 | ✅ 확정 |
| AC-31 | goal ACL 어댑터 유지 | features/conversation/adapters/outbound/goal/create-goal-workflow-registry.ts 수정 없음. MissionWorkflowRegistry와 별개로 유지 | ✅ 확정 |
| AC-32 | WorkflowGenerator 재시도 전략 | 최대 3회, 지수 백오프 (즉시 → 1초 → 2초). 모두 소진 시 WorkflowGenerationError 던짐 — buildFallbackPlan 자동 호출 없음. retryGeneration()으로 사용자가 수동 재시도 | ✅ 확정 |
| AC-33 | 재시도 에러 UI 위치 | WorkflowAgentPanel 내부 배너만 사용. 채팅 시스템 메시지 없음. 배너에 "다시 시도" + "Preset 설정으로 이동" 두 버튼 제공 | ✅ 확정 |
| AC-34 | retryGeneration 트리거 방식 | useWorkflowStore.retryGeneration()이 generationStatus를 'idle'로 리셋 → use-workflow-context useEffect가 자동 감지해 새 3회 사이클 시작. 별도 ref/flag 없음 | ✅ 확정 |

---

## 18. 보류 항목

| # | 항목 | 도입 조건 |
|---|------|---------|
| D-1 | modelAuth 서버 이전 | WorkflowAIClient 어댑터를 서버로 이전 시. Anthropic/OpenAI API 키가 서버에만 보관됨. 어댑터 교체로 브라우저 코드 변경 없음 |
| D-2 | modelAuth 암호화 | D-1 이후. AES-256 또는 OS keychain |
| D-3 | Notion Agents 테이블 | team-notion.adapter 기존 스키마 확정 후 |
| D-4 | 개인 워크플로 step 건너뛰기 | 사용자 피드백으로 필요성 확인 후 |
| D-5 | 워크플로 실행 이력 영속화 | WorkflowEventJournal → Report flush (기존 Phase 4) |
| D-6 | WorkflowDeclarationRepository 구현 | Phase A 완료 후 agent-workflow 실행 루프 연결 시 |
| D-7 | AI 워크플로 초안 생성 (Preset) | Phase A–I 완료 후. AI가 HarnessFlow 형태로 초안 제안 → Preset 검토 |
| D-8 | Harness 품질 게이트 자동화 | INITIAL_HARNESS_METRICS 기반 자동 검증 |
| D-9 | WorkflowFeedback 피드백 루프 | 수락/수정/거부 이력 → 유사 Goal RAG 검색으로 WorkflowPlan 개선 |
| D-10 | Codex CLI subprocess 모드 | OpenAI 외에 `codex` 바이너리 subprocess 실행 모드. 현재는 SDK 직접 사용 |
| D-11 | Ollama 원격 인증 강화 | 원격 Ollama 서버에 nginx/Caddy 프록시 + JWT 또는 mTLS |
| D-12 | WorkflowErrorBanner 디자인 시스템 통합 | 앱 전체 에러 UI 레이아웃 렌더링 설계 후 WorkflowErrorBanner도 동일 스타일로 교체. 현재는 패널 전용 임시 컴포넌트 |
