# AST

`engine/ast`는 Collab 작업 문서의 canonical language를 정의한다. Markdown 본문과 `.collab.yaml` sidecar를 읽어 저장 가능한 `ActiveDoc` aggregate를 만들고, 다시 sidecar snapshot으로 직렬화할 수 있다.

이 모듈은 UI view model, AI provider SDK, graph adjacency, report 저장소를 소유하지 않는다. 대신 다른 모듈이 공유할 수 있는 안정적인 문서 계약과 생성 규칙을 제공한다.

## Responsibilities

AST 모듈이 담당하는 책임은 다음과 같다.

1. `.md + .collab.yaml` 입력 계약을 정의한다.
2. Markdown anchor와 render block을 추출한다.
3. sidecar snapshot을 canonical `ActiveDoc` aggregate로 정규화한다.
4. 계층 구조와 문서 내부 참조 무결성을 검증한다.
5. `AdjustmentRequest`처럼 저장 가능한 도메인 값을 일관된 규칙으로 생성한다.
6. canonical `Doc`을 YAML sidecar에 기록할 snapshot으로 변환한다.

AST 모듈이 담당하지 않는 책임은 다음과 같다.

- Graph adjacency와 탐색 인덱스 생성: `engine/graph`
- 부모, 자식, 이전, 이후 경로 질의: `engine/graph`
- AI 실행과 비정형 응답 호환 처리: `engine/prompt`
- React 렌더링과 화면별 view model: `ui/*`
- 완료 이력, 지표, 추적 저장: 향후 `report`, `track` 모듈

## Canonical Aggregate

중심 aggregate는 `ActiveDoc`이다.

```txt
ActiveDoc
  ├─ Mission[]
  │    └─ Goal[]
  ├─ PromptTemplate[]
  ├─ AgentWorkflow[]
  ├─ AdjustmentRequest[]
  └─ ShareSession[]
```

`Mission`과 `Goal`은 강제 계층 구조다. `PromptTemplate`, `AgentWorkflow`, `AdjustmentRequest`, `ShareSession`은 Goal 작업 실행과 협업 이력을 표현하기 위해 같은 문서 aggregate에 저장된다.

Workflow와 Adjustment는 별도 저장 시스템이 아니다. 다음과 같은 ID 참조를 통해 aggregate 내부에서 연결된다.

```txt
Goal.agentWorkflow.workflowId
  -> AgentWorkflow.id

AgentWorkflow.steps[].promptTemplateId
  -> PromptTemplate.id

AgentWorkflow.steps[].adjustmentRequestId
  -> AdjustmentRequest.id

AdjustmentRequest
  -> goalId
  -> missionId
  -> workflowId
  -> promptTemplateId

ShareSession.adjustmentRequestId
  -> AdjustmentRequest.id
```

## Project Structure

```txt
engine/ast/
  domain/
    document/
      active-document.ts
      document-pair.ts
      sidecar-manifest.ts
      document-integrity.ts
    hierarchy/
      vertex-hierarchy.ts
      hierarchy-integrity.ts
    workflow/
      agent-workflow.ts
      prompt-template.ts
    adjustment/
      adjustment-interaction.ts
      adjustment-interaction-visitor.ts
      adjustment-request.ts
      adjustment-integrity.ts
      create-adjustment-request.ts
    diagnostic.ts

  application/
    ports/
      inbound/
        compile-document-pair.ts
        serialize-document-sidecar.ts
      outbound/
        markdown-parser.ts
        sidecar-codec.ts
    use-cases/
      compile-document-pair/
        compile-document-pair-use-case.ts
        normalize-sidecar-document.ts
      serialize-document-sidecar/
        create-sidecar-snapshot.ts
        serialize-document-sidecar-use-case.ts

  adapters/outbound/
    markdown/
      remark-markdown-parser.ts
    sidecar/
      yaml-sidecar-codec.ts

  composition/
    create-document-ast-compiler.ts
    create-document-sidecar-serializer.ts

  fitness/
    ast-fitness.mjs
  test/
    adjustment.test.ts

  index.ts
  document-pair.ts
```

기술적인 `policies/`, `factories/`, `mappers/` 전역 폴더를 만들지 않는다. 동작은 자신이 설명하는 도메인 개념 또는 유스케이스 옆에 둔다.

예를 들어 `create-adjustment-request.ts`는 범용 factory 유틸리티가 아니다. Adjustment라는 도메인 개념의 생성 규칙이므로 `domain/adjustment` 안에 둔다.

