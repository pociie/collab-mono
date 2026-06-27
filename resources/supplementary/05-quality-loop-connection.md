# 05. Inspection / Sufficiency → Quality Loop 연결 (Phase 8 마무리)

## 목표

context inspection / sufficiency reviewer 결과를 `features/agent-runtime`의 **품질 개선 루프**
(WorkflowObservation → QualitySignal → ImprovementProposal)로 흘려보내, 반복되는 "context 부족"이
preset/handoff/context rule 개선 후보로 이어지게 한다(상위 문서 §8.1 마지막, §11).

## 현재 상태 (근거)

- inspection/sufficiency는 **chat gateway 경로**에서 동작, trace + 세션 저장소에만 기록.
  - `apps/services/chat-gateway/chat.gateway.ts` (`createManifestSnapshot` 내 inspection + 배경 sufficiency).
  - 트레이스: `context_inspection`, `context_sufficiency`.
- 품질 루프는 **별도 worker 런타임**에 존재(현재 framework 실행만 관찰):
  - `features/agent-runtime/worker.ts` — `recordObservation`/`computeHeatmap`/`proposeImprovement` (메시지 핸들러).
  - use-case: `features/agent-runtime/application/use-cases/record-workflow-observation-use-case.ts` (assessQuality 호출).
  - 도메인: `features/agent-runtime/domain/quality/*` (`WorkflowObservation`, `QualitySignal`, `proposeImprovements`).
- **두 경로가 연결돼 있지 않음** (cross-runtime).

## 진행 방법

### 결정 필요 (상의)
- gateway(서버) ↔ quality worker(별도 런타임)를 어떻게 연결할지: 메시지/큐, 또는 features/agent-runtime에
  context observation 전용 경량 use-case를 두고 gateway가 직접 호출(worker 우회).
- `WorkflowObservation`은 `declarationId` 기준 — gateway 동적 run에는 declarationId가 없을 수 있음.
  → context 품질용 별도 신호 단위(예: `ContextObservation`)가 필요한지 검토.

### 권장 단계 (점진)
1. **신호 정의**: inspection.status + sufficiency.verdict + 실행 outcome(성공/실패)을 묶은
   `ContextObservation { requestRef, route, workAreaIds, inspectionStatus, missingContextCandidates[], outcome }`.
   - features/agent-runtime에 도메인/포트 추가(`domain/quality/` 확장 또는 신규 `context-observation`).
2. **기록 포트**: `ContextObservationSink` outbound port. v1 어댑터는 세션 저장소 trace append(이미 됨)로 두고,
   집계는 후속.
3. **집계 → 제안**: 같은 route/workArea에서 insufficiency가 반복되면 `proposeImprovements`로
   "required context 추가"/"@ 추천 rule" 후보 생성(상위 문서 §10 표 참조).
4. gateway는 실행 종료 시 `ContextObservation`을 sink로 보냄(fire-and-forget).

## 참조 파일

- gateway inspection/sufficiency: `apps/services/chat-gateway/chat.gateway.ts`
- 품질 루프 worker: `features/agent-runtime/worker.ts`
- 관찰 기록 use-case: `features/agent-runtime/application/use-cases/record-workflow-observation-use-case.ts`
- 품질 도메인: `features/agent-runtime/domain/quality/{workflow-observation,quality-signal,workflow-quality-profile}.ts`
- inspection/sufficiency use-case: `features/agent-runtime/application/use-cases/{inspect-context,evaluate-context-sufficiency}-use-case.ts`
- 설계: `resources/plan/context-engineering.md` §8, §10 / `resources/plan/agent-system-confidence.md` §10
- 메모리: `collab-session-store-architecture.md`(런타임 토폴로지)

## 완료 기준

- 실패 원인이 "context 부족/권한/도구/모델 출력"으로 1차 분류돼 기록된다.
- 같은 종류의 context 부족이 반복되면 preset/handoff/context rule 개선 후보가 나타난다(§11).

## 주의

- cross-runtime 배선은 토폴로지(서버/로컬/worker)에 직접 의존 — **착수 전 상의**.
- v1은 "신호를 durable히 남긴다"까지로 좁히고, 자동 proposal/apply는 후속 분리 권장.
