# Routing RAG Knowledge Base Plan

작성일: 2026-06-29

## 배경

`features/conversation`의 라우팅은 structured router와 policy governor 방향으로 확장되고 있지만,
다음 요청에서는 여전히 단순 evidence 또는 고정 fixture만으로 판단 근거가 부족하다.

- "docs에 문서를 작성해줘"처럼 실제 workspace write인데 승인 경계가 모호한 요청
- "subagent가 수락/거절할 수 있게 해줘"처럼 workflow management와 permission gate가 겹치는 요청
- "plan 문서 전체를 지침으로 라우팅을 점검해줘"처럼 여러 설계 문서의 관계를 함께 봐야 하는 요청
- UI/design 관련 문서 검토처럼 read-only inspection과 artifact generation 요구가 섞일 수 있는 요청

따라서 RAG는 라우터를 대체하는 판단기가 아니라, **structured router가 판단하기 전에 근거 문서,
과거 시나리오, 정책 힌트, 실패 사례를 공급하는 knowledge evidence layer**로 둔다.

후보 구현체로 `HKUDS/LightRAG`를 검토했다. LightRAG는 knowledge graph와 vector embedding을 함께 쓰며,
`local`, `global`, `hybrid`, `naive`, `mix` query mode를 제공한다. Collab의 라우팅 지식은 문서 간 관계와
정책/사례 매칭이 중요하므로, 단순 vector search보다 graph 기반 retrieval이 유리할 수 있다.

## 목표

1. `resources/plan`, routing fixture, smoke report, conversation domain 파일을 routing knowledge base로 색인한다.
2. routing harness에서 각 시나리오별 retrieved source, policy hint, similar scenario를 리포트한다.
3. RAG 결과가 route contract를 직접 덮어쓰지 않고, structured router 입력 근거로만 쓰이게 한다.
4. LightRAG가 없어도 로컬 manifest retriever로 동일한 하네스 인터페이스를 검증할 수 있게 한다.
5. 이후 LightRAG server adapter를 붙일 때 `features/conversation` 도메인에 외부 의존성이 들어가지 않게 한다.

## 비목표

- 첫 단계에서 LightRAG를 필수 설치하거나 Python runtime을 Collab build dependency로 추가하지 않는다.
- RAG 검색 결과가 approval, workspace write permission, tool policy를 직접 override하지 않는다.
- `features/conversation`에서 LightRAG 또는 HTTP client를 직접 import하지 않는다.
- 검색 품질을 이유로 safety governor를 우회하지 않는다.

## 설계 원칙

### 1. RAG는 evidence layer다

```text
User Request
  -> Routing Context Builder
  -> Routing Knowledge Retrieval
  -> Structured Router
  -> Conversation Policy Governor
  -> Route Contract
```

RAG는 `structuredJudgement`를 생성하지 않는다. 대신 structured router가 판단할 때 참고할
근거 묶음을 제공한다.

### 2. Knowledge contract를 먼저 고정한다

LightRAG, local manifest, future vector DB는 모두 같은 application port 뒤에 둔다.

```ts
export interface RoutingKnowledgeRetriever {
  retrieve(input: RoutingKnowledgeQuery): Promise<RoutingKnowledgeContext>;
}

export interface RoutingKnowledgeQuery {
  content: string;
  workspacePath?: string;
  contextRefKinds: readonly string[];
  maxDocuments: number;
  mode: 'local' | 'global' | 'hybrid' | 'naive' | 'mix';
}

export interface RoutingKnowledgeContext {
  documents: readonly RoutingKnowledgeDocument[];
  policyHints: readonly RoutingPolicyHint[];
  similarScenarios: readonly RoutingScenarioExample[];
  knownFailures: readonly RoutingFailureCase[];
}
```

### 3. Harness부터 붙인다

runtime에 바로 연결하기 전에 `e2e/scripts/routing/routing-inspect.mjs`에 `--with-rag`를 추가한다.

```bash
node e2e/scripts/routing/routing-knowledge-build.mjs
node e2e/scripts/routing/routing-inspect.mjs --include-plan-docs --with-rag
```

리포트는 route 결과와 함께 검색 근거를 보여준다.

```text
Scenario
Route / Tool policy / Control surfaces
Retrieved sources
Policy hints
Similar scenarios
Expected mismatch
```

### 4. Chat Gateway가 materializer 역할을 맡는다

`features/conversation`은 도메인 계약과 safety policy를 담당한다. RAG retrieval은
`apps/services/chat-gateway/application/use-cases/chat-prompt/routing-context-builder.ts` 또는
인접 use-case에서 수행한다.

```text
chat-gateway
  RoutingContextBuilder
  RoutingKnowledgeRetriever
  StructuredRouteJudgement

features/conversation
  RouteInstructionRequestUseCase
  AgentWorkflowRouteContract
  WorkflowControlPlane
```

## Knowledge Source 범위

초기 색인 대상:

- `resources/plan/**/*.md`
- `resources/fixtures/routing/*.json`
- `docs/routing-inspection-report.md`
- `docs/negotiation-smoke.md`
- `docs/collab-overview-smoke.md`
- `features/conversation/domain/input/instruction-intent.ts`
- `features/conversation/domain/execution/agent-workflow-route-contract.ts`
- `features/conversation/domain/execution/workflow-control-surface.ts`
- `features/conversation/domain/execution/coordination-request.ts`

## 단계별 작업

### Phase 1 - Local Knowledge Manifest

- `e2e/scripts/routing/routing-knowledge-build.mjs` 추가
- source file을 scan해서 heading, excerpt, tags, policy hints를 manifest로 저장
- 출력: `resources/fixtures/routing/routing-knowledge-manifest.json`

### Phase 2 - Local Retriever

- `e2e/scripts/routing/routing-knowledge-query.mjs` 추가
- manifest 기반 token scoring으로 retrieved documents, policy hints, similar scenarios 출력
- LightRAG가 없는 환경에서도 하네스 계약을 검증

### Phase 3 - Harness Integration

- `e2e/scripts/routing/routing-inspect.mjs --with-rag` 추가
- 각 scenario 결과에 knowledge evidence를 포함
- Markdown report에 source/hint column 추가

### Phase 4 - Chat Gateway Port

- `RoutingKnowledgeRetriever` outbound port 추가
- `NullRoutingKnowledgeRetriever`로 기본 동작 유지
- structured router prompt에 `RoutingKnowledgeContext` 주입

### Phase 5 - LightRAG Adapter

- LightRAG server를 별도 local service로 실행
- `LightRagRoutingKnowledgeRetriever` adapter 추가
- `mode` 기본값은 `mix`
- API key, localhost binding, timeout, fallback을 adapter 설정으로 관리

## 검증 기준

1. RAG 없이도 기존 routing harness가 동일하게 동작한다.
2. `--with-rag` 실행 시 route 결과와 검색 근거가 함께 리포트된다.
3. `docs-collab-overview-write` 시나리오는 workspace write/approval 관련 문서를 검색해야 한다.
4. `subagent-permission-accept-reject` 시나리오는 coordination/permission gate 문서를 검색해야 한다.
5. plan 문서 전체 검사에서는 read-only inspection과 artifact generation 요구를 구분할 수 있는 근거가 표시되어야 한다.

## 이후 의사결정

LightRAG를 production dependency로 승격하기 전 다음을 결정한다.

- storage backend: file/dev, PostgreSQL, OpenSearch, Neo4j/Qdrant 조합
- embedding model과 dimension 고정 전략
- RAG 색인 refresh trigger
- retrieved context trace 저장 위치
- retrieval 품질 metric과 routing 실패 metric 연결 방식
