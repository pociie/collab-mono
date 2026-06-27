# Report Module

`services/reporting/`는 배포된 Mission 이후의 작업 결과와 검토 이력을 관리하는 Report 도메인 서비스다. 이름은 Report지만 최종 문서 한 장만 표현하지 않는다. Goal별 Agent Workflow 실행, prompt provenance, 의견 조정, 피드백, 근거 자료, 배포 상태를 append-only 이벤트로 보존하고 추적 graph를 계산한다.

이 모듈은 현재 UI 프로토타입과 같은 프로세스에서 사용한다. HTTP controller, NestJS module, Dapr pub/sub adapter는 포함하지 않는다. 독립 서비스가 실제로 필요해지는 시점에 `ReportCommandPort`, `ReportReaderPort`, `ReportRepository` 경계를 기준으로 외부 adapter를 추가한다.

## Responsibility

Report가 담당하는 일은 다음과 같다.

- Mission을 기준으로 Report stream을 시작한다.
- Goal 목록을 `ReportSection`으로 고정한다.
- Goal별 workflow와 step 상태를 `WorkSnapshot`으로 캡처한다.
- step에 연결된 prompt run, 의견 조정 요청, evidence 식별자를 보존한다.
- 사용자 feedback과 확정 decision을 review session에 누적한다.
- diff, 코드, 이미지, 테스트 케이스, before-after 자료를 evidence로 관리한다.
- GitHub, PDF, Notion publication 상태를 기록한다.
- 도메인 이벤트를 replay하여 현재 Report를 복원한다.
- 복원된 Report에서 추후 track UI가 이용할 trace graph를 계산한다.

Report가 담당하지 않는 일도 분명하다.

- Markdown과 YAML 파싱은 `engine/ast`가 담당한다.
- Active DOCS 현재 계층 graph와 준비 흐름은 `engine/graph`가 담당한다.
- AI 응답 decode와 adjustment proposal 검증은 `engine/prompt`가 담당한다.
- 문서 자체의 revision 추적은 Report 범위가 아니다.
- HTTP, NestJS, Dapr, NATS 연결은 현재 모듈에 포함하지 않는다.

## Boundary

Report의 시작점은 Document가 아니라 Mission이다.

```txt
Mission
  -> Goal
    -> WorkflowSnapshot
      -> StepSnapshot
        -> PromptRun
        -> Adjustment
        -> Evidence
```

Document는 Mission이 만들어지기 전 단계에서 이미 `engine`이 처리한다. Report에 `documentId`를 다시 저장하면 문서 편집 수명주기와 작업 결과 이력의 수명주기가 섞인다. 따라서 `Report`, `WorkSnapshot`, `TraceGraph`는 Mission부터 시작한다.

## Architecture

```txt
React screen
    |
    v
createReportUiDispatcher()
    |
    v
application ports/inbound
  ReportCommandPort
  ReportReaderPort
    |
    v
application use-cases
    |
    +----> domain decisions / replay / tracking graph
    |
    v
application ports/outbound
  ReportRepository
    ^
    |
adapters/outbound/event-sourcing
  EventSourcedReportRepository
    |
    v
ReportEventJournal
    ^
    |
adapters/outbound/memory
  InMemoryReportEventJournal

engine PreparedDocumentGraph
    |
    v
adapters/inbound/engine
  createReportSeed()
```

의존성은 안쪽으로 향한다.

- `domain/`은 framework, application, adapter를 import하지 않는다.
- `application/`은 adapter를 import하지 않는다.
- `application/ports/inbound/`는 UI가 수행할 수 있는 capability를 정의한다.
- `application/ports/outbound/`는 application이 필요로 하는 저장 capability를 정의한다.
- event sourcing은 저장 방식이므로 `adapters/outbound/event-sourcing/`에 둔다.
- React adapter는 dispatcher와 UI state selector만 제공한다.
- engine adapter는 외부 AST와 graph를 Report 입력 자료로 변환한다.

## Layout

```txt
services/reporting/
  index.ts
  README.md

  domain/
    report/
      report.ts
      report-section.ts
      report-event.ts
      events.ts
      decide-report.ts
      evolve-report.ts
    workspace/
      work-snapshot.ts
      events.ts
    review/
      review-session.ts
      feedback.ts
      decision-record.ts
      events.ts
    evidence/
      evidence.ts
      events.ts
    publication/
      publication-package.ts
      events.ts
    tracking/
      trace-node.ts
      trace-link.ts
      trace-graph.ts
      trace-diagnostic.ts
      trace-hierarchy-relation.ts
      index-trace-graph.ts
      build-trace-graph.ts
      validate-trace-graph.ts

  application/
    ports/
      inbound/
        report-command-port.ts
        report-reader-port.ts
      outbound/
        report-repository.ts
        clock.ts
    use-cases/
      create-report-command-use-cases.ts
      read-report-use-case.ts

  adapters/
    inbound/
      engine/
        create-report-seed.ts
        create-engine-trace-hierarchy-relation-inspector.ts
      react/
        report-ui-action.ts
        report-ui-state.ts
        select-report-ui-state.ts
    outbound/
      event-sourcing/
        event-envelope.ts
        event-id-generator.ts
        event-sourced-report-repository.ts
        replay-report.ts
        report-event-journal.ts
        report-stream-id.ts
        validate-event-stream.ts
      memory/
        create-sequence-id-generator.ts
        in-memory-report-event-journal.ts
        system-clock.ts

  composition/
    create-report-composition.ts

  fitness/
    report-fitness.mjs
```

