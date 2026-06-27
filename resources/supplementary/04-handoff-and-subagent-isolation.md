# 04. HandoffSpec 도메인 확장 · Subagent Context 격리 강제 (Phase 6)

## 목표

1. **HandoffSpec 도메인 확장** — 인계 계약에 `fromAgentId`/`toAgentId`/policy를 도메인 수준으로 포함.
2. **Subagent context 격리 강제** — orchestrator가 subagent에게 *위임 작업에 필요한 최소 context만* 전달하도록
   런타임에서 강제(현재는 inspection이 과다 context를 감지만 함).

## 현재 상태 (근거)

- HandoffSpec 도메인은 4필드만:
  `features/agent-runtime/domain/workflow-declaration/handoff-spec.ts`
  ```ts
  type HandoffSpec = { trigger; content; reviewGate; conflictRule };  // from/to/policy 없음
  ```
  from/to/policy는 `WorkflowDeclaration`(fromAgentId/toAgentId) + `ExecutionPolicy`(maxSessionWait/maxCoordination)에
  분산. gateway manifest의 handoff는 `LocalWorkflowDeclarationDto`에서 조립(`chat.gateway.ts` createManifestSnapshot).
- 격리: inspection에 `subagent_carries_conversation` 규칙(previousReplies > 3) 존재 —
  `features/agent-runtime/application/use-cases/inspect-context-use-case.ts`. **감지만 하고 차단/축소는 안 함.**
  gateway는 subagent에 orchestrator와 동일한 contextRefs를 그대로 전달(`createSubAgentRun(... contextRefs)`).

## 진행 방법

### A. HandoffSpec 도메인 확장 (호환 주의)

1. `HandoffSpec`에 옵셔널 필드 추가(기존 4필드 유지, breaking 회피):
   ```ts
   type HandoffSpec = { trigger; content; reviewGate; conflictRule;
     fromAgentId?: string; toAgentId?: string;
     policy?: { maxSessionWait?: SessionWait; maxCoordination?: CoordinationLimit } };
   ```
2. `flowDeclared`/`artifactsFor`가 새 필드를 채우고 DSL(workflowScript)·markdown에 반영.
3. **영향 범위 확인**: `HandoffSpec`은 `features/agent-runtime/index.ts`로 export되고 chat gateway의 manifest handoff와 의미 중복.
   gateway는 이미 from/to/policy를 갖고 있으므로, 도메인 확장은 주로 **artifact/DSL 일관성**을 위한 것.
   → **상의**: 도메인 확장이 실제 소비처(gateway/worker)를 바꾸는지, 문서/DSL 정합만인지 먼저 정리.

### B. Subagent context 격리 강제

1. 정책 정의: subagent에 전달 금지 기본값(상위 문서 §6.2) — 전체 대화/전체 tree/모든 memory/모든 skill 전문.
2. gateway `createSubAgentRun` 전에 **context 필터** 적용:
   - orchestrator의 contextRefs 중 subagent 작업에 필요한 것만 추림(예: target 디렉터리/명시 파일/handoff payload).
   - previousReplies류(chat_message/orchestrator_run/sub_agent_run/session_recall)는 **명시 참조 또는 handoff로만** 전달.
3. 필터 로직은 features/agent-runtime에 `filterSubagentContext(refs, handoff)` use-case로 두고 gateway가 호출(§8 원칙).
   - inspection의 `subagent_carries_conversation` 임계치(현재 3)와 정합.
4. 필터로 제거된 context는 trace로 표시(예: `context_resolved` detail에 "subagent 범위로 N개 제외").

## 참조 파일

- HandoffSpec: `features/agent-runtime/domain/workflow-declaration/handoff-spec.ts`
- WorkflowDeclaration/ExecutionPolicy: `features/agent-runtime/domain/workflow-declaration/{workflow-declaration,execution-policy}.ts`
- inspection 격리 규칙: `features/agent-runtime/application/use-cases/inspect-context-use-case.ts` (`subagent_carries_conversation`)
- gateway subagent 생성: `apps/services/chat-gateway/chat.gateway.ts` (`createSubAgentRun`, `createManifestSnapshot` handoff 조립)
- 설계: `resources/plan/context-engineering.md` §6, §9.4

## 완료 기준

- WorkflowAgentPanel에서 handoff trigger/context/policy를 볼 수 있다(이미 manifest로 표시 중 — 도메인 일관성 보강).
- subagent prompt가 전체 대화/전체 워크스페이스를 무조건 포함하지 않는다(필터 적용 + trace로 가시화).

## 주의

- **상의 우선**: HandoffSpec 도메인 확장이 실제 동작을 바꾸는지(소비처) 확인 — 안 그러면 문서/DSL 정합 작업으로 한정.
- 격리 필터가 정상 기능을 깨지 않게(필요 context까지 제거 금지) — 보수적 필터 + trace 가시화로 검증.
