# Workspace Chat Prompting 개발 계획

이 문서는 `apps/web/react/src/pages/workspace/`의 Orchestrator 채팅을 실제 작업에 사용할 수 있도록
안정화하는 계획을 정의한다. 대상은 채팅 프롬프트, 컨텍스트 참조, 실행 trace, 권한 승인, Subagent 연동,
그리고 개발 보조용 MCP 사용 모델이다.

이 계획은 다음 문서와 구현을 전제로 한다.

- `resources/plan/workspace-ui-design.md`
- `resources/plan/agent-chatting-structure.md`
- `resources/plan/chat-agent-goal-architect-direction.md`
- `resources/plan/web-structure-design.md`
- `apps/agent/collab-agent-mcp/README.md`
- `features/conversation/README.md`
- `features/agent-runtime/README.md`
- `apps/services/chat-gateway/`
- `apps/web/react/src/pages/workspace/`

외부 설계 참고:

- Hermes Agent MCP: https://hermes-agent.nousresearch.com/docs/user-guide/features/mcp
- Hermes Agent Context Files: https://hermes-agent.nousresearch.com/docs/user-guide/features/context-files
- OpenClaw Multi-Agent: https://docs.openclaw.ai/ko/concepts/multi-agent
- OpenClaw Tools: https://docs.openclaw.ai/ko/tools

---

## 1. 목표

### 사용자 경험 목표

- Workspace 채팅에서 요청을 보내면 응답 완료를 기다리지 않고 다음 요청을 보낼 수 있다.
- 응답이 어떤 요청에 대한 결과인지 `requestRef`와 요약으로 빠르게 식별할 수 있다.
- `@`로 미션, 파일, 디렉터리, 이전 AI 응답 컨텍스트를 참조하면 실제 AI 실행 컨텍스트에 반영된다.
- AI가 실행한 작업 과정은 `Worked for ...` 패널 안에서 시간순 timeline으로 확인한다.
- `Worked for ...` 패널은 장식 아이콘 중심 UI를 사용하지 않고, 타입 라벨과 상태 배지 중심으로 표현한다.
- Bash, 파일 탐색, 변경 제안, git diff, 승인 요청이 별도 섹션으로 분리되지 않고 실제 실행 순서대로 이어져 보인다.
- Claude, Codex, Ollama CLI가 제공하는 표시 가능한 추론/생각 요약은 모두 같은 runtime reasoning stream으로 흘러야 한다.
- Preset 권한이 `제안만`인 경우 Workspace 수정 또는 Shell 실행은 Subagent 승인/거절 흐름을 거친다.
- Claude `claude-sonnet-4-6`, 추론 정도 `보통`을 기준으로 안정적인 작업 실행 경로를 우선 검증한다.

### 구조 목표

- Chat UI는 실행 상태와 입력 상태를 분리한다.
- Chat Service는 Orchestrator Gateway로서 요청, 권한, context hydration, stream event를 조율한다.
- `features/agent-runtime`는 모델 실행과 도구 실행 추상화를 제공한다.
- `features/conversation`은 대화 session, 병렬 요청, stream event, workflow coordination을 표현한다.
- MCP는 개발 보조 및 외부 agent 호출 표면으로만 사용한다.
- 애플리케이션 기능의 핵심 비즈니스 로직은 MCP 내부에 작성하지 않는다.

---

## 2. MCP 사용 원칙

### 2.1 MCP는 제품 기능의 본체가 아니다

`apps/agent/collab-agent-mcp`는 Collab 애플리케이션 기능을 외부 agent가 호출할 수 있게 하는
로컬 inbound adapter다. MCP 도구는 다음 일을 해서는 안 된다.

- 저장소 파일을 직접 해석해 비즈니스 규칙을 결정
- React store 또는 UI 상태를 직접 변경
- Plugin 내부 구현을 직접 호출
- Workspace, Dashboard, Preset의 도메인 규칙을 자체 구현
- 애플리케이션 런타임이 반드시 MCP에 의존하도록 만들기

MCP 도구는 다음 역할만 수행한다.

