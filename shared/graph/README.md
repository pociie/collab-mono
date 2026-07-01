# Document Graph

`engine/graph`는 AST의 선언형 문서 구조를 검증된 탐색 projection으로 바꾼다. 기존 `engine/pipeline`과 `engine/trace` 책임은 이 feature boundary 안으로 통합했다.

Graph는 sidecar 저장 모듈이 아니다. AST가 canonical 선언을 소유하고 Graph는 필요할 때 다시 만들 수 있는 hierarchy, sequence adjacency, query를 제공한다.

## Responsibilities

- `.md + .collab.yaml` 입력을 AST compiler에 전달한다.
- `ActiveDoc -> Mission -> Goal` 강제 계층을 `MaterializedHierarchy`로 투영한다.
- hierarchy root, parent type, depth, path, 중복 ID, cycle, sibling order를 검사한다.
- Sidecar edge와 Mission, Goal의 `previous` / `next` 선언을 정규화한다.
- 이전, 이후 adjacency를 계산한다.
- sequence endpoint 누락, 자기 참조, cycle을 검사한다.
- 부모, 자식, 조상, 자손, 이전, 이후, 최단 경로 query를 제공한다.

## Architecture

```txt
Markdown + YAML
      |
      v
application/use-cases/prepare-document-graph-use-case.ts
      |
      +--> DocumentAstCompiler port
      |       ^
      |       |
      |   adapters/outbound/ast
      |
      +--> domain/hierarchy
      |      project + validate + query
      |
      +--> domain/sequence
             normalize + index + validate + query
```

Graph application은 AST 구현을 직접 호출하지 않는다. `DocumentAstCompiler` outbound port를 사용하고 기본 adapter가 `compileDocumentPair()`에 연결한다.

```ts
interface DocumentAstCompiler {
  compile(input: DocumentPairInput): CompiledAst;
}
```

외부 소비자는 domain query 함수를 직접 호출하지 않는다. graph-bound inbound reader를
생성해 계층과 순서를 탐색한다.

```txt
ProjectedGraph
   |
   +--> createDocumentHierarchyReader()
   |      -> DocumentHierarchyReader
   |
   +--> createDocumentSequenceReader()
          -> DocumentSequenceReader
```

## Preparation Flow

일반 소비자는 `prepareDocumentGraph()`를 사용한다.

```txt
prepareDocumentGraph(input)
  -> DocumentAstCompiler.compile(input)
  -> projectGraph(doc, edges)
       -> materializeHierarchy(doc)
       -> normalizeEdges(doc, edges)
       -> indexEdges(edges)
  -> validateHierarchy(doc, graph.hierarchy)
  -> validateGraph(graph)
  -> PreparedDocumentGraph
```

```ts
type PreparedDocumentGraph = CompiledAst & {
  graph: ProjectedGraph;
};
```

AST가 이미 준비된 내부 코드에서는 `projectGraph()`를 직접 사용할 수 있다. 이 경우 diagnostic을 합치려면 validator도 명시적으로 호출해야 한다.

## Projected Graph

```ts
type ProjectedGraph = {
  hierarchy: MaterializedHierarchy;
  edges: Edge[];
  adjacency: GraphAdjacency;
};
```

Graph는 두 종류의 관계를 분리한다.

| Relation | Representation | Meaning |
| --- | --- | --- |
| 강제 계층 | `MaterializedHierarchy` | `ActiveDoc -> Mission -> Goal` 소속 관계 |
| 작업 순서 | `Edge[]`, `GraphAdjacency` | Mission 또는 Goal의 이전, 이후 관계 |

계층과 작업 순서는 같은 정점을 사용하지만 의미가 다르다. 계층은 부모-자식 제약을 가지며, sequence edge는 작업 실행 순서를 표현한다.

## Materialized Hierarchy

```ts
type MaterializedHierarchy = {
  rootId: string;
  verticesById: Record<string, VertexHierarchy>;
  childrenByParentId: Record<string, string[]>;
  parentByVertexId: Record<string, string | null>;
  pathByVertexId: Record<string, string[]>;
};
```

각 index의 목적은 다음과 같다.

| Field | Role |
| --- | --- |
| `rootId` | ActiveDoc root 정점 |
| `verticesById` | 정점 ID 기반 조회 |
| `childrenByParentId` | 부모에서 정렬된 자식 목록 조회 |
| `parentByVertexId` | 자식에서 부모 조회 |
| `pathByVertexId` | root부터 현재 정점까지 breadcrumb 조회 |

허용되는 계층은 고정되어 있다.

```txt
ActiveDoc
  -> Mission
    -> Goal
```

Goal은 Mission 없이 존재할 수 없고 Mission은 ActiveDoc 없이 존재할 수 없다. Workflow 실행 상태는 현재 문서 계층에 섞지 않는다. Report가 완료 시점에 별도 snapshot으로 복사한다.

