# 프로젝트 지식 저장소·검색·에이전트 소비 해결 및 작업 장부

## 보고서 식별 정보

- 안건 ID: `project-knowledge-operation`
- 기준 문제: [problem.md](problem.md)
- 현재 상태: `candidate-v1-revise; candidate-v2-revise; candidate-v3-frozen-review-pending; runtime-unchanged`
- 기준 commit: `3654f42ee903f703cd3b08aa76855ce5a88cd6c9`
- candidate 식별: `candidate-v3 content-addressed subject frozen; independent re-review pending`
- 선택된 실행 phase: `none`
- planned roadmap:
  [Project Knowledge Operation Hardening](../../plan/agent-operation/project-knowledge-operation-hardening/project-knowledge-operation-hardening-roadmap.md)
- runtime integration: `not selected and prohibited in this candidate`

## 현재 결론

현재 저장소 변경은 runtime implementation이 아니다. 대신 지식 저장소 운영을
실제로 반복 검증할 수 있도록 provider-neutral reusable procedure, project-specific
dated baseline, source/corpus/assessment/consumption contracts, offline regression
dataset, cross-store fitness와 gate policy, stable problem ledger, 그리고 각
executable phase의 독립 계획을 제공한다.

Phase 35 gate/checker, Phase 37 migration, Phase 40 consumption/readiness 형태의
산출물이 같은 working tree에 존재하는 것은 계획된 phase를 미리 준비한 것뿐이다.
선행 phase entry, 순차 실행, transition, acceptance 또는 phase 완료 증거가 아니며,
7개 phase는 모두 `planned`, 선택된 phase는 `none`, runtime 범위는 제외 상태다.

```text
owner sources / reusable knowledge / project projections
                         │ catalog + admission policy
                         ▼
                 derived retrieval corpus
                         │ typed provider-neutral observation
                         ▼
             Projection / Execution Context
                         │
                         ▼
                  context assessment
       need / claim disposition / applicability / conflict
       freshness / sufficiency / continue-request-stop

       adapter-private: provider / mode / endpoint / workspace
```

## 선택한 설계

1. Canonical source와 검색용 corpus를 분리한다.
2. Corpus membership을 directory scan이 아니라 source-class admission profile로
   결정한다.
3. Provider/mode/endpoint/workspace는 adapter diagnostics로 한정한다.
4. Domain-facing 결과는 knowledge need, selected/excluded claims,
   applicability/conflict/freshness, sufficiency, continue/stop rationale로 제한한다.
5. Codex instruction chain, tracked/ignored worktree files, Orca metadata,
   workspace memory, routing corpus를 서로 다른 input channel로 기록한다.
6. Runtime source 변경 전 deterministic offline evaluation과 independent review를
   선행한다.
7. 구조 적합성, packet assurance, semantic sufficiency, agent consumption,
   publication, phase acceptance, execution admission을 서로 다른 gate로 둔다.

채택하지 않은 대안:

- 기존 manifest를 단순 재생성: source authority와 admission 문제가 남는다.
- `docs/plan/**` 전체 삭제: 역사/fixture 가치와 plan lifecycle을 훼손한다.
- LightRAG를 바로 canonical store로 승격: provider가 authority/freshness를 소유하게
  된다.
- 현재 turn에서 domain refactor: 사용자의 runtime exclusion과 별도 phase/validation
  요구를 위반한다.

## 변경 단위

| 변경 단위                                                            | 역할                                           | Authority effect        |
| -------------------------------------------------------------------- | ---------------------------------------------- | ----------------------- |
| `knowledge:operation:knowledge-catalog-corpus-lifecycle`             | cross-project reusable draft procedure         | none                    |
| `knowledge:operation:legacy-reference-projection-migration-review`   | evidence-preserving migration/review procedure | none                    |
| `knowledge:snapshot:project-knowledge-retrieval-baseline-2026-08-20` | Collab-mono dated Projection profile           | none                    |
| `docs/report/project-knowledge-operation/**`                         | canonical problem and solution ledger          | none                    |
| `docs/plan/agent-operation/project-knowledge-operation-hardening/**` | planned ordering and per-phase contracts       | none; no phase selected |
| `knowledge-store-projection-contract`                                | catalog/corpus/sync records and checker        | none                    |
| `knowledge-context-assessment-contract`                              | need coverage and continue/stop evidence       | none                    |
| `knowledge-offline-gate-evaluation-contract`                         | deterministic adversarial dataset              | none                    |
| `agent-knowledge-consumption-contract`                               | channel/state consumption receipts             | none                    |
| repository boundary checker and gate policy                          | structural gate plus promotion boundary        | none                    |
| knowledge/reference/report indexes                                   | discovery routing                              | none                    |
| legacy migration inventory and review packet                         | debt batching and independent-review handoff   | none                    |

