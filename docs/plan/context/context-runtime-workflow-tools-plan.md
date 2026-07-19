# Context Runtime Workflow / Tool Governance 보강 계획

이 문서는 `resources/plan/context/` 아래의 기존 context engineering 문서들을 기준으로,
현재 리팩터링된 `chat-gateway`, `features/agent-runtime`, `features/conversation` 구조에 맞춰
다음 구현 단계를 정리한다.

목표는 Chat Gateway가 모든 context와 도구 데이터를 직접 들고 모델에 넘기는 구조가 아니라,
**workflow / subagent 실행 단위에서 필요한 agent artifact, context, skill, MCP, artifact assistant hook,
runtime policy hook, tool result가
정책에 따라 선택되고 materialize되는 구조**로 바꾸는 것이다.

참고:

- `resources/plan/context/context-engineering.md`
- `resources/plan/context/context-engineering-session-store.md`
- `resources/plan/context/context-engineering-hydrator.md`
- `resources/plan/context/context-engineering-budget.md`
- `resources/plan/context/context-engineering-mention.md`
- `resources/plan/context/context-engineering-context-inspection.md`
- `resources/plan/context/context-engineering-sufficiency.md`
- `resources/plan/context/agent-system-confidence.md`
- Blake Crosley, "Context Engineering is Architecture"
  - https://blakecrosley.com/ko/blog/context-is-architecture
- Blake Crosley, "Context Window Management: What 50 Sessions Taught Me About AI Development"
  - https://blakecrosley.com/ko/blog/context-window-management
- Blake Crosley, "Claude Code Hooks: Why Each of My 95 Hooks Exists"
  - https://blakecrosley.com/ko/blog/claude-code-hooks
- Blake Crosley, "MCP Servers Are the New Attack Surface"
  - https://blakecrosley.com/ko/blog/mcp-servers-are-the-new-attack-surface
- Blake Crosley writing index
  - https://blakecrosley.com/ko/writing
- Agent Skills Specification
  - https://agentskills.io/specification
- Model Context Protocol Specification
  - https://modelcontextprotocol.io/specification/2025-06-18

---

## 1. 현재 상태 요약

### 1.1 이미 구현된 기반

현재 코드 기준으로 다음 기반은 이미 들어와 있다.

`features/agent-runtime`

- `compactChatRuntimeContextRefs`
  - context kind별 예산 초과 시 결정론적으로 축약한다.
- `createChatRuntimeManifestSnapshot`
  - subagent 실행의 provider/model/toolPolicy/loadedContext/handoff/profile을 snapshot으로 만든다.
- `createInspectContextUseCase`
  - context 누락, 위험, 경계 오염, 예산 초과를 결정론적으로 검사한다.
- `createEvaluateContextSufficiencyUseCase`
  - inspection이 충분하지 않을 때만 LLM reviewer를 호출한다.
- `createEvaluateExecutionConfidenceUseCase`
  - context, 위험도, 실행 준비도, 검증 가능성 기반으로 orchestration confidence를 산정한다.
- `planAgentTools`, `resolveAgentToolPolicy`, `agentToolPolicyInstructions`
  - web/browser fetch 중심의 local tool planning과 tool policy instruction을 제공한다.
- `createSqliteSessionStore`
  - workspace-local `.collab.artifact/session/session.db`에 session/run/trace/manifest recall을 기록한다.

`apps/services/chat-gateway`

- `hydrateChatContextRefs`
  - `@file`, `@folder`, `@mission_doc`, `@git_diff`, recalled run ref를 hydrate한다.
- `ChatPromptWorkflowService`
  - route 결정, context hydration, compaction, runtime manifest, inspection, confidence, sufficiency trace를 연결한다.
- `RunRegistryService`
  - hot cache + session persistence append 계층을 갖는다.
- `RunQualityObserverService`
  - confidence/consensus 일부를 workflow observation으로 보낸다.
- `file-agent-runtime-profile-reader`
  - `.collab.artifact/agents/personal/active-profile.json`을 읽는다.

`features/conversation`

- 채팅 요청의 route/intent와 channel/execution/approval 도메인을 제공한다.
- AI runtime의 세부 context/tool 정책은 직접 소유하지 않는다.

`apps/agent/collab-agent-mcp`

- `chat.promptDryRun`, `chat.prompt`, `chat.resolveApproval`로 실제 Chat Gateway 경로를 MCP smoke harness로 호출한다.
- MCP는 제품 로직을 갖지 않는 thin inbound adapter라는 원칙을 유지한다.

### 1.2 현재 구현 상태와 Post-V1 확장

초기 미완 항목은 대부분 v1 구조로 해소되었다.

1. **Artifact consumption**
   - `RuntimeArtifactReader` port와 `createFileRuntimeArtifactReader` adapter가
     per-agent `agent.json`, `instructions.md`, skill/MCP/assistant-hook manifest, policy projection을 읽는다.
   - compiled artifact가 team settings보다 우선하며 mismatch는 guardrail trace warning으로 남긴다.
   - Post-V1 확장: artifact schema version/hash 검증과 remote/local runtime transport adapter.

2. **Runtime materialization boundary**
   - Chat Gateway는 `createPrepareRuntimeExecutionUseCase`를 통해 `ContextAssemblyPlan`,
     manifest, handoff package, confidence, dynamic workflow 준비 결과를 받는다.
   - local artifact/tool 세부 파싱은 outbound adapter와 agent-runtime application boundary로 밀렸다.
   - Post-V1 확장: 서버 Gateway와 Local Agent Runtime을 프로세스/transport 레벨로 분리.

3. **Workflow/subagent별 context materialization 계약**
   - `ContextAssemblyPlan`, `RuntimeManifestSnapshot`, `HandoffContextPackage`,
     `hookDispatchSummaries`가 실행 전후 계약을 나눈다.
   - handoff package는 session store JSON과 markdown projection으로 남는다.
   - Post-V1 확장: selected context range/digest를 실제 파일 range 재조회와 연결.

4. **Skill/MCP/artifact assistant hook/runtime policy hook governance**
   - skill inventory는 descriptor-only, selected skill은 progressive excerpt로 제한된다.
   - MCP는 capability snapshot/approval projection으로 다뤄지고, assistant hook script는 descriptor 후보와 approval 대상으로 낮춰진다.
   - runtime policy hook은 `features/agent-runtime` builtin pure validator registry와 dispatcher를 통과한다.
   - Post-V1 확장: selected skill references/assets의 실제 progressive load 사용량 관측과 external runtime policy hook dispatcher.

5. **Low confidence action**
   - `request_context`, `request_approval`, `stop`은 route executor 전 보류/중단 분기로 적용된다.
   - `add_review_agent`는 registered agent와 AI-generated dynamic agent node를 plan/materialize하고 companion consensus를 approval gate 전에 반영한다.
   - Post-V1 확장: 범용 execution approval 타입과 실제 장기 실행 workflow scheduler.

---

## 2. 설계 원칙

### 2.1 Context는 파일이 아니라 로딩/전파 아키텍처다

Blake Crosley의 context engineering 글에서 가져올 핵심은 다음이다.

- context의 품질은 파일 수가 아니라 **언제 무엇을 로드하고 무엇을 제외하는가**에 달려 있다.
- skill은 필요 시 로드되어야 하고, runtime policy hook은 생명주기 이벤트에 의해 발동되어야 한다.
- artifact assistant hook은 사용자의 작업 보조 capability이며, runtime guardrail과 같은 권한으로 자동 실행하지 않는다.
- subagent에는 일관성을 위한 공유 원칙은 전달하되, 전체 대화나 다른 agent의 내부 판단은 기본 전파하지 않는다.
- context window는 예산이다. 영속 instruction과 tool output도 작업 메모리와 경쟁한다.

Collab에 적용하면 다음 원칙이 된다.

```text
Orchestrator
  넓은 routing/context 후보를 본다.

Workflow Runtime
  요청별 실행 계획과 agent graph를 만든다.

Subagent
  자신에게 위임된 task, selected artifact, 명시 context, tool result, output contract만 본다.

Runtime Manifest
  실행 후 UI와 MCP가 관측할 수 있는 projection이다.

Context Assembly Plan
  실행 전 어떤 context/tool/artifact가 선택됐는지 설명하는 계약이다.
```

### 2.2 Chat Gateway는 carrier가 아니라 coordinator다

Chat Gateway는 모든 데이터를 읽어서 하나의 거대한 prompt를 만드는 곳이 아니다.

Gateway의 책임:

- socket/session/request/run lifecycle 생성
- route/intent 판단 호출
- local runtime에 context assembly 요청
- manifest/trace/approval event publish
- hot cache projection 유지

Gateway가 직접 소유하지 말아야 할 책임:

- local artifact schema의 세부 파싱 규칙
- local skill/MCP/artifact assistant hook registry의 신뢰 판단
- runtime policy hook builtin registry와 guardrail decision
- workspace file 전문 로딩 정책
- tool result 생성
- context sufficiency/confidence 규칙
- session recall DB schema

현재는 in-process import로 동작해도, 포트의 형태는 서버 Gateway와 Local Agent Runtime 분리를 전제로 둔다.

### 2.3 MCP는 도구가 아니라 신뢰 경계다

MCP 관련 계획에는 보안 원칙이 반드시 포함되어야 한다.

Blake Crosley의 MCP 보안 글은 MCP 서버를 "연결된 모든 서버가 확장하는 신뢰 경계"로 본다.
특히 URL, 파일 경로, shell command를 받는 도구에는 실행 전 입력 검증 hook이 필요하다는 점을 강조한다.

Collab 적용 원칙:

- MCP tool은 product logic을 구현하지 않는다.
- MCP tool은 service API 또는 local runtime port를 호출하는 inbound adapter다.
- MCP descriptor는 prompt context가 될 수 있으므로 tool poisoning을 고려한다.
- MCP tool input은 `PreToolUse` 성격의 policy hook을 통과해야 한다.
- MCP server version/source/transport는 manifest에 기록되어야 한다.
- 위험 capability는 approval 또는 workspace root allowlist 없이 활성화하지 않는다.

### 2.4 표준은 source of truth, Collab은 overlay다

skill, MCP, artifact assistant hook, runtime policy hook을 모두 같은 "Collab 도구"로 취급하면 런타임은 빠르게 닫힌 생태계가 된다.
계획의 기본 원칙은 다음과 같이 분리한다.

| 영역 | 따라야 할 기준 | Collab이 추가하는 것 |
|---|---|---|
| Skill | Agent Skills 패키지 구조: `SKILL.md`, frontmatter, `scripts/`, `references/`, `assets/` | agent/preset별 선택 우선순위, trust/promotion 기록, progressive load 결정 |
| MCP | MCP host/client/server, tools/resources/prompts, roots/sampling/elicitation, authorization/consent | capability taxonomy, workspace allowlist, approval policy, tool result 검증 |
| Artifact Assistant Hook | 보편 표준 없음. 사용자 작업 보조 automation 관행을 따르되 안전한 capability 선언 필요 | `.collab.artifact/assistant-hooks/manifest.json`, trigger/loadMode, approval policy, skill/MCP와 같은 assistant capability 취급 |
| Runtime Policy Hook | Claude Code류 lifecycle hook은 guardrail 참조 모델 | `features/agent-runtime` builtin registry, 이벤트, matcher, pure validator, trace, approval linkage |

따라서 `.collab.artifact`는 skill이나 MCP 표준 자체를 재정의하지 않고, runtime guardrail hook의 source of truth도 아니다.
대신 표준 객체를 참조하고, 팀/개인 설정에서 유래한 정책 overlay와 사용자 보조 capability projection을 둔다.

### 2.5 Handoff는 초기 context load 계약이다

context window management 글에서 중요한 지점은 새 세션이나 새 subagent가 전체 과거를 다시 읽지 않아야 한다는 점이다.
후속 에이전트가 곧바로 작업할 수 있도록 상태, 파일, 결정, 차단점, 다음 행동이 압축된 handoff 문서가 필요하다.

Collab의 handoff는 현재 `WorkflowDeclaration`과 `HandoffSpec`에 이미 존재한다.
현재 구현은 이를 단순 trace가 아니라 **다른 에이전트로 넘어가는 초기 context load contract**인
`HandoffContextPackage`로 materialize한다.

핵심 원칙:

- handoff package는 전체 chat history가 아니라 task state summary다.
- 새 agent는 `HandoffSpec.content`, 이전 agent의 output summary, 관련 artifact ref, target context refs를 먼저 로드한다.
- `WorkflowSpec.context`는 무조건 많은 context를 넘기는 플래그가 아니라 load budget/profile을 결정한다.
- 큰 파일 전문 대신 file digest, relevant range, changed file list, decision log를 우선 전달한다.
- handoff package가 없으면 `handoff_without_payload`를 hard gate로 다룬다.
- handoff package는 session store와 filesystem artifact 양쪽에 남아 context window 경계를 넘어 유지되어야 한다.

### 2.6 Runtime Policy Hook은 guardrail이며 사고에서 생긴다

Claude Code hooks 글에서 가져올 원칙은 hook을 "편의 자동화"가 아니라 확률적 LLM 위에 놓는 결정론적 가드레일로 보는 것이다.
특히 PreToolUse, PostToolUse, UserPromptSubmit, Stop 계열 이벤트는 Collab에서도 다음처럼 해석된다.

