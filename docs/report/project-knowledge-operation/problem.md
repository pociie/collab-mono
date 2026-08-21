# 프로젝트 지식 저장소·검색·에이전트 소비 운영 문제 보고서

## 보고서 식별 정보

- 안건 ID: `project-knowledge-operation`
- 상태: `analyzed; non-runtime-contract-candidate-implemented; independent-review-pending; runtime-change-excluded`
- 관측 기준: `2026-08-20`
- 기준 commit: `3654f42ee903f703cd3b08aa76855ce5a88cd6c9`
- 범위: `artifacts/knowledge, docs/reference, routing knowledge corpus, Orca/Codex filesystem consumption, provider-neutral domain boundary`
- 해결 장부: [solution.md](solution.md)
- 기준선:
  [Project Knowledge Retrieval Baseline](../../reference/systems/project-knowledge-retrieval-baseline.md)
- 후속 계획:
  [Project Knowledge Operation Hardening Roadmap](../../plan/agent-operation/project-knowledge-operation-hardening/project-knowledge-operation-hardening-roadmap.md)
- 증거 성격: `dated repository/runtime snapshot; not live phase state`

## 요약

프로젝트는 reusable knowledge, project-purpose Projection, knowledge context,
workspace memory에 대한 강한 provider-neutral 계약을 갖고 있다. 그러나 현재
routing knowledge 검색 기본 경로는 430개 문서 중 413개를 `docs/plan/**`에서
가져오고, 정작 `artifacts/knowledge/**`와 `docs/reference/**`를 기본 source로
포함하지 않는다. 이로 인해 “계획은 명시 선택 전 역사 자료”라는 운영 규칙과
검색 결과가 충돌한다.

동시에 chat-gateway domain은 `local_manifest`, `lightrag`와 LightRAG식 query mode를
직접 소유한다. 이 문제는 runtime refactor가 필요하지만 사용자가 현재 runtime
변경을 제외했으므로, 본 안건은 현황·요구사항·수용 증거, 비런타임 계약과
deterministic gate candidate, 단계별 계획까지만 고정한다.

## 기대 상태

1. 지식 원본, reusable store, project Projection, derived corpus, task context가
   서로 다른 owner/revision/lifecycle을 가진다.
2. corpus admission은 source class, authority, freshness, applicability, conflict,
   sensitivity, deletion 규칙으로 명시된다.
3. 검색 결과는 claim 선택·제외와 sufficiency 판단을 제공하지만 authority나
   작업 승인을 만들지 않는다.
4. domain은 knowledge need, claim disposition, applicability/conflict/freshness,
   sufficiency, continue/stop rationale만 안다.
5. provider, query dialect, endpoint, corpus workspace와 storage/index 세부는
   adapter/composition/runtime-private metadata에 남는다.
6. Orca, Codex, 다른 worker가 어떤 source revision을 실제 소비했는지 검증 가능한
   evidence가 남고, worktree-local/memory 입력이 자동으로 공유 지식이 되지 않는다.

## 조사 방법과 증거 경계

- owner/reusable contracts와 index를 직접 읽고 knowledge/reference fitness를
  baseline으로 실행했다.
- routing builder, manifest, query, exporter, retriever, domain type을 source 수준에서
  확인했다.
- manifest의 recorded metadata를 집계하고 sanitized 대표 query 하나를 실행했다.
- Orca CLI 1.4.185를 통해 status/current/worktree process를 read-only 관찰했다.
- OpenAI 공식 Codex 문서에서 AGENTS instruction chain과 managed-worktree 파일
  포함 규칙을 확인했다.

이 증거는 runtime traffic, answer quality 전체 분포, LightRAG service 상태,
production activation, worktree별 실제 claim use를 증명하지 않는다. 원본 terminal
output, runtime ID, absolute worktree list, prompt, credential은 보존하지 않았다.

## 문제 목록

### P-KNOW-001 — corpus source authority가 역사 계획에 역전된다

- 발생 조건: 기본 builder가 `docs/plan` 전체를 source root로 사용하고 current
  reusable/project knowledge를 제외한다.
- 관측 증거: manifest 430개 중 `plan_document=413`; representative query 상위
  10개가 모두 `docs/plan/**`.
