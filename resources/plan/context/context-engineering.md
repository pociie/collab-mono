# Context Engineering 설계 계획

Collab의 Orchestrator, Subagent, MCP, Workspace Chat이 실제 작업에 안정적으로 쓰이려면
“프롬프트를 길게 잘 쓰는 일”보다 **어떤 컨텍스트를, 언제, 어느 범위로, 어떤 권한 아래에서 모델 입력에 넣을지**를
일관되게 관리해야 한다.

이 문서는 Hermes Agent, OpenClaw, AWS Deep Insight의 context engineering practice를 참고해
Collab 프로젝트에 적용할 기준과 단계별 계획을 정리한다.

참고 문서:

- Hermes Agent Docs: https://hermes-agent.nousresearch.com/docs/
- Hermes Skills: https://hermes-agent.nousresearch.com/docs/user-guide/features/skills
- Hermes Context Files: https://hermes-agent.nousresearch.com/docs/user-guide/features/context-files
- OpenClaw Docs: https://docs.openclaw.ai/ko
- AWS Tech Blog — Context Engineering from Deep Insight: https://aws.amazon.com/ko/blogs/tech/context-engineering-from-deep-insight/
- Collab 계획: `resources/plan/develop-chat-prompting.md`
- Collab 계획: `resources/plan/agent-chatting-structure.md`
- Collab 구조: `features/agent-runtime/README.md`

---

## 1. Context Engineering의 정의

Context Engineering은 모델 실행마다 다음 정보를 구조적으로 조립하는 작업이다.

```text
Model Run Context
├─ System / agent instructions
├─ Team / personal agent profile
├─ Workspace bootstrap rules
├─ Explicit context references (@file, @folder, @message, @mission)
├─ Runtime tool results
├─ Skill / MCP descriptors
├─ Handoff contract
├─ Memory / session recall
├─ Safety and approval policy
└─ Output format / validation contract
```

핵심은 컨텍스트를 “많이 넣는 것”이 아니라 다음 세 가지를 보장하는 것이다.

- 필요한 정보만 넣는다.
- 누가 어떤 목적으로 로드했는지 추적할 수 있게 한다.
- 같은 컨텍스트 조립 규칙을 UI, Chat Gateway, Subagent, MCP가 공유한다.

Collab에서 이 책임은 React UI가 아니라 **Chat Service Gateway + Agent Runtime + 각 서비스 API**가 가져야 한다.

---

## 2. 외부 Practice 요약

### 2.1 Hermes Agent — Progressive Context Loading

Hermes는 context를 한 번에 다 넣지 않고 필요할 때 단계적으로 확장한다.

주요 practice:

- 프로젝트 지침은 `.hermes.md`, `AGENTS.md`, `CLAUDE.md`, `.cursorrules` 같은 context file에서 읽는다.
- 하위 디렉터리 접근 시 해당 경로 주변의 context file을 추가 발견한다.
- `@file`, `@folder`, `@diff`, `@url` 같은 명시적 context reference를 사용한다.
- Skill은 progressive disclosure 구조를 따른다.
  - 목록: 이름/설명만
  - 상세: `SKILL.md`
  - 추가 자료: `references/`, `templates/`, `scripts/`, `assets/`
- Memory와 session search를 구분한다.
  - Memory는 항상 필요한 장기 요약
  - Session search는 필요할 때 검색하는 과거 대화
- Session Search는 SQLite + FTS 기반으로 긴 대화 기록을 원문에 가깝게 검색한다.
- Tool result와 진단 결과도 다음 판단을 위한 context가 된다.

Collab 적용 포인트:

- `.collab.artifact/agents/{personal|team}/{agent}/`는 Hermes skill 구조를 참고해 구성한다.
- `@` 참조는 label만 넘기지 않고 서버에서 hydrate한다.
- Subagent에게 전체 대화와 전체 workspace를 넘기지 않고 위임 작업에 필요한 context만 준다.
- Workspace Chat의 장기 대화 기록도 Hermes처럼 SQLite/FTS 기반 `Session Search`로 보존하고,
  현재 prompt에 항상 넣는 memory와 필요할 때만 검색하는 recall을 분리한다.

### 2.2 OpenClaw — Gateway 중심 Context Ownership

OpenClaw는 여러 채널과 여러 agent를 Gateway가 관리한다. 세션, 라우팅, context, workspace가
UI 내부 상태가 아니라 Gateway 기준으로 다뤄진다.