루트에는 `index.ts`와 `README.md`만 둔다. `index.ts`는 framework-agnostic domain과 application API를 공개한다. adapter와 composition은 core API가 아니므로 루트 alias 파일을 만들지 않고 실제 경로에서 명시적으로 import한다.

### Directory Roles

| Directory | Role |
| --- | --- |
| `domain/` | 저장소 없이 실행 가능한 Report 업무 규칙, 이벤트, tracking graph |
| `application/ports/inbound/` | UI가 호출할 command와 reader capability |
| `application/ports/outbound/` | use-case가 필요로 하는 repository와 clock capability |
| `application/use-cases/` | inbound 요청을 domain 규칙과 outbound port 호출로 조율 |
| `adapters/inbound/engine/` | engine graph를 Report seed로 변환 |
| `adapters/inbound/react/` | UI action을 inbound port 호출로 변환하고 UI state를 선택 |
| `adapters/outbound/event-sourcing/` | repository port를 append-only journal과 replay로 구현 |
| `adapters/outbound/memory/` | 로컬 개발용 journal, ID generator, clock |
| `composition/` | concrete adapter와 use-case를 조립 |
| `fitness/` | 경계 규칙이 다시 흐려지지 않도록 검사 |

## Domain Model

### Report

`Report`는 업무 상태만 가진다.

```ts
type Report = {
  id: string;
  missionId: string;
  title: string;
  status: 'draft' | 'in_workspace' | 'reviewing' | 'publication_ready' | 'published';
  sections: ReportSection[];
  snapshots: WorkSnapshot[];
  reviewSessions: ReviewSession[];
  evidence: Evidence[];
  publications: PublicationPackage[];
};
```

`sequence`, `occurredAt`, `schemaVersion`, actor 정보는 저장 및 감사 메타데이터다. 이 값은 `Report` 안에 넣지 않고 adapter의 `EventEnvelope`가 관리한다.

### Domain Events

업무 사건은 목적에 따라 domain 하위 폴더에 둔다.

| Domain Area | Event |
| --- | --- |
| `report` | `report.initialized` |
| `report` | `report.outline_captured` |
| `workspace` | `workspace.workflow_snapshot_captured` |
| `workspace` | `workspace.result_submitted` |
| `review` | `review.session_opened` |
| `review` | `review.feedback_recorded` |
| `review` | `review.feedback_resolved` |
| `review` | `review.decision_accepted` |
| `evidence` | `evidence.attached` |
| `publication` | `publication.prepared` |
| `publication` | `publication.completed` |

`domain/report/report-event.ts`는 이 사건을 하나의 `ReportEvent` union으로 합성한다. `decide-report.ts`는 command 입력과 현재 Report에서 새 사건을 결정한다. `evolve-report.ts`는 `ReportEvent`만 받아 현재 상태를 계산한다.

```txt
command + current Report
          |
          v
    decide-report.ts
          |
          v
      ReportEvent[]
          |
          v
    evolve-report.ts
          |
          v
        Report
```

## Event Sourcing Adapter

이벤트 소싱은 도메인 분류가 아니라 저장 전략이다. 그래서 `adapters/outbound/event-sourcing/`에 둔다.

```ts
type EventEnvelope = {
  eventId: string;
  streamId: string;
  sequence: number;
  occurredAt: string;
  schemaVersion: number;
  actor: { kind: 'user' | 'agent' | 'system'; id: string };
  payload: ReportEvent;
};
```

`EventSourcedReportRepository`는 application의 `ReportRepository`를 구현한다.

1. `load(reportId)`가 `report:<reportId>` journal을 읽는다.
2. `validateEventStream()`이 sequence 연속성을 확인한다.
3. `replayReport()`가 envelope에서 payload만 꺼낸다.
4. domain의 `rehydrateReport()`가 현재 Report를 복원한다.
5. `save()`는 expected revision을 journal에 넘겨 stale append를 거부한다.