- 기존 서비스 API를 호출한다.
- 서비스 API 호출에 필요한 입력을 검증한다.
- 외부 agent가 이해할 수 있는 결과 payload를 반환한다.
- 아직 서비스 endpoint가 없는 경우에는 실제 실행 대신 route hint, prompt payload, proposal payload를 반환한다.

```text
External Agent / 개발 보조 도구
  → collab-agent MCP
    → apps/services/* API
      → feature use-case
        → domain / repository / storage adapter
```

MCP 내부에 기능 구현을 넣지 않고, 기능이 필요하면 먼저 서비스 API와 feature use-case를 만든 뒤
MCP는 그 API를 호출하는 얇은 adapter로 작성한다.

### 2.2 Workspace Chat의 제품 실행 경로

Workspace Chat은 MCP가 없어도 동작해야 한다. 제품 실행 경로는 다음이 기준이다.

```text
Workspace Chat UI
  → Chat Service Gateway
    → Agent Runtime
      → service client / feature port / approved local tool adapter
        → Workspace, Team, Plugin Settings, Report, Tracker services
```

MCP는 다음 상황에서 사용한다.

- 외부 agent가 Collab 기능을 호출할 때
- 개발 중 기능을 빠르게 검증할 때
- Workspace Chat의 실행 흐름을 안정화하기 전, 동일한 service API를 호출하는 smoke test 표면이 필요할 때
- 추후 Codex/Claude 같은 외부 tool host에서 Collab 기능을 호출할 때

### 2.3 MCP 도구 추가 기준

새 MCP 도구는 반드시 다음 조건을 만족해야 한다.

1. 동일 기능을 수행하는 서비스 API 또는 feature use-case가 먼저 존재한다.
2. MCP 도구는 입력 schema, scope resolution, API 호출, 결과 formatting만 담당한다.
3. MCP 도구 실패가 애플리케이션 기능 실패로 이어지면 안 된다.
4. 도구 이름은 기능 단위로 작게 유지한다.
5. 권한이 필요한 동작은 서비스 또는 Chat Gateway의 권한 정책을 통과해야 한다.

---

## 2.4 빠른 개발 루프

Workspace Chat은 실제 AI CLI 실행, 로컬 도구 실행, 승인 대기, 파일 diff 생성이 섞여 있어
모든 UI/계약 변경을 실제 모델 호출로 검증하면 시간이 길고 비용도 커진다. 따라서 개발 루프는
두 단계로 나눈다.

### Fast Lane

대부분의 기능 개발은 `chat.promptDryRun`과 fixture를 사용한다.

- 실제 모델을 호출하지 않는다.
- Chat Gateway가 같은 정책 함수로 요청 route를 판별한다.
- `workspace_edit_plan`, `status_query`, `model_response` 경로를 빠르게 확인한다.
- 예상 stream event, 승인 필요 여부, 컨텍스트/첨부 개수를 확인한다.
- UI timeline, requestRef 배지, approval 상태, MCP tool contract를 이 경로로 우선 개발한다.

```bash
npm run smoke:mcp-chat -- \
  --content "docs/ 안에 간단한 예제 프로그램과 설명 문서를 작성해줘."
```

fixture는 회귀 테스트와 UI 샘플링에 사용한다.

```text
resources/fixtures/chat/
  workspace-edit-plan.docs-example.json
```

### Full Lane

실제 Claude/Codex/Ollama 호출은 다음 시점에만 사용한다.

- route와 UI가 Fast Lane에서 안정화된 뒤
- 실제 모델 응답 품질을 확인해야 할 때
- workspace edit plan 생성, approval resolve, git diff 생성까지 end-to-end로 검증할 때

```bash
node apps/agent/collab-agent-mcp/scripts/mcp-chat-smoke.mjs --prompt \
  --content "docs/ 안에 간단한 예제 프로그램과 설명 문서를 작성해줘." \
  --timeout 600000
```

Full Lane은 오래 걸릴 수 있으므로 MCP client timeout을 충분히 길게 둔다. Chat Gateway 내부 timeout보다
MCP client timeout이 짧으면 모델 실행이 성공해도 MCP 호출이 먼저 끊길 수 있다.