## 문제별 추적

| 문제 ID    | 현재 상태                                        | 현재 변경                                                       | 필요한 후속 증거                                   |
| ---------- | ------------------------------------------------ | --------------------------------------------------------------- | -------------------------------------------------- |
| P-KNOW-001 | `candidate mitigated; review pending`            | source-class admission contract and historical-plan regressions | independent exact-candidate review                 |
| P-KNOW-002 | `candidate mitigated; review pending`            | two-axis freshness/sync/tombstone records and tests             | independent exact-candidate review                 |
| P-KNOW-003 | `accepted; deferred-runtime`                     | provider-neutral target vocabulary와 runtime fence              | domain/port refactor plus adapter mapping tests    |
| P-KNOW-004 | `contract mitigated; owner-unselected`           | generated/canonical boundary and source classes                 | future runtime artifact owner selection            |
| P-KNOW-005 | `candidate mitigated; review pending`            | lineage and derived-authority rejection cases                   | independent semantic review                        |
| P-KNOW-006 | `contract mitigated; live evidence deferred`     | channel/state receipt schema and tests                          | two live consumer receipts in future runtime phase |
| P-KNOW-007 | `resolved-for-offline-candidate; review pending` | 11-case versioned dataset and deterministic evaluator           | independent dataset acceptance                     |
| P-KNOW-008 | `candidate mitigated; review pending`            | global ID/index checker and duplicate repair                    | independent publication review                     |
| P-KNOW-009 | `candidate mitigated; runtime mapping deferred`  | typed outcome assessment and failure cases                      | future adapter mapping tests                       |
| P-KNOW-010 | `candidate mitigated; review pending`            | separate need-bound context assessment                          | independent semantic review                        |
| P-KNOW-011 | `candidate mitigated; promotion unselected`      | explicit rule-strength/waiver/rollback policy                   | false-positive evidence before promotion           |

## 호환성과 마이그레이션

기존 manifest, retriever, LightRAG files와 domain types는 변경하지 않았다. 기존
reference 중 reusable identity와 충돌하던 한 ID는 project Projection namespace로
바꾸고 index를 함께 갱신했다. 따라서 runtime compatibility 변화는 없고 stable-ID
consumer는 새 ID 관계를 따라야 한다. 새 reusable page와 project snapshots는
`draft/revise`, roadmap은 `planned`이다. Future
phase가 source schema나 runtime contract를 변경할 때는 기존 manifest/context를
legacy adapter input으로 명시하고 compatibility window와 rollback을 별도로
결정해야 한다.

Legacy reference baseline은 22개 문서의 64개 필드 경고였다. 이를 일괄 변환하지
않고 owner/source 준비도에 따라 A/B/C batch로 분류했다. 근거가 회수된 Batch A
8개 문서의 15개 필드만 candidate로 보완했고, 14개 문서의 49개 경고는 source
review 또는 owner/source recovery가 필요하므로 그대로 유지했다. 상세 분류는
[migration inventory](legacy-reference-migration-inventory.md)에 고정했다.

## 검증 장부