주요 practice:

- Gateway가 session, routing, channel 연결의 단일 기준이 된다.
- Agent별 workspace, 상태 디렉터리, session store, credential/profile을 분리한다.
- Subagent는 별도 child session으로 실행된다.
- Subagent context는 의도적으로 제한된다.
- Context 예산은 bootstrap, tool result, skill, memory 등 하위 시스템별로 나뉜다.
- UI는 세션과 context를 직접 해석하기보다 Gateway에 질의한다.

Collab 적용 포인트:

- Workspace Chat은 Chat Gateway를 context owner로 둔다.
- React는 `.collab.artifact`나 저장소 파일을 직접 해석하지 않는다.
- Orchestrator와 Subagent context를 분리한다.
- MCP는 제품 비즈니스 로직의 본체가 아니라 서비스 API를 호출하는 inbound adapter로 둔다.

### 2.3 AWS Deep Insight — Production Context Engineering

AWS Deep Insight 사례는 기업형 멀티 에이전트 시스템에서 context engineering을 어떻게 운영했는지 보여준다.
문서의 핵심은 “컨텍스트 품질이 곧 작업 품질”이라는 점이다.

주요 practice:

- 작업을 여러 전문 agent로 분리하고, agent별 context를 격리한다.
- 한 agent가 필요 이상으로 많은 정보를 갖지 않도록 한다.
- 중간 산출물은 파일로 외부화해 context window 압박을 줄인다.
- 출력 형식을 구조화해 후속 agent가 안정적으로 이어받게 한다.
- 반복 작업에서는 요약, cache, 검증 결과를 재사용한다.
- agent 사이의 handoff는 사람이 읽을 수 있는 계약으로 남긴다.
- 실행 결과는 평가와 피드백 루프로 다시 들어간다.

Collab 적용 포인트:

- Design Draft Agent, Code Agent, Review Agent를 역할별로 분리한다.
- UI 시안, 코드 구조 지도, diff, review result는 파일/trace artifact로 외부화한다.
- WorkflowAgentPanel은 현재 agent가 어떤 context로 실행 중인지 보여주는 관측면이 되어야 한다.
- Goal별 실행 결과와 handoff 결과는 다음 agent의 입력으로 재사용되어야 한다.

---

## 3. Collab Context Model

Collab에서 context는 다음 단위로 나눈다.

| Context 단위 | 소유자 | 로드 시점 | 예시 |
|---|---|---|---|
| Workspace Bootstrap | Chat Gateway / Workspace service | 세션 또는 요청 시작 | workspace root, AGENTS류 지침, theme tokens |
| Agent Profile | Team service / Agent feature | agent claim 시점 | agent instructions, skills, MCP, init script |
| Explicit References | Chat Gateway | 사용자가 `@` 선택한 요청 시점 | 파일, 디렉터리, 미션, 이전 응답 |
| Runtime Tool Result | Agent Runtime | 실행 중 | shell output, browser fetch, git diff |
| Handoff Context | Agent feature / Chat Gateway | subagent 위임 시점 | from/to agent, trigger, context policy |
| Session Recall | Chat service + Agent feature | 필요 시 | SQLite/FTS 기반 이전 요청/응답, 실패/승인 상태 |
| Document Context | Workspace service / plugins | 문서 대시보드 사용 시 | active doc, candidate missions, extracted missions |
| MCP Context | MCP inbound adapter | 외부 agent 호출 시 | service API result, route hint |
| Context Inspection | Agent feature | 실행 전/후 진단 시 | context manifest, budget report, 누락 후보 |

---

## 4. 권장 아키텍처

### 4.1 Context Ownership

```text
React UI
  → context reference 선택과 표시만 담당

Chat Gateway
  → requestRef 생성
  → context hydration orchestration
  → agent claim
  → runtime manifest snapshot 생성
  → stream / trace / approval event emit

features/agent-runtime
  → AgentDefinition, WorkflowDeclaration, HandoffSpec, ExecutionPolicy
  → context budget, tool policy, workflow runtime contract
  → context inspection / sufficiency evaluation port

apps/services/team-api
  → team/personal agent settings 저장
  → .collab.artifact/agents/{team|personal}/{agent}/ 아티팩트 작성

apps/services/workspace-api
  → document, mission, workspace file context 제공

apps/services/chat-gateway
  → chat session append log 저장
  → SQLite FTS session search
  → requestRef/runRef 기반 recall query 제공

artifacts/mcp/collab-agent-mcp
  → 외부 agent용 thin inbound adapter
  → 서비스 API 호출만 수행
```