---

## 3. Worked Timeline UI

### 3.1 기존 섹션 분리 방식의 문제

다음처럼 Bash, 변경 사항, diff를 섹션별로 나누면 실제 작업 흐름을 따라가기 어렵다.

```text
⌨️ Bash
$ node docs/example.js

📝 변경 사항
docs/example.js
docs/example.md

Git diff
...
```

사용자는 AI가 어떤 순서로 판단하고 실행했는지 확인하고 싶다. 따라서 `Worked for ...` 패널은
실행 종류별 섹션이 아니라 시간순 event timeline으로 표현한다.

또한 timeline item은 아이콘으로 의미를 전달하지 않는다. `Reasoning`, `Shell`, `Diff`, `Plan`,
`Tool`, `Verify` 같은 짧은 타입 라벨과 상태 배지를 사용한다. 아이콘은 provider별 출력이나
실행 종류를 빠르게 구분하는 데 도움이 될 수 있지만, 현재 Collab UI에서는 시각 잡음이 커지므로
runtime trace 기본 컴포넌트에서 사용하지 않는다.

### 3.2 목표 UI 구조

```text
Worked for 2m 14s

Reasoning  요청 분석
  docs/ 안에 예제 프로그램과 설명 문서를 작성해야 함

Tool       컨텍스트 조회
  workspace.getCurrentContext

Read       디렉터리 확인
  docs/
  ├── existing-guide.md
  └── ...

Plan       변경 제안
  docs/example.js
  docs/example.md

Diff       변경 내용
  + docs/example.js
  + docs/example.md

Approval   승인 대기
  Workspace 수정 권한이 '제안만'이므로 Subagent 승인 필요

Approval   승인됨
  승인자: current user

Shell      명령 실행
  $ node docs/example.js

Output     실행 출력
  Hello Collab syntax demo

Done       완료
  문서와 예제 프로그램 작성 완료
```

각 event는 같은 timeline item 컴포넌트를 사용한다. 구체적인 시각은 표시하지 않아도 되며,
작업이 어떤 순서로 실행되었는지 파악할 수 있는 순서, 아이콘, 상태, 요약만 보여준다.

### 3.3 Stream event 계약

Chat Service는 다음 event를 순서대로 보낼 수 있어야 한다.

```text
chat_reply_started
chat_reply_delta
trace_event
approval_requested
approval_resolved
chat_reply_finished
chat_reply_failed
```

`trace_event`는 구조화된 payload를 가진다.

```typescript
type ChatTraceEvent =
  | { type: 'reasoning'; text: string }
  | { type: 'context_lookup'; label: string; resultSummary?: string }
  | { type: 'tool_call'; toolName: string; inputPreview?: string }
  | { type: 'tool_result'; toolName: string; outputPreview?: string }
  | { type: 'command_started'; command: string; cwd?: string }
  | { type: 'command_output'; stream: 'stdout' | 'stderr'; text: string }
  | { type: 'command_finished'; exitCode: number }
  | { type: 'file_change_planned'; files: string[] }
  | { type: 'git_diff'; diff: string }
  | { type: 'approval_waiting'; approvalId: string; summary: string }
  | { type: 'approval_resolved'; approvalId: string; decision: 'approved' | 'rejected' };
```

UI는 이 이벤트를 종류별 섹션으로 재배치하지 않는다. 수신 순서를 기준으로 하나의 timeline에 append한다.

---

## 4. 병렬 채팅 실행 구조

### 4.1 요청 단위 분리

각 사용자 요청은 독립적인 `requestRef`를 가진다.

```text
requestRef
  userMessageId
  assistantMessageId
  status: queued | running | waiting_approval | completed | failed
  timelineEvents[]
  contextRefs[]
  selectedModel
  reasoningEffort
```

입력창은 전체 `isAwaitingReply`로 잠그지 않는다. 요청별 pending map만 관리한다.

```text
pendingRequests[requestRef] = {
  status,
  startedAt,
  title,
  latestEvent
}
```