| 검증                          | 결과                                                                                                       |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------- |
| artifact knowledge fitness    | `pass; 52 indexed pages`                                                                                   |
| reference knowledge fitness   | `pass; 31 indexed pages; legacy warnings reduced 64 to 49 without suppression`                             |
| cross-store boundary fitness  | `pass with legacy warnings; 83 pages, 83 unique IDs, 0 blocking violations`                                |
| new contract tests            | `pass; store/corpus 15, assessment 15, offline gate 9, consumption receipt 14`                             |
| contract JSON Schema examples | `pass; 6 examples against Draft 2020-12 schemas`                                                           |
| offline regression corpus     | `pass; 11 required/adversarial cases`                                                                      |
| gate policy fitness           | `pass; 8 explicit rules; semantic rules report-only; hard-gate promotion false`                            |
| loop architecture check       | `pass; 0 issues, 0 warnings`                                                                               |
| phase plan document checker   | `pass; planned roadmap, 7 phases, 0 selected, 0 findings`                                                  |
| strict local links            | `pass; loop architecture, artifact knowledge, reference, topic report, roadmap all 0 issues/warnings`      |
| changed-set formatting        | `pass; Prettier check for every changed Markdown, JSON, and MJS file`                                      |
| repository-wide formatting    | `baseline warning; many pre-existing files outside this candidate are unformatted; no bulk rewrite made`   |
| `git diff --check`            | `pass`                                                                                                     |
| wider repository fitness      | `pass; governance, module documentation, plugin runtime checks; Turbo reported 0 configured fitness tasks` |

검증 결과는 같은 candidate diff에서 실행한 뒤 이 표와 작업 이력을 갱신한다.
작성자는 independent acceptance를 부여하지 않는다.

이전 준비 시점에는 checkout에 `node_modules`가 없어 `ajv/dist/2020`과 `yaml`을
해석하지 못했으나 lockfile 기반 의존성 복원 후 wider fitness는 통과했다. 현재
repository-wide format check는 기존 runtime, plan, generated/local artifact의
광범위한 formatting debt를 보고하므로 변경 집합만 별도로 검사했다. 이번 범위는
그 파일들을 일괄 수정하거나 `.collab/memory`를 정리하지 않는다.

## 정상·거부·Unknown 경로

- 정상: current owner/reusable source가 admitted catalog revision으로부터 선택되고,
  conflicts/unknowns와 sufficiency가 provider-neutral context에 보존된다.
- 거부: historical plan이 current policy로 승격되거나, source revision을 추적할 수
  없거나, provider metadata가 domain evidence로 누출되거나, privacy/deletion rule을
  만족하지 못한다.
- unknown: runtime traffic path, future storage provider/location, production
  threshold, live agent consumption receipt, domain migration compatibility,
  independent candidate acceptance.

## Candidate V1 거부 finding 교정 disposition

아래 표는 candidate-v2 동결 전에 작성된 v1 finding의 author disposition 역사다.
Candidate-v2 독립 검토가 다시 연 finding에는 현재 수용 효력이 없으며, 다음 절의
successor correction disposition이 현재 상태를 소유한다.