`ReportEventJournal`은 storage-neutral adapter 계약이다. 현재는 메모리 구현만 제공한다. 브라우저 storage, SQLite, 원격 저장소가 필요하면 같은 계약을 구현한다.

## Application Ports

### Inbound

`ReportCommandPort`는 UI가 요청할 수 있는 상태 변경을 묶는다.

```ts
interface ReportCommandPort {
  initialize(command: InitializeReportCommand): Promise<ReportRecord>;
  captureOutline(command: CaptureReportOutlineCommand): Promise<ReportRecord>;
  captureWorkflowSnapshot(command: CaptureWorkflowSnapshotCommand): Promise<ReportRecord>;
  recordFeedback(command: RecordFeedbackCommand): Promise<ReportRecord>;
  acceptDecision(command: AcceptDecisionCommand): Promise<ReportRecord>;
  preparePublication(command: PreparePublicationCommand): Promise<ReportRecord>;
}
```

실제 계약에는 workspace 제출, feedback 해결, evidence 첨부, publication 완료도 포함한다.

`ReportReaderPort`는 복원된 Report를 읽는다.

```ts
interface ReportReaderPort {
  read(reportId: string): Promise<ReportRecord | undefined>;
}
```

화면별 `getMissionPreview`, `getReviewDocument`, `getPublicationPreview`, `getChangeHistory` query는 두지 않는다. 현재 UI에서 필요한 값은 하나의 `ReportUiState` selector로 계산한다. 화면별 read model이 실제로 달라지고 비용이 커질 때 별도 query를 추가한다.

### Outbound

`ReportRepository`는 application이 기대하는 저장 capability다.

```ts
interface ReportRepository {
  load(reportId: string): Promise<LoadedReportRecord>;
  save(input: SaveReportEventsInput): Promise<ReportRecord>;
}
```

application use-case는 event store, envelope, journal, ETag를 알지 못한다.

## Use Cases

`application/use-cases/`는 inbound port를 구현한다. 이 계층은 UI action을 도메인 사건으로 바꾸고 저장하는 흐름을 조율한다.

```txt
UI action
  -> ReportCommandPort
  -> createReportCommandUseCases()
  -> ReportRepository.load()
  -> domain decide-report.ts
  -> ReportRepository.save()
```

`create-report-command-use-cases.ts`가 수행하는 일은 다음과 같다.

- Report를 repository에서 읽는다.
- command가 요구하는 현재 상태가 존재하는지 확인한다.
- 필요한 timestamp를 `Clock` port에서 얻는다.
- `domain/report/decide-report.ts`의 비즈니스 규칙을 호출한다.
- 생성된 `ReportEvent[]`를 repository에 저장한다.

`read-report-use-case.ts`는 repository가 replay한 현재 Report를 읽어 inbound reader port로 반환한다.

이 파일을 `domain/`으로 옮기지 않는다. repository와 clock은 외부 capability이며 domain이 이를 import하면 의존 방향이 역전된다. 도메인에는 저장소 없이 실행 가능한 규칙만 둔다.

## UI Dispatcher

React 쪽 진입점은 `createReportUiDispatcher()` 하나다.

```ts
import { createReportUiDispatcher } from './services/reporting/adapters/inbound/react/report-ui-action.js';

const dispatch = createReportUiDispatcher(composition);

const state = await dispatch({
  type: 'open_review_session',
  command: {
    reportId: 'report-alpha',
    sessionId: 'review-001',
    actor: { kind: 'user', id: 'user-001' },
  },
});

const current = await dispatch.read('report-alpha');
```

dispatcher는 command 수행 후 `ReportUiState`를 반환한다.

```ts
type ReportUiState = {
  report: Report;
  revision: number;
  trace: TraceGraph;
  openFeedbackCount: number;
  acceptedDecisionCount: number;
};
```

화면은 event stream을 직접 읽거나 graph를 직접 조립하지 않는다.

## Engine Seed

`createReportSeed()`는 `PreparedDocumentGraph`를 Report 입력 자료로 바꾼다. Document는 이 adapter의 입력으로만 사용하며 Report 안에 저장하지 않는다.

```txt
PreparedDocumentGraph
  -> Mission 선택
  -> Goal 순서 보존
  -> Mission과 Goal의 최소 hierarchy snapshot 복사
  -> workflow 연결
  -> step별 promptRunIds 수집
  -> step별 adjustmentRequestIds 수집
  -> artifact를 evidence로 정규화
  -> 이전 Mission 관계 수집
  -> ReportSection[] + WorkSnapshot + Evidence[]
```

snapshot은 AST 전체를 복제하지 않는다. 제출 시점 이력을 추적하는 데 필요한 식별자와 상태만 보존한다.

engine의 `MaterializedHierarchy` 전체를 Report에 저장하지 않는다. 대신 완료 시점의 Mission과 Goal에서 track 탐색에 필요한 최소 계층 사실만 복사한다.