### 4.2 응답 대상 표시

assistant message에는 “응답 대상” 배지를 표시한다.

```text
응답 대상  docs 예제 프로그램 작성 요청
요청 #R-1042
```

배지는 이전 사용자 요청의 첫 줄 또는 명시적 title을 사용한다. 시간이 아니라 답변 내용을 식별할 수 있는 요약을 우선한다.

---

## 5. @ 컨텍스트 참조와 Hydration

### 5.1 문제

현재 UI에서 `@`로 파일, 디렉터리, 이전 AI 응답, 미션을 선택해도 실제 AI 실행 컨텍스트에
충분히 반영되지 않을 수 있다. 선택 label만 전달되고, 실제 파일 내용이나 미션 상태,
이전 응답 전문이 누락되면 AI는 참조 대상을 정확히 사용할 수 없다.

### 5.2 목표 흐름

```text
사용자 @ 선택
  → ChatContextRef 생성
    → Chat Gateway context hydration
      → service API 또는 approved local context reader 호출
        → hydrated context block 생성
          → Agent Runtime input에 삽입
```

### 5.3 참조 종류별 처리

| 참조 | Hydration 방식 | 포함 정보 |
|---|---|---|
| `workspace_file` | 허용 root 검증 후 파일 읽기 | 경로, 파일명, 일부 내용, truncation 여부 |
| `workspace_directory` | 디렉터리 tree 조회 | 경로, 하위 파일 요약, README/AGENTS류 컨텍스트 |
| `chat_message` | 현재 session message store 조회 | 원 요청, AI 응답 요약, 응답 전문 또는 요약 전문 |
| `orchestrator_run` | requestRef/run store 조회 | 요청, timeline 요약, 최종 응답, 실패 사유 |
| `sub_agent_run` | subagent run store 조회 | 역할, 지시, 결과, 승인 상태 |
| `mission_doc` | Workspace service 조회 | 문서 제목, body 요약, 미션 후보, 추출 상태 |
| `mission` | Workspace service 조회 | 상태, 담당자, 목표, 산출물, 연결 문서 |

### 5.4 Lazy context 원칙

Hermes의 Context Files 방식처럼 모든 컨텍스트를 system prompt에 미리 넣지 않는다.

- 사용자가 선택한 `@` 항목만 hydrate한다.
- 디렉터리는 전체 파일 내용을 넣지 않고 tree와 주요 context file만 넣는다.
- 같은 request 안에서 같은 경로는 한 번만 읽는다.
- session cache를 두어 같은 참조를 반복할 때 불필요한 조회를 줄인다.
- 민감 파일과 허용 root 밖 파일은 읽지 않는다.

---

## 6. 권한 정책과 Subagent 승인

### 6.1 Preset 권한 적용

Preset의 모델 권한은 Chat Gateway에서 실행 전 해석한다.

| 권한 | 자동 실행 | 제안만 | 차단 |
|---|---|---|---|
| Workspace 수정 | 바로 적용 | 승인 요청 생성 | 실행하지 않음 |
| Shell 실행 | 바로 실행 | 승인 요청 생성 | 실행하지 않음 |
| 파일 읽기 | 허용 root만 읽기 | 허용 root만 읽기 | 읽지 않음 |
| Web/Browser 조회 | 정책별 실행 | 승인 요청 또는 제한 | 실행하지 않음 |

### 6.2 승인 요청 흐름

```text
Orchestrator
  → workspace edit 또는 shell 필요 판단
  → approval_requested event
  → Subagent page pending request 생성
  → 사용자 승인/거절
  → approval_resolved event
  → 실행 재개 또는 중단
```

승인 요청에는 다음 정보가 필요하다.

```text
approvalId
requestRef
actionKind: workspace_edit | shell_command
summary
files[]
command?
cwd?
diff?
riskLevel
createdAt
```

Subagent 페이지는 pending approval을 작업 카드로 보여주고, 수락/거절 결과를 Chat timeline으로 되돌려 보낸다.

---

## 7. Agent Runtime과 도구 추상화

