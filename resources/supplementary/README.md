# Context Engineering — 보충(미완) 작업 인덱스

이 디렉터리는 `resources/plan/context-engineering.md` 로드맵 중 **아직 끝나지 않은 항목**을
이후에 이어서 작업하기 위한 상세 문서 모음이다. 각 문서는 목표 · 현재 상태(근거 파일/라인) ·
진행 방법(구체 단계) · 참조 파일 · 완료 기준을 담는다.

작성 기준일: 2026-06-25. 코드가 계속 바뀌므로 각 문서의 "현재 상태"는 착수 전 재확인할 것.

## 완료된 항목 (참고)

| Phase | 상태 | 설계 문서 |
|---|---|---|
| 3. Session Store (SQLite/FTS) | ✅ | `resources/plan/context-engineering-session-store.md` |
| 7. Budget / Compaction | ✅ (truncation) | `resources/plan/context-engineering-budget.md` |
| 8. Context Inspection | ✅ | `resources/plan/context-engineering-context-inspection.md` |
| 8+. Sufficiency Reviewer (LLM) | ✅ | `resources/plan/context-engineering-sufficiency.md` |
| @ 멘션 확장 (@document/@mission, @session FTS) | ✅ | `resources/plan/context-engineering-mention.md` |
| 2. Hydrator (dir context-file, @document body) | ✅ 부분 | `resources/plan/context-engineering-hydrator.md` |
| 5. Agent Artifact 작성 | ✅ (작성은 됨) | — `apps/services/team-api/store/agent-runtime-profile-artifact.adapter.ts` |

## 미완 항목 (이 디렉터리 문서)

| # | 항목 | Phase | 규모 |
|---|---|---|---|
| [01](01-context-ref-diff-url.md) | `@diff` · `@url` context ref | 1 | 소~중 |
| [02](02-hydrator-cache-blocks.md) | Hydrator 잔여 — mtime 캐시 · 문서 blocks 전문 | 2 | 소 |
| [03](03-agent-artifact-consumption.md) | Gateway가 compiled team 프로필을 agent claim에 소비 | 5 | 중 |
| [04](04-handoff-and-subagent-isolation.md) | HandoffSpec 도메인 확장 · subagent context 격리 강제 | 6 | 중 |
| [05](05-quality-loop-connection.md) | inspection/sufficiency → quality loop(worker) 연결 | 8 | 중~대 |
| [06](06-confidence-integration.md) | Agent System Confidence를 gateway에 통합 | 별도 | 대 |

## .claude 참조 (작업 시 먼저 읽을 것)

- 메모리 인덱스: `~/.claude/projects/-Users-judangs-project-personal-Collab/memory/MEMORY.md`
  - `context-engineering-roadmap-progress.md` — 전체 진척/우선순위
  - `collab-session-store-architecture.md` — 서버/로컬 토폴로지, 세션 저장소 소유권
  - `work-style-consult-on-ambiguity.md` — **작업 규칙**(모호하면 멈추고 상의, 설계 문서 먼저, UI 노출 내용 보존)
- 상위 계획: `resources/plan/context-engineering.md`
- 별도 계획: `resources/plan/agent-system-confidence.md` (06 문서가 이걸 gateway에 통합)

## 공통 작업 규칙 (모든 문서에 적용)

1. **모호하면 멈추고 상의** — 설계 문서를 먼저 갱신/작성한 뒤 코드 착수.
2. **UI 노출 내용 보존 우선** — 프론트 표시 디자인/내용/스타일은 그대로. 필요한 부분에 한해서만 수정.
   새 정보는 기존 trace/loadedContext 렌더 경로에 additive로 얹는다(새 trace type + `TRACE_TYPE_META` 라벨 1줄 패턴).
3. **판단 로직은 features/agent-runtime, gateway는 호출만** (MCP 아님). LLM 호출은 outbound port 어댑터 뒤에.
4. **검증** — features/agent-runtime 빌드 / chat typecheck / React 0 에러 + standalone 스모크.
5. 증분마다 설계 문서 + 메모리(`context-engineering-roadmap-progress.md`) 갱신.