```ts
type SnapshotHierarchy = {
  rootId: string;
  parentId: string | null;
  depth: number;
  path: string[];
};
```

`createReportSeed()`는 engine graph의 `createDocumentHierarchyReader()`와
`createDocumentSequenceReader()`를 사용한다. 따라서 존재하지 않는 Mission, Mission
아래에 속하지 않는 Goal, 잘못된 정점 type은 Report event를 만들기 전에 거부된다.
Report adapter는 `engine/graph/domain`의 query 구현을 직접 import하지 않는다.

```ts
const hierarchy = createDocumentHierarchyReader(prepared.graph);
const sequence = createDocumentSequenceReader(prepared.graph);

const mission = hierarchy.requireVertex(missionId, 'Mission');
const goals = hierarchy.getChildrenOfType(missionId, 'Goal');
const previousMissionIds = sequence.traceBackward(missionId);
```

## Tracking Graph

tracking graph는 별도 lineage 모듈로 나누지 않는다. Report 이벤트를 replay한 뒤 `buildTraceGraph(report)`로 계산한다. graph와 adjacency index는 파생 결과라 journal에 직렬화하지 않는다.

이 graph는 Report 화면을 그리는 용도에만 한정되지 않는다. 추후 track 모듈에서 다음 질문에 답하기 위한 전처리 자료구조다.

- 특정 결과물은 어떤 Mission과 Goal에서 시작되었는가?
- Agent Workflow의 어떤 step이 의견 조정을 요청했는가?
- 사용자의 feedback은 어떤 adjustment에 대한 답변인가?
- 최종 decision은 어떤 adjustment를 확정했는가?
- 배포된 publication에 포함된 evidence는 어떤 step 또는 adjustment에서 생성되었는가?
- 현재 Mission은 이전 Mission의 어떤 작업 이력을 이어받았는가?

### Source Of Truth

tracking graph 자체는 원본 데이터가 아니다.

```txt
ReportEvent journal
      |
      v
replayReport()
      |
      v
    Report
      |
      v
buildTraceGraph()
      |
      v
  TraceGraph
```

원본은 append-only `ReportEvent` journal이다. `Report`는 replay 결과이며, `TraceGraph`는 복원된 Report를 탐색하기 쉽게 바꾼 파생 index다.

이 구분을 유지하면 다음 이점이 있다.

- graph schema를 개선해도 과거 event를 다시 replay하여 재생성할 수 있다.
- adjacency index를 저장하지 않아 중복 데이터와 동기화 문제를 피할 수 있다.
- UI와 추후 track 모듈이 같은 전처리 함수를 공유할 수 있다.
- storage adapter를 교체해도 graph 탐색 규칙은 바뀌지 않는다.

### Graph Shape

`TraceGraph`는 정점 사전, 간선 목록, 양방향 adjacency index를 함께 가진다.

자료구조 관점에서는 방향성과 간선 type을 가진 graph다.

- 간선은 `from -> to` 방향을 가진다.
- 동일한 두 정점 사이에도 의미가 다르면 서로 다른 type의 간선이 존재할 수 있다.
- 동일한 `type`, `from`, `to` 조합은 전처리 과정에서 중복 제거된다.
- 계층 관계와 provenance 관계를 같은 graph에 보존하되 간선 type으로 구분한다.

```ts
type TraceGraph = {
  nodesById: Record<string, TraceNode>;
  links: TraceLink[];
  outgoingByNodeId: Record<string, TraceLink[]>;
  incomingByNodeId: Record<string, TraceLink[]>;
};
```

각 필드의 목적은 다음과 같다.

| Field | Role |
| --- | --- |
| `nodesById` | 정점 ID로 정점 정보를 즉시 찾는다. |
| `links` | 전체 관계를 순회하거나 진단할 때 사용한다. |
| `outgoingByNodeId` | 특정 정점에서 출발하는 관계를 찾는다. 순방향 탐색에 사용한다. |
| `incomingByNodeId` | 특정 정점으로 들어오는 관계를 찾는다. 역방향 lineage 탐색에 사용한다. |

`indexTraceGraph(nodesById, links)`가 `links`를 한 번 순회하여 두 adjacency index를 만든다. 추후 탐색 모듈은 매번 전체 `links`를 filter하지 않고 이 index를 사용해야 한다.

### Nodes