### 7.1 Provider native tool 직접 의존 금지

Claude, Codex, Ollama는 tool call, reasoning, streaming 형식이 서로 다르다. 제품 기능은 provider native tool에
직접 의존하면 안 된다.

Agent Runtime은 다음 추상화를 사용한다.

```text
WorkflowAIClient
  generate(input)
  stream(input)

ToolRuntime
  run(toolCall, policy)

ContextHydrator
  hydrate(contextRefs, attachments, workspacePath)

ApprovalGate
  evaluate(action, policy)
```

Claude의 `tool_use`, Codex의 exec event, Ollama의 thinking output은 모두 `ChatTraceEvent`로 정규화한다.

### 7.2 Claude 기본 실행 설정

우선 검증 대상 모델은 다음으로 고정한다.

```text
provider: claude
model: claude-sonnet-4-6
reasoningEffort: medium
```

Provider native tools는 기본적으로 비활성화하고, Collab Runtime이 준비한 context/tool result를 우선 사용한다.
추후 provider native tools를 허용하더라도 Preset 정책과 ApprovalGate를 거치도록 한다.

---

## 8. 개발 검증 시나리오

### 8.1 요청

Workspace Chat에서 다음 요청을 보낸다.

```text
docs 안에 간단한 문법으로 작성한 프로그램을 만들고,
그 프로그램을 설명하는 문서를 작성해줘.
```

### 8.2 기대 흐름

```text
1. requestRef 생성
2. workspace context 조회
3. docs 디렉터리 context hydration
4. 작성 계획 생성
5. 변경 대상 파일 제안
6. Preset 권한 확인
7. workspace edit가 '제안만'이면 Subagent 승인 요청
8. 승인 시 파일 작성 실행
9. Shell 실행이 필요하면 다시 권한 확인
10. 실행 결과와 git diff를 timeline에 표시
11. 최종 응답 생성
```

### 8.3 Acceptance Criteria

- 입력창은 요청 실행 중에도 잠기지 않는다.
- 각 assistant 응답은 어떤 요청에 대한 응답인지 보여준다.
- `Worked for ...` 패널은 시간순 timeline으로 trace를 보여준다.
- Bash, diff, 파일 변경, 승인 대기가 같은 timeline에 섞여 보인다.
- 권한이 `제안만`이면 실제 수정/명령 실행 전에 Subagent 승인 카드가 생긴다.
- 승인/거절 결과가 원래 requestRef timeline에 반영된다.
- `@`로 선택한 파일, 디렉터리, 이전 AI 응답, 미션이 실제 prompt context에 포함된다.
- MCP 도구를 사용하더라도 비즈니스 로직은 service/feature에 남아 있다.

---

## 9. 구현 단계

### Phase 1 — Chat request 분리

- `isAwaitingReply` 단일 잠금 제거
- `pendingRequests` map 도입
- requestRef 기반 assistant message 연결
- 응답 대상 badge 개선

### Phase 2 — Timeline trace event

- Chat Gateway stream event를 `trace_event`로 정규화
- Workspace UI에 시간순 `WorkedTimeline` 추가
- 기존 reasoning/command/diff 표시를 icon 없는 `RuntimeTraceItem` renderer로 이동
- `ExecutionStepCard`는 사용하지 않는다.
- requestRef 기준 Worked 패널은 message-local trace뿐 아니라 Orchestrator/Subagent run trace를 함께 읽는다.

### Phase 3 — Context hydration

- `ChatContextRef`별 hydrator 추가
- 파일/디렉터리/이전 응답/미션 context block 생성
- 허용 root와 session cache 적용

### Phase 4 — ApprovalGate

- Preset 모델 권한을 Chat Gateway에서 해석
- workspace edit/shell command proposal 생성
- Subagent pending approval store와 UI 연결
- 승인/거절 후 requestRef 재개

### Phase 5 — Agent Runtime 도구 추상화