- 영향: 오래된 선택지·미선택 계획이 current guidance보다 먼저 반환되고,
  AGENTS의 plan-history 규칙을 우회할 수 있다.
- 원인 가설: routing proof-of-concept corpus가 커졌지만 knowledge repository
  architecture와 admission profile로 재정렬되지 않았다.
- 검증 방법: source-class inventory, authoritative inclusion/exclusion dataset,
  plan-history adversarial queries.
- disposition: `analyzed; policy and implementation phase pending`.

### P-KNOW-002 — source freshness와 corpus synchronization이 분리되어 있다

- 발생 조건: checked-in manifest generatedAt 이후 knowledge/reference가 바뀌어도
  source digest/tombstone 기반 invalidation이 없다.
- 관측 증거: manifest는 2026-07-18 생성; manifest보다 새 knowledge/reference
  Markdown 86개.
- 영향: 검색 응답이 최신 owner/reusable claim을 누락하고도 current처럼 보인다.
- 원인 가설: build timestamp와 file projection이 source revision lifecycle을
  대신한다.
- 검증 방법: catalog revision, per-source digest, incremental/full rebuild,
  supersession/deletion propagation cases.
- disposition: `analyzed; corpus contract pending`.

### P-KNOW-003 — domain에 provider와 query dialect가 노출된다

- 발생 조건: `PromptRunRoutingKnowledgeSearchProvider`와
  `PromptRunRoutingKnowledgeSearchMode`가 provider-specific literal을 소유한다.
- 관측 증거: domain source의 `local_manifest | lightrag`와
  `local | global | hybrid | naive | mix`.
- 영향: provider 교체가 domain 변경을 유발하고, domain language가 endpoint/index
  mechanics와 결합된다.
- 원인: 검색 결과의 domain evidence와 adapter diagnostics가 한 context type에
  평면화되었다.
- 검증 방법: future domain vocabulary/port contract review와 adapter mapping tests.
- disposition: `accepted problem; runtime implementation explicitly deferred`.

### P-KNOW-004 — generated artifact와 owner directory 경계가 섞인다

- 발생 조건: default manifest/retriever가 `e2e/**`에 있고 LightRAG corpus/storage가
  `docs/plan/rag/lightrag/**`에 생성된다.
- 관측 증거: builder/exporter/retriever default paths.
- 영향: production owner와 E2E owner, 계획 역사와 generated outputs, tracked
  publication과 mutable index가 혼동된다.
- 원인 가설: 실험 경로가 lifecycle·retention·promotion 결정 없이 지속되었다.
- 검증 방법: artifact ownership map, generated path policy, retention/cleanup and
  promotion tests.
- disposition: `analyzed; target storage owner unselected`.

### P-KNOW-005 — derived policy hint가 검증된 claim과 구분되지 않는다

- 발생 조건: builder가 regex tag에서 `policyHints`를 추론하고 검색 context가 이를
  downstream prompt input으로 사용한다.
- 관측 증거: `inferTags`와 `inferPolicyHints` 구현.
- 영향: 검색 relevance가 source authority, applicability, conflict, freshness와
  결합되지 않은 채 policy-like signal로 소비될 수 있다.
- 원인: retrieval feature와 normative evidence model의 구분이 없다.
- 검증 방법: origin/lineage, normativity, confidence, applicability가 있는 derived
  evidence schema와 adversarial false-positive cases.
- disposition: `analyzed; non-runtime contract phase pending`.

### P-KNOW-006 — 에이전트별 파일시스템 소비 경로가 하나의 evidence로 수렴하지 않는다

- 발생 조건: Codex instruction chain, tracked files, ignored worktree files,
  Orca workspace metadata, `.collab/memory`, routing corpus가 서로 다른 방식으로
  제공된다.
- 관측 증거: 공식 Codex AGENTS/worktree 규칙, Orca 84-worktree 관측, project
  workspace-memory/knowledge contracts.
- 영향: “파일이 존재한다”, “검색 가능하다”, “worker가 읽었다”, “claim을 적용했다”가
  동일 사실로 오인될 수 있다.
- 원인: consumer receipt와 source namespace join이 runtime별로 분산되어 있다.
- 검증 방법: synthetic cross-agent/worktree matrix와 exact source/projection/context
  revision consumption receipts.