## Hexagonal Boundary

의존성은 안쪽을 향한다.

```txt
composition
  -> adapters/outbound
  -> application/use-cases
  -> application/ports
  -> domain
```

### Domain

`domain`은 저장 가능한 plain object 계약과 비즈니스 규칙을 가진다. YAML, Remark, Prompt SDK, React를 import하지 않는다.

### Application

`application`은 문서 compile과 serialize 흐름을 조립한다. 외부 parser와 codec을 직접 import하지 않고 outbound port에 의존한다.

### Adapters

`adapters/outbound`는 외부 라이브러리 세부사항을 처리한다.

- `remark-markdown-parser.ts`: `unified`, `remark-parse`, `mdast`
- `yaml-sidecar-codec.ts`: `yaml`

### Composition

`composition`은 기본 adapter를 application use case에 연결한다. 테스트나 다른 실행 환경에서는 port 구현을 교체할 수 있다.

## Compile Flow

기본 compile 흐름은 다음과 같다.

```txt
.md + .collab.yaml
  -> RemarkMarkdownParser.parse(markdown)
  -> YamlSidecarCodec.decode(yaml)
  -> normalizeSidecarDocument(snapshot)
  -> validateDocumentIntegrity(doc, anchors)
  -> CompiledAst
```

`CompiledAst`는 canonical `Doc`과 Markdown projection을 함께 반환한다.

```ts
type CompiledAst = {
  doc: Doc;
  edges: Edge[];
  anchors: Record<string, MarkdownAnchor>;
  blocks: MarkdownBlock[];
  diagnostics: Diagnostic[];
};
```

### Why Snapshot Is Unknown

`SidecarCodec.decode()`는 YAML object를 곧바로 `SidecarManifest`라고 단언하지 않는다.

```ts
type SidecarDecodeResult = {
  snapshot: unknown;
  diagnostics: Diagnostic[];
};
```

외부 파일은 누락 필드, 잘못된 배열, 이전 버전 값, 사용자 편집 오류를 포함할 수 있다. application mapper가 `unknown` snapshot을 정규화한 뒤 domain integrity 규칙이 참조 관계를 검사한다.

### Normalization

`normalize-sidecar-document.ts`는 저장 snapshot에 canonical 기본값을 적용한다.

- 누락된 `doc.id`: `doc-draft`
- 누락된 `bodyFormat`: `markdown`
- 누락된 배열: `[]`
- 누락된 Mission 및 Goal ID: 순서 기반 fallback ID
- 누락된 계층 정보: `ActiveDoc -> Mission -> Goal` 경로에서 생성
- 누락된 manifest version: `1`

정규화는 오류를 숨기는 단계가 아니다. 저장 값을 실행 가능한 최소 형태로 만들고, 잘못된 참조는 integrity 단계에서 `Diagnostic`으로 노출한다.

`doc.workAreaId`와 `doc.dueDate`는 필수 속성이다. AST 자체는 저장소 디렉터리 구조를
알지 못하므로 누락 값을 임의로 생성하지 않고 diagnostic을 반환한다. Obsidian adapter는
`workAreaId`가 없을 때에만 `collab/documents/{kind}/`의 `{kind}`를 보완 값으로 사용할 수
있으며, `dueDate`가 없는 문서는 유효한 작업 문서로 projection하지 않는다.

## Authoring Model

AST는 Markdown 본문과 YAML sidecar를 한 쌍으로 취급한다.

```txt
sprint-w22.md
sprint-w22.collab.yaml
```

Markdown은 사람이 읽고 편집하는 본문이다. Sidecar는 Markdown만으로 안정적으로 표현하기 어려운 식별자, 계층, 작업 순서, workflow, prompt template, adjustment request, 공유 세션을 선언한다.

둘 중 하나를 다른 하나의 단순 캐시로 취급하지 않는다. Compile 단계에서 두 입력을 함께 읽고 anchor와 참조 무결성을 검증한 뒤 하나의 `Doc` aggregate를 만든다.

## Sidecar Manifest

YAML adapter가 해석하는 sidecar root는 다음 계약을 따른다.

```ts
type SidecarManifest = {
  version: number;
  doc: Partial<
    Omit<
      Doc,
      'kind' | 'missions' | 'promptTemplates' | 'workflows' | 'adjustmentRequests' | 'shareSessions'
    >
  >;
  missions?: Array<Partial<Omit<Mission, 'kind'>>>;
  edges?: Edge[];
  promptTemplates?: PromptTemplate[];
  workflows?: AgentWorkflow[];
  adjustmentRequests?: AdjustmentRequestAny[];
  shareSessions?: ShareSession[];
};
```

