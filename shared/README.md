# Collab Engine

`engine/`은 Collab 애플리케이션의 UI 독립적인 TypeScript core다. Markdown 문서와 `.collab.yaml` sidecar를 canonical 작업 문서로 변환하고, 계층형 작업 그래프를 projection하며, Agent가 만든 의견 조정 요청을 AST에 materialize한다.

이 디렉터리는 별도 npm package가 아니다. 현재 루트 애플리케이션이 직접 소비하는 소스 트리이며, 내부 모듈은 공개 entry와 명시적인 composition root를 통해 연결된다.

## What The Engine Owns

Engine은 다음 도메인 흐름을 담당한다.

```txt
.md + .collab.yaml
        |
        v
 AST compile
        |
        v
 canonical ActiveDoc
        |
        +----------------------+
        |                      |
        v                      v
 graph projection         prompt execution
        |                      |
        v                      v
 hierarchy + adjacency    AdjustmentRequest AST
        |
        v
 trace queries
```

Engine은 React component, 화면 상태, Notion SDK, report 저장소, message bus를 직접 소유하지 않는다.

## Domain Overview

Collab 작업 문서의 중심은 `ActiveDoc` aggregate다.

```txt
ActiveDoc
  ├─ Mission[]
  │    └─ Goal[]
  ├─ PromptTemplate[]
  ├─ AgentWorkflow[]
  ├─ AdjustmentRequest[]
  └─ ShareSession[]
```

강제 계층은 다음과 같다.

```txt
ActiveDoc -> Mission -> Goal
```

Agent workflow와 의견 조정은 Goal 작업을 실행하기 위한 연결 개념이다.

```txt
Goal
  -> AgentWorkflow
      -> WorkflowStep
          -> PromptTemplate
          -> AdjustmentRequest
              -> ShareSession
```

Graph는 이 canonical 문서를 읽어 탐색용 projection을 만든다. Graph adjacency는 sidecar에 저장하지 않는다.

## Module Map

```txt
engine/
  ast/
    domain/
    application/
    adapters/
    composition/
    index.ts
    document-pair.ts

  graph/
    README.md
    domain/
    application/
    adapters/
    composition/
    index.ts
    document-graph.ts

  prompt/
    domain/
    application/
    adapters/
    composition/
    index.ts
    openai.ts
    response.ts

  test/
    fixtures/

  index.ts
  README.md
```

| Module | Responsibility | Stores Data |
| --- | --- | --- |
| [`ast`](./ast/README.md) | Canonical document language, compile, integrity validation, serialize | Yes |
| [`graph`](./graph/README.md) | Hierarchy, previous/next projection, 제약 검증, 탐색 query, 문서 graph 준비 흐름 | No |
| [`prompt`](./prompt/README.md) | AI 응답을 검증하고 AST `AdjustmentRequest`로 materialize | PromptRun 반환 |

## Dependency Direction

상위 모듈은 하위 모듈의 공개 언어를 소비한다.

```txt
ui projections
      |
      v
engine/index.ts
      |
      +--> graph -------> ast
      |
      +--> prompt -----> ast
```

핵심 규칙:

- AST는 Graph, Prompt, UI를 import하지 않는다.
- Graph는 AST의 canonical 타입만 읽는다.
- Graph application은 AST compile 결과와 Graph projection을 조립한다.
- Graph domain query는 hierarchy와 sequence projection만 읽는다.
- Prompt는 AST의 `PromptTemplate`, interaction 계약, `createAdjustmentRequest()`를 사용한다.
- UI는 engine 결과를 화면별 view model로 projection한다.

## AST

[`engine/ast`](./ast/README.md)는 저장 가능한 문서 언어의 소유자다.

```txt
.md + .collab.yaml
  -> MarkdownParser
  -> SidecarCodec
  -> normalizeSidecarDocument
  -> validateDocumentIntegrity
  -> CompiledAst
```

기본 adapter는 Remark와 YAML이다.

```ts
import {
  compileDocumentPair,
  parseDocumentPair,
  serializeSidecar,
} from './engine/ast/document-pair.js';
```

저장 기술과 무관한 모듈은 canonical entry를 사용한다.

```ts
import {
  createAdjustmentRequest,
  type Doc,
  type Edge,
} from './engine/ast/index.js';
```

## Graph

`engine/graph`는 canonical AST를 탐색용 projection으로 변환한다.

```txt
Doc + declared Edge[]
  -> normalizeEdges()
  -> materializeHierarchy()
  -> indexEdges()
  -> ProjectedGraph
```

```ts
type ProjectedGraph = {
  hierarchy: {
    rootId: string;
    verticesById: Record<string, VertexHierarchy>;
    childrenByParentId: Record<string, string[]>;
    parentByVertexId: Record<string, string | null>;
    pathByVertexId: Record<string, string[]>;
  };
  edges: Edge[];
  adjacency: {
    previousByVertexId: Record<string, string[]>;
    nextByVertexId: Record<string, string[]>;
  };
};
```