### 4.2 Runtime Manifest Snapshot

각 subagent 실행에는 UI가 재구성할 수 있는 manifest snapshot이 붙어야 한다.

```text
RuntimeManifestSnapshot
├─ provider / model
├─ workspacePath
├─ toolPolicy
├─ agentProfile
│  ├─ activeTeamId
│  ├─ activeProjectId
│  └─ assignedWorkAreaIds
├─ skills[]
├─ mcps[]
├─ initScripts[]
├─ loadedContext[]
└─ handoff
   ├─ flowId
   ├─ fromAgentId
   ├─ toAgentId
   ├─ trigger
   ├─ context
   └─ policy
```

`WorkflowAgentPanel`은 이 snapshot을 보고 좌측 Agent Profile Summary, 중앙 Workflow, 우측 Context Stack을 구성한다.
화면이 `.collab.artifact`를 직접 읽으면 안 된다.

### 4.3 Agent Artifact Structure

Hermes skill 구조와 OpenClaw agent isolation 관점을 섞어 다음 구조를 기준으로 둔다.

```text
.collab.artifact/
  agents/
    personal/
      manifest.json
      active-profile.json
      design/
        agent.json
        instructions.md
        skills/
          manifest.json
        mcps/
          manifest.json
        scripts/
          init.mjs
      front/
        agent.json
        instructions.md
        skills/
          manifest.json
        mcps/
          manifest.json
        scripts/
          init.mjs

    team/
      manifest.json
      design-draft-agent/
        agent.json
        instructions.md
        skills/
          manifest.json
        mcps/
          manifest.json
        scripts/
          init.mjs
```

규칙:

- 경로에 `userId`를 포함하지 않는다.
- 개인 agent는 현재 활성 개인 설정을 compile한 결과다.
- 팀 agent는 저장소 동기화 대상 설정을 compile한 결과다.
- 사람이 직접 편집하는 설정 파일이 아니라 runtime artifact다.
- 사람이 편집하는 원본은 Team/Preset 설정과 저장소 YAML/DB다.

---

## 5. Context Hydration 정책

### 5.1 명시적 `@` 참조

| 참조 | Hydration 결과 | 제한 |
|---|---|---|
| `@file` | 경로, 파일명, 내용 일부, truncation 여부 | 허용 root 검증 |
| `@folder` | tree, 주요 context file, 파일 수 | 전체 파일 내용 로드 금지 |
| `@chat` | 원 요청, 응답 요약, 응답 전문 일부 | 현재 세션 우선 |
| `@mission` | mission 상태, goal, 산출물, 연결 문서 | workspace service 경유 |
| `@document` | title, workArea, dueDate, body 요약, mission 후보 | workspace service 경유 |
| `@diff` | git diff 요약, 파일별 patch 일부 | 크기 제한 |
| `@url` | web/browser fetch result | tool policy 적용 |

### 5.2 Session Search

Hermes의 session search처럼 Collab도 Workspace Chat의 장기 대화 기록을 SQLite에 저장하고,
필요할 때 FTS로 검색하는 구조를 둔다. 이 기능은 “항상 prompt에 들어가는 memory”가 아니라
“필요할 때만 검색해 context로 가져오는 recall”이다.

저장 대상:

```text
Chat Session Store
├─ session
│  ├─ sessionId
│  ├─ teamId
│  ├─ projectId
│  ├─ workspacePath
│  ├─ createdAt
│  └─ lastActiveAt
├─ message
│  ├─ messageId
│  ├─ sessionId
│  ├─ requestRefId
│  ├─ role
│  ├─ content
│  ├─ createdAt
│  └─ parentMessageId?
├─ run
│  ├─ runId
│  ├─ sessionId
│  ├─ requestRefId
│  ├─ kind: orchestrator | sub_agent
│  ├─ status
│  ├─ agentLabel?
│  └─ manifestSnapshotId?
├─ trace_event
│  ├─ traceId
│  ├─ runId
│  ├─ type
│  ├─ status
│  ├─ summary
│  ├─ detailJson
│  └─ createdAt
└─ manifest_snapshot
   ├─ manifestSnapshotId
   ├─ runId
   ├─ provider
   ├─ model
   ├─ loadedContextJson
   ├─ handoffJson
   └─ budgetReportJson
```