| Kind | Stable ID Format | Meaning |
| --- | --- | --- |
| `mission` | `mission:<missionId>` | 현재 Mission 또는 이전 Mission |
| `goal` | `goal:<goalId>` | Mission에 포함된 작업 목표 |
| `workflow_snapshot` | `workflow:<snapshotId>:<workflowId>` | 특정 제출 시점의 Agent Workflow 상태 |
| `step_snapshot` | `step:<snapshotId>:<stepId>` | 특정 제출 시점의 workflow step 상태 |
| `prompt_run` | `prompt-run:<promptRunId>` | Agent가 수행한 prompt 실행 |
| `adjustment` | `adjustment:<adjustmentRequestId>` | Agent가 사용자에게 요청한 의견 조정 |
| `feedback` | `feedback:<feedbackId>` | 사용자가 남긴 검토 의견 |
| `decision` | `decision:<decisionId>` | 의견 조정에 대해 확정된 선택 |
| `evidence` | `evidence:<evidenceId>` | 코드, diff, 이미지, 테스트 등 결과 근거 |
| `publication` | `publication:<publicationId>` | 외부 배포 패키지 |

정점은 전체 도메인 객체를 복제하지 않는다. 탐색에 필요한 식별자만 가진다. 상세 정보가 필요하면 ID를 이용해 replay된 `Report`의 원본 컬렉션에서 조회한다.

```ts
type TraceNode =
  | { kind: 'mission'; id: string; missionId: string; hierarchy?: SnapshotHierarchy }
  | { kind: 'goal'; id: string; goalId: string; hierarchy: SnapshotHierarchy }
  | { kind: 'workflow_snapshot'; id: string; snapshotId: string; workflowId: string }
  | { kind: 'step_snapshot'; id: string; snapshotId: string; stepId: string }
  | { kind: 'prompt_run'; id: string; promptRunId: string }
  | { kind: 'adjustment'; id: string; adjustmentRequestId: string }
  | { kind: 'feedback'; id: string; feedbackId: string }
  | { kind: 'decision'; id: string; decisionId: string }
  | { kind: 'evidence'; id: string; evidenceId: string }
  | { kind: 'publication'; id: string; publicationId: string };
```

### Snapshot Identity

Goal, workflow, step은 동일한 방식으로 식별하지 않는다.

```txt
goal:<goalId>
workflow:<snapshotId>:<workflowId>
step:<snapshotId>:<stepId>
```

- Goal은 Mission 안에서 동일한 업무 목적을 나타내므로 여러 `WorkSnapshot`에서 같은 정점으로 합쳐진다.
- Workflow와 step은 제출 시점의 상태를 보존해야 하므로 `snapshotId`를 ID에 포함한다.
- 같은 step이 두 차례 캡처되면 서로 다른 `step_snapshot` 정점이 만들어진다.

따라서 Goal에서 나가는 `contains` 간선은 시간에 따라 여러 workflow snapshot을 가리킬 수 있다. 추후 track 모듈이 "최신 workflow"를 찾으려면 `WorkSnapshot.capturedAt` 또는 event sequence를 함께 조회하여 정렬해야 한다. graph 자체는 최신 여부를 임의로 결정하지 않는다.

### Links

`TraceLink`는 방향이 있는 간선이다.

```ts
type TraceLink = {
  type: TraceLinkType;
  from: string;
  to: string;
};
```

| Link | Direction | Meaning |
| --- | --- |
| `contains` | parent -> child | Mission, Goal, Workflow, step 계층 |
| `derived_from` | current mission -> previous mission | 현재 Mission이 이어받은 이전 Mission |
| `follows` | previous step -> next step | workflow step 실행 순서 |
| `uses_prompt` | step -> prompt run | step에서 발생한 prompt 실행 |
| `raised_during` | step -> adjustment | step에서 생성된 의견 조정 요청 |
| `responds_to` | feedback -> adjustment | feedback이 답변한 의견 조정 요청 |
| `resolved_by` | adjustment -> decision | 의견 조정을 확정한 decision |
| `produced` | step 또는 adjustment -> evidence | 작업 또는 의견 조정에서 생성된 evidence |
| `published_as` | evidence -> publication | publication에 포함된 evidence |

간선 방향은 저장 편의가 아니라 대표적인 질문을 기준으로 정한다.

- 계층 탐색은 `mission -> goal -> workflow_snapshot -> step_snapshot` 순서로 내려간다.
- 실행 순서 탐색은 `step_snapshot -> step_snapshot` 방향으로 진행한다.
- 결과물 생성 과정은 `step_snapshot 또는 adjustment -> evidence -> publication` 방향으로 진행한다.
- 결과물의 원인을 찾을 때는 `incomingByNodeId`로 위 방향을 거슬러 올라간다.

### Hierarchy And Lineage

강제적인 계층 구조는 `contains` 간선으로 표현한다.

```txt
mission
  -> goal
    -> workflow_snapshot
      -> step_snapshot
```

의견 조정과 결과물은 이 계층에 부가되는 snapshot이다.

