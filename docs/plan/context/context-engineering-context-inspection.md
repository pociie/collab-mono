# Context Engineering — Context Inspection 설계

상위 문서 `resources/plan/context-engineering.md`의 **Phase 8 (Context Inspection / Evaluation Loop)** 을
현재 코드 상태에 맞춰 구체화한 구현 설계다. 세션 저장소
(`resources/plan/context-engineering-session-store.md`)가 `SessionRecallPort`를 제공하면서 이 단계의 전제가 갖춰졌다.

핵심: **context 품질 판단은 MCP가 아니라 `features/agent-runtime`의 application capability가 수행한다**(상위 문서 §8).
Chat Gateway는 manifest를 만든 뒤 이 use-case를 호출해 결과를 trace로 남긴다.

---

## 1. 책임 경계

```text
Chat Gateway (서버)
  → context hydrate → RuntimeManifestSnapshot 생성
  → features/agent-runtime InspectContext use-case 호출 (in-process port; 향후 transport)
  → ContextInspectionReport 수신
  → RunTraceEvent(context_inspection) emit
  → WorkflowAgentPanel이 기존 trace 렌더로 관측

features/agent-runtime
  → InspectContext use-case: 결정론적 규칙으로 budget/누락/위험/경계오염 판단
  → LLM 호출 없음 (재현 가능, 비용 0)
```

- 판단 로직은 `features/agent-runtime` 안에만 둔다. MCP/Gateway는 호출만 한다.
- LLM이 아니라 **결정론적 규칙**으로 1차 판단한다(재현성·비용). LLM 기반 sufficiency reviewer는 후속.

---

## 2. 입력 / 출력 (상위 문서 §8.1)

### InspectContextInput

현재 manifest에서 확보 가능한 값으로 매핑한다.

```typescript
interface InspectContextInput {
  requestRefId: string;
  runId?: string;
  agentRole: 'orchestrator' | 'sub_agent';
  model?: string;
  toolPolicy: WorkflowAIToolPolicy; // 기존 타입 재사용
  loadedContext: readonly LoadedContextItem[];
  handoff?: { fromAgentId?: string; toAgentId?: string; trigger?: string; context?: string };
  budgetReport?: BudgetReport; // gateway가 full content로 계산해 주입(없으면 excerpt 근사)
  expectedOutputContract?: string;
  intent?: 'workspace_edit' | 'status_query' | 'model_response'; // route 힌트
}

interface LoadedContextItem {
  kind: string; // workspace_file | workspace_directory | agent_instruction | session_recall | ...
  label: string;
  path?: string;
  excerpt?: string;
}
```

### ContextInspectionReport

```typescript
type ContextInspectionStatus = 'sufficient' | 'warning' | 'insufficient';

interface ContextInspectionReport {
  status: ContextInspectionStatus;
  budget: { usedByKind: Record<string, number>; exceededKinds: string[] };
  missingContext: ContextFinding[];
  riskyContext: ContextFinding[];
  misplacedContext: ContextFinding[];
  recommendations: string[];
  traceSummary: string; // 사람이 읽는 한 줄 요약 (trace summary로 사용)
}

interface ContextFinding {
  code: string; // 예: 'edit_without_target_dir'
  message: string;
  refLabel?: string;
}
```

---

## 3. Context Budget (Phase 7 최소 형태 흡수)

상위 문서 §5.4의 초기 예산을 char 단위로 둔다. budget은 **full content가 있는 gateway hydration 시점**에
계산하는 것이 정확하다(manifest의 excerpt는 ~160자로 잘려 있어 근사값). 따라서:

- `features/agent-runtime`는 budget **상수 + 계산 헬퍼**(`computeBudgetReport`)를 제공한다.
- Gateway가 hydrated full content 크기로 `computeBudgetReport`를 호출해 `budgetReport`를 만들고
  manifest와 inspection 입력에 넣는다.
- budgetReport가 없으면 inspection은 loadedContext excerpt 길이로 근사 계산한다(불완전함을 status에 반영하지 않음).

```typescript
type ContextBudgetKind =
  | 'agentInstructions'
  | 'explicitFileRefs'
  | 'directoryTree'
  | 'toolResults'
  | 'gitDiff'
  | 'previousReplies'
  | 'memoryRecall';

const DEFAULT_CONTEXT_BUDGET: Record<ContextBudgetKind, number> = {
  agentInstructions: 8_000,
  explicitFileRefs: 40_000,
  directoryTree: 12_000,
  toolResults: 24_000,
  gitDiff: 16_000,
  previousReplies: 16_000,
  memoryRecall: 8_000,
};
```

loadedContext.kind → budget kind 매핑:

| loadedContext kind                                                    | budget kind         |
| --------------------------------------------------------------------- | ------------------- |
| `agent_instruction`                                                   | agentInstructions   |
| `workspace_file`, `mission_doc`                                       | explicitFileRefs    |
| `workspace_directory`                                                 | directoryTree       |
| `chat_message`, `orchestrator_run`, `sub_agent_run`, `session_recall` | previousReplies     |
| `workspace_root`                                                      | (무시: 시스템 메타) |

---

## 4. 판단 규칙 (결정론적, v1)

- **missingContext**
  - `intent === 'workspace_edit'` 이고 `toolPolicy.workspaceEdit !== 'disabled'` 인데
    `workspace_directory`(target) 항목이 없음 → `edit_without_target_dir`.
  - `handoff` 가 있는데 어떤 instruction/output 항목도 없음 → `handoff_without_payload`.
