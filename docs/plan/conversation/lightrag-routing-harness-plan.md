# LightRAG Routing Harness Operation Plan

작성일: 2026-06-29

## 목적

Collab의 `resources/plan/` 문서와 사용자가 Codex에게 반복적으로 요청하는 작업 사례를 knowledge base로 색인해,
라우팅과 도구 호출이 요구사항에 맞게 이루어지는지 검증한다.

LightRAG는 라우팅 결정을 직접 내리는 컴포넌트가 아니라, structured router에 근거를 제공하는
`RoutingKnowledgeRetriever` 구현체로 사용한다.

```text
Plan docs + request fixtures + smoke reports
  -> LightRAG routing corpus
  -> LightRAG indexing
  -> LightRagRoutingKnowledgeRetriever
  -> Chat Gateway RoutingContextBuilder
  -> Structured Router
  -> Conversation Route Contract
  -> Runtime / Harness Inspection
```

## 로컬 운영 경로

LightRAG 공식 문서는 `uv tool install "lightrag-hku[api]"` 설치와 `lightrag-server` 실행을 제공한다.
서버는 기본 포트 `9621`을 사용하고, 로컬 테스트에서는 `--host 127.0.0.1`로 바인딩한다.

```bash
uv tool install "lightrag-hku[api]"

npm run rag:export-corpus

cd resources/plan/rag/lightrag
lightrag-server \
  --host 127.0.0.1 \
  --port 9621 \
  --working-dir ./rag_storage \
  --input-dir ./inputs \
  --workspace collab-routing
```

LightRAG 서버가 켜진 뒤:

```bash
npm run rag:index
npm run rag:query -- --query "subagent가 권한에 따라 작업 수락 또는 거절 여부를 선택할 수 있어야 해"
```

## 운영 프로파일

무료 cloud 모델은 RAG 하네스가 생성하는 LLM/embedding 호출량을 감당하지 못할 수 있다.
따라서 로컬 검증은 다음 두 단계로 나눈다.

### free-smoke

목적: 실제 LightRAG 서버, cloud model key, scan, graph/vector 저장, query 경로가 이어지는지 검증한다.

```bash
npm run rag:write-env -- --provider gemini
npm run rag:export-smoke-corpus
npm run rag:start
npm run rag:index
npm run rag:query -- --query "프론트엔드 디자인 시안 3개를 subagent가 이미지 형태로 제공해야 할 때 어떤 라우팅과 control surface가 필요해?" --context-only
```

`free-smoke`는 다음 시나리오만 포함한다.

- `scenario.frontend-design-three-images`
- `scenario.planning-info-request`
- `scenario.subagent-permission-accept-reject`

Gemini 무료 tier에서는 `gemini-2.5-flash-lite`, `MAX_ASYNC_LLM=1`, `EMBEDDING_FUNC_MAX_ASYNC=1`,
`MAX_PARALLEL_INSERT=1`을 기본값으로 사용한다. 그래도 LightRAG가 entity/relation embedding을 많이 생성하므로
여러 문서를 한 번에 색인하면 embedding quota에 걸릴 수 있다.

### gemini-ollama

목적: cloud LLM은 유지하되 embedding quota 병목을 로컬 Ollama embedding 모델로 제거한다.
기본 embedding 모델은 낮은 로컬 자원 사용을 우선해 `nomic-embed-text`를 사용한다.
Ollama 모델 라이브러리 기준 `nomic-embed-text:latest`는 embedding 전용 모델이며 약 `274MB` 크기다.

```bash
uv tool install "lightrag-hku[api]" --with ollama --force
ollama pull nomic-embed-text
npm run rag:write-env:ollama
npm run rag:export-smoke-corpus
npm run rag:start
npm run rag:index
npm run rag:query -- --query "subagent 권한 승인과 디자인 대안 갤러리는 어떻게 라우팅돼?" --context-only
```

`--with ollama`는 LightRAG Python tool 환경에 Ollama provider dependency를 포함하기 위한 단계다.
이 dependency가 없으면 서버는 `EMBEDDING_BINDING=ollama` 설정을 읽어도 provider import에 실패할 수 있다.

기본 설정:

```env
LLM_BINDING=gemini
LLM_MODEL=gemini-2.5-flash-lite
EMBEDDING_BINDING=ollama
EMBEDDING_BINDING_HOST=http://localhost:11434
EMBEDDING_MODEL=nomic-embed-text
EMBEDDING_DIM=768
```