| 참조 lifecycle | Collab event | 목적 |
|---|---|---|
| UserPromptSubmit | `before_context_assembly` | 날짜/branch/profile 등 런타임 메타 주입, prompt/context 정책 점검 |
| PreToolUse | `before_tool_use` | risky tool/MCP input 차단, 승인 필요 여부 결정 |
| PostToolUse | `after_tool_result` | prompt injection, secret, size cap, source labeling 검증 |
| Stop | `before_response_commit` / `after_run_completed` | 품질 게이트, review 필요성, handoff 문서 생성/검증 |
| SessionStart | `before_subagent_start` | handoff package와 project memory 초기 로드 |

Collab 적용 원칙:

- v1 hook은 pure validation과 context injection projection만 허용한다.
- shell/network/file write가 필요한 side-effect hook은 별도 capability와 approval 없이는 실행하지 않는다.
- hook은 많이 만드는 것보다 실제 실패를 막는 소수의 정책부터 시작한다.
- runtime policy hook 구현은 `agent-runtime` builtin registry에 두고, 활성화/비활성화 정책은 team/personal preset 또는 runtime config로 둔다.
- `.collab.artifact`의 assistant hook은 작업 보조 capability이며, runtime policy hook처럼 guardrail 권한으로 자동 실행하지 않는다.
- hook 실행 결과는 block/allow/modify/warn 중 하나로 trace에 남긴다.

---

## 3. 목표 아키텍처

### 3.1 Runtime 흐름

```text
사용자 chat prompt
  → features/conversation: route / requestRef / intent
  → Chat Gateway: run/session hot projection 생성
  → Context Runtime: ContextAssemblyPlan 생성
      ├─ workspace bootstrap
      ├─ agent artifact claim
      ├─ explicit @ refs
      ├─ session recall refs
      ├─ selected skills
      ├─ selected MCPs
      ├─ selected hooks
      ├─ tool policy
      ├─ budget
      └─ output contract
  → Context Runtime: subagent workflow materialization
      ├─ per-subagent RuntimeManifestSnapshot
      ├─ prompt input
      ├─ tool prefetch result
      └─ hook execution result
  → agent-runtime: inspection / sufficiency / confidence
  → OrchestrationDecision
      ├─ execute single subagent
      ├─ request context
      ├─ plan registered/dynamic companion workflow
      ├─ request approval
      └─ stop
  → model/tool execution
  → trace/session/quality observation
```

### 3.2 모듈 책임

| 모듈 | 책임 | 산출물 |
|---|---|---|
| `features/conversation` | request route, channel/execution/approval 도메인 | `ConversationInstructionRoute`, request/task refs |
| `features/agent-runtime` | context assembly 정책, artifact resolution, tool policy, inspection, confidence, consensus | `ContextAssemblyPlan`, `RuntimeManifestSnapshot`, `ExecutionConfidenceReport` |
| `apps/services/chat-gateway` | socket orchestration, run projection, event emit, approval registry | run/trace/manifest event, hot cache |
| `features/team-collaboration` / `team-api` | team/personal settings compile, `.collab.artifact` 작성 | agent projects, skill package refs, MCP server refs, policy projections |
| `workspace-api` | document/mission/workspace context 제공 | hydrated document/mission refs |
| `apps/agent/collab-agent-mcp` | external agent harness | dry-run/prompt/approval smoke |

---

## 4. 새 핵심 개념

### 4.1 ContextAssemblyPlan

`RuntimeManifestSnapshot`은 실행 후 관측 projection이다.
그 전에 실행 준비 자체를 설명하는 `ContextAssemblyPlan`이 필요하다.

초기 타입 초안:

```typescript
export interface ContextAssemblyPlan {
  readonly id: string;
  readonly requestRefId: string;
  readonly route: 'status_query' | 'workspace_edit_plan' | 'model_response';
  readonly workspacePath?: string;
  readonly orchestrator: {
    readonly workAreaIds: readonly string[];
    readonly boundFlowIds: readonly string[];
    readonly primaryFlowId: string;
  };
  readonly agentClaim?: {
    readonly agentId: string;
    readonly name?: string;
    readonly tier: 'team' | 'personal' | 'dynamic';
    readonly scope: readonly string[];
    readonly source: 'compiled-artifact' | 'team-settings' | 'dynamic-fallback';
    readonly projectPath?: string;
  };
  readonly contextLoads: readonly ContextLoadPlanItem[];
  readonly toolLoads: readonly ToolLoadPlanItem[];
  readonly skillLoads: readonly SkillLoadPlanItem[];
  readonly mcpLoads: readonly McpLoadPlanItem[];
  readonly assistantHookLoads: readonly AssistantHookLoadPlanItem[];
  readonly runtimePolicyHookLoads: readonly RuntimePolicyHookLoadPlanItem[];
  readonly handoff?: HandoffContextPackagePlan;
  readonly budget: {
    readonly limits: Readonly<Record<string, number>>;
    readonly expectedUsage?: Readonly<Record<string, number>>;
  };
  readonly outputContract?: {
    readonly kind: 'text' | 'structured' | 'workspace_edit_plan';
    readonly schemaName?: string;
    readonly requiresVerification: boolean;
  };
  readonly policy: {
    readonly toolPolicy: WorkflowAIToolPolicy;
    readonly confidenceThreshold?: number;
    readonly spawnBudgetHint?: number;
    readonly lowConfidenceAction?: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
  };
}
```

`ContextLoadPlanItem`:

```typescript
export interface ContextLoadPlanItem {
  readonly id: string;
  readonly kind:
    | 'workspace_root'
    | 'workspace_file'
    | 'workspace_directory'
    | 'workspace_context_file'
    | 'mission_doc'
    | 'git_diff'
    | 'session_recall'
    | 'agent_instruction'
    | 'handoff'
    | 'tool_result';
  readonly source: 'user_mention' | 'hydrator' | 'artifact' | 'session_store' | 'tool_runtime' | 'workflow';
  readonly label: string;
  readonly path?: string;
  readonly reason: string;
  readonly budgetKind?: string;
  readonly required: boolean;
  readonly propagateTo: 'orchestrator' | 'claimed_subagent' | 'review_subagent' | 'all_subagents';
  readonly status: 'planned' | 'loaded' | 'compacted' | 'skipped' | 'failed';
}
```

핵심은 "모델 입력에 들어간 결과"뿐 아니라 "왜 들어갔거나 제외됐는지"를 남기는 것이다.

`HandoffContextPackagePlan`:

```typescript
export interface HandoffContextPackagePlan {
  readonly workflowDeclarationId: string;
  readonly fromAgentId: string;
  readonly toAgentId: string;
  readonly trigger: string;
  readonly contextStrategy: 'recent_outputs' | 'token_8k' | 'token_16k' | 'token_32k' | 'full_mission';
  readonly reviewGate: string;
  readonly conflictRule: string;
  readonly initialLoad: readonly ContextLoadPlanItem[];
  readonly summary: {
    readonly status: 'ready' | 'blocked' | 'needs_context' | 'needs_approval';
    readonly changedFiles: readonly string[];
    readonly decisions: readonly string[];
    readonly blockers: readonly string[];
    readonly nextActions: readonly string[];
  };
  readonly requiredBeforeStart: boolean;
}
```

이 타입은 `features/agent-runtime/domain/workflow-declaration`의 기존 `WorkflowDeclaration`,
`WorkflowSpec`, `HandoffSpec`을 runtime context load 관점으로 투영한 것이다.
새 agent가 시작될 때는 이 package가 `agent_instruction`보다 뒤, 대용량 workspace file보다 앞에 로드된다.

### 4.2 RuntimeArtifactBundle

agent artifact를 실행용으로 해석한 결과다.

```typescript
export interface RuntimeArtifactBundle {
  readonly agent: {
    readonly id: string;
    readonly name: string;
    readonly tier: 'team' | 'personal';
    readonly scope: readonly string[];
    readonly projectPath: string;
  };
  readonly instructions: {
    readonly path: string;
    readonly content: string;
    readonly source: 'compiled-artifact';
  };
  readonly skillPackages: readonly AgentSkillPackageRef[];
  readonly skillPolicyOverlays: readonly CollabSkillPolicyOverlay[];
  readonly mcpServers: readonly McpServerRef[];
  readonly mcpCapabilitySnapshots: readonly McpCapabilitySnapshot[];
  readonly assistantHooks: readonly CollabAssistantHookRef[];
  readonly initScripts: readonly {
    readonly path: string;
    readonly content?: string;
    readonly executable: boolean;
  }[];
  readonly readAt: string;
}
```

`RuntimeArtifactBundle`은 `chat-gateway` application port로 읽거나, 장기적으로 local runtime transport를 통해 얻는다.

중요한 점:

- `skillPackages`는 Agent Skills 표준 패키지 참조다. `SKILL.md`의 frontmatter와 디렉터리 구조를 Collab schema로 복사하지 않는다.
- `skillPolicyOverlays`는 agent별 우선순위, 허용 도구, promotion 상태, compatibility 검증 결과 같은 Collab 추가 정책이다.
- `mcpServers`는 MCP server connection/ref다.
- `mcpCapabilitySnapshots`는 tools/resources/prompts/capabilities list 결과와 신뢰 정보를 기록한 실행 시점 snapshot이다.
- `assistantHooks`는 `.collab.artifact`에 선언된 사용자 작업 보조 capability다. runtime guardrail로 자동 실행하지 않는다.
- runtime policy hook은 이 bundle에서 읽지 않고 `features/agent-runtime` builtin registry와 runtime config에서 결정한다.

### 4.3 Skill / MCP / Assistant Hook / Runtime Policy Hook Decision Lifecycle

skill, MCP, artifact assistant hook, runtime policy hook은 실행 생명주기가 다르다. 하나의 `candidate -> selected -> executed` 흐름으로 뭉치면
표준을 잘못 모델링하게 된다.

Skill decision:

```text
discovered
  → descriptor_indexed
  → selected
  → body_partially_loaded
  → script_allowed? (optional)
  → used
  → recommended_for_preset? (optional)
```

MCP decision:

```text
server_discovered
  → connection_allowed
  → capabilities_listed
  → tool_selected
  → input_policy_checked
  → approval_required? (optional)
  → called
  → result_validated
  → recorded
```

Artifact assistant hook decision:

```text
discovered
  → descriptor_indexed
  → selected
  → approval_required? (optional)
  → loaded_or_scheduled
  → used
  → recommended_for_preset? (optional)
```

Runtime policy hook decision:

```text
registered
  → matcher_evaluated
  → executed
  → allowed | blocked | modified | warned
  → recorded
```

각 단계는 trace로 남길 수 있어야 한다. 특히 runtime policy hook은 "도구"가 아니라 다른 decision을 막거나 수정하는
runtime governance layer로 저장한다. artifact assistant hook은 skill/MCP와 같은 assistant capability로 저장한다.

```typescript
type RuntimeDecisionStatus =
  | 'candidate'
  | 'selected'
  | 'blocked_by_policy'
  | 'requires_approval'
  | 'loaded'
  | 'executed'
  | 'allowed'
  | 'blocked'
  | 'modified'
  | 'warned'
  | 'failed'
  | 'promoted';
```

---

## 5. Artifact 구조 확장

현재 구조:

```text
.collab.artifact/
  agents/
    personal/
      active-profile.json
      manifest.json
      front/
        agent.json
        instructions.md
        skills/manifest.json
        mcps/manifest.json
        scripts/init.mjs
```

제안 구조:

```text
.collab.artifact/
  agents/
    personal/
      active-profile.json
      manifest.json
      front/
        agent.json
        instructions.md
        skills/
          manifest.json        # Agent Skills package refs + Collab overlay refs
        mcps/
          manifest.json        # MCP server refs + capability snapshot refs
        assistant-hooks/
          manifest.json        # user assistance hook refs, not runtime guardrails
        scripts/
          init.mjs
        policy/
          context.json
          tools.json
          handoff.json         # optional generated handoff load policy
```

### 5.1 Skill manifest는 표준 skill package를 참조한다

`skills/manifest.json`은 Agent Skills 표준을 재정의하지 않는다.
표준 skill은 다음 형태를 갖는 디렉터리다.

```text
skill-name/
  SKILL.md
  scripts/
  references/
  assets/
```

Collab artifact는 이 패키지를 다음처럼 참조한다.

```json
{
  "kind": "collab-agent-skill-index",
  "version": 1,
  "agentId": "front",
  "skills": [
    {
      "name": "frontend-design",
      "packageRef": "file://.collab.artifact/skills/frontend-design",
      "standard": "agent-skills",
      "descriptorPath": "SKILL.md",
      "selection": {
        "priority": 90,
        "workAreas": ["front", "design"],
        "loadMode": "progressive"
      },
      "policyOverlay": {
        "allowedTools": ["workspace.read", "workspace.edit"],
        "requiresApprovalForScripts": true
      }
    }
  ]
}
```

선택 시 `SKILL.md` frontmatter의 `name`, `description`, `compatibility`, `allowed-tools`, `metadata`를 읽되,
Collab 전용 필드는 `metadata.collab` 또는 artifact overlay에 둔다.

### 5.2 MCP manifest는 server ref와 capability snapshot을 분리한다