Graph가 처리하는 관계는 두 종류다.

1. `ActiveDoc -> Mission -> Goal` 강제 계층
2. Mission 및 Goal의 `previous`, `next` 작업 순서

`A previous B`와 `B next A`는 같은 관계다. Graph projector는 이를 canonical `previous` edge로 합친다.

Graph는 다음 오류를 diagnostic으로 보고한다.

- 잘못된 hierarchy root, parent type, depth, path
- 중복 정점, parent cycle, sibling order 충돌
- 존재하지 않는 정점 참조
- 자기 참조 edge
- 작업 순서 cycle

## Graph Query Ports

`engine/graph/domain`은 `ProjectedGraph`를 읽는 순수 query 구현을 가진다. 외부
소비자는 domain 파일을 직접 import하지 않고 graph-bound inbound reader를 만든다.

```ts
const hierarchy = createDocumentHierarchyReader(prepared.graph);
const sequence = createDocumentSequenceReader(prepared.graph);
```

`DocumentHierarchyReader`는 정점, 부모, 자식, 조상, 자손을 조회한다.
`DocumentSequenceReader`는 이전, 다음, 역방향 trace, 순방향 trace, 최단 경로를
조회한다. Report와 Tracker처럼 최소 hierarchy snapshot을 검사해야 하는 소비자는
`createHierarchyRelationInspector()`를 사용한다.

Graph query는 저장하거나 AST를 변경하지 않는다.

## Graph Preparation

애플리케이션이 문서와 graph를 함께 필요로 할 때에는 `prepareDocumentGraph()`를 사용한다.

```ts
import { prepareDocumentGraph } from './engine/index.js';

const prepared = prepareDocumentGraph({
  markdown: {
    path: 'sprint-w22.md',
    body: markdown,
  },
  sidecar: {
    path: 'sprint-w22.collab.yaml',
    body: yaml,
  },
});
```

반환 값은 compile 결과와 graph projection을 함께 포함한다.

```ts
type PreparedDocumentGraph = CompiledAst & {
  graph: ProjectedGraph;
};
```

Graph application use-case는 AST diagnostic, hierarchy diagnostic, sequence diagnostic을 하나의 배열로 합친다.

## Prompt And Agent Adjustment

[`engine/prompt`](./prompt/README.md)는 Goal 작업 중 Agent가 만든 의견 조정 응답을 처리한다.

```txt
user question
  -> RunAdjustment inbound port
  -> AdjustmentAgent.generate()
  -> AdjustmentResponseDecoder.decode()
  -> validateAdjustmentProposal()
  -> AST createAdjustmentRequest()
  -> materialized | needs_review
```

Prompt는 AST request를 직접 조립하지 않는다. AST domain API가 기본 상태, legacy options, provenance를 적용한다.

```ts
import {
  runAdjustment,
  type AdjustmentAgent,
} from './engine/prompt/index.js';

const result = await runAdjustment({
  agent,
  input,
  materialization,
});
```

OpenAI Agents SDK adapter는 별도 entry에서 가져온다.

```ts
import {
  createOpenAIAgentsSdkAdjustment,
} from './engine/prompt/openai.js';
```

AI 응답의 `visual-select`, `visual_decision`, `code-select`, `direction` 같은 alias는 Prompt response adapter에서만 canonical AST kind로 변환된다.

## Public Entries

### Root Entry

애플리케이션은 일반적으로 `engine/index.ts`를 사용한다.

```ts
import {
  findPath,
  prepareDocumentGraph,
  traceForward,
} from './engine/index.js';
```

Root entry는 다음을 다시 export한다.

```txt
ast/index.ts
ast/document-pair.ts
graph/index.ts
graph/document-graph.ts
prompt/index.ts
```

### Explicit Entries

Engine 내부 모듈과 교체 가능한 infrastructure를 구성하는 호출부는 더 구체적인 entry를 사용한다.

| Entry | Use When |
| --- | --- |
| `engine/ast/index.ts` | Canonical domain, port, adapter 독립 use case가 필요할 때 |
| `engine/ast/document-pair.ts` | 기본 Remark와 YAML adapter로 실제 문서 쌍을 처리할 때 |
| `engine/graph/index.ts` | Graph domain, port, adapter 독립 use case와 query가 필요할 때 |
| `engine/graph/document-graph.ts` | 기본 AST compiler adapter로 문서 graph를 준비할 때 |
| `engine/prompt/index.ts` | Provider 중립 Prompt API가 필요할 때 |
| `engine/prompt/openai.ts` | OpenAI Agents SDK adapter가 필요할 때 |
| `engine/prompt/response.ts` | 기본 JSON 호환 response decoder가 필요할 때 |

## UI Integration