- Claude/Codex/Ollama event를 `ChatTraceEvent`로 통합
- Claude/Codex/Ollama CLI가 제공하는 표시 가능한 추론 내용을 `reasoning_summary_delta`로 스트리밍한다.
- Chat Gateway는 reasoning delta를 request-level message와 run-level Orchestrator/Subagent `reasoningStream`에 동시에 반영한다.
- provider native tool 의존 제거 또는 정책 뒤로 이동
- Claude `claude-sonnet-4-6`, medium 기준 smoke test 작성

### Phase 6 — Agent profile artifact 구조

- React는 `.collab.artifact`를 직접 쓰지 않는다.
- Preset UI는 서비스 API만 호출한다.
- Team agent 설정은 저장소 동기화 대상 설정으로 관리한다.
- Personal agent 설정은 `features/agent-runtime`가 로드할 수 있는 runtime profile artifact로 서비스 레이어에서 작성한다.
- 개인 artifact는 `.collab.yaml` 문서가 아니라 agent runtime 전용 구조로 둔다.
- Chat Gateway는 Team agent entries/declarations와 개인 runtime profile을 읽어 요청별 sub-agent claim을 만든다.
- claim은 요청에서 추론한 작업 범주, 개인 담당 범주, team agent scope, workflow declaration을 기준으로 결정한다.
- hardcoded flow id 분기는 fallback으로만 남기고, 기본 경로는 저장소/설정 기반 flow selection을 따른다.

예상 구조:

```text
.collab.artifact/
  agents/
    users/
      {userId}/
        profile.json
        agents/
          {agentId}.json
        skills/
          manifest.json
        mcps/
          manifest.json
```

이 artifact는 사람이 직접 편집하는 설정 문서가 아니라, Team service가 개인 설정과 활성 작업 범주를 해석해
`features/agent-runtime` 런타임이 바로 사용할 수 있도록 쓰는 compiled profile이다.

### Phase 7 — MCP 보조 호출면 정리

- MCP는 기존 service API 호출 adapter로 유지
- MCP에 비즈니스 로직 추가 금지
- 필요한 기능은 service endpoint/use-case를 먼저 구현
- MCP tool은 개발 검증과 외부 agent 호출을 위한 보조 surface로 사용
- 장시간 프롬프트 실행을 검증할 때는 MCP client request timeout도 함께 늘린다.
  Chat Gateway timeout이 충분해도 MCP SDK 기본 request timeout이 먼저 끊길 수 있다.

### Phase 8 — docs 작성 시나리오 E2E

- Workspace Chat에서 docs 예제 작성 요청
- Subagent 승인 흐름 확인
- 파일 변경 trace 확인
- git diff timeline 확인
- 최종 응답과 실제 파일 결과 검증

---

## 10. 결정 사항

| # | 결정 | 상태 |
|---|---|---|
| DCP-1 | MCP는 제품 기능의 본체가 아니라 개발 보조/외부 agent용 inbound adapter다 | 확정 |
| DCP-2 | 비즈니스 로직은 feature/service에 작성하고 MCP는 service API만 호출한다 | 확정 |
| DCP-3 | Worked 패널은 섹션 분리 대신 시간순 timeline으로 표현한다 | 확정 |
| DCP-4 | Workspace Chat은 requestRef 기반 병렬 요청을 지원한다 | 확정 |
| DCP-5 | `@` 참조는 label이 아니라 실제 hydrated context block으로 전달한다 | 확정 |
| DCP-6 | `제안만` 권한에서는 Subagent 승인/거절 흐름을 거친다 | 확정 |
| DCP-7 | 초기 모델 검증 기준은 Claude `claude-sonnet-4-6`, reasoning `medium`이다 | 확정 |
| DCP-8 | Runtime trace UI는 `ExecutionStepCard`를 사용하지 않고 아이콘 없는 타입 라벨 기반 item을 사용한다 | 확정 |
| DCP-9 | 개인 agent 설정은 React가 직접 쓰지 않고 서비스가 `.collab.artifact/agents/users/{userId}`의 runtime profile artifact로 작성한다 | 확정 |
| DCP-10 | Orchestrator의 sub-agent 선택은 Team agent scope와 개인 담당 범주를 기준으로 claim planner가 결정한다 | 확정 |