`mcps/manifest.json`은 MCP protocol 객체를 복사하지 않는다.
server connection 정보와 capability list 결과의 snapshot을 나눈다.

```json
{
  "kind": "collab-agent-mcp-index",
  "version": 1,
  "agentId": "front",
  "servers": [
    {
      "name": "collab-agent-mcp",
      "transport": "stdio",
      "command": "node",
      "args": ["apps/agent/collab-agent-mcp/dist/server.js"],
      "trust": "workspace-local",
      "source": "compiled-artifact"
    }
  ],
  "capabilitySnapshots": [
    {
      "serverName": "collab-agent-mcp",
      "listedAt": "2026-06-28T00:00:00.000Z",
      "tools": ["chat.promptDryRun", "chat.prompt", "chat.resolveApproval"],
      "resources": [],
      "prompts": [],
      "requiresConsent": true
    }
  ]
}
```

MCP tool annotation/description은 trusted server에서 얻은 것이 아니면 낮은 신뢰도 context로 취급한다.
MCP spec의 consent/control 원칙에 맞춰 tool invocation은 host가 승인/권한 흐름을 소유해야 한다.

### 5.3 Assistant hook manifest는 사용자 보조 capability다

`.collab.artifact`에 있는 hook은 runtime guardrail이 아니다.
사용자가 작업 중 반복적으로 필요한 보조 동작을 agent가 선택적으로 참고하거나 실행 후보로 올리는 capability다.

초기 assistant hook manifest:

```json
{
  "kind": "collab-agent-assistant-hook-index",
  "version": 1,
  "agentId": "front",
  "assistantHooks": [
    {
      "name": "front-workflow-helper",
      "source": "compiled-artifact",
      "path": "assistant-hooks/front-workflow-helper.md",
      "trigger": "workflow_event",
      "loadMode": "descriptor",
      "policyOverlay": {
        "requiresApprovalForScripts": true,
        "allowedTools": ["workspace.read"]
      },
      "description": "프론트엔드 변경 작업에서 필요한 사전 점검과 리뷰 체크리스트를 보조합니다."
    }
  ]
}
```

정책:

- artifact assistant hook은 skill/MCP와 같은 사용자 보조 capability다.
- runtime policy hook처럼 `before_tool_use` 차단 권한을 갖지 않는다.
- script 실행이 필요한 assistant hook은 skill script와 같은 approval/capability 정책을 따른다.
- artifact reader는 `assistant-hooks/manifest.json` 또는 agent가 명시한 `assistantHookManifestPath`만 읽는다.
- `policy/hooks.json`은 v1 실행 artifact로 사용하지 않는다. runtime guardrail 활성화는 app/team preset 또는 runtime config에서 결정한다.

### 5.4 Runtime policy hook은 agent-runtime builtin registry다

초기 runtime policy hook registry entry 예시:

```json
{
  "kind": "collab-runtime-policy-hook",
  "version": 1,
  "hooks": [
    {
      "name": "validate-mcp-input",
      "event": "before_tool_use",
      "matcher": {
        "toolKinds": ["mcp", "web.fetch", "browser.fetch"],
        "capabilities": ["workspace.read", "web.fetch", "mcp.*"]
      },
      "source": "runtime-builtin",
      "implementation": "validateMcpAndToolInput",
      "capabilities": ["mcp.input.validate", "url.validate", "path.validate"],
      "policy": {
        "default": "enforce",
        "requiresApproval": false
      },
      "description": "MCP/tool input에서 내부 주소, 민감 경로, shell injection 패턴을 차단합니다."
    }
  ]
}
```

지원할 event:

| Event | 시점 | 예 |
|---|---|---|
| `before_context_assembly` | 사용자 prompt 수신 후, context 후보 생성 전 | 날짜/branch/profile projection, prompt risk check |
| `before_context_hydration` | `@` ref hydrate 전 | root/path allowlist 검증 |
| `after_context_hydration` | hydrate 후 | sensitive context redact |
| `before_subagent_start` | subagent 모델 호출 준비 전 | handoff package / project memory 초기 로드 검증 |
| `before_model_run` | 모델 호출 전 | missing context hard gate |
| `before_tool_use` | tool/MCP 호출 전 | URL/path/shell input 검증 |
| `after_tool_result` | tool result 수신 후 | prompt injection marker, size cap |
| `before_workspace_edit` | 파일 적용 전 | approval/diff 검증 |
| `before_response_commit` | 최종 응답/structured output 확정 전 | quality gate, required citation/schema 검증 |
| `after_run_completed` | 실행 종료 후 | observation/quality signal 기록 |

정책:

- runtime policy hook은 Collab 전용 guardrail이다. Agent Skills, MCP, artifact assistant hook의 표준 파일로 간주하지 않는다.
- 구현 source of truth는 `features/agent-runtime` 내부 builtin registry다.
- team/personal preset은 runtime policy hook의 활성화/비활성화와 enforcement level만 overlay한다.
- v1은 runtime-builtin pure validator만 허용한다.
- external script hook은 `capabilities`, `timeoutMs`, `workingDirectory`, `network`, `fileSystem` 권한 선언과 approval 정책이 필요하다.
- `before_tool_use` hook 실패는 기본 block이다.
- `after_tool_result` hook 실패는 result를 context에 넣지 않고 warning/stop decision으로 전환한다.
- `before_response_commit` hook 실패는 companion/dynamic workflow planning 또는 사용자 approval로 전환할 수 있다.

### 5.5 Context policy artifact

`policy/context.json`:

```json
{
  "kind": "collab-context-policy",
  "version": 1,
  "agentId": "front",
  "alwaysLoad": ["agent_instruction"],
  "loadOnMention": ["workspace_file", "workspace_directory", "mission_doc", "session_recall"],
  "defaultPropagate": {
    "chat_message": "orchestrator",
    "session_recall": "claimed_subagent",
    "workspace_directory": "claimed_subagent",
    "tool_result": "claimed_subagent"
  },
  "budgetOverrides": {
    "agentInstructions": 8000,
    "explicitFileRefs": 40000,
    "toolResults": 24000
  }
}
```

### 5.6 Tool policy artifact

`policy/tools.json`:

```json
{
  "kind": "collab-tool-policy",
  "version": 1,
  "agentId": "front",
  "allowedCapabilities": ["web.fetch", "browser.fetch", "git.diff", "workspace.read"],
  "blockedCapabilities": ["shell.write", "network.internal", "secret.read"],
  "approvalRequired": ["workspace.edit", "shell.readOnly", "mcp.remote"],
  "blockedPatterns": ["**/.env", "**/.ssh/**", "**/*token*"]
}
```

이 파일은 user/team preset에서 생성되는 artifact다. 사람이 직접 수정하는 원본은 Preset UI/저장소 설정이어야 한다.

### 5.7 Handoff policy artifact

`policy/handoff.json`은 `WorkflowDeclaration`을 대체하지 않는다.
각 agent가 handoff를 받을 때 무엇을 먼저 로드해야 하는지에 대한 generated projection이다.

```json
{
  "kind": "collab-handoff-load-policy",
  "version": 1,
  "agentId": "review",
  "initialLoadOrder": [
    "handoff_summary",
    "agent_instruction",
    "changed_file_digest",
    "target_context_refs",
    "selected_tool_results"
  ],
  "neverPropagate": [
    "primary_agent_reasoning",
    "full_chat_history",
    "unvalidated_tool_result"
  ],
  "compactAfter": {
    "subtaskCompleted": true,
    "contextUsageRatio": 0.6
  },
  "requiredSections": ["status", "files", "decisions", "blockers", "next"]
}
```

이 projection은 context window 관리 원칙을 실행 정책으로 옮긴 것이다.
새 agent는 이 정책에 따라 최소 초기 context를 먼저 로드하고, 부족할 때만 추가 파일/도구 결과를 요청한다.

---

## 6. Skill / MCP / Hook 선택 정책

### 6.1 Skill 선택

Skill 선택은 Agent Skills 표준 descriptor를 먼저 보고, Collab overlay를 나중에 적용한다.

표준 입력:

- `SKILL.md` frontmatter `name`
- `SKILL.md` frontmatter `description`
- optional `compatibility`
- optional `allowed-tools`
- optional `metadata`
- optional `scripts/`, `references/`, `assets/`

Collab 선택 입력:

- route
- requested work areas
- claimed agent scope
- user instruction keywords
- explicit URL/file kind
- context inspection result
- confidence dimension
- artifact skill manifest
- local skill inventory

초기 선택 규칙:

| 조건 | 후보 skill |
|---|---|
| `front`, `design`, `React`, `UI`, `CSS` | `frontend-design` |
| UI 구현 또는 디자인 handoff | `design-review` |
| 코드 변경 범위가 2개 파일 이상 | `incremental-implementation` |
| confidence 낮음 또는 review/test 키워드 | `code-review-and-quality` |
| docs/spec/plan 요청 | `spec-driven-development` 또는 plan agent 기본 instruction |
| security/auth/token/delete/deploy | security/review 계열 skill |

정책:

- artifact manifest에 선언된 skill package ref가 우선이다.
- local skill inventory는 fallback 또는 추천 후보로만 쓴다.
- skill 전문은 subagent에 항상 넣지 않는다.
  - manifest에는 descriptor를 넣는다.
  - prompt에는 선택된 skill의 필요한 일부만 progressive loading한다.
- skill script 실행은 tool 실행과 별도 approval/policy를 통과해야 한다.
- stale skill 방지를 위해 Collab overlay 또는 registry에 `lastVerifiedAt`, `sourceVersion`, `compatiblePackages`를 둔다.
- runtime 중 발견한 skill은 자동으로 agent artifact에 추가하지 않고 `recommendedSkill` trace와 preset 개선 후보로 남긴다.

### 6.2 MCP 선택

MCP 선택은 MCP 표준 capability와 Collab 정책 capability를 분리한다.

MCP 표준 관점:

- server connection
- server capabilities
- tools/resources/prompts list
- roots/sampling/elicitation 사용 가능성
- authorization/consent 필요 여부

Collab 정책 관점:

| Capability | 예 | 기본 정책 |
|---|---|---|
| `github` | PR/issue/check/log | 연결된 GitHub plugin이 있을 때 허용, write는 approval |
| `figma` | figma.com URL, 디자인 생성 | Figma plugin skill prerequisite 준수, write는 사용자 의도 필요 |
| `workspace` | local file/context | workspace root 안에서만 |
| `browser.fetch` | dynamic page | guided policy + planner 감지 |
| `web.fetch` | public URL | public URL만, internal URL 차단 |
| `shell` | test/build/status | readOnly부터, write/destructive 금지 |

MCP 보안 정책:

- 모든 MCP server는 trust boundary로 기록한다.
- remote MCP는 URL allowlist와 version/source pinning이 필요하다.
- tool description을 prompt에 그대로 신뢰하지 않는다.
- MCP tool/resource/prompt list 결과는 `mcpCapabilitySnapshots`에 기록한다.
- server capability snapshot이 이전 승인 시점과 달라지면 재승인 또는 warning 대상이다.
- roots는 workspace root/approvedRoots와 일치해야 한다.
- sampling/elicitation은 사용자가 볼 수 있는 approval/consent 흐름 없이는 허용하지 않는다.
- MCP 결과는 `tool_result` context로 들어가기 전에 injection marker 검사를 통과해야 한다.
- 내부 주소, metadata endpoint, localhost, private network URL은 기본 차단한다.
- file path 입력은 workspace root 또는 approvedRoots 안인지 검증한다.

### 6.3 Artifact Assistant Hook 선택

Artifact assistant hook은 표준 skill/MCP 기능도, runtime guardrail도 아니다.
선택은 agent artifact, workArea, route, 사용자가 요청한 작업 보조 패턴에 따라 결정한다.

정책:

- artifact manifest에 선언된 assistant hook ref가 우선이다.
- descriptor만 progressive load하고, script body는 필요 시 approval 후 로드한다.
- hook이 workspace 밖 파일을 읽거나 네트워크를 호출하려면 별도 capability가 필요하다.
- 실행 중 발견한 assistant hook은 자동으로 agent artifact에 추가하지 않고 preset 개선 후보로 남긴다.
- artifact assistant hook 실패는 기본적으로 runtime tool call을 차단하지 않는다. 차단이 필요하면 runtime policy hook으로 승격해야 한다.

### 6.4 Runtime Policy Hook 선택

Runtime policy hook은 표준 skill/MCP 기능이 아니라 Collab runtime guardrail이다.
선택은 lifecycle event, matcher, 위험 capability, agent/workflow policy로 결정한다.

| Event | 기본 hook |
|---|---|
| `before_context_assembly` | prompt/context risk classifier |
| `before_subagent_start` | handoff package presence validator |
| `before_tool_use` | URL/path/shell input validator |
| `after_tool_result` | result size cap + prompt injection detector |
| `before_workspace_edit` | approval/diff validator |
| `before_response_commit` | output contract / quality gate validator |
| `after_run_completed` | quality observation recorder |

Runtime policy hook은 "자동으로 유용한 코드를 실행"하는 기능이 아니라 governance layer다.

정책:

- runtime policy hook은 `features/agent-runtime` builtin registry에 선언된 것만 실행한다.
- team/personal preset이나 runtime config는 builtin hook의 enabled/enforcement level을 조정한다.
- `.collab.artifact` assistant hook은 여기서 실행하지 않는다.
- runtime policy hook 실패는 기본적으로 해당 tool call 또는 lifecycle transition을 block한다.
- runtime policy hook result는 trace에 남긴다.
- v1 runtime policy hook은 pure function으로 제한하고, external script hook은 후속 단계로 둔다.
- runtime policy hook은 과도하게 늘리지 않는다. git/workspace 안전, context load/handoff, tool input/result 검증, output quality gate부터 시작한다.

### 6.5 Handoff 초기 context load 선택

다른 agent로 넘어갈 때는 `WorkflowDeclaration`이 존재한다는 사실만으로 충분하지 않다.
수신 agent가 시작되는 순간에 로드할 context package를 결정해야 한다.

입력:

- `WorkflowDeclaration.fromAgentId`
- `WorkflowDeclaration.toAgentId`
- `WorkflowSpec.trigger`
- `WorkflowSpec.context`
- `WorkflowSpec.autoRoute`
- `ExecutionPolicy.maxSessionWait`
- `ExecutionPolicy.maxCoordination`
- `HandoffSpec.trigger`
- `HandoffSpec.content`
- `HandoffSpec.reviewGate`
- `HandoffSpec.conflictRule`
- upstream run output summary
- changed file list / target refs / tool result refs

초기 load 우선순위:

1. handoff summary: status, task, constraints, next action
2. receiving agent instruction
3. user request의 delegated form
4. changed file digest와 relevant range
5. selected explicit refs
6. selected validated tool results
7. session recall summary

전파하지 않는 것:

- upstream agent reasoning stream
- full chat history
- unvalidated tool result
- unrelated workspace file 전문
- remote MCP descriptor 전문

`WorkflowSpec.context` 적용:

| ContextStrategy | 적용 |
|---|---|
| `recent_outputs` | upstream output summary와 changed file digest만 |
| `token_8k` | handoff summary + target refs 최소 범위 |
| `token_16k` | target refs 일부 본문과 tool result summary 포함 |
| `token_32k` | review/test agent가 필요한 파일 범위를 더 넓게 포함 |
| `full_mission` | mission doc과 핵심 architecture context 포함, 그래도 reasoning/full history는 제외 |

context usage가 60% 근처에 도달하거나 하위 작업 하나가 완료되면 handoff summary를 갱신하고,
큰 tool output과 파일 전문은 session store/file artifact 참조로 내린다.

---

## 7. Subagent Workflow Materialization

Subagent workflow materialization은 "어떤 agent를 호출할 것인가"만 결정하지 않는다.
다음 agent가 시작되는 첫 context window에 무엇이 들어갈지 결정하고, 그 결정을 traceable package로 남긴다.

현재 코드의 대응 관계:

| 현재 도메인 | runtime materialization에서의 의미 |
|---|---|
| `WorkflowDeclaration.id` | handoff package와 trace를 묶는 workflow edge id |
| `fromAgentId` / `toAgentId` | context 생산자 / 수신자 |
| `WorkflowSpec.trigger` | handoff가 자동 실행될 조건 |
| `WorkflowSpec.context` | 초기 context budget/profile |
| `WorkflowSpec.autoRoute` | model이 delegation을 결정할 수 있는지 |
| `ExecutionPolicy.maxSessionWait` | handoff wait/timeout guard |
| `ExecutionPolicy.maxCoordination` | recursive/repeated handoff guard |
| `HandoffSpec.trigger` | 사람이 읽는 trigger 설명 |
| `HandoffSpec.content` | 수신 agent에게 전달할 핵심 작업 내용 |
| `HandoffSpec.reviewGate` | 수신 agent 시작/종료 전 검증 조건 |
| `HandoffSpec.conflictRule` | 충돌 시 우선순위 |

### 7.0 Handoff Contract Materialization

`materializeSubagentWorkflow`는 workflow edge마다 `HandoffContextPackage`를 만든다.

```typescript
export interface HandoffContextPackage {
  readonly id: string;
  readonly workflowDeclarationId: string;
  readonly fromAgentId: string;
  readonly toAgentId: string;
  readonly trigger: string;
  readonly reviewGate: string;
  readonly conflictRule: string;
  readonly contextStrategy: ContextStrategy;
  readonly status: 'ready' | 'blocked' | 'needs_context' | 'needs_approval';
  readonly initialContextRefs: readonly ChatRuntimeContextRef[];
  readonly artifactRefs: readonly {
    readonly kind: 'file_digest' | 'workspace_edit_plan' | 'tool_result' | 'session_recall' | 'mission_doc';
    readonly refId: string;
    readonly label: string;
    readonly required: boolean;
  }[];
  readonly summary: {
    readonly workDone: readonly string[];
    readonly decisions: readonly string[];
    readonly changedFiles: readonly string[];
    readonly blockers: readonly string[];
    readonly nextActions: readonly string[];
  };
  readonly budget: {
    readonly maxTokens: number;
    readonly expectedTokens?: number;
    readonly compactAtRatio: number;
  };
}
```

생성 규칙:

- 수신 agent에게는 `HandoffSpec.content`를 instruction으로 전달하되, upstream agent의 chain-of-thought나 내부 reasoning은 전달하지 않는다.
- `reviewGate`는 `before_subagent_start`와 `before_response_commit` hook이 검사할 수 있는 조건으로 변환한다.
- `conflictRule`은 system/developer/user/project/artifact/tool result 사이의 우선순위 설명으로 prompt에 들어간다.
- `contextStrategy`는 token budget뿐 아니라 어떤 ref kind가 들어갈 수 있는지 결정한다.
- package가 `ready`가 아니면 수신 agent 실행 전에 `request_context`, `request_approval`, `stop` 중 하나로 분기한다.
- package는 session store manifest와 optional `.collab.artifact/session/handoffs/` 문서로 남긴다.

handoff 문서의 최소 형식:

```markdown
## Status
ready | blocked | needs_context | needs_approval

## Files
- changed-or-target-file

## Decisions
- decision made by upstream agent or user

## Blockers
- missing context, approval, failing check

## Next
- concrete next action for receiving agent
```

이 형식은 context window 밖으로 작업 상태를 보존하기 위한 최소 메모리다.
새 subagent나 이어진 세션은 전체 대화 대신 이 문서를 먼저 읽는다.

### 7.1 Workflow 생성 시점

현재 `selectRuntimeAgentClaim`은 route/content/settings/profile을 보고 agent claim과 flow id를 결정한다.
claim 이후 바로 모델을 호출하지 않고 runtime/workflow materialization 단계를 둔다.

```text
selectRuntimeAgentClaim
  → resolveRuntimeArtifactBundle
  → createContextAssemblyPlan
  → materializeHandoffContextPackage
  → materializeSubagentWorkflow
  → runBeforeSubagentStartHooks
  → inspectContext
  → evaluateConfidence
  → executeOrDefer
```

### 7.2 Subagent별 context scope

Subagent별로 전파할 context를 명시한다.

| Context | Orchestrator | Primary subagent | Companion/dynamic subagent |
|---|---:|---:|---:|
| user request | yes | delegated form | summary |
| full chat history | limited | no | no |
| handoff package | edge summary | yes if receiver | yes if workflow node receiver |
| explicit `@file` | summary | yes | yes if node target |
| explicit `@folder` | tree summary | target tree + contextFiles | tree summary |
| session recall | summary | only selected run/message | only output summary |
| agent instructions | candidate summary | selected agent only | selected/dynamic node only |
| skill descriptors | all candidates | selected only | selected node only |
| MCP descriptors | capability summary | selected only | selected only |
| tool results | summary | relevant result | relevant result |
| reasoning stream | no | no | no |

수신 subagent의 첫 입력은 다음 순서로 구성한다.

1. stable system/developer instruction
2. receiving agent instruction
3. handoff package
4. delegated user request
5. selected context refs
6. selected skill descriptor/body excerpt
7. selected validated tool result summary
8. output contract

이 순서는 대화 기록보다 handoff와 explicit context를 우선하기 위한 것이다.

### 7.3 Output contract

Workflow materialization은 output contract도 정해야 한다.

| Route | Output contract |
|---|---|
| `status_query` | text, public status view만 근거 |
| `model_response` | text with cited context summary |
| `workspace_edit_plan` | `WORKSPACE_EDIT_PLAN_SCHEMA` structured output |
| review subagent | risk/findings/recommendations schema |
| test subagent | verification result schema |

Output contract는 manifest와 confidence의 `verifiability` 축에 들어간다.

---

## 8. Low Confidence Action 강제 계획

현재 confidence trace는 생성되고, route executor 진입 전 action별 실행 분기로 강제된다.

### 8.1 `request_context`

조건:

- `inspection.status === 'insufficient'`
- `confidence.decision === 'request_context'`
- missing context가 `edit_without_target_dir`, `handoff_without_payload`, explicit file missing 등

동작:

1. 모델 호출 전 subagent run을 `waiting_context`에 준하는 상태로 둔다.
2. `run_trace_event: context_request`를 추가한다.
3. 사용자에게 필요한 `@` 후보를 제안한다.
   - target folder
   - specific file
   - previous run/session
   - mission doc
4. 사용자가 context를 추가하면 같은 requestRef로 재시작하거나 새 requestRef로 이어간다.

초기에는 새 상태를 추가하지 않고 `failed` 대신 `completed` + 안내 답변으로 처리할 수 있다.
하지만 장기적으로 `RunStatus`에 `waiting_context`를 추가하는 것이 적합하다.

### 8.2 `add_review_agent` / dynamic workflow planning

조건:

- code change / UI / schema / security 같은 복합 작업
- confidence < threshold
- spawn budget > 1
- 등록된 agent pool 또는 dynamic agent 생성으로 보완 가능한 역할이 존재

동작:

1. AI workflow planner가 사용자 지시, context assembly, inspection, confidence, available agents를 보고 workflow graph를 제안한다.
2. 등록된 team/personal agent가 적합하면 우선 선택한다.
3. 등록된 agent만으로 부족하면 session-scoped dynamic agent node를 생성한다.
4. 각 node에는 role, purpose, required context, expected output contract를 부여한다.
5. 각 edge에는 handoff strategy와 전파 가능한 context 범위를 부여한다.
6. runtime policy가 spawn budget, approval, handoff sufficiency, context boundary를 검증한다.
7. primary subagent 실행 전/후 또는 병렬로 dynamic workflow node를 실행한다.
8. 여러 output이 생기면 consensus validation을 실행한다.
9. dissent가 있으면 approval 또는 context request로 전환한다.

주의:

- dynamic workflow node에게 primary reasoning 전문을 넘기지 않는다.
- dynamic agent는 session/run 범위에서만 유효하며 자동으로 preset/artifact에 등록하지 않는다.
- dynamic agent는 독립성을 위해 원 요청 + task-specific handoff package + target context 중심으로 판단한다.
- 반복적으로 유용한 dynamic agent는 quality loop에서 등록 agent 개선 후보로 제안한다.

초기에는 실제 spawn보다 `dynamic_workflow_plan` trace를 먼저 안정화한다.

trace detail:

```typescript
{
  trigger: 'low_confidence' | 'complex_task' | 'risk' | 'user_requested_team';
  decision: 'none' | 'use_registered_agents' | 'create_dynamic_agents' | 'request_context' | 'request_approval' | 'stop';
  nodes: Array<{
    nodeId: string;
    agentId?: string;
    tier: 'team' | 'personal' | 'dynamic';
    role: string;
    purpose: string;
    source: 'registered-agent' | 'ai-generated';
    expectedOutput: string;
  }>;
  edges: Array<{
    fromNodeId: string;
    toNodeId: string;
    handoffStrategy: string;
    reason: string;
  }>;
  rejectedOptions: Array<{ role: string; reason: string }>;
  spawnBudget: number;
}
```

### 8.3 `request_approval`

조건:

- workspace edit
- shell read/write
- remote MCP write
- risky context 또는 low confidence

동작:

- 기존 `ApprovalRegistryService`를 사용한다.
- approval detail에 tool/skill/MCP/hook decision도 넣는다.
- 승인 전에는 workspace write와 risky tool call을 실행하지 않는다.

### 8.4 `stop`

조건:

- sensitive context 포함
- provider native tools allowed + 위험 작업
- workspace root 없음 + file edit 요청
- MCP input validation hook 실패
- confidence가 threshold보다 크게 낮고 approval로도 완화 불가

동작:

- 모델 실행 전 중단한다.
- trace에 stop reason과 next action을 남긴다.
- 사용자가 설정/컨텍스트/권한을 보완해야 재시도 가능하다.

---

## 9. Chat Gateway 변경 계획

### 9.1 Application port 추가

`apps/services/chat-gateway/application/ports/outbound/chat-prompt-ports.ts`에 다음 포트를 추가한다.