UI는 engine AST를 그대로 렌더링하지 않는다. 각 UI 모듈의 outbound engine adapter가 필요한 view model을 만든다.

```txt
engine AST / graph
  -> ui/*/adapters/outbound/engine
  -> UI view model
  -> ui/*/adapters/inbound/react
```

현재 연결:

| UI Module | Engine Consumption |
| --- | --- |
| [`ui/document`](../ui/document/README.md) | `compileDocumentPair()` 결과를 Active DOCS view model로 projection |
| [`ui/mission`](../ui/mission/README.md) | `PreparedDocumentGraph`에서 저장 Mission을 projection |
| [`ui/goal`](../ui/goal/README.md) | Graph hierarchy로 Mission 하위 Goal을 검증하고 Workspace view model로 projection |
| [`ui/agent-workflow`](../ui/agent-workflow/README.md) | Workflow, AdjustmentRequest, feedback을 timeline view model로 projection |
| [`ui/report`](../ui/report/README.md) | Graph hierarchy와 sequence에서 Mission, Goal 최소 snapshot과 이전 Mission lineage 생성 |

## Preparing Report And Track Modules

향후 Report와 Track은 AST의 책임을 대신하지 않는다.

### Report

Report는 배포된 Mission, Goal 작업, Agent workflow 결과를 읽어 분석 가능한 projection 또는 event payload를 만든다.

```txt
PreparedDocumentGraph
  + AdjustmentRequest provenance
  + workflow outputs
  -> report preprocessing
  -> report snapshot / event
```

Report가 AST에 추가해야 하는 값은 저장 가능한 도메인 사실뿐이다. 계산 가능한 adjacency, 집계 지표, 저장소 전용 metadata는 Report 내부 모델에 둔다.

### Track

Track은 report snapshot과 stable ID를 이용해 이력을 연결한다.

```txt
missionId
  -> goalId
  -> workflowId
  -> stepId
  -> adjustmentRequestId
  -> promptRunId
```

AST의 `AdjustmentProvenance`는 Prompt run과 작업 결정 사이의 연결점이다.

```ts
type AdjustmentProvenance = {
  promptRunId: string;
  schemaVersion: number;
  parserVersion: string;
};
```

Report와 Track을 추가할 때 Graph adjacency를 sidecar에 역직렬화하거나 UI view model을 저장 계약으로 사용하지 않는다.

## Extension Guide

### Adding A New AST Concept

1. 저장 가능한 도메인 사실인지 확인한다.
2. [`engine/ast`](./ast/README.md)의 적절한 개념 경계에 타입과 규칙을 추가한다.
3. snapshot 정규화와 serialize 흐름을 확인한다.
4. 무결성 검증과 diagnostic을 추가한다.
5. Graph, Prompt, UI projection 영향 범위를 확인한다.

### Adding A Graph Relation

1. 저장 선언인지 계산 가능한 projection인지 구분한다.
2. 저장 선언이면 AST `Edge` 또는 도메인 필드로 표현한다.
3. `graph/domain/sequence/normalize-sequence-edges.ts`에서 canonical edge로 변환한다.
4. `graph/domain/sequence/validate-sequence.ts`와 Graph query 영향을 확인한다.
5. adjacency 자체는 sidecar에 저장하지 않는다.

### Adding A Prompt Provider

1. `AdjustmentAgent` outbound port를 구현한다.
2. provider SDK import는 `prompt/adapters/outbound`에만 둔다.
3. 명시적인 provider entry를 추가한다.
4. Prompt domain과 AST에 provider 전용 타입을 추가하지 않는다.

### Adding A Response Format

1. `AdjustmentResponseDecoder` outbound port를 구현한다.
2. 외부 alias와 느슨한 JSON 해석은 adapter에 둔다.
3. canonical interaction은 AST 계약을 사용한다.
4. 운영 환경에서 strict structured output이 필요하면 별도 decoder adapter를 추가한다.

## Verification

현재 architecture fitness는 다음 명령으로 실행한다.

```bash
node engine/ast/fitness/ast-fitness.mjs
node engine/graph/fitness/graph-fitness.mjs
node engine/prompt/fitness/prompt-fitness.mjs
node features/fitness/run-ui-fitness.mjs
```

AST와 Prompt에는 회귀 테스트도 있다.

```txt
engine/ast/test/adjustment.test.ts
engine/prompt/test/adjustment.test.ts
```

현재 workspace에 Vitest 실행 파일이 설치되지 않은 경우 fitness와 TypeScript core 검사, smoke test를 우선 사용한다.

## References

- [AST architecture and sidecar contract](./ast/README.md)
- [Graph projection and trace](./graph/README.md)
- [Prompt architecture](./prompt/README.md)
- [Document UI](../ui/document/README.md)
- [Mission UI](../ui/mission/README.md)
- [Goal Workspace UI](../ui/goal/README.md)
- [Agent Workflow UI](../ui/agent-workflow/README.md)