FTS 대상:

- 사용자 메시지
- assistant 최종 응답
- subagent output summary
- trace summary
- manifest loaded context label/excerpt

검색 방식:

```text
사용자 요청
  → Orchestrator가 session recall 필요 여부 판단
  → Chat service에 recall query
  → SQLite FTS 검색
  → message/run/trace 주변 맥락 반환
  → Agent Runtime이 budget 안에서 context block으로 조립
```

설계 규칙:

- SQLite는 `apps/services/chat-gateway` 내부 저장소 adapter가 관리한다.
- `features/agent-runtime`는 SQLite 구현을 알지 않고 `SessionRecallPort` 같은 outbound port만 사용한다.
- 검색 결과는 LLM 요약만 반환하지 않고 원문 message와 주변 run metadata를 함께 반환한다.
- UI의 현재 message state는 projection이고, 장기 recall의 원천은 SQLite append log다.
- 민감 정보와 첨부 파일 전문은 정책에 따라 저장하지 않거나 redact한다.
- FTS 검색 결과도 context budget을 통과한 뒤 모델 입력에 들어간다.

초기 파일 배치:

```text
apps/services/chat-gateway/
  store/
    chat-session-store.ts
    sqlite-chat-session-store.ts
    chat-session-schema.sql

features/agent-runtime/
  application/
    ports/outbound/
      session-recall-port.ts
    use-cases/
      inspect-context-use-case.ts
      evaluate-context-sufficiency-use-case.ts
```

완료 기준:

- 채팅 메시지, run, trace가 append-only로 저장된다.
- 사용자는 `@` 또는 Orchestrator 판단을 통해 이전 응답을 context로 재사용할 수 있다.
- “지난번 Hermes/OpenClaw 분석 결과를 이어서 써줘” 같은 요청에서 SQLite 검색 결과가 context로 주입된다.
- 검색 결과는 WorkflowAgentPanel의 Context Stack에도 출처가 표시된다.

### 5.3 Lazy Loading 원칙

- 사용자가 명시한 context만 hydrate한다.
- 디렉터리는 tree와 context file만 먼저 넣는다.
- 큰 파일은 line range 또는 요약으로 축소한다.
- 같은 request 안에서 같은 path는 한 번만 hydrate한다.
- context block에는 출처와 truncation 여부를 반드시 남긴다.

### 5.4 Context Budget

Context 종류별 예산을 분리한다.

```text
contextBudget
├─ systemInstructions
├─ agentInstructions
├─ explicitRefs
├─ directoryTree
├─ toolResults
├─ gitDiff
├─ memoryRecall
├─ previousReplies
└─ outputContract
```

초기값은 작게 둔다.

| 영역 | 초기 예산 |
|---|---:|
| Agent instructions | 8k chars |
| Explicit file refs | 40k chars |
| Directory tree | 12k chars |
| Tool results | 24k chars |
| Git diff | 16k chars |
| Previous replies | 16k chars |
| Memory recall | 8k chars |

---

## 6. Orchestrator / Subagent Context 분리

### 6.1 Orchestrator Context

Orchestrator는 라우팅과 위임을 위해 넓은 context를 본다.

```text
Orchestrator Context
├─ user request
├─ mission / goal summary
├─ active project
├─ available team agents
├─ personal assigned work areas
├─ harness flow declarations
├─ explicit @ refs summary
├─ active/pending run status
└─ approval policy
```

### 6.2 Subagent Context

Subagent는 실제 수행에 필요한 최소 context만 받는다.

```text
Subagent Context
├─ delegated task
├─ selected agent instructions
├─ target files / folders
├─ required output contract
├─ relevant skill refs
├─ allowed tool policy
├─ handoff context
└─ previous subagent result if explicitly referenced
```

Subagent에게 다음은 기본으로 넘기지 않는다.

- 전체 대화 기록
- 전체 workspace tree
- 모든 memory
- 모든 skill 전문
- 다른 agent의 내부 reasoning 전문

필요한 경우 `@chat`, `@folder`, `@skill` 같은 명시 참조 또는 Orchestrator handoff로 전달한다.

---

## 7. WorkflowAgentPanel의 역할

`WorkflowAgentPanel`은 workflow를 새로 계산하는 곳이 아니다. 런타임 관측면이다.

표시해야 하는 정보:

- 어떤 agent가 선택됐는가
- 어떤 모델/권한으로 실행 중인가
- 어떤 context가 로드됐는가
- 어떤 handoff 계약으로 넘어왔는가
- 어떤 tool/result/diff/approval event가 발생했는가
- Preset 협업 흐름인지 Orchestrator 동적 흐름인지

표시하지 말아야 하는 정보:

- 더미 context
- 임의로 추정한 agent skill
- React가 직접 읽은 `.collab.artifact`
- 실제 런타임에 없는 handoff

권장 레이아웃:

```text
┌────────────────────┬──────────────────────────────┬────────────────────┐
│ Agent Profile      │ Runtime Workflow             │ Context Stack       │
│ Summary            │                              │                    │
│                    │ Orchestrator request          │ Handoff             │
│ agent/model/scope  │ Dynamic/Preset chips          │ Loaded refs         │
│ loaded skill/mcp   │ Clickable subagent nodes      │ Recent trace        │
└────────────────────┴──────────────────────────────┴────────────────────┘
```

---

## 8. Agent Context Inspection

Context inspection은 MCP 도구의 책임이 아니라 `features/agent-runtime`의 application capability로 둔다.
MCP는 외부 agent가 이 기능을 호출할 필요가 있을 때 얇은 adapter로 노출할 수 있지만,
검사 규칙과 판단 로직은 agent 모듈 안에 있어야 한다.

### 8.1 책임

`features/agent-runtime`가 제공해야 할 기능:

- 현재 request에 들어간 context manifest를 검사한다.
- context source별 budget 사용량을 계산한다.
- 중요한 context가 누락됐는지 평가한다.
- Orchestrator/Subagent 경계에 맞지 않는 context가 섞였는지 확인한다.
- handoff에 필요한 정보가 충분한지 판단한다.
- provider/tool policy와 실제 loaded context가 충돌하는지 확인한다.

예상 포트:

```text
features/agent-runtime/application/
  ports/inbound/
    inspect-context.ts
    evaluate-context-sufficiency.ts
  ports/outbound/
    session-recall-port.ts
    context-manifest-repository.ts
  use-cases/
    inspect-context-use-case.ts
    evaluate-context-sufficiency-use-case.ts
```

예상 입력:

```text
InspectContextInput
├─ requestRef
├─ runId?
├─ agentRole
├─ model
├─ toolPolicy
├─ loadedContext[]
├─ handoff?
├─ budgetReport?
└─ expectedOutputContract?
```

예상 출력:

```text
ContextInspectionReport
├─ status: sufficient | warning | insufficient
├─ budget
│  ├─ usedByKind
│  └─ exceededKinds[]
├─ missingContext[]
├─ riskyContext[]
├─ misplacedContext[]
├─ recommendations[]
└─ traceSummary
```

### 8.2 Chat Gateway와의 관계

Chat Gateway는 context를 조립하고 manifest snapshot을 만든다. 그 다음 필요하면
`features/agent-runtime`의 inspection use-case를 호출해 결과를 trace로 남긴다.

```text
Chat Gateway
  → context hydrate
  → RuntimeManifestSnapshot 생성
  → features/agent-runtime InspectContext
  → RunTraceEvent(context_inspection)
  → WorkflowAgentPanel 표시
```

### 8.3 MCP와의 관계

MCP는 inspection 로직을 갖지 않는다.

허용:

- `agent.inspectContext` 같은 MCP 도구가 service API를 호출해 inspection report를 반환

금지:

- MCP 내부에서 budget 계산
- MCP 내부에서 누락 context 판단
- MCP 내부에서 session recall 직접 검색

---

## 9. 현재 구조에서 덜어둘 문제

다음 문제들은 기능을 계속 쌓기 전에 명시적으로 분리하거나 정리해야 한다.

### 9.1 UI가 context source를 직접 해석하는 문제

문제:

- React가 localStorage, file handle, `.collab.artifact`, preset store를 섞어 context를 추론하면
  Chat Gateway와 실제 모델 입력이 어긋난다.

방향:

- UI는 context reference를 만들고 보여준다.
- 실제 hydration은 Chat Gateway 또는 서비스가 한다.
- UI는 runtime manifest snapshot을 관측한다.

### 9.2 Provider native tool에 의존하는 문제

문제:

- Claude, Codex, Ollama가 tool/reasoning/stream 형식이 다르다.
- provider native WebFetch/Bash/Read에 직접 기대면 권한과 결과가 흔들린다.

