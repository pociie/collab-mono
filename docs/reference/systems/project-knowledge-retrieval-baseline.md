# 프로젝트 지식 검색 운영 기준선

## Knowledge Identity

- Knowledge ID: `knowledge:snapshot:project-knowledge-retrieval-baseline-2026-08-20`
- Knowledge type: `snapshot`
- Status: `draft`
- Scope: `collab-mono의 tracked knowledge, routing knowledge corpus, Orca/Codex 작업 소비 경로에 대한 2026-08-20 비런타임 기준선`
- Owners: `unassigned; required capability roles are project knowledge context owner and independent architecture reviewer`
- Tags: `knowledge, reference, RAG, corpus, manifest, LightRAG, Codex, Orca, filesystem, hexagonal`
- Last reviewed: `2026-08-20`
- Review cadence: `event-driven on corpus build, retrieval source, agent workflow, or runtime boundary change`
- Content revision: `project-knowledge-retrieval-baseline/2026-08-20-draft`
- Projection profile ref: `projection-profile:collab-mono:knowledge-retrieval-baseline/v1`

## Summary

Collab-mono에는 재사용 지식과 프로젝트 Projection을 운영하는 계약이 이미
있지만, 현재 routing knowledge 검색 기본 코퍼스는 이를 소비하지 않는다. 기준
manifest의 430개 문서 중 413개가 역사적 `docs/plan/**`이고,
`artifacts/knowledge/**`와 `docs/reference/**`는 기본 source root에 없다. 따라서
문서 거버넌스의 권위·freshness·applicability 모델과 실제 검색 후보 집합이
분리되어 있다.

이 문서는 런타임을 변경하지 않는다. 현재 관측을 재현 가능하게 고정하고,
향후 도메인이 provider 이름 대신 지식 요구, claim disposition, applicability,
conflict, freshness, sufficiency와 continue/stop rationale만 소유하도록 필요한
비런타임 입력을 정리한다.

## Scope And Applicability

포함 범위는 tracked Markdown knowledge/reference, routing knowledge build/query
스크립트, checked-in manifest, chat-gateway의 현재 도메인 타입, Orca의 현재
read-only workspace 표면, Codex의 공식 instruction/worktree 소비 규칙이다.

제외 범위는 `apps/**` 수정, provider 교체, endpoint/corpus workspace 구성,
LightRAG 재색인, production activation, `.collab/memory` 발행, 자동화된 권한 또는
phase 전이다.

## Composition Purpose

- Objective: `현재 지식 저장소와 실제 검색·에이전트 소비 경로의 차이를 후속 설계와 검증이 재현할 수 있게 고정`
- Intended consumers and use: `knowledge curator, domain/application architect, corpus operator, agent workflow owner, independent reviewer가 후속 phase 범위와 수용 기준을 결정`
- Target refs and revisions: `repository HEAD 3654f42ee903f703cd3b08aa76855ce5a88cd6c9; routing manifest generated 2026-07-18T11:48:23.289Z; observations dated 2026-08-20`
- Risk class and failure concerns: `high; historical plan authority inversion, stale context, provider leakage, untraceable derived hints, cross-worktree omission`
- Context budget: `핵심 owner/reusable source 12개 이하, 관측 claim 10개 이하, conflict/unknown을 생략하지 않음`
- Work kind and phase: `research and planning; report-only pre-implementation baseline`
- Required consumer capabilities: `source authority review, hexagonal boundary review, corpus evaluation, agent filesystem/worktree operation, privacy review`

## Projection Binding

- Record kind: `knowledge-projection/v1 profile; no machine Projection instantiated by this page`
- Projection identity and revision policy: `knowledge-projection:collab-mono:knowledge-retrieval-baseline:<target-commit>; refresh on any bound source or observation change`
- Authority policy and governing scope: `knowledge governance, project/reference ownership, module operating model, plan lifecycle, and workspace-memory governance remain non-overridable`
- Source snapshots: `repository HEAD, checked-in manifest generatedAt/documentCount/sourceRoots, installed Orca/Codex version observations, official Codex guidance observed 2026-08-20`
- Phase view: `facts -> conflicts -> design implications -> planned verification`
- Integrity evidence: `exact machine digest deferred until a future selected phase instantiates the Projection`

