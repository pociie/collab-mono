# 06. Agent System Confidence를 Gateway에 통합 (별도 계획)

상위 계획: `resources/plan/agent-system-confidence.md` (전체 모델 정의).
이 문서는 그 계획의 **gateway/UI 통합 남은 부분**을 정리한다.

## 현재 상태 (근거 — 일부 착수됨)

features/agent-runtime에 confidence 도메인/포트/use-case가 **이미 추가**되어 있다(병렬 작업):

- 도메인: `features/agent-runtime/domain/confidence/{confidence-dimension,consensus-report,execution-confidence}.ts`
- inbound port: `features/agent-runtime/application/ports/inbound/evaluate-execution-confidence.ts`
- use-case: `features/agent-runtime/application/use-cases/evaluate-execution-confidence-use-case.ts`
- export: `features/agent-runtime/index.ts`·`application/index.ts`에 `createEvaluateExecutionConfidenceUseCase`,
  `ExecutionConfidenceReport`, `CONFIDENCE_DIMENSION_WEIGHTS`, `DEFAULT_CONFIDENCE_THRESHOLDS`, `DEFAULT_SPAWN_BUDGETS` 등.
- UI 계약: `chat-session-contract.ts`의 `RunTraceEventDto.type`에 **`confidence`** 추가됨(트레이스 표면 준비됨).

**미완(통합)**: chat gateway가 `EvaluateExecutionConfidence`를 호출하지 않음(검색상 apps/services/chat-gateway에 confidence 참조 없음).
preset UI 정책 설정, spawn budget 결정, consensus validation 미연결.

## 진행 방법 (agent-system-confidence.md §11 Phase 매핑)

### Phase 1 — gateway에서 confidence report 생성
1. 핸들러에서 inspection(이미 있음) + route/workArea/toolPolicy/manifest를 모아
   `createEvaluateExecutionConfidenceUseCase(...)`로 `ExecutionConfidenceReport` 생성.
   - 입력 매핑: agent-system-confidence.md §7.1 `EvaluateExecutionConfidenceInput`
     (requestRef, userInstruction, route, workAreaIds, agentCandidates, runtimeManifest, **contextInspectionReport**,
     toolPolicy, presetHarnessSettings, sessionRecallSummary, verificationSignals).
   - `contextSufficiency` 축은 **이미 만든 inspection/sufficiency 결과를 재사용**(중복 LLM 호출 금지).
2. 결과를 `confidence` trace로 emit(이미 계약에 type 있음) + 패널 `TRACE_TYPE_META`에 '신뢰도' 라벨 추가.
   - `createManifestSnapshot` 또는 핸들러에서 inspection 직후 동기 산출(결정론적이라 비블로킹 불필요).

### Phase 2 — Preset 정책 연결
- 작업 유형별 threshold / flow별 spawn budget / low-confidence action / personal override.
- preset: `apps/web/react/src/pages/preset/`, team 설정: `apps/services/team-api`.

### Phase 3 — Multi-agent 심의 트리거
- confidence < threshold면 Review/Plan/Design 등 보완 agent를 spawn budget 안에서 추가.
- gateway의 `selectRuntimeAgentClaim`/`createSubAgentRun`와 연계.

### Phase 4 — Consensus Validation
- 도메인 `consensus-report.ts` 사용. 여러 subagent 출력 비교 → `ConsensusReport` → proceed/approval/stop.

### Phase 5 — Harness Metric
- `HarnessMetricConfig`에 confidence metric 추가, WorkflowObservation에 confidence report 저장
  ([05-quality-loop-connection.md](05-quality-loop-connection.md)와 함께).

## 참조 파일

- 계획: `resources/plan/agent-system-confidence.md`
- confidence 도메인/use-case: `features/agent-runtime/domain/confidence/`, `.../use-cases/evaluate-execution-confidence-use-case.ts`
- inspection/sufficiency(재사용): `apps/services/chat-gateway/chat.gateway.ts`, `features/agent-runtime/.../inspect-context-use-case.ts`
- gateway claim/spawn: `apps/services/chat-gateway/chat.gateway.ts` (`selectRuntimeAgentClaim`, `createSubAgentRun`)
- 계약 trace: `apps/web/react/src/lib/chat-client/chat-session-contract.ts` (`confidence`)
- 패널: `apps/web/react/src/pages/workspace/components/workflow/WorkflowAgentPanel.tsx` (`TRACE_TYPE_META`)
- preset UI: `apps/web/react/src/pages/preset/`

## 완료 기준 (agent-system-confidence.md §12)

- agent 실행 전에 confidence report가 생성되고, 낮은 confidence가 orchestration 전환 신호로 쓰인다.
- preset에서 threshold/spawn budget/low-confidence action 조정 가능.
- multi-agent 실행이 spawn budget을 넘지 않고, 위험 작업은 confidence가 높아도 approval gate를 우회하지 않는다.

## 주의

- **contextSufficiency 축은 기존 inspection/sufficiency 재사용** — confidence reviewer가 LLM을 또 호출하지 않게.
- 이 트랙은 사용자가 병렬 진행 중 — 착수 전 현재 features/agent-runtime confidence 구현 상태를 다시 확인하고, 충돌 방지를 위해 상의.
- UI는 기존 trace 렌더 경로 재사용(`confidence` 트레이스 + 라벨 1줄). 노출 내용 보존.