최소 예시는 다음과 같다.

```yaml
version: 1
doc:
  id: doc-sprint-w22
  source: sprint-w22.md
  title: Sprint W22
  workAreaId: plan
  dueDate: 2026-06-30
  bodyFormat: markdown

missions:
  - id: mission-api
    title: API contract update
    sourceAnchor: mission-api
    goals:
      - id: goal-schema
        title: Define response schema
        category: design
```

`version`은 sidecar schema 진화의 기준이다. `doc`, `missions`, 나머지 collection은 normalization을 거쳐 필수 값과 기본값을 갖춘 canonical aggregate가 된다.

## Markdown Anchors

Markdown adapter는 다음 형식의 anchor를 해석한다.

```md
<!-- collab:anchor id="src-error-cases" -->

- 결제 모듈 PRD 섹션 3 보강
```

anchor는 뒤따르는 의미 있는 Markdown block에 연결된다.

```ts
type MarkdownAnchor = {
  id: string;
  headingPath: string[];
  excerpt: string;
  range?: { startLine: number; endLine: number };
  contentHash?: string;
};
```

Mission의 `sourceAnchor`는 이 anchor ID를 참조한다. 중복 anchor와 연결할 block이 없는 anchor는 diagnostic으로 보고된다.

### Stable Anchor Strategy

- 제목 변경은 허용하지만 기존 anchor ID는 유지한다.
- Mission을 이동해도 같은 의미의 작업이면 anchor ID를 재사용한다.
- 삭제된 anchor를 sidecar가 계속 참조하면 compile diagnostic을 발생시킨다.
- 동일한 anchor ID가 Markdown에 두 번 나타나면 중복 diagnostic을 발생시킨다.
- 외부 도구가 Markdown을 생성할 때도 제목 slug 대신 명시적인 anchor ID를 기록한다.

## Hierarchy And Sequence

AST는 계층 선언과 작업 순서 edge를 저장한다.

```ts
type VertexHierarchy = {
  vertexId: string;
  type: 'ActiveDoc' | 'Mission' | 'Goal' | 'External';
  rootId: string;
  parentId: string | null;
  depth: number;
  path: string[];
  order?: number;
};

type Edge = {
  type: 'previous' | 'next';
  from: string;
  to: string;
  reason?: string;
  confidence?: 'manual' | 'inferred' | 'low' | 'medium' | 'high';
};
```

AST는 adjacency를 저장하지 않는다. `engine/graph`가 `Doc`과 `Edge[]`를 읽어 탐색용 projection을 만든다.

## Document Integrity

`document-integrity.ts`는 aggregate 전체 참조를 검사한다.

| Area         | Validation                                             |
| ------------ | ------------------------------------------------------ |
| Document     | ID 또는 ref, source 존재                               |
| Hierarchy    | vertex type, parent ID, depth, root ID                 |
| Mission      | Markdown anchor 존재, due 날짜 형식                    |
| Goal         | 연결된 workflow 존재                                   |
| Workflow     | Goal, Mission, PromptTemplate, AdjustmentRequest 참조  |
| Adjustment   | Goal, Mission, Workflow, PromptTemplate 참조, artifact |
| ShareSession | AdjustmentRequest, Goal, Mission 참조                  |

검증 결과는 예외 대신 `Diagnostic[]`으로 반환된다.

```ts
type Diagnostic = {
  level: 'info' | 'warning' | 'error';
  code: string;
  message: string;
  path?: string;
};
```

### Parser Validation Checklist

새 adapter 또는 sidecar schema를 추가할 때에는 최소한 다음 조건을 확인한다.

| Area          | Check                                                        |
| ------------- | ------------------------------------------------------------ |
| Markdown      | `collab:anchor` 주석을 안정적으로 추출하는가                 |
| Markdown      | 중복 anchor를 diagnostic으로 남기는가                        |
| Sidecar       | object가 아닌 YAML root를 거부하는가                         |
| Sidecar       | 누락된 `version`을 `1`로 정규화하는가                        |
| Normalization | 누락된 collection을 빈 배열로 정규화하는가                   |
| Integrity     | Mission `sourceAnchor`가 실제 Markdown anchor를 참조하는가   |
| Graph         | edge endpoint가 실제 hierarchy node를 참조하는가             |
| Serialization | adjacency 같은 projection 결과를 sidecar에 직렬화하지 않는가 |