- **riskyContext**
  - `toolPolicy.providerNativeTools` 가 비활성이 아님 → `provider_native_tools_enabled` (상위 §9.2).
  - loadedContext label/path가 secrets 패턴(`.env`/`token`/`secret`/`.ssh`)에 매칭 → `sensitive_ref`.
- **misplacedContext**
  - `agentRole === 'sub_agent'` 인데 previousReplies류 항목이 임계치(기본 3) 초과 → `subagent_carries_conversation` (상위 §6.2/§9.4).
- **budget.exceededKinds**: budgetReport(or 근사)에서 used > limit 인 kind.
- **status**
  - `missingContext` 비어있지 않거나 critical kind(explicitFileRefs/toolResults) 초과 → `insufficient`.
  - 그 외 risky/misplaced/soft-exceed 존재 → `warning`.
  - 아무 것도 없음 → `sufficient`.
- **recommendations / traceSummary**: 위 findings에서 파생.

규칙은 버전드(v1)로 두고, 추후 LLM sufficiency reviewer(`evaluate-context-sufficiency`)를 별도 use-case로 추가한다.

---

## 5. 파일 배치

```text
features/agent-runtime/application/
  context-budget.ts                         # ContextBudgetKind, DEFAULT_CONTEXT_BUDGET, computeBudgetReport
  ports/inbound/
    inspect-context.ts                      # InspectContext, 입력/출력 타입
  use-cases/
    inspect-context-use-case.ts             # createInspectContextUseCase (결정론적 규칙)
```

- `evaluate-context-sufficiency`(LLM 기반)는 이번 증분에서 제외, 후속.
- 검증은 standalone 스모크(세션 저장소와 동일 방식). features/agent-runtime에 vitest 스크립트가 없어 새 인프라는 도입하지 않는다.

---

## 6. Gateway / UI 배선

### Gateway

`createManifestSnapshot` 직후, inspection을 호출하고 trace를 emit한다.

```text
createManifestSnapshot(...)
  → computeBudgetReport(hydrated full sizes)   # budget 정확도
  → inspectContext.conduct({ ...manifest, budgetReport, intent })
  → emitRunTrace({ type: 'context_inspection', status, summary: report.traceSummary, detail: report })
```

- emit이라 기존 Map·stream 경로 불변. report는 trace detail에 실린다.

### UI (필요 최소 수정 — 사용자 승인된 범위)

- 계약 타입 `RunTraceEventDto.type` 유니온에 `'context_inspection'` 추가
  ([chat-session-contract.ts](../../../apps/web/react/src/lib/chat-client/chat-session-contract.ts)).
- WorkflowAgentPanel의 `TRACE_TYPE_META`에 라벨 1줄 추가(없어도 fallback 렌더되지만 한국어 라벨 제공).
- **레이아웃/스타일 변경 없음**: 기존 RuntimeTraceItem 렌더 경로를 그대로 사용한다.

---

## 7. 작업 체크리스트

- [x] `features/agent-runtime/application/context-budget.ts`
- [x] `features/agent-runtime/application/ports/inbound/inspect-context.ts`
- [x] `features/agent-runtime/application/use-cases/inspect-context-use-case.ts`
- [x] exports (`application/index.ts`, `index.ts`)
- [x] standalone 스모크 (insufficient/warning/sufficient 케이스) 통과
- [x] gateway: `computeBudgetReport`(hydrated full content) + `inspectContext` 호출 + `context_inspection` trace emit
      (`createManifestSnapshot` 안에서 subAgentRun 단위로, intent=route 매핑)
- [x] 계약 타입에 `context_inspection` trace type 추가 (gateway + chat-session-contract.ts)
- [x] `TRACE_TYPE_META`에 '컨텍스트 점검' 라벨 추가 — 기존 RuntimeTraceItem 렌더 경로 재사용, 레이아웃/스타일 변경 없음
- [x] agent 빌드 / chat typecheck / React 0 에러 검증

### 구현 메모

- inspection은 `createManifestSnapshot` 내부에서 호출 — 3개 경로(status_query/workspace_edit/model_response)가
  모두 이 함수를 거치므로 한 곳에서 일관 처리. agentRole은 항상 `sub_agent`(orchestrator는 manifest 없음).
- budgetReport는 hydrated full content(파일 content/디렉터리 tree/recall content) 크기로 계산해 manifest excerpt 근사보다 정확.
- trace status 매핑: insufficient→failed, warning→running, sufficient→success.

## 8. 완료 기준 (상위 문서 §8, §11)

- context inspection 판단이 MCP가 아니라 `features/agent-runtime` use-case에서 수행된다.
- 실행 시 budget 초과/누락/경계오염이 `context_inspection` trace로 남는다.
- 실패 원인이 "context 부족/권한/경계오염" 등으로 1차 분류된다.
- WorkflowAgentPanel이 추가 코드 없이(또는 라벨 1줄) 기존 trace 렌더로 결과를 관측한다.

## 9. 미해결 / 후속

- LLM 기반 `evaluate-context-sufficiency` use-case (품질 reviewer).
- inspection 결과를 Agent quality loop(개선 제안)와 연결 (상위 §8.1 마지막).
- budgetReport를 manifest_snapshot의 `budget_report_json`에 영속화(세션 저장소 스키마에 컬럼 이미 존재).