- disposition: `analyzed; runtime evidence adoption deferred`.

### P-KNOW-007 — corpus 품질을 결정할 평가·중지 기준이 부족하다

- 발생 조건: document count, rank score, provider success가 source coverage,
  grounding, freshness, safety/privacy와 별도 평가되지 않는다.
- 관측 증거: 현재 manifest/query schema와 기존 knowledge lifecycle의 차이.
- 영향: 많은 문서를 반환하거나 HTTP가 성공해도 context sufficiency를 판단할 수
  없고, 계속/중단 이유가 설명되지 않는다.
- 원인: POC retrieval metric이 knowledge-use acceptance로 승격되지 않았다.
- 검증 방법: versioned query set, expected claim/source dispositions, sufficiency
  thresholds, stop/continue cases, privacy/deletion regressions.
- disposition: `analyzed; offline evaluation phase pending`.

### P-KNOW-008 — 두 지식 저장소의 식별자와 index가 하나의 경계로 검증되지 않는다

- 발생 조건: `artifacts/knowledge`와 `docs/reference`가 각자 fitness를 통과해도
  전역 Knowledge ID 충돌과 반대 저장소의 publication ownership을 발견하지 못한다.
- 관측 증거: reusable operation ID를 project reference가 재사용한 중복 한 건과,
  두 checker가 각 store만 스캔하는 구현.
- 영향: 한 stable identity에 두 publication owner가 생기고 검색/관계 join이 경로에
  따라 달라질 수 있다.
- 해결 접근: 전역 ID inventory, owning-index 역참조, store-role 보존, legacy 경고를
  갖는 cross-store checker를 별도 strict structural gate로 둔다.
- disposition: `candidate mitigated; exact checker passes; independent review pending`.

### P-KNOW-009 — 검색 실패·빈 결과·부분 결과가 동일한 빈 후보로 축약될 수 있다

- 발생 조건: no-match, timeout/unavailable, denied, invalid response, stale corpus,
  partial result가 domain-facing evidence에서 구분되지 않는다.
- 영향: 장애를 “관련 지식 없음”으로 오인하거나 첫 문서를 임의 fallback으로
  선택해 계속할 수 있다.
- 해결 접근: provider-private 원인은 opaque receipt에 남기고 portable observation은
  typed outcome과 limitations만 소유한다. required need가 있으면 실패 outcome은
  `sufficient`가 될 수 없다.
- disposition: `candidate mitigated by assessment contract and offline cases; runtime mapping deferred`.

### P-KNOW-010 — packet assurance와 작업 맥락 sufficiency가 하나의 accepted로 축약된다

- 발생 조건: schema, provenance, budget, safety를 통과한 Projection/Execution Context가
  현재 knowledge need를 실제로 덮는지 별도 판단하지 않는다.
- 영향: 내부적으로 잘 형성된 packet이 필요한 claim role을 누락해도 사용 준비가
  된 것으로 오인된다.
- 해결 접근: immutable Projection/Execution Context를 need에 다시 bind하고 coverage,
  selected/excluded claim, conflict, stale, unknown, missing, safety를 평가하는 sibling
  `knowledge-context-assessment/v1`을 둔다.
- disposition: `candidate mitigated for contract/offline scope; semantic review remains report-only`.

### P-KNOW-011 — 구조 fitness, 의미 readiness, publication, phase acceptance가 한 gate로 표현되지 못한다

- 발생 조건: checker pass나 relevance score를 후속 진행 승인으로 해석할 여지가 있고,
  rule별 strict/report-only/waiver/rollback/promotion 정보가 분산되어 있다.
- 영향: 자동화 가능한 구조 규칙이 약하게 남거나, 반대로 semantic truth가 잘못 hard
  gate가 될 수 있다.
- 해결 접근: gate subject/digest, policy/checker revision, decision, reasons, evidence,
  limitations, authority effect를 공통 projection으로 표현하되 각 gate owner와 강도를
  분리한다. Semantic truth/sufficiency는 report-only로 유지한다.
- disposition: `candidate mitigated by gate policy and project gate view; hard-gate promotion unselected`.

## 사실·해석·결정 구분

- 사실/관측: manifest metadata, source roots, domain literals, default paths,
  deterministic query results, installed Orca/Codex versions.