## Adjustment Interaction

`AdjustmentInteraction`은 저장 가능한 discriminated union이다.

```ts
type AdjustmentInteraction =
  | { kind: 'single_select'; options: AdjustmentOption[] }
  | { kind: 'visual_select'; options: AdjustmentOption[] }
  | { kind: 'code_direction'; options: AdjustmentOption[] }
  | { kind: 'qa_review'; items: AdjustmentReviewItem[] }
  | { kind: 'form'; fields: AdjustmentField[] };
```

interaction별 동작은 `if`, `switch`를 여러 파일에 복제하지 않고 visitor를 사용한다.

```ts
type InteractionVisitor<R> = {
  [K in InteractionKind]: (interaction: InteractionOf<K>) => R;
};
```

현재 visitor 기반 동작은 다음과 같다.

- `legacyOptionsOf()`: 이전 UI 계약과 호환되는 `options[]` 계산
- `validateAdjustmentInteraction()`: interaction 내부 artifact 검증

`qa_review`, `form`은 legacy `options[]`를 만들지 않는다. 새로운 interaction kind가 추가되면 누락된 visitor handler를 TypeScript가 알려준다.

### Adjustment Option Model

선택형 interaction은 공통 `AdjustmentOption`을 기반으로 시각 자료, 코드 방향, 테스트 항목 같은 세부 정보를 확장한다. Artifact는 이미지, 코드, diff, 테스트 케이스, 텍스트를 저장 가능한 형태로 표현한다.

구체적인 타입은 [`adjustment-interaction.ts`](./domain/adjustment/adjustment-interaction.ts)와 [`adjustment-request.ts`](./domain/adjustment/adjustment-request.ts)에 정의되어 있다. Prompt adapter가 받아들이는 `visual-select`, `direction` 같은 외부 별칭은 AST에 포함하지 않는다. Adapter가 호환 입력을 canonical `AdjustmentInteraction`으로 변환한다.

## Prompt Integration

Prompt는 `AdjustmentRequest` 객체를 직접 조립하지 않는다.

```txt
AI response
  -> engine/prompt response decoder
  -> AdjustmentProposal
  -> Prompt proposal validation
  -> AST createAdjustmentRequest()
  -> AdjustmentRequest
```

`createAdjustmentRequest()`는 다음 규칙을 일관되게 적용한다.

- 초기 상태: `waiting_feedback`
- canonical interaction 보존
- legacy `options[]` 생성
- Goal, Mission, Workflow, PromptTemplate ID 보존
- Prompt run provenance 보존

Prompt decoder의 `visual-select`, `visual_decision`, `code-select`, `direction` 같은 alias는 AST에 저장하지 않는다. 외부 AI 응답 호환 규칙이므로 `engine/prompt` adapter에서 canonical kind로 변환한다.

## Serialize Flow

직렬화는 compile 흐름의 반대 방향이다.

```txt
Doc + Edge[]
  -> createSidecarSnapshot()
  -> SidecarCodec.encode()
  -> .collab.yaml
```

`kind: 'ActiveDoc'`처럼 canonical 실행 모델에 필요한 값은 sidecar root 구조에 맞춰 분리한다. Graph adjacency, UI view model, Prompt raw response는 자동으로 sidecar에 추가되지 않는다.

## Public Entries

### Canonical Language

`index.ts`는 domain 계약, port, adapter 독립적인 use-case factory를 공개한다.

```ts
import {
  createAdjustmentRequest,
  createCompileDocumentPairUseCase,
  type AdjustmentInteraction,
  type CompiledAst,
  type Doc,
  type MarkdownParser,
  type SidecarCodec,
} from './engine/ast/index.js';
```

Graph, Prompt처럼 저장 기술을 몰라야 하는 모듈은 이 entry를 사용한다.

### Default Composition

`document-pair.ts`는 기본 Remark와 YAML adapter를 연결한 편의 entry다.

```ts
import {
  compileDocumentPair,
  parseDocumentPair,
  serializeSidecar,
} from './engine/ast/document-pair.js';
```

Pipeline과 UI Document projection처럼 실제 `.md + .yaml` 파일 내용을 처리하는 호출부는 이 entry를 사용할 수 있다.

### Root Engine Entry