## Hierarchy Validation

`validateHierarchy()`는 AST 선언과 materialized hierarchy가 일치하는지 검사한다.

| Diagnostic | Meaning |
| --- | --- |
| `graph.hierarchy.root_missing` | root ID에 해당하는 정점이 없음 |
| `graph.hierarchy.vertex_duplicate` | 동일한 vertex ID가 중복 선언됨 |
| `graph.hierarchy.vertex_id_invalid` | aggregate ID와 hierarchy vertex ID 불일치 |
| `graph.hierarchy.parent_missing` | 부모 정점이 없음 |
| `graph.hierarchy.parent_type_invalid` | 허용되지 않은 부모-자식 type 연결 |
| `graph.hierarchy.depth_invalid` | 부모 depth + 1 규칙 위반 |
| `graph.hierarchy.root_invalid` | vertex root ID와 materialized root 불일치 |
| `graph.hierarchy.path_invalid` | vertex path와 부모 breadcrumb 불일치 |
| `graph.hierarchy.cycle` | parent 관계에 순환이 존재함 |
| `graph.hierarchy.order_duplicate` | 동일 부모 아래 sibling order 충돌 |

`order_duplicate`은 편집 가능한 warning이다. 나머지 hierarchy 위반은 error다.

## Sequence Edges

작업 순서는 hierarchy와 별도로 edge로 표현한다.

```ts
type Edge = {
  type: 'previous' | 'next';
  from: string;
  to: string;
  reason?: string;
  confidence?: 'manual' | 'inferred' | 'low' | 'medium' | 'high';
};
```

`previous`와 `next`는 authoring 편의를 위한 선언이다. Projection에서는 canonical `previous` edge로 통합한다.

```txt
mission-b.previous = mission-a
mission-a.next = mission-b

=> { type: 'previous', from: 'mission-b', to: 'mission-a' }
```

같은 관계가 여러 경로로 선언되어도 중복을 제거한다.

## Sequence Adjacency

```ts
type GraphAdjacency = {
  previousByVertexId: Record<string, string[]>;
  nextByVertexId: Record<string, string[]>;
};
```

Adjacency는 sidecar에 저장하지 않는다.

```txt
YAML declarations
  -> canonical AST Edge[]
  -> normalizeEdges()
  -> indexEdges()
  -> GraphAdjacency
```

## Sequence Validation

`validateGraph()`는 sequence projection을 검사한다. 함수 이름은 기존 공개 API 호환을 위해 유지한다.

| Diagnostic | Meaning |
| --- | --- |
| `edge.from_missing` | 시작 정점이 hierarchy에 없음 |
| `edge.to_missing` | 대상 정점이 hierarchy에 없음 |
| `edge.self_reference` | sequence edge가 자기 자신을 참조 |
| `edge.cycle` | 작업 순서 graph에 cycle 존재 |

sequence cycle은 편집 중 복구할 수 있도록 warning이다.

## Query Ports

순수 query 구현은 `engine/graph/domain/` 아래에 남는다. 외부 소비자에게는
`application/ports/inbound/`의 reader capability와 facade factory만 공개한다.

```ts
const hierarchy = createDocumentHierarchyReader(prepared.graph);
const sequence = createDocumentSequenceReader(prepared.graph);

const missions = hierarchy.getChildrenOfType(prepared.doc.id, 'Mission');
const previous = sequence.traceBackward('mission-error-cases');
```

`DocumentHierarchyReader`가 제공하는 질의는 다음과 같다.

| Function | Result |
| --- | --- |
| `getVertex(id)` | 정점 조회 |
| `requireVertex(id, type?)` | 정점과 선택적 type을 검증하며 조회 |
| `getParent(id)` | 부모 조회 |
| `getChildren(id)` | 정렬된 자식 목록 |
| `getChildrenOfType(id, type)` | 특정 type의 정렬된 자식 목록 |
| `getAncestors(id)` | root부터 부모까지 |
| `getDescendants(id)` | 전체 하위 정점 |

`DocumentSequenceReader`가 제공하는 질의는 다음과 같다.

| Function | Result |
| --- | --- |
| `getPreviousIds(id)` | 직전 작업 |
| `getNextIds(id)` | 직후 작업 |
| `traceBackward(id)` | 도달 가능한 이전 작업 |
| `traceForward(id)` | 도달 가능한 이후 작업 |
| `findPath(from, to)` | 이후 방향 최단 경로 |

reader 내부에서는 기존 `hierarchy-query.ts`, `sequence-query.ts`,
`find-sequence-path.ts`의 순수 함수를 재사용한다. 이 파일은 구현 세부사항이며
`engine/graph/index.ts`에서 export하지 않는다.

## Snapshot Relation Inspector