```txt
step_snapshot
  -> prompt_run
  -> adjustment
       <- feedback
       -> decision
       -> evidence
  -> evidence
       -> publication
```

이 설계는 계층과 작업 이력을 하나의 graph에 담되 두 의미를 섞지 않는다.

- `contains`는 구조적 소속을 표현한다.
- `follows`는 순서를 표현한다.
- 나머지 간선은 provenance와 검토 이력을 표현한다.

탐색 모듈은 필요한 의미의 간선만 선택해서 순회해야 한다. 예를 들어 Mission 하위 구조만 출력할 때 `contains`만 허용하면 feedback이나 publication으로 불필요하게 확장되지 않는다.

### Preprocessing Algorithm

`buildTraceGraph(report)`는 다음 순서로 graph를 만든다.

1. 현재 `report.missionId`를 `mission` 정점으로 추가한다.
2. 각 `WorkSnapshot.previousMissionIds`를 이전 `mission` 정점으로 추가하고 `derived_from`으로 연결한다.
3. snapshot의 Goal을 추가하고 현재 Mission과 `contains`로 연결한다.
4. Goal에 workflow가 있으면 snapshot 단위 `workflow_snapshot` 정점을 추가한다.
5. workflow step을 순서대로 추가하고 이전 step과 `follows`로 연결한다.
6. step의 `promptRunIds`, `adjustmentRequestIds`, `evidenceIds`를 각각 관계 정점으로 확장한다.
7. review session의 feedback과 decision을 adjustment에 연결한다.
8. Report evidence를 추가하고 adjustment 또는 matching step snapshot과 연결한다.
9. publication을 추가하고 포함된 evidence와 연결한다.
10. 중복 간선을 제거한 뒤 `indexTraceGraph()`로 adjacency index를 만든다.

동일한 ID의 정점이 여러 경로에서 발견되면 `nodesById[id]`에 다시 할당된다. 동일한 `type`, `from`, `to`를 가진 간선은 한 번만 보존한다.

### Example Graph

다음은 하나의 Goal에서 Agent가 코드 방향 조정을 요청하고 diff를 배포한 경우다.

```txt
mission:mission-alpha
  -[contains]->
goal:goal-payment-validation
  -[contains]->
workflow:snapshot-002:workflow-payment-validation
  -[contains]->
step:snapshot-002:implement-validator
  -[uses_prompt]->
prompt-run:prompt-run-014

step:snapshot-002:implement-validator
  -[raised_during]->
adjustment:adjustment-008
  <-[responds_to]-
feedback:feedback-021

adjustment:adjustment-008
  -[resolved_by]->
decision:decision-009

adjustment:adjustment-008
  -[produced]->
evidence:diff-validator-v2
  -[published_as]->
publication:github-pr-142
```

### Traversal Direction

추후 track 모듈은 `outgoingByNodeId`와 `incomingByNodeId`를 이용해 탐색 함수를 작성한다.

순방향 탐색은 Mission에서 결과물로 내려갈 때 사용한다.

```ts
const outgoing = graph.outgoingByNodeId[nodeId] ?? [];
const next = outgoing
  .filter((link) => allowedTypes.has(link.type))
  .map((link) => graph.nodesById[link.to]);
```

역방향 탐색은 publication이나 evidence의 근거를 찾을 때 사용한다.

```ts
const incoming = graph.incomingByNodeId[nodeId] ?? [];
const previous = incoming
  .filter((link) => allowedTypes.has(link.type))
  .map((link) => graph.nodesById[link.from]);
```

탐색 함수는 cycle을 가정하고 `visited` 집합을 가져야 한다. 현재 graph는 주로 DAG 형태지만 `derived_from` 관계나 향후 추가되는 협업 관계가 순환하지 않는다고 탐색 코드가 가정해서는 안 된다.

### Recommended Track Queries

추후 자료구조 탐색 모듈은 범용 BFS 또는 DFS 하나만 노출하기보다 사용자 질문에 맞는 query를 제공하는 편이 좋다.

| Query | Start Node | Direction | Allowed Links | Result |
| --- | --- | --- | --- | --- |
| `listMissionHierarchy` | `mission` | outgoing | `contains` | Goal, workflow snapshot, step snapshot |
| `listStepExecutionOrder` | first `step_snapshot` | outgoing | `follows` | workflow step 순서 |
| `tracePublicationSources` | `publication` | incoming | `published_as`, `produced`, `raised_during`, `contains` | 배포 결과의 Goal과 step 근거 |
| `traceAdjustmentDiscussion` | `adjustment` | both | `raised_during`, `responds_to`, `resolved_by`, `produced` | 요청, feedback, decision, evidence |
| `listPromptRunsForGoal` | `goal` | outgoing | `contains`, `uses_prompt` | Goal 작업에 사용된 prompt 실행 |
| `traceMissionPredecessors` | `mission` | outgoing | `derived_from` | 이전 Mission 계보 |