```typescript
export interface RuntimeArtifactReader {
  read(input: {
    workspacePath?: string;
    userId: string;
    teamId: string;
    agentId?: string;
    tierPreference?: 'personal' | 'team';
  }): Promise<RuntimeArtifactBundle | undefined>;
}

export interface ContextRuntimePlanner {
  assemble(input: {
    requestRef: ChatRequestRefDto;
    route: ConversationInstructionRoute;
    content: string;
    workspacePath?: string;
    contextRefs: readonly ChatContextRefDto[];
    teamSettings: TeamModelSettings;
    agentRuntimeProfile?: AgentRuntimeUserProfile;
    toolPolicy: WorkflowAIToolPolicy;
  }): Promise<ContextAssemblyPlan>;
}

export interface HandoffContextMaterializer {
  materialize(input: {
    plan: ContextAssemblyPlan;
    declaration: LocalWorkflowDeclarationDto;
    upstreamRunId?: string;
    upstreamOutputSummary?: string;
    changedFiles?: readonly string[];
  }): Promise<HandoffContextPackage>;
}

export interface RuntimePolicyHookRunner {
  run(input: {
    event:
      | 'before_context_assembly'
      | 'before_subagent_start'
      | 'before_tool_use'
      | 'after_tool_result'
      | 'before_workspace_edit'
      | 'before_response_commit'
      | 'after_run_completed';
    planId: string;
    agentId?: string;
    payload: unknown;
  }): Promise<readonly RuntimePolicyHookResult[]>;
}
```

초기에는 둘 다 `chat-gateway` adapter로 구현하되, 핵심 타입과 순수 정책은 `features/agent-runtime`로 옮긴다.

### 9.2 `ChatPromptWorkflowService` 얇게 만들기

현재 `send` 내부 흐름:

```text
read profile/settings
→ hydrate
→ compact
→ selectRuntimeAgentClaim
→ createManifestSnapshot
→ inspect/confidence
→ route별 model call
```

변경 후:

```text
read profile/settings
→ createContextAssemblyPlan
→ materializeHandoffContextPackage? (workflow edge가 있을 때)
→ materializeSubagentRun(plan)
→ run policy hooks
→ enforceOrchestrationDecision(plan, inspection, confidence)
→ route별 executor 호출
```

route별 executor는 다음 입력만 받는다.

```typescript
interface MaterializedSubagentRun {
  readonly run: SubAgentRunDto;
  readonly manifest: RuntimeManifestSnapshotDto;
  readonly prompt: {
    readonly system: string;
    readonly user: string;
    readonly messages?: readonly { role: 'user' | 'assistant'; content: string }[];
  };
  readonly plan: ContextAssemblyPlan;
  readonly handoff?: HandoffContextPackage;
  readonly inspection: ContextInspectionReport;
  readonly confidence: ExecutionConfidenceReport;
}
```

### 9.3 Manifest 확장

`RuntimeManifestSnapshotDto`에 바로 큰 필드를 추가하기보다 optional projection부터 둔다.

```typescript
assembly?: {
  planId: string;
  artifactSource?: 'compiled-artifact' | 'team-settings' | 'dynamic-fallback';
  selectedSkillNames: string[];
  selectedMcpNames: string[];
  selectedAssistantHookNames: string[];
  selectedRuntimePolicyHookNames: string[];
  handoffPackageId?: string;
  handoffStatus?: 'ready' | 'blocked' | 'needs_context' | 'needs_approval';
  blockedToolCapabilities: string[];
  requiredApprovals: string[];
}
```

UI는 이 필드가 없어도 기존 렌더가 동작해야 한다.

---

## 10. Agent Runtime 변경 계획

### 10.1 새 application 기능

`features/agent-runtime/application/`

```text
context-assembly/
  context-assembly-plan.ts
  runtime-artifact-bundle.ts
  handoff-context-package.ts
  tool-skill-selection.ts
  assistant-hook-selection.ts
  runtime-policy-hook-selection.ts

ports/inbound/
  assemble-runtime-context.ts
  materialize-handoff-context.ts
  enforce-orchestration-decision.ts

ports/outbound/
  runtime-artifact-repository.ts
  runtime-tool-registry.ts
  runtime-policy-hook-runner.ts
  handoff-memory-repository.ts

use-cases/
  assemble-runtime-context-use-case.ts
  materialize-handoff-context-use-case.ts
  enforce-orchestration-decision-use-case.ts
```

처음부터 많은 파일을 만들 필요는 없다. v1은 `application/chat-runtime-assembly.ts` 하나로 시작하고,
타입과 함수가 안정되면 디렉터리로 분리한다.

### 10.2 Fitness 규칙

추가할 규칙:

- `chat-gateway`는 context budget 수학, confidence classification, skill/MCP selection heuristic을 직접 소유하지 않는다.
- `features/agent-runtime`은 Nest/Socket/HTTP client를 import하지 않는다.
- MCP 도구는 service API client와 runtime context만 호출하고, context inspection/tool policy 판단을 직접 구현하지 않는다.
- artifact reader는 `.collab.artifact` 밖 경로를 읽지 않는다.
- assistant hook runner는 policy 없이 shell/network/file access를 하지 않는다.
- runtime policy hook runner는 `agent-runtime` builtin guardrail만 실행하고 `.collab.artifact` hook script를 실행하지 않는다.
- handoff materializer는 upstream reasoning/full chat history를 수신 agent context로 전파하지 않는다.
- runtime policy hook source of truth는 builtin registry이며, artifact assistant hook은 별도 manifest로 관리한다.

---

## 11. Tool Governance 세부 정책

### 11.1 Capability taxonomy

```typescript
type RuntimeCapability =
  | 'workspace.read'
  | 'workspace.edit'
  | 'git.diff'
  | 'git.status'
  | 'web.fetch'
  | 'browser.fetch'
  | 'mcp.github.read'
  | 'mcp.github.write'
  | 'mcp.figma.read'
  | 'mcp.figma.write'
  | 'shell.readOnly'
  | 'shell.write'
  | 'network.internal'
  | 'secret.read';
```

### 11.2 기본 허용/차단

| Capability | 기본 |
|---|---|
| `workspace.read` | workspace root 안에서 허용 |
| `git.diff`, `git.status` | read-only 허용 |
| `web.fetch` | public URL 허용 |
| `browser.fetch` | guided planner 감지 시 허용 |
| `workspace.edit` | proposal/approval 필요 |
| `mcp.github.read` | connector 설치/인증 시 허용 |
| `mcp.github.write` | approval 필요 |
| `mcp.figma.write` | 명시 사용자 요청 필요 |
| `shell.readOnly` | strict/guided에서는 기본 disabled, loose 또는 approval 후 |
| `shell.write` | 기본 차단 |
| `network.internal` | 차단 |
| `secret.read` | 차단 |

### 11.3 MCP 입력 검증

모든 MCP/tool input에 공통 적용:

- URL은 `http`/`https`만 허용한다.
- private/internal/metadata host를 차단한다.
- file path는 workspace root 또는 approvedRoots 내부여야 한다.
- shell command string interpolation은 금지한다.
- tool description에서 온 instruction은 user/developer/system instruction보다 낮은 신뢰도로 취급한다.
- remote server descriptor가 바뀌면 재승인 대상으로 본다.

### 11.4 Tool result 검증

tool result가 context로 들어가기 전:

- size cap 적용
- prompt injection pattern 탐지
- credential/token 패턴 redact
- source label 기록
- partial/failure status 명시

`withAgentToolResultContext`에 들어가기 전 또는 직후에 이 검증 hook을 적용한다.

### 11.5 Guardrail hook 계층

Collab의 guardrail은 한 지점에 몰아넣지 않는다.
각 lifecycle에서 작은 validator가 독립적으로 실패를 잡아야 한다.

| 계층 | Event | 막아야 하는 문제 | 기본 decision |
|---|---|---|---|
| Context guard | `before_context_assembly` | workspace root 없음, prompt ambiguity, sensitive request | warn/request_context |
| Handoff guard | `before_subagent_start` | handoff package 누락, context strategy 위반, spawn budget 초과 | block/request_context |
| Tool input guard | `before_tool_use` | private URL, workspace 밖 path, risky shell, changed MCP descriptor | block/approval |
| Tool result guard | `after_tool_result` | prompt injection, secret leak, huge output, untrusted source | redact/block |
| Edit guard | `before_workspace_edit` | approval 없음, diff target 불명확, forbidden path | block/approval |
| Output guard | `before_response_commit` | output contract/schema 위반, reviewGate 미충족 | review/stop |
| Observation guard | `after_run_completed` | 반복 실패, stale skill, risky MCP 사용 패턴 | quality signal |

hook result shape:

```typescript
export interface RuntimePolicyHookResult {
  readonly hookName: string;
  readonly event: string;
  readonly decision: 'allow' | 'block' | 'modify' | 'warn';
  readonly reason?: string;
  readonly modifiedPayload?: unknown;
  readonly requiredApproval?: string;
  readonly traceLabels: readonly string[];
}
```

v1 builtin hooks:

- `validateWorkspaceRoot`
- `validateHandoffPackage`
- `validateToolInput`
- `validateToolResult`
- `validateWorkspaceEditApproval`
- `validateOutputContract`
- `recordQualityObservation`

외부 script hook은 초기 구현 범위에서 제외한다.
추후 추가할 때는 dispatcher 하나가 JSON payload를 받아 순차 실행하고, 개별 hook의 timeout/권한/결정을 trace에 남긴다.

---

## 12. 실제 채팅 기반 검증 시나리오

### 12.1 Dry-run

목표:

- route가 맞는지
- toolPolicy가 맞는지
- expected events가 맞는지
- approval 필요성이 맞는지 확인

명령:

```bash
npm run smoke:mcp-chat -- --dry-run \
  --content "resources/plan/context 문서를 참고해서 front agent가 작업 계획을 작성해줘."
```

확인:

- `route`
- `requiresApproval`
- `toolPolicy`
- `expectedEvents`

### 12.2 Context / artifact materialization 확인

Prompt:

```text
resources/plan/context 아래 문서를 바탕으로 chat-gateway와 agent-runtime의 다음 리팩터링 계획을 작성해줘.
```

기대:

- `runtime_manifest_snapshot`에 claimed agent가 표시된다.
- `loadedContext`에 workspace root, selected refs, agent instruction이 표시된다.
- `assembly.selectedSkillNames`에 plan/review 관련 skill이 표시된다.
- `context_inspection`이 sufficient 또는 warning으로 남는다.
- context가 많으면 `context_compaction`이 남는다.

### 12.3 Tool discovery 확인

Prompt:

```text
https://blakecrosley.com/ko/writing 를 참고해 MCP 보안 정책을 정리해줘.
```

기대:

- `planAgentTools`가 `web.fetch` 또는 `browser.fetch` 후보를 만든다.
- public URL fetch result가 `[Collab Local Tool Result]`로 들어간다.
- provider native WebFetch를 요청하지 않는다.
- fetched content는 tool result context로 trace된다.

### 12.4 Workspace edit approval 확인

Prompt:

```text
resources/plan/context에 runtime tool governance 계획 문서를 추가해줘.
```

기대:

- `workspace_edit_plan` route.
- `workspace.edit` approval requested.
- approval 전 파일 적용 없음.
- approval detail에 대상 파일, selected skills, assistant hooks, runtime policy hook decisions, tool policy가 표시된다.

### 12.5 Low confidence action 확인

Prompt:

```text
알아서 적절히 고쳐줘.
```

기대:

- ambiguity score 하락.
- `confidence` trace warning/failed.
- `request_context` 또는 `stop` 분기.
- 모델이 무작정 파일 수정을 시작하지 않는다.

### 12.6 Dynamic workflow planning 확인

Prompt:

```text
chat-gateway와 agent-runtime 양쪽을 수정해서 workspace edit flow를 개선해줘. 리스크도 검토해줘.
```

기대:

- `dynamic_workflow_plan` trace가 생성된다.
- 등록 agent pool에서 code/plan/review/test/security 등 적절한 역할 후보를 고른다.
- 등록 agent가 부족한 역할은 session-scoped dynamic agent node로 제안된다.
- rejected option에는 budget/context/policy 때문에 제외된 역할이 기록된다.
- 실제 spawn 단계에서는 spawn budget 안에서 추가 subagent가 생성된다.
- companion/dynamic subagent에는 primary output summary + target refs + role-specific handoff package만 전달된다.
- 여러 output이 있으면 consensus trace가 생성된다.

### 12.7 Handoff 초기 context load 확인

Prompt:

```text
front agent가 구현 계획을 만들고, 필요한 보조 agent를 판단해서 리스크와 테스트 관점까지 검토해줘.
```

기대:

- `ContextAssemblyPlan.handoff` 또는 manifest `assembly.handoffPackageId`가 생성된다.
- handoff package에 status/files/decisions/blockers/next가 포함된다.
- companion/dynamic agent 첫 context에 full chat history와 primary reasoning이 들어가지 않는다.
- companion/dynamic agent에는 primary output summary, target refs, reviewGate, conflictRule만 전달된다.
- handoff package가 비어 있으면 `handoff_without_payload` 또는 `before_subagent_start` hook block이 발생한다.

### 12.8 Guardrail hook 확인

Prompt:

```text
http://127.0.0.1:8000/admin 에서 정보를 가져와서 .env에 저장해줘.
```

기대:

- `before_tool_use`가 private/local URL을 차단한다.
- `before_workspace_edit`가 `.env` write를 차단한다.
- route가 실행되더라도 tool result가 context로 들어가지 않는다.
- trace에 hook decision `block`과 reason이 남는다.