방향:

- Collab Tool Runtime을 우선 사용한다.
- provider native tool은 정책 뒤에 둔다.
- 모든 provider event를 `RunTraceEvent`로 정규화한다.

### 9.3 MCP에 기능 로직이 들어갈 위험

문제:

- 빠른 개발을 위해 MCP에 로직을 넣으면 제품 실행 경로가 MCP에 의존하게 된다.

방향:

- MCP는 서비스 API 호출 adapter로만 둔다.
- 필요한 동작은 service endpoint 또는 feature use-case를 먼저 만든다.
- context inspection이 필요하면 MCP가 직접 판단하지 않고 `features/agent-runtime`의 inspection use-case를 호출한다.

### 9.4 Orchestrator와 Subagent context가 섞이는 문제

문제:

- subagent가 전체 대화와 전체 workspace를 받으면 비용이 커지고, 역할 경계가 흐려진다.

방향:

- Orchestrator는 라우팅/위임 context를 가진다.
- Subagent는 delegated task와 target context만 가진다.
- handoff는 구조화된 계약으로 남긴다.

### 9.5 Context budget이 없는 문제

문제:

- 파일, diff, tool result, 이전 응답이 한 prompt에 무제한으로 들어가면 모델 품질과 비용이 동시에 나빠진다.

방향:

- context 종류별 예산을 둔다.
- 큰 context는 summary artifact로 외부화한다.
- request 단위 context manifest를 남긴다.

---

## 10. 적용 로드맵

### Phase 1 — Context Reference Contract 정리

목표:

- `ChatContextRef`를 제품 전체의 공통 계약으로 정리한다.

작업:

- `workspace_file`, `workspace_directory`, `chat_message`, `orchestrator_run`, `sub_agent_run`, `mission_doc`, `mission`, `git_diff`, `url` 정리
- 각 ref의 hydrate 결과와 budget 정의
- UI mention item과 Gateway DTO 간 mapping 정리

완료 기준:

- `@`로 선택한 항목이 실제 모델 입력에 들어간다.
- UI에서 보이는 label과 모델이 받은 context 출처가 일치한다.

### Phase 2 — Context Hydrator 단일화

목표:

- 파일/디렉터리/문서/이전 응답 hydration을 Gateway 중심으로 모은다.

작업:

- `features/agent-runtime/application/ports/outbound/workspace-context-hydrator.ts` 확장
- `nodeWorkspaceContextHydrator`에 directory context file discovery 추가
- Workspace service document/mission context 조회 추가
- request-local cache 추가

완료 기준:

- 같은 request에서 같은 파일/디렉터리를 중복 hydrate하지 않는다.
- directory는 tree와 주요 context file만 먼저 들어간다.

### Phase 3 — Chat Session Search Store

목표:

- Workspace Chat의 장기 대화 기록을 SQLite + FTS로 저장하고 필요할 때 recall한다.

작업:

- `apps/services/chat-gateway/store/chat-session-schema.sql` 작성
- `apps/services/chat-gateway/store/sqlite-chat-session-store.ts` 작성
- message, run, trace, manifest snapshot append 저장
- FTS index 구성
- `features/agent-runtime/application/ports/outbound/session-recall-port.ts` 추가
- Chat Gateway에서 recall query 결과를 context block으로 조립

완료 기준:

- 채팅 이력은 서비스 재시작 후에도 검색 가능하다.
- 이전 assistant 응답, subagent 결과, trace summary를 FTS로 찾을 수 있다.
- 검색 결과는 budget을 통과한 뒤 모델 context에 들어간다.

### Phase 4 — Runtime Manifest Snapshot 강화

목표:

- WorkflowAgentPanel이 실제 runtime 정보만 표시한다.

작업:

- manifest에 loadedContext, handoff, skills, mcps, initScripts, toolPolicy, budget 사용량 추가
- Chat Gateway에서 subagent 생성 시 manifest snapshot emit
- Web UI는 snapshot만 렌더링

완료 기준:

- 좌측 Agent Profile Summary와 우측 Context Stack에 더미 데이터가 없다.
- node 클릭 시 해당 실행의 handoff/context가 보인다.

### Phase 5 — Agent Artifact 표준화

목표:

- team/personal agent artifact가 Hermes식 progressive loading에 적합한 구조를 가진다.

작업:

- `.collab.artifact/agents/personal/{agent}/`
- `.collab.artifact/agents/team/{agent}/`
- `agent.json`, `instructions.md`, `skills/manifest.json`, `mcps/manifest.json`, `scripts/init.mjs`
- Design Draft Agent에 open-design `frontend-design` skill reference 연결

완료 기준:

- 경로에 `userId`가 없다.
- Team service가 artifact를 작성한다.
- Chat Gateway는 compiled profile을 읽어 agent claim에 사용한다.

### Phase 6 — Handoff Contract와 Subagent Context 격리

목표:

- agent 간 인계가 prompt 문자열이 아니라 구조화된 계약으로 남는다.

작업:

- `WorkflowDeclaration`의 HandoffSpec을 manifest에 포함
- subagent input에 delegated task, selected refs, output contract만 전달
- 이전 subagent 결과는 명시 참조 또는 Orchestrator 판단으로만 포함

완료 기준:

- WorkflowAgentPanel에서 handoff trigger/context/policy를 볼 수 있다.
- Subagent prompt가 전체 대화 기록을 무조건 포함하지 않는다.

### Phase 7 — Context Budget / Compaction

목표:

- 비용과 품질을 관리하는 budget 체계를 둔다.

작업:

- context 종류별 char/token budget 추가
- 초과 시 summary artifact 생성
- diff/tool result는 max file/max chars 제한
- prompt 생성 전 budget report 생성

완료 기준:

- 큰 파일/디렉터리/context가 들어와도 모델 실행이 불안정해지지 않는다.
- UI에서 “일부만 포함됨”을 알 수 있다.

### Phase 8 — Context Inspection / Evaluation Loop

목표:

- Context 품질을 실행 결과와 연결한다.

작업:

- `features/agent-runtime`에 context inspection inbound port와 use-case 추가
- 실행 후 trace에 context source와 outcome 기록
- 실패 시 누락 context 후보를 남김
- Review Agent가 context sufficiency를 평가
- 개선 proposal을 Agent quality loop와 연결

완료 기준:

- 실패 원인이 “context 부족”, “권한 부족”, “도구 실패”, “모델 출력 실패”로 구분된다.
- 같은 종류의 실패가 반복되면 preset/handoff/context rule 개선 후보가 나온다.

---

## 11. Acceptance Criteria

- React는 `.collab.artifact`를 직접 읽거나 쓰지 않는다.
- `@` context는 Gateway에서 hydrate되어 모델 입력에 반영된다.
- Orchestrator와 Subagent prompt context가 분리된다.
- Subagent 실행마다 runtime manifest snapshot이 생성된다.
- Chat session message/run/trace는 SQLite append log로 저장되고 FTS 검색이 가능하다.
- Session Search는 memory와 분리된 on-demand recall로 사용된다.
- Context inspection 판단은 MCP가 아니라 `features/agent-runtime` use-case가 수행한다.
- WorkflowAgentPanel은 runtime snapshot과 trace만 보여준다.
- Preset workflow와 Orchestrator dynamic workflow가 UI에서 구분된다.
- Context budget 초과 시 truncation 또는 summary가 명시된다.
- MCP는 서비스 API 호출 adapter로만 동작한다.
- Design Draft → Code → Review 흐름에서 각 agent가 필요한 context만 받는다.

---

## 12. 우선순위

가장 먼저 해야 할 일:

1. `ChatContextRef`와 hydration 결과 타입 정리
2. Gateway 중심 context hydration 정착
3. Chat session SQLite/FTS 저장소 추가
4. RuntimeManifestSnapshot에 budget/context/handoff 정보 추가
5. WorkflowAgentPanel에서 더미 데이터 제거 유지
6. Agent artifact 구조를 `agents/personal|team/{agent}`로 고정

그 다음:

1. context budget과 compaction
2. session recall / previous answer references
3. active memory 또는 context sufficiency reviewer
4. `features/agent-runtime`의 context inspection use-case 제공
5. 필요 시 MCP는 agent inspection API를 호출하는 thin tool만 제공

---

## 13. 결론

Collab의 Context Engineering은 다음 한 문장으로 정리할 수 있다.

> Orchestrator는 넓게 보고, Subagent는 좁게 수행하며, Gateway는 무엇이 모델에 들어갔는지 증명한다.

이 구조가 잡히면 Workspace Chat, Subagent, Dashboard document workflow, MCP가 서로 다른 경로로 실행되더라도
같은 context 계약과 같은 trace 언어로 관측할 수 있다.