탐색 결과는 정점 목록만 반환하지 않고 경로를 함께 반환하는 것이 좋다.

```ts
type TracePath = {
  nodes: TraceNode[];
  links: TraceLink[];
};
```

경로가 있으면 UI는 "이 diff가 어떤 adjustment와 decision을 거쳐 배포되었는지"를 설명할 수 있다.

### Validation

`validateTraceGraph(graph, inspectHierarchyRelation)`는 모든 간선의 양 끝 정점과 계층
`contains` 관계를 확인한다. snapshot의 `parentId`, `depth`, `rootId`, `path` 비교는
Report domain에서 다시 구현하지 않는다.

`adapters/inbound/engine/create-engine-trace-hierarchy-relation-inspector.ts`가 engine
graph의 `createHierarchyRelationInspector()`를 연결하고 Report 진단 코드로 번역한다.

```txt
trace.from_missing
trace.to_missing
trace.contains_invalid
trace.hierarchy_parent_invalid
trace.hierarchy_depth_invalid
trace.hierarchy_root_invalid
trace.hierarchy_path_invalid
```

예를 들어 publication이 아직 attach되지 않은 evidence ID를 참조하면 `published_as` 간선의 출발 정점이 없으므로 `trace.from_missing` 진단이 발생한다.

Mission에서 Goal로 이어지는 `contains` 관계는 engine graph에서 복사한
`SnapshotHierarchy`와 비교한다. Goal의 부모 Mission, depth, root, path가 일치하지
않으면 event replay 이후에도 진단할 수 있다. 비교 알고리즘은 engine graph가
소유하며 Report는 adapter를 통해 사용한다.

현재 validator는 기본 계층 무결성을 검사한다. track 모듈을 확장할 때 다음 규칙을 단계적으로 추가할 수 있다.

- `follows`가 동일 workflow snapshot 안의 step만 연결하는지 확인한다.
- `derived_from` Mission 관계에 cycle이 있는지 확인한다.
- publication이 존재하는 evidence만 참조하는지 확인한다.
- adjustment에 연결되지 않은 feedback과 decision을 warning으로 표시한다.
- 동일 Goal의 snapshot을 시간순으로 정렬할 수 있는지 확인한다.

### Known Characteristics

현재 graph를 탐색할 때 다음 특징을 고려해야 한다.

- `feedback`과 `decision`은 항상 정점으로 추가된다. `adjustmentRequestId`가 없으면 연결되지 않은 독립 정점일 수 있다.
- `publication.evidenceIds`는 간선을 만들지만 evidence 정점을 강제로 생성하지 않는다. 누락 여부는 validator가 찾는다.
- `evidence.stepId`는 동일 step ID를 가진 모든 snapshot step과 연결될 수 있다. 특정 실행 시점만 연결해야 한다면 evidence에 `snapshotId`를 추가해야 한다.
- `goal`은 snapshot 사이에서 합쳐지고 workflow와 step은 snapshot별로 분리된다.
- graph는 Report UI state를 선택할 때마다 계산된다. 데이터가 커지기 전까지는 이 단순성을 유지한다.

### Performance Baseline

현재 구조의 기본 탐색 비용은 다음과 같다.

| Operation | Expected Cost | Reason |
| --- | --- | --- |
| 정점 ID 조회 | `O(1)` | `nodesById[id]` 사전 조회 |
| 한 정점의 outgoing 조회 | `O(1) + O(degree)` | adjacency index 조회 후 연결 간선 순회 |
| 한 정점의 incoming 조회 | `O(1) + O(degree)` | adjacency index 조회 후 연결 간선 순회 |
| 전체 graph BFS 또는 DFS | `O(V + E)` | 각 정점과 간선을 한 번씩 방문 |
| adjacency index 생성 | `O(E)` | `indexTraceGraph()`가 전체 간선을 한 번 순회 |

`buildTraceGraph()`의 현재 중복 간선 제거는 새 간선을 추가할 때 기존 `links` 배열을 확인한다. Report가 충분히 커지면 전처리 비용을 줄이기 위해 내부적으로 `Set<string>`을 사용할 수 있다.

```ts
const linkKey = (link: TraceLink) => `${link.type}:${link.from}:${link.to}`;
```

이 최적화는 `TraceGraph` 공개 계약을 바꾸지 않는다.

### Track Module Boundary

추후 탐색 기능은 Report domain의 전처리와 분리하여 `ui/track/` 같은 별도 모듈에서 작성할 수 있다. Report는 graph를 생성하고, track은 graph를 질문에 맞게 탐색한다.