## Knowledge Claims

| Claim ID                            | Origin  | Epistemic kind | Project roles    | Source authority       | Normativity | Lifecycle/freshness               | Overrideability | Statement                                                                                                                                                                                                                                                              | Confidence | Source/input refs                                           |
| ----------------------------------- | ------- | -------------- | ---------------- | ---------------------- | ----------- | --------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------- |
| `claim:baseline:store-contract`     | source  | fact           | constraint, rule | owner-document         | normative   | current/observed-2026-08-20       | prohibited      | `artifacts/knowledge`는 reusable store이고 `docs/reference`는 project-purpose Projection이며, plan/runtime/owner document 권위를 대체하지 않는다.                                                                                                                      | high       | `source:project-context`, `source:reference-readme`         |
| `claim:baseline:manifest-shape`     | source  | observation    | evidence, risk   | repository-observation | informative | manifest-generated-2026-07-18     | owner-only      | checked-in routing manifest는 430개 문서이며 `plan_document=413`, `domain_source=4`, `routing_scenario=13`이다.                                                                                                                                                        | high       | `source:routing-manifest`, `source:routing-build`           |
| `claim:baseline:source-inversion`   | derived | inference      | risk, rationale  | not-applicable-derived | advisory    | current-against-observed-manifest | owner-only      | 기본 source root가 `docs/plan`을 포함하고 artifact/reference를 제외하므로 “plan은 명시 선택 전 history”라는 운영 규칙과 검색 후보 우선순위가 충돌한다.                                                                                                                 | high       | `claim:baseline:manifest-shape`, `source:agents`            |
| `claim:baseline:freshness-gap`      | source  | observation    | evidence, risk   | repository-observation | informative | candidate-v2-bound-2026-08-20     | owner-only      | checked-in manifest sourceRoots는 `artifacts/knowledge`와 `docs/reference`를 모두 제외하며, candidate-v2 manifest에는 이 두 root의 변경 Markdown 18개가 포함된다. 따라서 manifest 생성 시각은 해당 source의 content revision이나 semantic freshness를 증명하지 않는다. | high       | `source:freshness-observation`                              |
| `claim:baseline:query-plan-bias`    | source  | observation    | evidence, risk   | repository-observation | informative | observed-2026-08-20               | owner-only      | 지식 저장소·applicability·conflict·freshness 질의의 상위 10개 결과가 모두 `docs/plan/**`에서 반환되었다.                                                                                                                                                               | high       | `source:query-observation`                                  |
| `claim:baseline:provider-leakage`   | source  | fact           | constraint, risk | owner-document         | normative   | current-at-target-commit          | prohibited      | chat-gateway domain 타입이 `local_manifest`, `lightrag`와 LightRAG query mode를 소유하여 module operating model의 domain/adapters 분리를 위반한다.                                                                                                                     | high       | `source:domain-type`, `source:module-model`                 |
| `claim:baseline:derived-hints`      | source  | observation    | risk, evidence   | repository-observation | informative | current-at-target-commit          | owner-only      | corpus builder는 정규식으로 tag와 `policyHints`를 파생하며, 해당 hint는 source claim 검증·applicability 판정과 별도 계층으로 구분되지 않는다.                                                                                                                          | high       | `source:routing-build`                                      |
| `claim:baseline:generated-location` | source  | observation    | risk, rationale  | repository-observation | informative | current-at-target-commit          | owner-only      | 기본 manifest와 retriever는 `e2e/**`에 있고 LightRAG corpus·storage 출력은 `docs/plan/rag/lightrag/**`에 있어 production owner, generated artifact, historical plan 경계가 섞인다.                                                                                     | high       | `source:routing-build`, `source:retriever`, `source:export` |
| `claim:baseline:codex-consumption`  | source  | fact           | interface, risk  | primary-external       | informative | official-observed-2026-08-20      | owner-only      | Codex는 run 시작 시 root-to-cwd AGENTS chain을 만들고 기본 32 KiB 한도까지 합성하며, worktree에는 tracked 파일이 있지만 ignored 파일은 명시된 include 없이는 복사되지 않는다.                                                                                          | high       | `source:codex-agents`, `source:codex-worktrees`             |
| `claim:baseline:orca-observation`   | source  | observation    | evidence, risk   | runtime-observation    | informative | observed-2026-08-20; volatile     | owner-only      | Orca 1.4.185 runtime은 ready였고 84개 worktree를 보고했으며 현재 checkout은 main/HEAD `3654f42e`였다. 이는 가용성 관측이지 Git base, 작업 권한, phase 상태, knowledge acceptance가 아니다.                                                                             | high       | `source:orca-status`                                        |

