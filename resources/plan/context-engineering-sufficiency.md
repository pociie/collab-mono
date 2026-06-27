# Context Engineering — Context Sufficiency Reviewer 설계 (Phase 8 확장)

상위 문서 §8의 **evaluate-context-sufficiency** — context가 작업에 충분했는지 LLM이 평가하는 reviewer.
결정론적 `inspect-context`(Phase 8)를 보완한다. 판단 use-case는 features/agent-runtime, LLM 호출은 outbound port.

## 1. 결정

- **LLM reviewer를 구현**(사용자 결정). 단:
  - **비용 게이팅**: 결정론적 inspection이 `sufficient`면 LLM을 호출하지 않는다(verdict=sufficient, reviewed=false).
    `warning`/`insufficient`일 때만 LLM reviewer 호출.
  - **비블로킹**: gateway에서 **백그라운드 fire-and-forget**로 실행. 메인 응답 스트림을 지연시키지 않는다.
    완료되면 `context_sufficiency` trace를 emit(관측면).
- 판단·게이팅·매핑은 features/agent-runtime use-case가, 실제 모델 호출은 `ContextReviewer` outbound port 어댑터가 담당(§8 원칙).

## 2. features/agent-runtime

```text
application/ports/outbound/context-reviewer.ts
  ContextReviewer { review(input): Promise<{status, missingContextCandidates, rationale}> }
  ContextReviewInput, ContextSufficiencyVerdict
application/ports/inbound/evaluate-context-sufficiency.ts
  EvaluateContextSufficiency { conduct(input): Promise<ContextSufficiencyVerdict> }
application/use-cases/evaluate-context-sufficiency-use-case.ts
  createEvaluateContextSufficiencyUseCase(reviewer)
    - inspection.status === 'sufficient' → {sufficient, [], '…생략', reviewed:false}  (LLM 미호출)
    - else → reviewer.review(...) → {..., reviewed:true}
```

ContextSufficiencyVerdict: `{ status:'sufficient'|'insufficient'; missingContextCandidates:string[]; rationale:string; reviewed:boolean }`.

## 3. apps/services/chat-gateway

- `ai/context-reviewer-client.ts`: `createChatContextReviewer(aiClient, model?, provider?)` →
  `WorkflowAIClient.generateStructured`로 verdict 스키마 JSON 산출. 실패 시 throw(use-case가 fire-and-forget catch).
- gateway:
  - 핸들러에서 aiClient resolve 후 reviewer + use-case 생성, `createManifestSnapshot` input으로 전달.
  - `createManifestSnapshot`(동기 유지): inspection 후, status !== sufficient면
    `void evaluateSufficiency.conduct(...).then(v => v.reviewed && emit context_sufficiency trace).catch()`.
  - trace status: insufficient→failed, sufficient→success. detail=verdict.

## 4. UI (필요 최소)

- `context_sufficiency` trace type(계약+gateway) + 패널 `TRACE_TYPE_META` '컨텍스트 충분성' 라벨.
  기존 RuntimeTraceItem 렌더 재사용. status !== sufficient + LLM 리뷰 시에만 emit.

## 5. quality loop 연결(이번 범위)

- verdict는 trace로 emit + 세션 저장소에 trace로 append(durable). missingContextCandidates가 기록된다.
- 본격 ImprovementProposal 생성은 **별도 worker 런타임**에 quality loop가 있어 cross-runtime 배선이 필요 → 후속.
  이번엔 "실패/부족 시 누락 context 후보를 trace+저장소에 남긴다"(§8 완료 기준 일부)까지.

## 6. 체크리스트

- [x] features/agent-runtime: `context-reviewer.ts`(outbound), `evaluate-context-sufficiency.ts`(inbound) + use-case + exports
- [x] gateway: `ai/context-reviewer-client.ts`(generateStructured + verdict 스키마)
- [x] gateway: 핸들러 reviewer/use-case 생성 + 3개 createManifestSnapshot 배경 호출 + `context_sufficiency` trace
- [x] `context_sufficiency` trace type(계약+gateway) + 패널 '컨텍스트 충분성' 라벨
- [x] features/agent-runtime 빌드 / chat 빌드 / React 0 에러
- [x] 게이팅 스모크: sufficient→LLM 0회, warning/insufficient→reviewer 호출(reviewed=true, candidates 반환)