embedding 모델을 바꾸면 `EMBEDDING_DIM`도 함께 바꿔야 한다. 예를 들어 기존 Gemini embedding은 `3072`이고,
`nomic-embed-text`는 `768`이므로 같은 LightRAG vector store를 재사용하면 안 된다. provider나 dimension을 바꾼 뒤에는
`resources/plan/rag/lightrag/rag_storage/collab_routing`을 비우고 다시 색인한다.

큰 로컬 LLM 모델(`qwen3.6:latest` 등)을 embedding 용도로 재사용하지 않는다. LightRAG 색인에서는 embedding 호출이 많이 발생하므로,
작은 embedding 전용 모델을 쓰는 편이 로컬 smoke/full corpus 검증에 더 적합하다.

### full-corpus

목적: `resources/plan/` 전체와 라우팅 fixture를 대상으로 회귀 검증한다.

```bash
npm run rag:export-corpus
npm run rag:index
npm run rag:inspect:lightrag
```

이 단계는 다음 중 하나를 전제로 한다.

- 유료 또는 상향된 cloud quota
- OpenAI 등 더 높은 요청 한도를 가진 provider
- Ollama 같은 로컬 모델 provider
- LightRAG 색인 호출을 장시간에 걸쳐 나누는 별도 batch/throttle runner

## Corpus 구성

`e2e/scripts/routing/routing-knowledge-export-corpus.mjs`는 다음 자료를 LightRAG 입력용 Markdown corpus로 변환한다.

- `resources/plan/**/*.md`
- `resources/fixtures/routing/*.json`
- `docs/routing-inspection-report.md`
- `docs/negotiation-smoke.md`
- `docs/collab-overview-smoke.md`
- `memo.md`
- 라우팅 관련 domain/application source

각 문서는 다음 메타데이터를 포함한다.

- source path
- document kind
- inferred tags
- inferred policy hints
- excerpt

라우팅 fixture는 scenario별 문서로 분리한다.

```text
Routing Scenario
User request
Expected route / topology / tool policy / control surface
Structured judgement mock
Related policy hints
```

## 검증 관점

### 1. Retrieval 품질

요청과 관련된 계획 문서, scenario, smoke report가 검색되는지 확인한다.

예:

- subagent 권한 수락/거절 -> `subagent-coordination-control-plane.md`
- docs 문서 작성 -> workspace write approval 관련 문서와 smoke report
- 디자인 시안 3개 -> `design_alternative_gallery`와 artifact expectation 문서

### 2. Routing 품질

RAG evidence가 structured router에 들어갔을 때 다음 값이 기대와 맞는지 확인한다.

- `primaryIntent`
- `workflowTopology`
- `actionAuthority`
- `needsHumanDecision`
- `requiredCapabilities`
- `requiredContextKinds`

### 3. Tool-call 기대 품질

도구 실행이 실제 작업 성격에 맞게 예측되는지 확인한다.

- workspace read/write proposal
- permission gate
- MCP descriptor approval
- artifact preview/generation
- shell/local tool restriction

### 4. Plan compliance

계획 문서를 테스트 대상으로 넣었을 때, "문서 검토"와 "문서 요구사항 구현"을 분리한다.

- read-only plan inspection은 `plan_only` 또는 `read_only`
- 구현 요청은 workspace edit 또는 delegated agent task
- 권한/승인 요구가 있으면 control surface 생성

## Adapter 전환

기본 provider:

```bash
COLLAB_ROUTING_KNOWLEDGE_PROVIDER=local
```

LightRAG provider:

```bash
COLLAB_ROUTING_KNOWLEDGE_PROVIDER=lightrag
COLLAB_LIGHTRAG_BASE_URL=http://127.0.0.1:9621
COLLAB_LIGHTRAG_QUERY_MODE=mix
COLLAB_LIGHTRAG_API_KEY=optional-local-key
```

비활성화:

```bash
COLLAB_ROUTING_KNOWLEDGE_PROVIDER=none
```

## 성공 기준

1. LightRAG 서버 없이도 local manifest fallback이 동작한다.
2. LightRAG 서버가 있으면 corpus scan, query smoke가 통과한다.
3. `chat-gateway`는 `RoutingKnowledgeRetriever` 포트만 알고 LightRAG 구현 세부사항을 모른다.
4. RAG evidence는 safety policy를 override하지 않는다.
5. 하네스 리포트에서 route 결과와 retrieved evidence를 함께 볼 수 있다.