| Finding        | Disposition | Successor correction evidence                                                                                                                                                                                           |
| -------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PKO-KNOW-001` | resolved    | `external-tool-context-operation.md`의 unsupported inherited acceptance를 `revise`와 unbound exact-candidate review로 교정했고 migration inventory도 같은 상태를 기록한다.                                              |
| `PKO-KNOW-002` | resolved    | `block_material`은 `deferred` 또는 `blocked`인 모든 unresolved material conflict에 overall `blocked`/`stop`을 요구하며 adversarial regression이 이를 고정한다.                                                          |
| `PKO-KNOW-003` | resolved    | accepted consumption은 subject/decision digest, decider, eligibility source, authority policy/digest의 `acceptanceBinding`을 요구한다. `acceptance:` prefix만 있는 receipt는 거부된다.                                  |
| `PKO-KNOW-004` | resolved    | store checker가 catalog/Projection/sync 세 schema를 모두 실행하고 세 record 전체의 nested key/value portability 및 cross-record invariants를 검사한다.                                                                  |
| `PKO-KNOW-005` | resolved    | candidate-local source는 immutable v1 manifest entry SHA-256에, unchanged source는 full base commit에 bind했다. 재현 불가능한 mtime 86-count는 폐기하고 omitted sourceRoots와 exact 18-path candidate set으로 대체했다. |
| `PKO-KNOW-006` | resolved    | knowledge procedure, baseline, agent-consumption page, roadmap 및 일곱 phase의 미결 owner/reviewer를 capability role과 `unassigned` 상태로 분리했다.                                                                    |
| `PRIV-NRC-001` | resolved    | corpus item에 closed `accessClass`를 추가하고 source sensitivity보다 덜 제한적인 access를 거부한다.                                                                                                                     |
| `PRIV-NRC-002` | resolved    | sync tombstone과 item deletion disposition을 양방향 대조하며 tombstoned source의 `retain`을 거부한다.                                                                                                                   |
| `PRIV-NRC-003` | resolved    | 세 portable checker가 sensitive/runtime-private value와 POSIX/Windows local path를 재귀 검사하고 adversarial fixtures가 credential, prompt/handle 및 `/home` path를 고정한다.                                           |
| `PRIV-NRC-004` | resolved    | runtime-memory receipt는 exact `workspace-memory:<source>` namespace, namespace-scoped sourceRef, Projection binding, workspace-memory Projection provenance를 요구한다.                                                |
| `ARCH-PKO-001` | resolved    | ref/ID/locator value scan이 provider/query/endpoint/workspace URI와 adapter-private semantics를 거부하며 LightRAG/private-workspace/hybrid fixtures가 false accept를 방지한다.                                          |
| `ARCH-PKO-002` | resolved    | roadmap과 solution은 동시 존재하는 Phase 35/37/40-shaped outputs를 planned prework로 분류하고 ordered execution/transition/acceptance evidence가 아님을 명시한다.                                                       |

## Candidate V2 revise finding의 successor correction disposition

| Finding        | Current disposition                | Successor correction evidence                                                                                                                   |
| -------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `PKO-KNOW-004` | corrected locally; review required | 모든 portable string을 재귀 검사하고 nested `reasonCodes`와 `limitations`의 query/workspace/storage/model 의미를 거부한다.                      |
| `PKO-KNOW-007` | corrected current-state text       | review packet은 candidate-v2의 세 `revise` 결정을 기록하고 successor를 unfrozen/unaccepted 상태로 분리한다.                                     |
| `PRIV-NRC-002` | corrected locally; review required | tombstone source마다 연관된 단일 dictionary item이 아니라 모든 Projection item의 deletion disposition을 검사한다.                               |
| `PRIV-NRC-003` | corrected locally; review required | unknown field를 semantic check 전에 거부하고 embedded Windows drive/UNC/local path와 synthetic secret shape를 재귀 검사한다.                    |
| `PRIV-NRC-004` | corrected locally; review required | runtime-memory namespace, top-level source ref/digest, Projection binding, workspace-memory binding이 정확히 같은 subject를 가리킨다.           |
| `ARCH-PKO-001` | corrected locally; review required | ref/ID field에 한정하지 않고 모든 string에서 provider, dense-query, endpoint, tenant-workspace, storage/index, embedding-model 의미를 거부한다. |
| `ARCH-PKO-003` | corrected current-state text       | solution과 review packet은 candidate-v2를 reviewed `revise` history로 보존하고 successor re-review를 다음 단계로 기록한다.                      |

## Successor 검증 결과

- focused unit tests: consumption `14/14`, context assessment `15/15`, store
  Projection `15/15`, offline gate `9/9`와 dataset `11` cases;
- JSON Schema: six positive examples plus negative access, nested sync, exact
  acceptance, and workspace-memory cases passed;
- repository knowledge: boundary/gate policy tests passed, `83` pages and `83`
  identities with zero blocking violations, artifact `52` and reference `31`
  indexes passed, and the existing `49` legacy warnings remained visible;
- plan/architecture: seven phases, zero selected, loop architecture and strict
  links for all scoped roots passed with zero findings;
- change hygiene: scoped Prettier check and `git diff --check` passed;
- `npm run fitness` passed governance, strict module documentation, and plugin
  runtime checks; Turbo reported zero configured package fitness tasks.

Candidate-v1 and candidate-v2 manifests, metadata, and independent-review record
hashes remain unchanged. The corrected successor is frozen as candidate-v3,
independent review is not yet rerun, and no phase, publication,
runtime, provider, corpus, workspace-memory, Git-ref, merge, or acceptance effect
was issued.

## Rollback과 중지 조건

Documentation candidate가 owner boundary를 잘못 기술하거나 fitness/link/phase
checker를 통과하지 못하면 새 페이지와 index routing만 correction/supersession한다.
기존 accepted knowledge나 runtime files를 고치지 않는다. Runtime path mutation,
provider selection, `.collab/memory` publication, external effect 요청이 나타나면 이
candidate를 중지하고 별도 selected phase/authority 결정을 요구한다.

## 작업 이력

### 2026-08-20 — 비런타임 조사와 candidate 작성

- six-mode를 `loop`와 local single-coordinator pipeline으로 해석했다.
- knowledge/reference/plan/report/workspace-memory 경계를 읽었다.
- manifest 430개와 source-class 분포, 두 knowledge root가 sourceRoots에서 제외된
  사실, candidate-v1의 해당 root 변경 Markdown 18개, 대표 query 10/10 plan
  result를 관찰했다. 기존 mtime 86-file count는 재현 불가능한 보조 신호로
  폐기했다.
- domain provider/mode literals와 generated path ownership을 확인했다.
- Orca 1.4.185 ready/84 worktree와 Codex 0.147.0을 read-only 관찰했다.
- OpenAI 공식 AGENTS/worktree guidance와 local repository behavior를 대조했다.
- reusable draft, project snapshot, problem/solution ledger, planned roadmap/phase
  contracts를 작성했다.
- source/corpus/assessment/offline-evaluation/consumption contract, global
  repository boundary checker, gate policy, project gate/consumption views를
  구현했다.
- roadmap의 7개 planned phase output과 대응하는 candidate를 직접 작성했지만,
  canonical mutable phase state나 transition을 만들지 않았고 phase acceptance를
  주장하지 않는다.

### 2026-08-20 — legacy Projection migration과 검토 준비

- 64개 경고를 22개 문서/필드 단위 inventory로 분해하고 owner/source 준비도에
  따라 세 batch로 분류했다.
- W3C provenance, NIST lifecycle/independent evaluation, OWASP RAG security,
  OpenAI Codex instruction/worktree guidance를 project-local 기준과 대조했다.
- reusable migration/review procedure와 planned Phase 37을 추가하고 Phase 35 →
  37 → 40 순서를 명시했다.
- Batch A 8개 문서의 15개 필드를 evidence-preserving candidate로 보완했다.
  나머지 49개 경고는 숨기거나 일괄 변환하지 않았다.
- 지식/privacy/architecture/publication lens의 author pre-review를 수행했으며,
  결과는 [review packet](non-runtime-candidate-review-packet.md)에
  `pass-with-limitations`로 기록했다. 독립 review와 phase transition은 미발행이다.

### 2026-08-20 — candidate-v2 revise 후 successor correction

- candidate-v2의 immutable knowledge/privacy/architecture 검토가 모두 `revise`로
  수렴했고 open/reopened finding 일곱 개를 successor correction 범위로 고정했다.
- 네 portable checker에서 unknown field 우선 거부와 모든 nested string의
  provider-private, secret-shape, POSIX/Windows/UNC path 검사를 구현했다.
- tombstone을 source별 모든 item에 적용하고 runtime-memory source,
  Projection, workspace-memory binding의 namespace/subject/digest 일치를 강제했다.
- adversarial regression과 schema/example 검사를 통과시켰지만 새 manifest,
  independent acceptance, phase transition 또는 runtime/provider/corpus effect는
  만들지 않았다.

## 잔여 위험과 다음 선택

Candidate-v2는 independent `revise` evidence로 종결되었고 immutable manifest와
review result는 그대로 남아 있다. successor correction은 candidate-v3 manifest로
고정되었으므로 다음 선택은 runtime refactor가 아니라 candidate-v3를 knowledge,
privacy, architecture 관점에서 independent re-review하는 것이다. 그 수용 전에는
semantic report-only rule을 hard gate로 승격하거나 provider/storage, domain/port,
production corpus를 변경하면 안 된다. 작성자 검증은 독립 검토를 대신하지 않는다.