Report와 Tracker는 전체 `MaterializedHierarchy`를 저장하지 않고 완료 시점의 최소
snapshot만 보존한다. 이 snapshot도 동일한 계층 규칙으로 검사할 수 있도록
`HierarchyRelationInspector` inbound capability를 제공한다.

```ts
const inspector = createHierarchyRelationInspector();

const issues = inspector.inspect({
  parent: { id: 'mission-payment', hierarchy: missionHierarchy },
  child: { id: 'goal-recovery-ui', hierarchy: goalHierarchy },
});
```

inspector는 다음 관계를 검사한다.

- 자식의 `parentId`가 부모 ID와 일치하는가
- 자식의 `depth`가 부모 `depth + 1`인가
- 부모와 자식의 `rootId`가 같은가
- 자식 `path`가 부모 breadcrumb 뒤에 자식 ID를 추가한 값인가

문서 전용 `ActiveDoc -> Mission -> Goal` type 제약은 `validateHierarchy()`에 남는다.
snapshot 관계 검사는 type을 모르는 공통 capability이므로 Report와 Tracker adapter가
재사용할 수 있다.

## Layout

```txt
engine/graph/
  index.ts
  document-graph.ts
  README.md

  domain/
    document-graph.ts
    project-document-graph.ts
    hierarchy/
      materialized-hierarchy.ts
      hierarchy-snapshot.ts
      hierarchy-relation.ts
      project-hierarchy.ts
      validate-hierarchy.ts
      hierarchy-query.ts
    sequence/
      graph-adjacency.ts
      normalize-sequence-edges.ts
      index-sequence-edges.ts
      validate-sequence.ts
      sequence-query.ts
      find-sequence-path.ts

  application/
    ports/
      inbound/
        prepare-document-graph.ts
        read-document-hierarchy.ts
        read-document-sequence.ts
        inspect-hierarchy-relation.ts
      outbound/
        document-ast-compiler.ts
    use-cases/
      prepare-document-graph-use-case.ts
      create-document-hierarchy-reader.ts
      create-document-sequence-reader.ts
      create-hierarchy-relation-inspector.ts

  adapters/outbound/ast/
    document-ast-compiler.ts

  composition/
    create-document-graph-preparer.ts

  fitness/
    graph-fitness.mjs
```

## UI Consumers

| Consumer | Usage |
| --- | --- |
| `features/document` | Graph를 만들지 않고 AST compile 결과만 사용 |
| `features/mission` | hierarchy, sequence reader로 Mission 정점과 이전·다음 관계 조회 |
| `features/goal` | hierarchy reader로 Mission 하위 Goal 검증 |
| `features/agent-runtime-workflow` | `PreparedDocumentGraph`에서 workflow AST를 투영 |
| `services/reporting` | hierarchy, sequence reader로 최소 hierarchy snapshot 생성 |
| `services/provenance` | outbound engine adapter에서 snapshot relation inspector 사용 |

## Report Boundary

Report는 `MaterializedHierarchy` 전체를 저장하지 않는다. 완료 시점의 Mission과 Goal에 필요한 최소 계층 사실만 snapshot으로 복사한다.

```ts
type SnapshotHierarchy = {
  rootId: string;
  parentId: string | null;
  depth: number;
  path: string[];
};
```

이 정보는 추후 track 모듈에서 breadcrumb, 부모 Mission 검증, `contains` 간선 검증에 사용할 수 있다.

## Usage

```ts
import {
  createDocumentHierarchyReader,
  createDocumentSequenceReader,
  prepareDocumentGraph,
} from './engine/index.js';

const prepared = prepareDocumentGraph({ markdown, sidecar });
const hierarchy = createDocumentHierarchyReader(prepared.graph);
const sequence = createDocumentSequenceReader(prepared.graph);
const missions = hierarchy.getChildrenOfType(prepared.doc.id, 'Mission');
const next = sequence.traceForward('mission-toss-sdk');
const path = sequence.findPath('mission-toss-sdk', 'mission-error-cases');
```

## Extension Rules

- 저장 가능한 선언은 AST에 추가한다.
- 계산 가능한 index는 Graph projection에 추가한다.
- 새 hierarchy type을 추가하면 allowed parent type, validator, query, Report snapshot 영향을 확인한다.
- 새 sequence edge type을 추가하면 AST 선언, normalization, adjacency, validator, query를 함께 확인한다.
- Workflow 실행 상태를 ActiveDoc hierarchy에 곧바로 섞지 않는다.
- 외부 소비자는 `domain/hierarchy/hierarchy-query.ts`와
  `domain/sequence/sequence-query.ts`를 직접 import하지 않는다.
- Report와 Tracker는 현재 graph adjacency를 영구 이력으로 저장하지 않는다.

## Verification

```bash
node engine/graph/fitness/graph-fitness.mjs
node engine/ast/fitness/ast-fitness.mjs
node features/fitness/run-ui-fitness.mjs
```