Derived-claim lineage:

| Derived claim                     | Inputs                                           | Rule/method                                          | Assumptions and limitations                                                           | Verification state                |
| --------------------------------- | ------------------------------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------- |
| `claim:baseline:source-inversion` | `claim:baseline:manifest-shape`, `source:agents` | `rule:historical-plan-is-not-default-current-source` | 현재 AGENTS가 이 checkout에 적용됨; 실제 runtime ranking의 모든 query를 대표하지 않음 | `author analysis; review pending` |

## Sources And Provenance

| Source ID                      | Authority              | Locator                                                                                                                                                                                                                                                   | Revision or observation                                                                 | Supports                                                                                             | Limitations                                                                                                                            |
| ------------------------------ | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `source:project-context`       | owner-document         | [Project Knowledge Context Operation](project-knowledge-context-operation.md)                                                                                                                                                                             | `project-knowledge-context-operation/v2`                                                | `claim:baseline:store-contract`                                                                      | Production retriever was intentionally unselected.                                                                                     |
| `source:reference-readme`      | owner-document         | [Project Reference Wiki](../README.md)                                                                                                                                                                                                                    | candidate-v2 SHA-256 `a6bf1325b3f463b9b208e94cc9d86a06f50e8ed9adaba380a94e94c3d6598266` | `claim:baseline:store-contract`                                                                      | Project publication policy only.                                                                                                       |
| `source:agents`                | owner-document         | [Repository AGENTS](../../../AGENTS.md)                                                                                                                                                                                                                   | 7,135 bytes at target commit; observed 2026-08-20                                       | `claim:baseline:source-inversion`                                                                    | Applies through Codex instruction admission; not a runtime index.                                                                      |
| `source:routing-build`         | repository-observation | [Routing knowledge builder](../../../e2e/scripts/routing/routing-knowledge-build.mjs)                                                                                                                                                                     | target commit; observed 2026-08-20                                                      | `claim:baseline:manifest-shape`, `claim:baseline:derived-hints`, `claim:baseline:generated-location` | Code inspection does not establish production activation.                                                                              |
| `source:routing-manifest`      | repository-observation | [Routing knowledge manifest](../../../e2e/resources/routing-knowledge-manifest.json)                                                                                                                                                                      | generated `2026-07-18T11:48:23.289Z`                                                    | `claim:baseline:manifest-shape`                                                                      | Checked-in snapshot may be stale.                                                                                                      |
| `source:freshness-observation` | repository-observation | inspect `sourceRoots` in `e2e/resources/routing-knowledge-manifest.json`; then `awk '{print $2}' docs/report/project-knowledge-operation/review-evidence/non-runtime-candidate-v2.sha256 \| rg '^(artifacts/knowledge\|docs/reference)/.*\\.md$' \| sort` | exact omitted roots plus 18 candidate-v2 Markdown paths; observed 2026-08-20            | `claim:baseline:freshness-gap`                                                                       | Content-addressed omission evidence is reproducible; semantic freshness remains unknown and the discarded mtime count is not evidence. |
| `source:query-observation`     | repository-observation | `node e2e/scripts/routing/routing-knowledge-query.mjs --query '<sanitized knowledge lifecycle query>' --limit 10 --mode mix`                                                                                                                              | 10/10 plan results; observed 2026-08-20                                                 | `claim:baseline:query-plan-bias`                                                                     | One representative query and provider mode only.                                                                                       |
| `source:domain-type`           | owner-document         | [Prompt-run routing knowledge search domain type](../../../apps/components/generic-sub-domain/chat-gateway/domain/prompt-run/context/prompt-run-routing-knowledge-search.ts)                                                                              | target commit; observed 2026-08-20                                                      | `claim:baseline:provider-leakage`                                                                    | Records current shape; no runtime refactor is authorized.                                                                              |
| `source:module-model`          | owner-document         | [Module Operating Model](../../architecture/module-operating-model.md)                                                                                                                                                                                    | current at target commit                                                                | `claim:baseline:provider-leakage`                                                                    | Architecture policy, not acceptance of a candidate.                                                                                    |
| `source:retriever`             | repository-observation | [Local manifest retriever](../../../apps/components/generic-sub-domain/chat-gateway/adapters/outbound/routing-knowledge/local-manifest-routing-knowledge-retriever.service.ts)                                                                            | target commit; observed 2026-08-20                                                      | `claim:baseline:generated-location`                                                                  | Adapter default only.                                                                                                                  |
| `source:export`                | repository-observation | [Routing corpus exporter](../../../e2e/scripts/routing/routing-knowledge-export-corpus.mjs)                                                                                                                                                               | target commit; observed 2026-08-20                                                      | `claim:baseline:generated-location`                                                                  | Does not prove current corpus use.                                                                                                     |
| `source:codex-agents`          | primary-external       | [OpenAI Codex AGENTS.md guidance](https://learn.chatgpt.com/docs/agent-configuration/agents-md)                                                                                                                                                           | observed 2026-08-20                                                                     | `claim:baseline:codex-consumption`                                                                   | Product behavior may change; refresh from official docs.                                                                               |
| `source:codex-worktrees`       | primary-external       | [OpenAI Codex worktree guidance](https://learn.chatgpt.com/docs/environments/git-worktrees)                                                                                                                                                               | observed 2026-08-20                                                                     | `claim:baseline:codex-consumption`                                                                   | Codex-managed worktree behavior only.                                                                                                  |
| `source:orca-status`           | runtime-observation    | `orca status --json; orca worktree current --json; orca worktree ps --json`                                                                                                                                                                               | Orca 1.4.185; observed 2026-08-20                                                       | `claim:baseline:orca-observation`                                                                    | Volatile and sanitized; runtime IDs and local paths are not retained.                                                                  |

## Reusable Knowledge Inputs

| Knowledge ID                                             | Revision                                      | Selected claims                                                                                                                                   | Applicability and limits                                                               |
| -------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `knowledge:operation:knowledge-catalog-corpus-lifecycle` | `knowledge-catalog-corpus-lifecycle/v1-draft` | `claim:corpus:four-products`, `claim:corpus:explicit-admission`, `claim:corpus:mechanism-metadata`, `claim:corpus:agent-filesystem-boundary`      | Draft input; suitable for planning, not accepted control.                              |
| `knowledge:operation:task-context-knowledge-reuse`       | `task-context-knowledge-reuse/v1`             | `claim:reuse:separate-publication-composition`, `claim:reuse:applicability`, `claim:reuse:ranking-not-truth`, `claim:reuse:feedback-not-mutation` | Directly applicable; current routing implementation does not prove conformance.        |
| `knowledge:ai:rag-knowledge-system-lifecycle`            | `rag-knowledge-system-lifecycle/v1`           | `claim:rag:not-vector-only`, `claim:rag:evaluate-components`, `claim:rag:untrusted-corpus`, `claim:rag:no-universal-stack`                        | Lifecycle input only; no provider or production stack is selected.                     |
| `knowledge:operation:agentic-workspace-runtime-memory`   | current branch revision                       | workspace/source namespace, private/shared projection, no-authority and cross-worktree boundaries                                                 | Applies to memory operation; `.collab/memory` is excluded from default tracked corpus. |

No provider profile was selected as reusable knowledge because the present
decision is provider-neutral and runtime implementation is explicitly excluded.

## Selection And Transformation

Selection began with repository owner documents and stable knowledge IDs, then
inspected the current builder, manifest, retriever, exporter, and domain type.
The manifest was summarized by its recorded fields; no corpus content was
copied into this page. One sanitized query was executed to expose source-class
bias. Orca results were reduced to version/readiness/count/checkout identity;
runtime IDs, terminal handles, and absolute worktree lists were discarded.

This summary is lossy. Its purpose is to preserve decisions and reproducible
commands, not raw output. The page has no machine Projection digest and remains
draft until independent source, architecture, and privacy review.

## Verification Record

- Decision: `revise`
- Verified by: `candidate author only; independent reviewer assignment is unassigned`
- Method: `repository source inspection, deterministic manifest summary, representative query, official Codex documentation comparison, read-only Orca observation`
- Residual uncertainty: `which runtime path is production-active, corpus consumer frequency, relevance across a full query set, and desired future storage owner remain unverified`

## Evaluation And Feedback

The current baseline evaluates source-class coverage and one representative
query only. A selected future phase must add a versioned task set, accepted
source expectations, authoritative-exclusion cases, conflict/freshness cases,
provider-neutral result normalization, safety/privacy cases, and per-agent
consumption evidence. Any correction becomes a `knowledge-change-set/v1`
proposal or report update; it does not directly rewrite reusable knowledge or
activate runtime behavior.

## Execution-context Boundary

A future consumer may derive `execution-context/v1` only from an exact,
independently reviewed Projection that binds this snapshot or its successor.
The context may summarize observations but must preserve provider-neutral
knowledge requirement, selected/excluded claim IDs, applicability, conflict,
freshness, sufficiency, and continue/stop rationale. Provider, mode, endpoint,
corpus workspace, credentials, absolute paths, runtime handles, and raw tool
responses remain adapter/runtime-private metadata.

## Relationships

- `knowledge:system:project-knowledge-context-operation`
- `knowledge:operation:knowledge-catalog-corpus-lifecycle`
- `knowledge:operation:task-context-knowledge-reuse`
- `knowledge:ai:rag-knowledge-system-lifecycle`
- [문제 보고서](../../report/project-knowledge-operation/problem.md)
- [해결 장부](../../report/project-knowledge-operation/solution.md)
- [후속 roadmap](../../plan/agent-operation/project-knowledge-operation-hardening/project-knowledge-operation-hardening-roadmap.md)

## Retrieval Cues

`routing knowledge manifest`, `LightRAG domain leak`, `local_manifest`,
`docs/plan corpus`, `artifacts knowledge not retrieved`, `reference wiki RAG`,
`manifest stale`, `policyHints`, `Codex AGENTS`, `Orca worktree context`,
`knowledge sufficiency`, `continue stop rationale`.

## Unknowns And Conflicts

- 어떤 runtime composition이 실제 production traffic에 선택되는지는 이번
  documentation-only 조사에서 검증하지 않았다.
- `docs/plan/**` 일부는 유용한 역사·평가 fixture이지만 default current authority로
  취급할 수 없다. future corpus는 역사 목적을 명시한 별도 source class가 필요하다.
- 파일 mtime은 drift를 보여주지만 Git content revision이나 semantic freshness를
  대신하지 않는다.
- Orca worktree 수와 Codex 파일 복사 규칙은 접근 가능성을 설명할 뿐, 실제 worker가
  특정 knowledge claim을 읽고 적용했다는 증거가 아니다.

## Invalidation And Refresh

Refresh when the manifest, source roots, corpus generator/exporter, retriever,
domain types, module policy, AGENTS instruction chain, Codex worktree behavior,
Orca version/capability, knowledge/reference indexes, or context contract
changes. Do not use the snapshot as current after any such change without a
new observation and source reconciliation.

## Non-Authority Boundary

이 snapshot은 provider, corpus, source precedence, domain refactor, plan phase,
worker assignment, worktree, Git branch, acceptance, publication 또는 runtime
activation을 선택하거나 승인하지 않는다.

## Change History

- 2026-08-20: 현재 repository, routing manifest/query, domain leakage,
  Codex instruction/worktree, Orca workspace 관측을 비런타임 기준선으로 작성했다.