`engine/index.ts`는 AST canonical language와 기본 composition을 모두 다시 export한다. 애플리케이션 진입점에서는 간단하게 사용할 수 있지만, engine 내부 모듈은 가능한 한 필요한 entry를 명시적으로 import한다.

## Replacing Adapters

다른 저장 형식이나 테스트 fixture를 사용하려면 outbound port를 구현한다.

```ts
const compiler = createCompileDocumentPairUseCase({
  markdownParser: {
    parse: markdown => ({ anchors: {}, blocks: [], diagnostics: [] }),
  },
  sidecarCodec: {
    decode: body => ({ snapshot: JSON.parse(body), diagnostics: [] }),
    encode: snapshot => JSON.stringify(snapshot),
  },
});
```

이 구조를 사용하면 YAML을 JSON, DB snapshot, remote document API로 교체해도 domain과 application 흐름은 바뀌지 않는다.

## Future Sync Boundary

현재 AST는 로컬 Markdown + YAML pair의 compile과 serialize에 집중한다. Notion, DB, remote sidecar store 같은 외부 저장소 동기화는 아직 구현 범위가 아니다.

추후 동기화가 필요해지면 AST domain에 저장소 규칙을 넣지 않는다. 외부 snapshot을 가져오고 충돌을 해결하는 application use case와 outbound adapter를 별도 경계로 추가한 뒤 최종 snapshot만 기존 compiler에 전달한다.

```txt
RemoteStoreAdapter
  -> SyncDocumentPairUseCase
  -> conflict resolution
  -> CompileDocumentPair
  -> Doc
```

이 구분을 유지하면 AST는 저장 위치와 무관하게 같은 무결성 규칙을 적용할 수 있다.

## Extension Guide

### Adding A Document Field

1. `domain/document/active-document.ts`에서 canonical 필드를 추가한다.
2. sidecar 저장 대상이면 `sidecar-manifest.ts`와 snapshot 생성 흐름을 확인한다.
3. 외부 snapshot 보정이 필요하면 `normalize-sidecar-document.ts`를 수정한다.
4. 규칙이 있으면 `document-integrity.ts`에 diagnostic을 추가한다.
5. graph 정점이나 UI projection에 영향을 주는지 확인한다.

### Adding A Workflow Field

1. `domain/workflow/agent-workflow.ts`를 수정한다.
2. sidecar snapshot 정규화가 필요한지 확인한다.
3. ID 참조라면 `document-integrity.ts`에서 무결성을 검사한다.
4. Goal Workspace projection이 필드를 노출해야 하는지 확인한다.

### Adding An Adjustment Interaction

1. `domain/adjustment/adjustment-interaction.ts` union에 kind를 추가한다.
2. `adjustment-interaction-visitor.ts`의 legacy options visitor를 구현한다.
3. `adjustment-integrity.ts`의 검증 visitor를 구현한다.
4. `application/use-cases/compile-document-pair/normalize-sidecar-document.ts`의 snapshot normalizer를 추가한다.
5. `engine/prompt`의 proposal validation visitor를 추가한다.
6. 외부 alias가 필요하면 Prompt response adapter registry에만 추가한다.
7. AST 및 Prompt 회귀 테스트를 추가한다.

### Adding A New Storage Adapter

1. `MarkdownParser` 또는 `SidecarCodec` port를 구현한다.
2. 새 adapter를 `adapters/outbound` 아래에 둔다.
3. 별도 composition factory 또는 실행 환경의 composition root에서 주입한다.
4. domain과 application에 SDK import가 유입되지 않았는지 fitness로 확인한다.

## Verification

```bash
node engine/ast/fitness/ast-fitness.mjs
```

AST fitness는 다음 규칙을 검사한다.

- 필수 파일 존재
- domain의 application, adapter, composition 역참조 금지
- domain과 application의 YAML, Remark 직접 import 금지
- 중립 `index.ts`의 adapter export 금지
- `document-pair.ts`의 명시적인 composition 사용
- Prompt가 AST 생성 API를 통해 요청을 materialize하는지 확인

회귀 테스트는 `engine/ast/test/adjustment.test.ts`에 있다. 현재 workspace에 Vitest 실행 파일이 설치되지 않은 경우 fitness와 TypeScript core 검사, smoke test를 우선 사용한다.

실제 최소 fixture는 [`sprint-w22.md`](../test/fixtures/sprint-w22.md)와 [`sprint-w22.collab.yaml`](../test/fixtures/sprint-w22.collab.yaml)에서 확인할 수 있다.