- 해석: source authority inversion, lifecycle/ownership mismatch, derived-hint risk.
- 결정: runtime을 변경하지 않고 reusable draft, project snapshots, contracts,
  deterministic checkers/fixtures, repository gate policy, report, planned roadmap을
  작성한다. Provider/storage/activation은 선택하지 않는다.

## 충돌과 Unknown

- `docs/plan/**`은 역사/fixture로 유용하지만 default current policy source로는
  부적합하다. 완전 제외가 아니라 목적별 corpus class가 필요하다.
- 어떤 runtime composition이 실제 traffic을 받는지 확인하지 않았다.
- mtime drift는 source 변화 신호지만 semantic freshness나 Git revision은 아니다.
- future storage 경로, deletion strategy, index technology, evaluation thresholds,
  publication owner는 미선택이다.
- runtime refactor는 명확한 문제이나 현재 scope에서는 blocking이 아니라 deferred
  successor 조건이다.

## 영향과 우선순위

| 문제       | 정확성 | 안전/권위 | 비용   | 복구 가능성 | 우선순위            |
| ---------- | ------ | --------- | ------ | ----------- | ------------------- |
| P-KNOW-001 | high   | high      | medium | medium      | P0                  |
| P-KNOW-002 | high   | medium    | medium | medium      | P0                  |
| P-KNOW-003 | high   | medium    | high   | medium      | P1 deferred-runtime |
| P-KNOW-004 | medium | medium    | high   | low         | P1                  |
| P-KNOW-005 | high   | high      | medium | medium      | P0                  |
| P-KNOW-006 | medium | high      | high   | low         | P1                  |
| P-KNOW-007 | high   | high      | high   | medium      | P0                  |
| P-KNOW-008 | high   | medium    | low    | high        | P0                  |
| P-KNOW-009 | high   | high      | medium | high        | P0                  |
| P-KNOW-010 | high   | high      | medium | medium      | P0                  |
| P-KNOW-011 | high   | high      | medium | high        | P0                  |

## 범위와 비범위

현재 범위는 reusable procedure draft, project snapshots, problem/solution ledger,
planned roadmap와 phase contracts, provider-neutral schemas/checkers/fixtures,
index routing, documentation/repository gate validation이다.

현재 비범위는 `apps/**`, `e2e/**`, manifest/corpus generated files,
`.collab/memory/**`, root workspace config, provider service, endpoint, embedding,
database, domain/application/adapter/composition source, production traffic,
external publication이다.

## 수용 기준

- P-KNOW-001/002/004는 source catalog, corpus admission/sync/storage contract와
  deterministic tests가 구현되고 독립 review될 때 `mitigated` 이상이 된다.
- P-KNOW-003은 provider-neutral domain/application contract와 adapter metadata
  mapping이 source/test 수준에서 구현·검증된 별도 runtime-selected phase에서만
  `resolved`가 될 수 있다.
- P-KNOW-005는 derived evidence lineage와 policy/normativity separation을 checker가
  강제할 때 `mitigated`가 된다.
- P-KNOW-006은 최소 두 consumer/runtime에 대해 exact revision-bound consumption
  evidence가 검증될 때 `mitigated`가 된다.
- P-KNOW-007은 versioned offline dataset에서 claim/source coverage, freshness,
  conflict, sufficiency, safety/privacy와 continue/stop cases가 통과할 때
  `resolved-for-offline-scope`가 된다.
- P-KNOW-008은 두 store의 전역 ID와 owning index를 함께 검사하는 fixture와 현재
  inventory가 모두 통과하고 독립 publication review가 수용할 때 `mitigated`가 된다.
- P-KNOW-009/010은 typed failure와 need coverage의 정상/거부/unknown dataset이
  exact checker revision에서 통과하고 독립 semantic review가 수용할 때
  `resolved-for-contract-scope`가 된다.
- P-KNOW-011은 rule strength, owner, evidence, false-positive, rollback, waiver,
  promotion이 machine-readable하고 어떤 결과도 phase/effect authority를 만들지
  않는다고 검증될 때 `mitigated`가 된다.
- 이번 documentation candidate만으로는 어떤 문제도 runtime-resolved로 표시하지
  않는다.
