# Context Engineering — Context Budget / Compaction 설계 (Phase 7)

상위 문서 `resources/plan/context-engineering.md`의 **Phase 7 (Context Budget / Compaction)**.
Phase 8 inspection은 예산 초과를 *감지*만 한다. Phase 7은 초과 시 **실제로 줄여서**(compaction)
모델 입력이 불안정해지지 않게 하고, "일부만 포함됨"을 명시한다(§11).

## 1. 방식 결정

- **결정론적 truncation** (LLM summary 아님). 비용 0·재현 가능, 이전 증분과 일관.
  master doc §11이 "truncation 또는 summary"를 허용 → v1은 truncation. LLM summary artifact는 후속.
- 종류별 예산은 `DEFAULT_CONTEXT_BUDGET`(§5.4) 재사용. kind 합이 예산 초과 시 그 kind의 ref content를
  **원본 크기 비례**로 축약(각 ref 최소 보장분 유지), 끝에 마커 삽입.

## 2. 통합 지점 (단일 소스)

hydrate 직후 **한 번** compact한다. 이후 manifest/inspection/prompt가 모두 축약된 refs를 쓴다.

```text
hydrateContextRefs  →  compactContextRefs(refs)  →  { refs(축약본), compactedKinds }
   → createOrchestratorRun(축약 refs)
   → compactedKinds 있으면 context_compaction trace emit ("일부만 포함됨")
   → createManifestSnapshot/inspection (축약 refs 기준)
   → contextRefsPrompt (축약된 content + 마커가 그대로 모델 입력에)
```

- 마커는 content 문자열 끝에 직접 삽입(`…(컨텍스트 예산 초과로 일부만 포함됨)`) → contextRefsPrompt 변경 최소.
- 표시 보존: manifest loadedContext excerpt는 content 앞부분 160자 slice이므로 시각적으로 거의 불변.

## 3. 분담

- `features/agent-runtime/application/context-budget.ts`: `planBudgetCompaction(items, budget)` — 순수 예산 수학(테스트 대상).
  입력 `{ id, kind, chars }[]`, 출력 `{ keepCharsById, compactedKinds }`. 비례 배분 + 최소 보장.
- `chat.gateway.ts`: `compactContextRefs(refs)` — plan을 받아 ref별 1차 content 필드를 keepChars로 truncate + 마커.
  kind→1차 필드: file.content / dir.tree / chat.content / orch.finalAnswer|userInstruction / sub.outputContent|instruction / mission.body|excerpt.

## 4. UI (필요 최소)

- `context_compaction` trace type 추가(계약 + gateway). `TRACE_TYPE_META`에 '컨텍스트 축약' 라벨.
- 기존 RuntimeTraceItem 렌더 재사용, 레이아웃/스타일 변경 없음. compaction 있을 때만 emit.

## 5. 작업 체크리스트

- [x] `planBudgetCompaction` (features/agent-runtime) + export — 비례 배분 + 최소 보장(MIN_KEEP_CHARS 400)
- [x] standalone 스모크: 80k 파일 3개 → 40k 예산 비례 축약(15k/15k/10k), under-budget 유지
- [x] gateway `compactContextRefs`/`applyCompaction` + `refPrimaryContentLength` 공유 + handler 배선(hydrate 직후, trace emit)
- [x] `context_compaction` trace type(계약+gateway) + 패널 '컨텍스트 축약' 라벨(기존 RuntimeTraceItem 재사용)
- [x] features/agent-runtime 빌드 / chat 빌드 / React 0 에러

## 6. 완료 기준 (§11)

- 큰 파일/디렉터리/이전 응답/문서 body가 들어와도 종류별 예산 안에서 모델 입력이 구성된다.
- 축약이 발생하면 `context_compaction` trace로 "일부만 포함됨"이 표시된다.
- 모델 입력 content에 축약 마커가 명시된다.

## 7. 후속

- LLM summary artifact(외부화) — 단순 truncation 대신 요약본 생성.
- 종류별 예산 사용자/Preset 설정화.