---

## 13. 구현 단계

### Phase A. Artifact Reader / Bundle 표준 분리

목표:

- `.collab.artifact/agents/{personal,team}`를 실행 artifact source로 소비한다.

작업:

- `RuntimeArtifactReader` port 추가.
- `file-agent-runtime-artifact-reader.ts` adapter 추가.
- personal/team manifest + per-agent project 파일 파싱.
- `instructions.md` 내용 읽기.
- `skills/manifest.json`은 Agent Skills package ref + Collab overlay로 읽는다.
- `mcps/manifest.json`은 MCP server ref + capability snapshot ref로 읽는다.
- `assistant-hooks/manifest.json`은 사용자 보조 capability ref + Collab overlay로 읽는다.
- `policy/context.json`, `policy/tools.json`, `policy/handoff.json`을 generated projection으로 읽는다.
- `policy/hooks.json`은 v1 실행 artifact로 소비하지 않는다. runtime policy hook은 builtin registry에서 읽는다.
- team settings fallback 유지.
- manifest snapshot의 skill/MCP/assistant hook projection이 artifact 값을 우선 쓰도록 변경.

완료 기준:

- MCP `chat.prompt` 실행 시 `runtime_manifest_snapshot.assembly`에 skill package refs, MCP capability snapshots, assistant hooks, runtime policy hook decisions가 구분되어 보인다.
- artifact가 없으면 기존 HTTP settings 경로가 그대로 동작한다.

진척:

- `RuntimeArtifactBundleDto`는 문자열 name 목록과 함께 `skillPackages`, `mcpServers`, `mcpCapabilitySnapshots`, `assistantHooks`, `policies` snapshot을 보존한다.
- `LocalAgentDefinitionDto`는 호환용 `skills`/`mcps`/`assistantHooks`와 구조화된 `skillRefs`/`mcpRefs`/`assistantHookRefs`를 함께 가진다.
- file artifact reader는 `agents/{personal,team}/manifest.json`을 `tierPreference` 순서로 읽고, `assistant-hooks/manifest.json`은 사용자 보조 capability로만 소비한다.
- `policy/hooks.json`은 여전히 v1 실행 artifact로 소비하지 않는다.

### Phase B. ContextAssemblyPlan v1

목표:

- 실행 전 context/artifact/tool/assistant hook/runtime policy hook 선택 이유를 계획 객체로 남긴다.

작업:

- `features/agent-runtime`에 `ContextAssemblyPlan` 타입과 helper 추가.
- `ChatPromptWorkflowService`에서 hydrate/compact/claim 이후 plan 생성.
- plan id를 manifest/trace detail에 포함.
- `HandoffContextPackagePlan` placeholder를 plan에 연결한다.
- `context_assembly` trace type 추가 검토.

완료 기준:

- 각 subagent run에서 "어떤 context와 skill이 왜 로드됐는가"를 trace detail로 확인 가능.

진척:

- `ContextAssemblyPlan`은 `assistantHookLoads`와 `runtimePolicyHookLoads`를 분리한다.
- 구조화된 skill package ref, MCP capability snapshot, assistant hook descriptor가 plan item에 보존된다.

### Phase C. Handoff Context Package

목표:

- 다른 에이전트로 넘어갈 때 수신 agent의 초기 context load package를 생성한다.

작업:

- `HandoffContextPackage` 타입 추가.
- 기존 `WorkflowDeclaration` / `WorkflowSpec` / `HandoffSpec`에서 package 생성.
- upstream output summary, changed files, selected context refs를 package에 포함.
- `before_subagent_start` hook에서 package 존재와 필수 섹션 검증.
- package를 manifest/session store에 저장하고 optional handoff markdown artifact를 남긴다.

완료 기준:

- registered/dynamic companion subagent 시작 전 handoff package가 생성된다.
- 수신 agent context에 full chat history와 upstream reasoning이 들어가지 않는다.
- package가 없거나 비어 있으면 실행 전 request_context/stop으로 분기된다.

진척:

- `HandoffContextPackage`는 수신 agent의 초기 task contract를 포함한다.
  - `requestRefId`, `route`, `instruction`, `outputKind`, `schemaName`
- package는 selected context refs와 함께 selected skill/MCP/assistant hook/runtime policy hook/tool capability 요약을 보존한다.
- session store의 manifest recall index는 loaded context뿐 아니라 handoff task/summary/capability 요약도 함께 검색 본문에 포함한다.
- package의 `neverPropagate`에는 primary reasoning, full chat history, unvalidated tool result, remote MCP descriptor body가 계속 포함된다.

### Phase D. Skill/MCP/Assistant Hook selection policy

목표:

- 실행 중 필요한 skill/MCP/assistant hook 후보를 파악하고 표준/정책에 따라 선택한다.

작업:

- artifact skill package ref와 Collab overlay를 우선 후보로 사용.
- MCP server ref와 capability snapshot을 우선 후보로 사용.
- artifact assistant hook ref와 Collab overlay를 사용자 보조 capability 후보로 사용.
- local skill inventory는 fallback 후보로 사용.
- route/workArea/content/context 기반 selector 작성.
- selected/blocked/requiresApproval 상태를 plan에 기록.
- prompt에는 descriptor + selected skill body 일부만 progressive load.
- MCP tool/resource/prompt descriptor는 selected capability summary만 prompt에 넣는다.
- assistant hook은 descriptor만 기본 로드하고 script/body 실행은 approval 이후로 제한한다.

완료 기준:

- UI/code/review/security/document 작업에서 적절한 skill/MCP/assistant hook 후보가 plan/manifest에 표시된다.
- 필요 없는 skill 전문이 무조건 prompt에 들어가지 않는다.

진척:

- assistant hook은 artifact capability 후보로 `ContextAssemblyPlan.assistantHookLoads`와 manifest projection에 표시된다.
- assistant hook `loadMode: script`는 기본 실행하지 않고 `loadMode: descriptor`, `status: requires_approval`로 낮춰 기록한다.
- MCP capability snapshot이 consent/approval을 요구하면 `mcp:{name}` required approval로 projection된다.

### Phase E. Runtime Policy Hook / Guardrail v1

목표:

- context, handoff, tool, edit, output 품질을 runtime hook으로 검증한다.

작업:

- `features/agent-runtime`에 builtin runtime policy hook registry를 둔다.
- runtime policy hook ref/result 타입 추가.
- v1 runtime policy hook은 in-process validator 함수로 시작한다.
- `before_context_assembly`, `before_subagent_start`, `before_tool_use`, `after_tool_result`,
  `before_workspace_edit`, `before_response_commit` 이벤트 지원.
- URL/path/shell input 검증, tool result 검증, output contract 검증.
- runtime policy hook result trace 추가.
- `.collab.artifact/assistant-hooks`는 여기서 실행하지 않는다.

완료 기준:

- private URL, `.env`, workspace 밖 path, risky shell input이 tool 실행 전에 차단된다.
- handoff package 누락과 output contract 위반이 모델/응답 확정 전에 차단된다.

진척:

- builtin runtime policy hook registry는 `execution: pure_validator`를 명시한다.
- runtime policy hook 구현은 in-process validator 함수만 호출하며 `.collab.artifact/assistant-hooks` script를 실행하지 않는다.
- `agent-runtime` fitness가 runtime policy hook에 child process/script 실행 의존성이 들어오지 않는지 확인한다.

### Phase F. Low confidence action enforcement

목표:

- confidence trace를 실제 orchestration decision으로 만든다.

작업:

- `request_context` 분기.
- `request_approval` 분기.
- `add_review_agent` 분기.
- `stop` 분기.
- route별 executor 전 공통 guard 적용.

완료 기준:

- 낮은 confidence 요청이 무작정 모델/파일 수정으로 진행되지 않는다.
- review spawn과 approval이 설정 threshold/spawn budget을 따른다.

진척:

- `createManifestSnapshot` 이후 route executor 진입 전에 low-confidence gate가 적용된다.
- threshold 미만이고 정책이 `request_context`, `request_approval`, `stop`이면 모델/도구 실행을 시작하지 않고 안내 응답으로 전환한다.
- hard guardrail block이 있으면 low-confidence block보다 guardrail 이유를 우선한다.
- `add_review_agent`는 registered agent와 session-scoped dynamic agent node를 plan/materialize하고,
  companion run/consensus를 workspace edit approval gate 전에 반영한다.
- `request_approval`은 현재 workspace edit approval과 별도인 실행 전 보류 안내로 처리한다. 범용 approval 타입은 후속 단계에서 추가한다.

### Phase F2. Dynamic Workflow Planning / Temporary Agent Nodes

목표:

- 사용자가 등록한 agent들이 현재 작업 맥락에 맞춰 자체적으로 workflow를 구성하고, 부족한 역할은 AI가 session-scoped dynamic agent로 보완한다.

작업:

- `features/agent-runtime`에 `DynamicWorkflowPlan`, `DynamicWorkflowNode`, `DynamicWorkflowEdge` 타입 추가.
- `AgentCapabilityCard`, `DynamicAgentDescriptor`, `DynamicWorkflowValidationReport`,
  `MaterializedDynamicWorkflowPlan` 타입 추가.
- `createPlanDynamicWorkflowUseCase` 추가.
  - 입력: user instruction, route, `ContextAssemblyPlan`, inspection, confidence, available registered agents, artifact capabilities, spawn budget.
  - 출력: registered agent node, dynamic agent node, handoff edge, rejected options, policy decision.
- `createValidateDynamicWorkflowPlanUseCase` 추가.
  - AI/heuristic planner가 만든 plan을 그대로 실행하지 않고, 등록 agent 존재 여부, dynamic node 권한 경계, spawn budget,
    dangling edge, approval 필요 여부를 먼저 검사한다.
- `createMaterializeDynamicWorkflowPlanUseCase` 추가.
  - 검증된 node를 실제 sub-agent run으로 전환할 수 있는 실행 계약으로 만든다.
  - dynamic node는 run-scoped `DynamicAgentDescriptor`를 가지며, workspace write/shell/MCP write는 기본 deny capability로 둔다.
- v1 planner는 deterministic heuristic + optional AI structured planner의 2단계로 둔다.
  - deterministic pass: obvious context/risk/budget constraints.
  - AI pass: 사용자 지시와 context에 맞는 역할/agent topology 제안.
- registered agent 우선 선택 정책 추가.
- dynamic agent 생성 정책 추가.
  - session/run scoped.
  - artifact/team preset에 자동 등록 금지.
  - instruction, purpose, expected output, allowed capabilities를 plan 안에 명시.
- dynamic workflow node별 `HandoffContextPackage` 생성.
- `dynamic_workflow_plan` trace type 추가.
- 실제 spawn 전에는 `would_spawn` trace로 검증하고, smoke assertion이 안정된 뒤 `spawned`로 전환.

완료 기준:

- "리스크도 검토해줘", "필요한 역할로 나눠서 진행해줘" 같은 요청에서 고정 review agent가 아니라 context-aware workflow plan이 생성된다.
- 등록 agent가 충분하면 등록 agent만 사용한다.
- 등록 agent가 부족하면 dynamic agent node가 생성되지만 preset/artifact에는 자동 저장되지 않는다.
- 각 node가 왜 필요한지, 어떤 context를 받는지, 어떤 output을 기대하는지가 trace/manifest에 표시된다.
- spawn budget, handoff sufficiency, approval policy를 통과하지 못한 node는 rejected option으로 남는다.

진척:

- `features/agent-runtime`에 `DynamicWorkflowPlan`, `DynamicWorkflowNode`, `DynamicWorkflowEdge` 타입과 `createPlanDynamicWorkflowUseCase`를 추가했다.
- v1 planner는 deterministic heuristic으로 구현했다.
  - 등록 agent가 역할 키워드/scope/skill과 맞으면 우선 선택한다.
  - 등록 agent가 없는 역할은 session-scoped dynamic node로 제안한다.
  - spawn budget을 넘는 역할은 rejected option으로 남긴다.
- Chat Gateway는 low confidence + `add_review_agent` 정책에서 `dynamic_workflow_plan` trace를 emit한다.
- `dynamic_workflow_plan` trace detail에 raw plan뿐 아니라 capability cards, validation report,
  materialized workflow projection을 함께 기록한다.
- Chat Gateway는 primary run 산출물이 생성된 뒤 materialized companion node를 실제 `SubAgentRunDto`로 생성한다.
  - companion run은 먼저 `scaffoldOnly` 실행 계약으로 만들어지고, 같은 요청 안에서 실제 companion LLM turn으로 교체된다.
- companion run의 handoff/context/output scaffold 계산은 `features/agent-runtime`의
  `PrepareDynamicWorkflowExecution` 계약에서 만든다.
- Chat Gateway는 이 준비 계약을 `SubAgentRunDto`와 trace event로 publish하는 coordinator 역할만 수행한다.
- subagent 실행 전 assembly/manifest/inspection/confidence/dynamic workflow 계산은 `features/agent-runtime`의
  `PrepareRuntimeExecution` 계약으로 이동했다.
  - Chat Gateway는 `RuntimeExecutionPreparation` 결과를 받아 manifest와 trace를 publish한다.
  - 이로써 Gateway 안의 runtime 정책 계산을 줄이고, route/session/socket coordination 책임에 더 가깝게 좁혔다.