```txt
services/reporting
  ReportEvent replay
  buildTraceGraph()
        |
        v
    TraceGraph
        |
        v
ui/track
  traversal algorithms
  path queries
  diagnostics presentation
```

권장 경계는 다음과 같다.

- track 모듈은 `TraceGraph`를 입력으로 받는다.
- track 모듈은 Report journal이나 event-sourcing adapter를 직접 읽지 않는다.
- track 모듈은 graph를 변경하지 않고 순수 탐색 결과를 반환한다.
- 화면 adapter는 `TracePath`, 진단, 요약을 UI 모델로 변환한다.
- 범용 BFS와 DFS는 내부 도구로 두고, 외부에는 사용자 질문 중심 query를 공개한다.

초기 구조는 다음처럼 시작할 수 있다.

```txt
ui/track/
  index.ts
  README.md
  domain/
    trace-path.ts
    traversal-policy.ts
    walk-trace-graph.ts
    queries/
      list-mission-hierarchy.ts
      trace-publication-sources.ts
      trace-adjustment-discussion.ts
      trace-mission-predecessors.ts
  adapters/inbound/react/
    select-trace-view.ts
  fitness/
    track-fitness.mjs
```

탐색 정책은 최소한 시작 정점, 방향, 허용 간선 type, 최대 깊이를 받아야 한다.

```ts
type TraversalPolicy = {
  startNodeId: string;
  direction: 'outgoing' | 'incoming' | 'both';
  allowedTypes: TraceLinkType[];
  maxDepth?: number;
};
```

`maxDepth`는 잘못된 관계나 과도하게 큰 graph가 UI 응답성을 해치지 않도록 방어선으로 사용한다.

특정 diff의 배경은 다음처럼 역추적할 수 있다.

```txt
publication
  <- published_as - evidence(diff)
  <- produced - adjustment
  <- raised_during - step_snapshot
  <- contains - workflow_snapshot
  <- contains - goal
  <- contains - mission
```

## Usage

개발 중에는 memory journal로 Report composition을 조립한다.

```ts
import { createReportSeed } from './services/reporting/adapters/inbound/engine/create-report-seed.js';
import { createReportUiDispatcher } from './services/reporting/adapters/inbound/react/report-ui-action.js';
import { createReportComposition } from './services/reporting/composition/create-report-composition.js';
import { createSequenceIdGenerator } from './services/reporting/adapters/outbound/memory/create-sequence-id-generator.js';
import { createInMemoryReportEventJournal } from './services/reporting/adapters/outbound/memory/in-memory-report-event-journal.js';
import { systemClock } from './services/reporting/adapters/outbound/memory/system-clock.js';

const composition = createReportComposition({
  journal: createInMemoryReportEventJournal(),
  ids: createSequenceIdGenerator(),
  clock: systemClock,
});
const dispatch = createReportUiDispatcher(composition);
const actor = { kind: 'system', id: 'workspace' } as const;
const seed = createReportSeed({
  prepared,
  missionId: 'mission-alpha',
  snapshotId: 'snapshot-001',
  capturedAt: systemClock.now(),
});

await dispatch({
  type: 'initialize',
  command: {
    reportId: 'report-alpha',
    missionId: 'mission-alpha',
    title: 'Alpha Report',
    actor,
  },
});
await dispatch({
  type: 'capture_outline',
  command: { reportId: 'report-alpha', sections: seed.sections, actor },
});
const state = await dispatch({
  type: 'capture_workflow_snapshot',
  command: { reportId: 'report-alpha', snapshot: seed.snapshot, actor },
});
```

## Future Service Extraction

독립 배포가 필요해지면 현재 core를 서비스 composition에서 재사용한다.

```txt
services/reporting/
  src/
    adapters/inbound/http/
    adapters/inbound/dapr-pubsub/
    adapters/outbound/postgres/
    composition/
    main.ts
```

이 시점에도 `services/reporting/domain`에 NestJS나 Dapr를 넣지 않는다. 서비스는 `ReportCommandPort`, `ReportReaderPort`, `ReportRepository`, `ReportEventJournal`을 조합한다. UI에는 원격 client adapter를 추가한다.

## Verification

```bash
node features/fitness/run-ui-fitness.mjs
```

Fitness suite는 다음 규칙을 검사한다.

- domain과 application이 adapter 또는 framework를 import하지 않는지 확인한다.
- Report와 tracking graph가 Mission 경계에서 시작하는지 확인한다.
- event sourcing 구현이 outbound adapter에 있는지 확인한다.
- NestJS, Dapr, 화면별 query 폴더가 다시 생기지 않는지 확인한다.
- memory journal이 stale sequence를 거부하는지 확인한다.
- dispatcher가 UI state와 local read를 제공하는지 확인한다.
- engine adapter가 이전 Mission, prompt run, adjustment 참조를 캡처하는지 확인한다.