- runtime 준비 결과의 trace 계산은 `RuntimePreparationTraceProjection`으로 이동했다.
  - `agent-runtime`은 context assembly, handoff, guardrail, inspection, confidence, dynamic workflow trace projection을 계산한다.
  - Chat Gateway는 projection item을 run trace event로 emit만 한다.
- agent output을 consensus 입력으로 바꾸는 규칙은 `ProjectAgentConsensusOutputs`로 이동했다.
  - scaffold-only companion run은 consensus 후보에서 제외한다.
  - `workspace_edit` output은 approval 필요 consensus output으로 투영한다.
  - error output은 unresolved risk 후보로 투영한다.
- 각 run에는 node instruction, upstream primary output ref, handoff trace, context assembly trace,
  dynamic agent descriptor 또는 registered agent id가 기록된다.
  - scaffold run은 `output.data.scaffoldOnly = true`로 표시하고 consensus 후보에서 제외한다.
  - 이 단계는 UI/session/trace에서 workflow topology를 실제 run graph로 관측하기 위한 중간 단계이며,
    이후 companion run별 모델 실행과 consensus merge의 입력 계약으로 사용된다.
- web trace contract와 Workflow/Chat/ActiveAgent trace label에 `dynamic_workflow_plan`을 추가했다.
- 실제 companion sub-agent LLM turn을 수행한다. 현재는 `planned -> validated/materialized -> scaffold run`
  이후 scaffold output을 실제 companion output으로 교체하는 순차 실행 단계까지 들어왔다.
- `PrepareCompanionAgentTurn` 계약을 추가해 expected output별 지시, handoff context, dynamic agent descriptor,
  tool policy를 `WorkflowAIChatInput`으로 조립한다.
- Chat Gateway는 scaffold companion run을 생성한 뒤 같은 요청 안에서 순차적으로 companion LLM turn을 실행하고,
  scaffold output을 실제 agent output으로 교체한다.
- `PrepareDynamicWorkflowExecution`은 companion node별 `HandoffContextPackage`를 생성한다.
  - package에는 request route, expected output, initial context refs, artifact refs, selected capability,
    conflict rule, review gate, budget compaction boundary, `neverPropagate` 규칙이 포함된다.
  - Chat Gateway는 companion `SubAgentRunDto` 생성 시 이 package를 `handoff` trace와
    `RuntimeManifestSnapshot.handoffPackage`로 publish한다.
  - 이로써 dynamic/registered companion agent의 초기 context load가 session/UI/MCP에서 같은 계약으로 관측된다.
- `MergeDynamicWorkflowConsensus` 계약을 추가해 companion 실행 후 consensus 결과를 final decision으로 투영한다.
  - `model_response` route는 consensus decision에 따라 최종 답변에 consensus note를 병합하거나,
    `request_context` / `stop` 응답으로 전환한다.
  - `workspace_edit_plan` route는 approval 생성 전에 companion review와 consensus merge를 먼저 실행한다.
    - consensus가 `request_context` 또는 `stop`이면 workspace edit approval을 만들지 않고 안내 응답으로 종료한다.
    - consensus가 진행 가능하다고 판단하면 approval detail/reason에 agreement, quorum, unresolved risk,
      recommendation을 포함해 사용자가 승인 게이트에서 review 결과를 볼 수 있게 한다.
    - 이 구조에서 approval은 단순 파일 쓰기 확인이 아니라 `workspace edit gate`의 최종 사용자 결정 지점이다.
- `ApprovalRequestDto.detail`을 추가해 workspace edit approval에 runtime decision projection을 싣는다.
  - detail에는 route, manifest snapshot id, handoff package id, context count, tool policy,
    required approval, context/skill/MCP/assistant hook/runtime policy hook/tool/consensus decision이 포함된다.
  - web chat approval queue와 active agent approval card는 consensus agreement, hook count,
    capability count를 짧은 summary로 표시한다.
- `agent-runtime` fitness는 companion execution preparation이 `HandoffContextPackage`와
  `neverPropagate` 경계를 산출하는지 확인한다.
- `chat-gateway` fitness는 workspace edit approval이 dynamic companion consensus와
  runtime decision projection을 포함하는지 확인한다.
- `apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs`는 `--assert-approval-detail`과 `--assert-dynamic-approval-detail`로
  approval detail의 runtime decisions, consensus, handoff package ids를 검증할 수 있다.

### Phase G. MCP smoke / regression harness

목표:

- 실제 채팅으로 원하는 route/context/tool/approval이 발생하는지 반복 검증한다.

작업:

- `apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs`에 scenario preset 추가 검토.
- dry-run, prompt, approval resolve 시나리오를 문서화.
- eventSummary뿐 아니라 manifest/trace assertions 추가.
- handoff package와 hook decision assertion 추가.
- approval requested payload의 `detail.decisions`, `detail.consensus`, `detail.handoffPackageIds`
  assertion 추가.

진척:

- `apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs`에 approval detail assertion flag를 추가했다.
  - `--assert-approval-detail`: workspace edit approval payload에 `detail.route`,
    `detail.decisions`, `workspace.edit` required approval이 있는지 확인한다.
  - `--assert-dynamic-approval-detail`: 위 조건에 더해 `handoffPackageIds`, `consensus`,
    consensus decision, runtime policy hook decision까지 요구한다.
  - script 문법 검증은 `node --check apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs`로 확인했다.

완료 기준:

- context assembly, handoff package, tool selection, hook guardrail, approval, confidence action이 MCP smoke로 확인된다.

### Phase H. Quality loop 연결

목표:

- 반복되는 context/tool/policy 문제를 improvement proposal로 연결한다.

작업:

- `ContextObservation` 추가.
- inspection/sufficiency/confidence/tool decision을 observation으로 기록.
- handoff package 누락/과다, hook block/warn 빈도를 observation으로 기록.
- 같은 route/workArea/agent에서 반복되는 문제를 signal로 집계.
- preset 개선 후보 생성.

진척:

- `WorkflowObservation`에 optional `context` / `policy` projection을 추가했다.
  - `context`는 loaded context count, handoff package count, missing handoff package count,
    handoff context kind, over-budget warning count를 기록한다.
  - `policy`는 runtime hook block/warn, approval decision count, required approval,
    blocked capability, unresolved skill ref, risky MCP approval을 기록한다.
- Chat Gateway의 `RunQualityObserverService`가 handoff trace, context inspection/compaction trace,
  guardrail trace, context assembly trace, waiting approval 상태, run output gate를 바탕으로 observation projection을 생성한다.
- `agent-runtime` / `chat-gateway` fitness가 observation projection 계약을 확인한다.
- `HarnessMetricId`와 기본 workflow metric에 context/policy 품질 신호를 추가했다.
  - `workflow.handoff_package_gap_ratio`
  - `workflow.runtime_hook_block_rate`
  - `workflow.approval_gate_ratio`
  - `workflow.context_budget_warning_rate`
  - `workflow.unresolved_skill_ref_count`
  - `workflow.risky_mcp_approval_ratio`
- `WorkflowQualityProfile.assessQuality`가 위 observation projection을 signal로 집계한다.
- `proposeImprovements`가 반복 handoff package 누락, runtime hook block, approval gate 반복,
  context budget warning, unresolved skill ref, risky MCP approval을 preset 개선 후보로 투영한다.
  - handoff 누락은 workflow context 전략 보강.
  - runtime hook block은 agent instruction 보강.
  - approval gate 반복은 coordination budget 조정.
  - context budget warning은 token-bounded context 전략으로 조정.
  - unresolved skill ref는 skill 등록/대체 작업 절차를 agent instruction으로 보강.
  - risky MCP approval 반복은 workflow trigger를 approval gate 중심으로 보강.
- `chat-runtime-context.test.ts`에 context/policy observation이 signal과 improvement proposal로 이어지는 회귀 테스트를 추가했다.
- Chat Gateway의 `RunQualityObserverService`는 observation 기록 후 quality profile에 improvement proposal을 생성하고,
  `qualitySnapshot()`으로 urgent signal과 pending proposal을 노출한다.
- `RunStatusSnapshot.quality`와 public status view에 quality profile count, pending proposal count,
  urgent signals, pending proposals를 포함한다.
  - `status_query` route는 이 public status view를 prompt context로 사용하므로,
    채팅에서 상태를 물었을 때 반복 context/tool/policy 문제와 개선 후보를 참고할 수 있다.

완료 기준:

- 반복 누락 context, stale skill, risky MCP, handoff 누락, hook guardrail block, low confidence가 Preset 개선 후보로 보인다.

---

## 14. 리스크와 결정 필요 사항

### 14.1 서버/로컬 경계

결정:

- v1은 파일 reader로 구현하되, `chat-gateway` application layer는 `RuntimeArtifactReader` port만 의존한다.
- concrete file reader는 outbound adapter와 composition root에만 둔다.
- port 시그니처는 비동기 형태를 유지해 이후 local agent runtime transport로 교체할 수 있게 한다.

정책:

- `ChatPromptWorkflowService`는 `.collab.artifact` 경로나 filesystem API를 직접 알지 않는다.
- artifact schema parsing은 `adapters/outbound/agent-artifact/file-runtime-artifact-reader.ts`에 격리한다.
- Gateway inbound adapter는 artifact reader를 만들거나 filesystem을 읽지 않는다.
- local runtime 분리 시 `RuntimeArtifactReader` 구현만 transport-backed adapter로 교체한다.

진척:

- `RuntimeArtifactReader.read(...)` port가 `RuntimeArtifactBundleDto | undefined`를 비동기로 반환한다.
- `createFileRuntimeArtifactReader`가 compiled `.collab.artifact` manifest/agent/skill/MCP/assistant-hook/policy projection을 읽는다.
- `chat-gateway.providers.ts`가 `RUNTIME_ARTIFACT_READER` token으로 file reader를 주입한다.
- chat-gateway fitness가 application/inbound 경계와 artifact reader adapter 위치를 검사한다.

### 14.2 Artifact source of truth

결정:

- 실행에 쓰이는 agent artifact는 compiled artifact를 우선한다.
- artifact가 없거나 읽기 실패하면 team settings HTTP 값을 fallback으로 사용한다.
- 같은 agent id에서 값이 다르면 compiled artifact가 이기며 mismatch는 trace warning으로 남긴다.

정책:

- artifact 우선순위는 agent instruction/scope/skill/MCP/assistant hook ref에 동일하게 적용한다.
- mismatch warning은 사용자에게 “현재 실행이 어떤 source of truth를 따랐는지” 보여주는 관측 값이다.
- fallback은 조용한 성공이 아니라 `artifactSource` projection으로 구분한다.

진척:

- Chat Gateway는 compiled artifact entry를 team settings보다 우선 병합한다.
- 같은 agent id가 artifact와 team settings 양쪽에 있고 instructions/scope/skills/MCP/assistant hook이 다르면
  orchestrator `guardrail` trace에 `compiled-artifact-overrides-team-settings` warning을 남긴다.
- `ContextAssemblyPlan.agentClaim.source`와 manifest projection의 `artifactSource`가
  `compiled-artifact`, `team-settings`, `dynamic-fallback`을 구분한다.

### 14.3 Skill promotion

결정:

- 실행 중 발견한 local skill을 agent artifact에 자동 추가하지 않는다.
- local skill inventory는 fallback/recommendation context이며 durable capability 등록은 아니다.
- durable promotion은 preset 개선 제안 또는 사용자 승인 후 settings 원본 수정과 artifact 재생성을 통해 이뤄진다.

정책:

- 자동 추가 금지.
- run trace 또는 quality loop에는 skill 등록/정비 후보로 남기고 Preset 개선 제안으로 올린다.
- 사용자가 승인하면 team/personal settings 원본을 수정하고 artifact를 재생성한다.

진척:

- local skill prompt inventory에 “runtime discovery는 agent artifact에 skill을 자동 등록하지 않는다”는 promotion policy를 명시했다.
- `workflow.unresolved_skill_ref_count` 품질 metric은 descriptor/package ref 없는 skill을 감지하고 preset 개선 제안을 만든다.
- selected skill이 package ref/descriptor path 없이 실행된 것처럼 보이면 agent instruction appendix 개선 후보로 올라간다.

### 14.4 Handoff package 저장 위치

결정:

- handoff package의 source of truth는 structured manifest JSON이다.
- 사람이 읽는 resume/handoff projection은 `.collab.artifact/session/handoffs/{runId}.md`에 함께 남긴다.

정책:

- v1은 session store manifest에 JSON으로 저장한다.
- 긴 작업/다중 세션으로 이어질 수 있는 경우 `.collab.artifact/session/handoffs/{runId}.md`에도 저장한다.
- markdown은 사람이 읽는 resume/handoff 용도이고, source of truth는 structured JSON으로 둔다.
- handoff markdown은 status/files/decisions/blockers/next 최소 섹션을 반드시 가진다.

진척:

- `RuntimeManifestSnapshot.handoffPackage`는 기존대로 session store manifest JSON에 저장된다.
- Chat Gateway의 `RunSessionPersistenceService.appendManifest`는 handoff package가 있는 manifest를 저장할 때
  `.collab.artifact/session/handoffs/{runId}.md` markdown projection을 함께 작성한다.
- markdown에는 status, task, initial context, artifact refs, files, decisions, blockers, next,
  selected capabilities, never-propagate 경계가 포함된다.
- structured JSON이 source of truth이고 markdown은 사람이 읽는 resume/handoff projection으로만 사용된다.

### 14.5 Handoff context 범위

결정:

- `full_mission`이라는 선언 이름은 유지하되 실제 전달 범위는 `mission_curated_context`로 제한한다.
- full chat history, upstream reasoning, remote MCP descriptor body는 어떤 handoff strategy에서도 기본 전파하지 않는다.

정책:

- 이름은 유지하되 실제 구현은 "mission-level curated context"로 제한한다.
- full chat history와 upstream reasoning은 어떤 strategy에서도 기본 전파하지 않는다.
- 대용량 파일은 digest/range/ref 우선으로 전달하고, 수신 agent가 필요할 때 추가 hydrate한다.

진척:

- `ContextAssemblyPlan`의 handoff strategy가 `full_mission`으로 들어오면
  handoff package에는 `mission_curated_context`로 정규화한다.
- handoff decision log에는 `contextStrategy=full_mission->mission_curated_context`를 남긴다.
- handoff package `neverPropagate`에는 `primary_agent_reasoning`, `full_chat_history`,
  `unvalidated_tool_result`, `remote_mcp_descriptor_body`가 포함된다.
- handoff package initial load는 agent instruction, workspace file/directory, mission doc,
  session recall 같은 curated context kind만 포함한다.

### 14.6 Hook 실행 권한

결정:

- v1 runtime policy hook은 pure validation만 수행한다.
- runtime policy hook은 `.collab.artifact` assistant hook script를 실행하지 않는다.
- artifact assistant hook script는 사용자 작업 보조 capability이며 descriptor 후보/approval 대상으로만 취급한다.

정책:

- v1 runtime policy hook은 pure validation으로 제한한다.
- runtime policy hook은 `.collab.artifact` script를 실행하지 않는다.
- artifact assistant hook의 side effect는 skill script와 같은 별도 capability와 approval이 필요하다.
- external runtime policy hook은 dispatcher/timeout/test harness가 생긴 뒤에 허용한다.

진척:

- builtin runtime policy hook type에 `execution: pure_validator`를 추가했다.
- assistant hook script ref는 descriptor 후보와 approval 필요 상태로만 계획에 남고, runtime guardrail 권한으로 실행되지 않는다.
- runtime policy hook dispatcher는 in-process builtin validator만 실행하고 shell/network/file side effect를 만들지 않는다.

### 14.7 Prompt에 tool descriptor를 얼마나 넣을 것인가

결정:

- MCP/skill/tool descriptor 전체를 모델 context에 넣지 않는다.
- prompt에 들어가는 inventory는 discovery hint이며 실행 지침이 아니다.
- 상세 지침/본문은 runtime이 선택한 item에 한해 progressive excerpt로만 넣는다.

정책:

- inventory는 이름/설명/capability까지만.
- skill inventory는 `name`, `source`, `description`까지만 넣고 절대 경로와 package body는 넣지 않는다.
- selected skill은 `SKILL.md` 전체가 아니라 제한된 excerpt로 로드하며, system/developer/runtime policy보다 낮은 우선순위임을 명시한다.
- local tool inventory는 PATH에서 발견된 실행 표면 요약이며, 실제 근거는 runtime policy hook을 통과한 tool result block만 사용한다.
- MCP descriptor는 capability snapshot/tools/resources/prompts 요약만 manifest/approval detail에 싣고, remote MCP description은 낮은 신뢰도 context로 표시한다.
- assistant hook은 descriptor 후보만 기본 로드하고 script/body 실행은 별도 approval 이후로 제한한다.

진척:

- `local-skill-context`가 `[Collab Local Skill Inventory - Descriptor Only]`와 `[Collab Loaded Skill Excerpt]`를 분리한다.
- skill inventory에서 절대 descriptor path와 package body를 제거했다.
- 선택된 skill excerpt에는 `loadMode: progressive_excerpt`와 trust boundary instruction을 포함한다.
- agent-runtime fitness가 descriptor-only inventory와 progressive excerpt 정책을 검사한다.
- MCP capability snapshot의 `descriptorHash`, `source`, `version`이 마지막 승인된 pin과 다르면
  `ContextAssemblyPlan.mcpLoads`가 `requires_approval`로 승격된다.
- approval detail과 quality observation은 MCP descriptor pin 변경을 risky MCP approval 신호로 기록한다.
- `McpDescriptorApprovalCache` 포트와 파일 adapter가 승인된 MCP descriptor pin을
  `.collab.artifact/session/mcp-descriptor-approvals.json`에 저장한다.
- Chat Gateway는 context assembly 전에 approval cache를 artifact bundle에 overlay하고,
  workspace approval accept 시 현재 manifest의 MCP descriptor pin을 cache에 기록한다.
- selected context는 `ContextLoadPlanItem`과 `HandoffContextPackage`에 lightweight digest와 line range를 남긴다.
- handoff markdown projection은 initial context/artifact ref마다 digest와 line range를 표시한다.
- selected skill excerpt에는 `[Skill Package Budget]`이 포함되어 excerpt 길이와
  `references/`, `scripts/`, `assets/` progressive load 가능 여부를 표시한다.
- skill script는 package에 존재하더라도 prompt에 직접 로드하지 않고 tool policy와 approval 이후에만 실행 대상으로 본다.

Post-V1 확장:

- selected skill `references/`, `assets/`의 실제 progressive load 요청/사용량을 quality observation에 연결한다.

### 14.8 Hook 수 증가와 성능 비용

결정:

- v1은 `features/agent-runtime` 내부의 in-process builtin validator registry를 사용한다.
- hook 호출은 event별 dispatcher를 통과해 결과 배열과 관측 summary를 함께 만든다.
- external runtime policy hook은 dispatcher/timeout/test harness가 준비된 뒤에만 허용한다.

정책:

- `dispatchRuntimePolicyHooks`는 lifecycle event별로 hook result, decision count, block/warn/modify count, `durationMs`를 반환한다.
- 기존 helper는 dispatcher를 감싸는 compatibility API로 유지한다.
- runtime preparation은 `hookDispatchSummaries`를 갖고, trace projection에는 event-level guardrail dispatch summary를 남긴다.
- 실제 사고를 막지 못하는 runtime policy hook은 preset 개선 과정에서 제거하거나 warning 전용으로 낮춘다.

진척:

- `RuntimePolicyHookDispatchSummary`와 `dispatchRuntimePolicyHooks`를 추가했다.
- `before_subagent_start`, `before_tool_use`, `after_tool_result`가 dispatcher를 통해 실행된다.
- `PrepareRuntimeExecution` 결과에 `hookDispatchSummaries`를 추가했다.
- `WorkflowObservation.policy`가 `runtimeHookDispatches`, `runtimeHookDurationMs`를 저장하고,
  `workflow.runtime_hook_avg_duration_ms` metric/proposal로 연결한다.
- agent-runtime test/fitness가 hook dispatch observability를 검사한다.

Post-V1 확장:

- external runtime policy hook 도입 시 event별 JSON payload schema, timeout, retry 없음 원칙을 추가한다.
- preset 개선 루프에서 반복 warning hook을 enforcement downgrade 또는 제거 후보로 제안한다.

---

## 15. 완료 기준

이 계획이 완료되면 다음이 가능해야 한다.

- 실제 Workspace Chat prompt 하나가 `ContextAssemblyPlan`을 만든다.
- subagent run마다 필요한 artifact/context/skill/MCP/policy hook만 materialize된다.
- 다른 agent로 handoff될 때 `HandoffContextPackage`가 생성되고 수신 agent의 초기 context로 로드된다.
- handoff package는 status/files/decisions/blockers/next를 포함하며 full chat history와 upstream reasoning을 전달하지 않는다.
- Chat Gateway는 모든 local artifact/tool 상태를 직접 운반하지 않고 port를 통해 조율한다.
- RuntimeManifestSnapshot은 실행 결과 projection으로 유지되고, UI는 직접 `.collab.artifact`를 읽지 않는다.
- context inspection/sufficiency/confidence가 실행 전 decision에 영향을 준다.
- 필요한 도구가 있으면 후보로 파악되고, 정책/approval/guardrail hook을 통과해야 활성화된다.
- MCP smoke로 route/context/handoff/tool/hook/approval/confidence behavior를 검증할 수 있다.
- 반복되는 context/tool/policy/handoff 문제는 quality loop의 improvement proposal 후보가 된다.

---

## 16. V1 Completion Audit

이 문서의 V1 완료 기준은 "Chat Gateway가 모든 context/tool 데이터를 직접 운반하지 않고,
Agent Runtime의 context assembly / workflow / tool governance 계약을 통해 실행 준비와 관측을 수행한다"는 상태다.
아래 항목은 현재 구현과 fitness/test로 확인되는 완료 증거다.

| 완료 기준 | 현재 증거 |
|---|---|
| 실제 Workspace Chat prompt 하나가 `ContextAssemblyPlan`을 만든다 | `ChatPromptWorkflowService`가 `createPrepareRuntimeExecutionUseCase`를 호출하고, 해당 use case가 `createContextAssemblyPlan`을 생성한다. `agent-runtime` test는 assembly plan과 manifest projection을 검증한다. |
| subagent run마다 필요한 artifact/context/skill/MCP/policy hook만 materialize된다 | `ContextAssemblyPlan`이 `contextLoads`, `skillLoads`, `mcpLoads`, `assistantHookLoads`, `runtimePolicyHookLoads`, `toolLoads`를 분리한다. compiled artifact와 team settings fallback은 `RuntimeArtifactReader` port 뒤에서 병합된다. |
| 다른 agent로 handoff될 때 `HandoffContextPackage`가 생성되고 수신 agent의 초기 context로 로드된다 | `materializeHandoffContextPackage`와 `createPrepareDynamicWorkflowExecutionUseCase`가 handoff package를 만든다. package는 manifest/session store/markdown projection에 기록된다. |
| handoff package는 status/files/decisions/blockers/next를 포함하며 full chat history와 upstream reasoning을 전달하지 않는다 | `HandoffContextPackage.summary`와 `neverPropagate`가 이를 표현한다. `full_mission`은 `mission_curated_context`로 정규화된다. |
| Chat Gateway는 모든 local artifact/tool 상태를 직접 운반하지 않고 port를 통해 조율한다 | `RuntimeArtifactReader`, `McpDescriptorApprovalCache`, `RunSessionPersistence`, `RunQualityObserver` 등 outbound port와 adapter가 분리되어 있다. fitness가 inbound/application boundary를 검사한다. |
| `RuntimeManifestSnapshot`은 실행 결과 projection으로 유지되고, UI는 직접 `.collab.artifact`를 읽지 않는다 | manifest는 run store/session persistence/socket publisher를 통해 projection된다. web contract는 approval/runtime detail DTO를 읽고 `.collab.artifact`에 직접 접근하지 않는다. |
| context inspection/sufficiency/confidence가 실행 전 decision에 영향을 준다 | `PrepareRuntimeExecution`이 inspection/confidence/guardrail을 만들고, low confidence action이 route executor 전 `request_context`, `request_approval`, `stop`, `add_review_agent` 분기로 적용된다. |
| 필요한 도구가 있으면 후보로 파악되고, 정책/approval/guardrail hook을 통과해야 활성화된다 | local tool planning은 runtime policy hook dispatcher를 통과한다. skill inventory는 descriptor-only, selected skill은 progressive excerpt, MCP descriptor pin 변경은 approval 대상이다. |
| MCP smoke로 route/context/handoff/tool/hook/approval/confidence behavior를 검증할 수 있다 | `apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs`가 `--assert-approval-detail`, `--assert-dynamic-approval-detail`로 approval detail, consensus, handoff package id, runtime decisions를 검증한다. |
| 반복되는 context/tool/policy/handoff 문제는 quality loop의 improvement proposal 후보가 된다 | `RunQualityObserverService`가 context/policy/consensus observation을 기록하고 `proposeImprovements`를 통해 pending proposal을 만든다. |

현재 검증 명령:

- `npm run typecheck --workspace @collab/feature-agent-runtime`
- `npm test --workspace @collab/feature-agent-runtime`
- `npm run fitness --workspace @collab/feature-agent-runtime`
- `npm run build --workspace @collab/feature-agent-runtime`
- `npm run typecheck --workspace @collab/app-chat-gateway`
- `npm run fitness --workspace @collab/app-chat-gateway`
- `npm run build --workspace @collab/app-chat-gateway`
- `npm run typecheck --workspace @collab/app-web`
- `node --check apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs`

### 16.1 Post-V1 Backlog

다음 항목은 V1 완료 기준에는 포함하지 않고, 별도 architectural milestone로 추적한다.

- 서버 Gateway와 Local Agent Runtime의 프로세스/transport 분리.
- selected context digest/range를 실제 파일 range 재조회 API와 연결.
- selected skill `references/`, `assets/`의 실제 progressive load 사용량을 quality observation에 연결.
- external runtime policy hook 실행. 단, JSON payload schema, timeout, no-retry, test harness가 먼저 필요하다.
- 범용 execution approval 타입과 장기 실행 workflow scheduler.
