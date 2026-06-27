# Provenance Service

`services/provenance/`는 완료된 Mission과 작업 결과를 탐색하는 읽기 중심 서비스다. 이
서비스는 작업 중 발생한 사실을 새로 기록하지 않는다. `services/reporting`가
append-only 이벤트에서 복원한 Report와 trace graph를 입력으로 받아, 사용자가
"무엇이 왜 바뀌었는가"를 확인할 수 있는 작업 이력과 비교 결과를 계산한다.

현재 디렉터리에는 graph 정규화와 provenance 탐색을 담당하는 첫 수직 슬라이스가
구현되어 있다. 아래 구조는 구현된 범위와 후속 구현 위치를 함께 설명한다.

서비스 경계의 이름은 Provenance로 고정한다. `tracking-*`은 이 서비스가 내부에서
사용하는 read model 이름이며, gRPC/proto/app/controller/composition 이름으로는
사용하지 않는다.

## Why Provenance Exists

애플리케이션은 단순한 상태 목록보다 더 많은 이력을 보여준다.

| Screen | Existing UI | Provenance Query |
| --- | --- | --- |
| `workspace.jsx` | step별 산출물, 이전 맥락, prompt 조정 요청, 코멘트, QA 검토 | Goal 또는 step의 실행 timeline과 조정 이력 |
| `share.jsx` | Goal별 진행 상태, 인라인 피드백, 답글, 해결 상태 | Goal에 연결된 공개 검토 이력 |
| `output.jsx` | 디자인 before -> after, 코드 diff 또는 요약, AI 코멘트, 선택 결과 | 결과물 provenance와 revision 비교 |
| `notion-dashboard.jsx` | Active DOCS와 Mission의 변경 이력 진입점 | Mission lineage와 이전 Mission 탐색 |

화면마다 필요한 표현은 다르지만 원인은 같다.

```txt
Mission
  -> Goal
    -> WorkflowSnapshot
      -> StepSnapshot
        -> PromptRun
        -> Adjustment
          <- Feedback
          -> Decision
        -> Evidence
          -> Publication
```

Provenance service는 이 연결 관계를 탐색하고, 필요한 경우 evidence가 가리키는 revision을
읽어 before-after 또는 diff 결과를 만든다.

## Boundary

### Provenance Owns

- Report trace snapshot을 provenance 탐색 모델로 정규화한다.
- Mission, Goal, workflow, step, adjustment, feedback, decision, evidence,
  publication 사이의 경로를 탐색한다.
- 특정 Goal 또는 step의 시간순 작업 이력을 계산한다.
- 특정 evidence가 만들어지고 배포된 provenance 경로를 계산한다.
- `beforeRef`, `afterRef`가 있는 evidence의 revision을 읽고 비교 결과를 만든다.
- 화면이 사용할 수 있는 안정적인 history DTO를 반환한다.
- 필요하면 재생성 가능한 read index와 checkpoint를 저장한다.

### Provenance Does Not Own

- `.md + .collab.yaml` 파싱과 AST 생성은 `engine/ast` 책임이다.
- Active DOCS의 강제 계층과 sequence 검증은 `engine/graph` 책임이다.
- prompt 실행과 adjustment proposal decode는 `engine/prompt` 책임이다.
- 작업 결과, feedback, decision, publication 사건 기록은 `services/reporting` 책임이다.
- Git diff 생성기, object storage, GitHub API 같은 외부 구현은 outbound adapter
  책임이다.
- 최종 보고서 UI 구성과 렌더링은 화면 adapter 책임이다.

Provenance service는 Report의 이벤트 소싱을 복제하지 않는다. Report event journal이
원본이고, provenance 저장소는 언제든 다시 만들 수 있는 read-side projection만 가진다.

## Existing Upstream Data

Provenance 구현은 먼저 `services/reporting`가 이미 제공하는 데이터를 재사용한다.

### Report Snapshot

`services/reporting/domain/workspace/work-snapshot.ts`는 Mission 제출 시점의 최소 상태를
보존한다.

```ts
type WorkSnapshot = {
  id: string;
  capturedAt: string;
  missionId: string;
  missionHierarchy: SnapshotHierarchy;
  previousMissionIds: string[];
  goals: GoalSnapshot[];
};
```

Goal 아래에는 `WorkflowSnapshot`이 있고, 그 아래에는 `StepSnapshot`이 있다.
step은 prompt 실행, adjustment 요청, evidence를 ID로 연결한다.

```ts
type StepSnapshot = {
  id: string;
  stepId: string;
  order: number;
  status: string;
  agentId: string;
  promptTemplateId?: string;
  promptRunIds: string[];
  adjustmentRequestIds: string[];
  evidenceIds: string[];
};
```

### Report Evidence

`services/reporting/domain/evidence/evidence.ts`는 다양한 결과물을 하나의 evidence 계약으로
표현한다.

```ts
type EvidenceKind =
  | 'document'
  | 'design'
  | 'image'
  | 'code'
  | 'diff'
  | 'test_case'
  | 'text'
  | 'link'
  | 'before_after';

type Evidence = {
  id: string;
  kind: EvidenceKind;
  label: string;
  goalId?: string;
  workflowId?: string;
  stepId?: string;
  adjustmentRequestId?: string;
  ref?: string;
  preview?: string;
  beforeRef?: string;
  afterRef?: string;
};
```

`beforeRef`와 `afterRef`는 Tracker 비교 기능의 핵심 입력이다. ref는 가능하면 변경되지
않는 revision 주소여야 한다. 예를 들어 Git branch 이름보다 commit SHA와 file path의
조합이 적합하다.

### Report Trace Graph

`services/reporting/domain/tracking/build-trace-graph.ts`는 replay된 Report에서 방향성
graph를 계산한다.

```ts
type TraceGraph = {
  nodesById: Record<string, TraceNode>;
  links: TraceLink[];
  outgoingByNodeId: Record<string, TraceLink[]>;
  incomingByNodeId: Record<string, TraceLink[]>;
};
```

Report graph는 원본이 아니라 전처리 결과다.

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

Tracker는 처음에는 이 graph를 입력으로 받아 탐색한다. Report 서비스가 독립 배포로
분리되면 Tracker adapter가 Report 응답 또는 integration event를 받아 같은 Tracker
입력 계약으로 변환한다.

## Architecture

Tracker는 헥사고날 아키텍처를 따른다.

```txt
React / HTTP / CLI
        |
        v
 adapters/inbound
        |
        v
 application/ports/inbound
        |
        v
 application/use-cases
        |
        +------> domain graph traversal
        |
        +------> domain history projection
        |
        +------> application/ports/outbound
                         ^
                         |
                 adapters/outbound
```

의존성 방향은 안쪽을 향한다.

- `domain/`은 Report, Git, HTTP, database SDK를 import하지 않는다.
- `application/`은 outbound capability 계약에만 의존한다.
- Report 자료구조를 Tracker 자료구조로 바꾸는 코드는 outbound adapter에 둔다.
- before-after 또는 diff 계산 라이브러리는 outbound adapter 뒤에 둔다.
- composition root만 concrete adapter를 조립한다.

## Layout

```txt
services/provenance/
  index.ts
  README.md

  domain/
    graph/
      tracking-graph.ts
      tracking-node.ts
      tracking-link.ts
      tracking-hierarchy-relation.ts
      index-tracking-graph.ts
      validate-tracking-graph.ts
      walk-tracking-graph.ts
    history/
      # follow-up slice
      history-entry.ts
      work-history.ts
      project-work-history.ts
    provenance/
      provenance-path.ts
      trace-provenance.ts
    comparison/
      # follow-up slice
      artifact-revision.ts
      change-comparison.ts
      decide-comparison-mode.ts
    diagnostics/
      tracking-diagnostic.ts

  application/
    ports/
      inbound/
        get-work-history.ts
        trace-evidence.ts
        trace-publication.ts
        compare-evidence.ts
      outbound/
        report-trace-reader.ts
        hierarchy-relation-inspector.ts
        artifact-revision-reader.ts
        artifact-comparator.ts
        tracking-index-repository.ts
    use-cases/
      get-work-history-use-case.ts
      trace-evidence-use-case.ts
      trace-publication-use-case.ts
      compare-evidence-use-case.ts

  adapters/
    inbound/
      local/
        # follow-up slice
        create-provenance-dispatcher.ts
      http/
        # optional remote delivery adapter
        provenance-query-controller.ts
    outbound/
      engine/
        create-engine-hierarchy-relation-inspector.ts
      report/
        report-trace-reader.ts
        map-report-trace.ts
      artifact/
        # follow-up slice
        inline-artifact-revision-reader.ts
        git-artifact-revision-reader.ts
        text-artifact-comparator.ts
      memory/
        # add when graph caching is needed
        in-memory-tracking-index-repository.ts

  composition/
    create-provenance-service.ts

  fitness/
    provenance-fitness.mjs
```

현재는 `domain/graph/`, `domain/provenance/`, `trace-evidence`,
`trace-publication`, 로컬 Report adapter, composition root가 구현되어 있다.
`domain/history/`, `domain/comparison/`, inbound local dispatcher, artifact adapter와
메모리 index는 후속 수직 슬라이스에서 추가한다. HTTP와 Git adapter는 실제 배포
경계와 revision 저장 방식이 확정된 뒤 추가한다.

## Domain Graph

Tracker는 Report의 `TraceGraph`를 직접 domain type으로 사용하지 않는다. 서비스 간
경계를 유지하기 위해 outbound Report adapter가 Tracker graph로 변환한다.

```ts
type TrackingGraph = {
  nodesById: Record<string, TrackingNode>;
  links: TrackingLink[];
  outgoingByNodeId: Record<string, TrackingLink[]>;
  incomingByNodeId: Record<string, TrackingLink[]>;
};
```

이 작은 변환 계층은 중복이 아니라 anti-corruption boundary다. Report graph가
확장되거나 원격 API DTO로 바뀌어도 Tracker의 탐색 규칙은 유지된다.

### Nodes

초기 Tracker 정점은 Report 정점과 의미를 맞춘다.

| Kind | ID Example | Purpose |
| --- | --- | --- |
| `mission` | `mission:mission-payment` | 작업 묶음과 이전 Mission lineage |
| `goal` | `goal:goal-recovery-ui` | 사용자가 확인하는 작업 목표 |
| `workflow_snapshot` | `workflow:snapshot-002:workflow-ui` | 제출 시점의 workflow 상태 |
| `step_snapshot` | `step:snapshot-002:design-review` | 실행 순서와 agent 작업 단위 |
| `prompt_run` | `prompt-run:run-023` | Agent 판단에 사용된 prompt 실행 |
| `adjustment` | `adjustment:adjust-ui-004` | 사용자 의견 조정 요청 |
| `feedback` | `feedback:feedback-011` | 사용자 또는 팀원의 검토 의견 |
| `decision` | `decision:decision-007` | 최종 선택과 근거 |
| `evidence` | `evidence:wireframe-v03` | 문서, 코드, 이미지, diff 등 결과 자료 |
| `publication` | `publication:pdf-v15` | GitHub, PDF, Notion 배포 결과 |

Tracker 정점에는 전체 Report 도메인 객체를 넣지 않는다. 탐색에 필요한 ID와 최소
메타데이터만 유지하고, 상세 내용은 `ReportTraceReader`에서 받은 snapshot의 lookup
table 또는 별도 outbound port로 읽는다.

### Links

| Link | Direction | Meaning |
| --- | --- | --- |
| `contains` | parent -> child | Mission, Goal, workflow, step 계층 |
| `derived_from` | current mission -> previous mission | 이전 Mission을 이어받음 |
| `follows` | previous step -> next step | workflow step 실행 순서 |
| `uses_prompt` | step -> prompt run | step에서 사용한 prompt 실행 |
| `raised_during` | step -> adjustment | step 도중 의견 조정 요청 발생 |
| `responds_to` | feedback -> adjustment | feedback이 adjustment에 답변 |
| `resolved_by` | adjustment -> decision | adjustment를 decision으로 확정 |
| `produced` | step 또는 adjustment -> evidence | 결과 근거 생성 |
| `published_as` | evidence -> publication | 결과 근거를 외부 배포에 포함 |

### Hierarchy Constraint

Tracker는 graph를 받을 때 구조 제약을 다시 검사한다.

```txt
mission
  -> goal
    -> workflow_snapshot
      -> step_snapshot
```

`contains`는 위 구조 외의 연결을 허용하지 않는다. provenance 링크는 계층 링크가
아니므로 별도로 순회한다.

Report가 `engine/graph`에서 복사한 `SnapshotHierarchy`도 유지한다.

```ts
type SnapshotHierarchy = {
  rootId: string;
  parentId: string | null;
  depth: number;
  path: string[];
};
```

이 값은 Active DOCS 전체 graph 복사본이 아니다. 완료 시점 Mission과 Goal의 소속을
검증하기 위한 최소 사실이다.

Tracker domain은 `parentId`, `depth`, `rootId`, `path` 비교를 직접 구현하지 않는다.
`TrackingHierarchyRelationInspector` outbound port를 호출하고,
`adapters/outbound/engine/create-engine-hierarchy-relation-inspector.ts`가
`engine/graph`의 `createHierarchyRelationInspector()`에 연결한다.

```txt
validateTrackingGraph()
  -> TrackingHierarchyRelationInspector port
  -> adapters/outbound/engine
  -> engine/graph createHierarchyRelationInspector()
```

Tracker에 남는 규칙은 Tracker graph에만 해당하는 내용이다.

- `contains`가 `mission -> goal -> workflow_snapshot -> step_snapshot` 순서인가
- 관계 type별 시작 정점과 대상 정점 종류가 올바른가
- workflow snapshot과 step snapshot의 `snapshotId`가 일치하는가

## History Model

그래프 정점과 간선은 기계적인 탐색에 적합하다. 화면은 사람이 읽을 수 있는 timeline이
필요하다. Tracker domain은 graph를 `WorkHistory`로 투영한다.

```ts
type WorkHistory = {
  subject: HistorySubject;
  entries: HistoryEntry[];
  diagnostics: TrackingDiagnostic[];
};

type HistorySubject =
  | { kind: 'mission'; missionId: string }
  | { kind: 'goal'; goalId: string }
  | { kind: 'workflow'; workflowId: string }
  | { kind: 'step'; stepId: string };

type HistoryEntry = {
  id: string;
  occurredAt?: string;
  kind:
    | 'snapshot_captured'
    | 'prompt_run_used'
    | 'adjustment_requested'
    | 'feedback_recorded'
    | 'decision_recorded'
    | 'evidence_produced'
    | 'publication_completed';
  nodeId: string;
  relatedNodeIds: string[];
  summary: string;
};
```

`HistoryEntry`는 원본 사건을 대체하지 않는다. 화면을 위한 projection이다. 시간순
정렬에는 graph node ID를 사용하지 않고 Report event sequence 또는
`WorkSnapshot.capturedAt`을 사용한다.

## Provenance Paths

특정 결과물이 만들어진 이유를 설명하려면 역방향 탐색이 필요하다.

```ts
type ProvenancePath = {
  origin: string;
  target: string;
  nodes: TrackingNode[];
  links: TrackingLink[];
  truncated: boolean;
};
```

예를 들어 `output.jsx`의 결제 실패 복구 시안은 다음 경로로 설명할 수 있다.

```txt
publication:pdf-v15
  <-[published_as]- evidence:recovery-ui-v03
  <-[produced]- adjustment:choose-recovery-layout
  <-[raised_during]- step:snapshot-002:design-review
  <-[contains]- workflow:snapshot-002:workflow-ui
  <-[contains]- goal:goal-recovery-ui
  <-[contains]- mission:mission-payment
```

사용자가 "왜 이 after 시안이 선택되었는가?"를 묻는다면 adjustment 주변의
`feedback -> adjustment -> decision` 관계를 함께 확장한다.

```txt
feedback:frontend-loading-state
  -[responds_to]->
adjustment:choose-recovery-layout
  -[resolved_by]->
decision:use-inline-recovery
```

## Before-After And Diff

비교 기능은 evidence 종류에 따라 표현만 달라진다. provenance 탐색은 동일하다.

```ts
type ArtifactRevision = {
  ref: string;
  mediaType?: string;
  revision?: string;
  label?: string;
  content?: string;
  previewUrl?: string;
};

type ChangeComparison =
  | {
      mode: 'before_after';
      before?: ArtifactRevision;
      after?: ArtifactRevision;
    }
  | {
      mode: 'unified_diff';
      before?: ArtifactRevision;
      after?: ArtifactRevision;
      patch: string;
    }
  | {
      mode: 'summary';
      before?: ArtifactRevision;
      after?: ArtifactRevision;
      changedItems: string[];
      summary: string;
    };
```

### Comparison Mode

| Evidence | Default Mode | Screen Example |
| --- | --- | --- |
| `design`, `image`, `before_after` | `before_after` | 이전 시안과 채택 시안 나란히 보기 |
| `code`, `diff`, `document`, `text` | `unified_diff` | 코드 또는 문서 patch |
| `test_case` | `summary` | 추가, 삭제, 상태 변경된 테스트 목록 |
| `link` | `summary` | 외부 링크와 변경 설명 |

화면은 사용자가 mode를 전환할 수 있다. `output.jsx`의 코드 결과물은 이미 `Diff`와
`요약` 전환을 제공한다. Tracker는 이 두 표현을 같은 evidence에서 계산하도록 한다.

### Revision References

정확한 비교를 위해 ref는 불변 주소를 가리켜야 한다.

```txt
git://repo/payments/processor.ts?commit=<sha>
object://bucket/design/recovery-ui-v03.png?etag=<etag>
inline://report/<reportId>/evidence/<evidenceId>/before
```

브랜치 이름, mutable URL, 최신 파일 경로만 보존하면 과거 before 상태가 바뀔 수 있다.
초기 프로토타입은 `preview`, `beforeRef`, `afterRef`가 부족한 경우 진단을 반환하고
가능한 범위에서 summary로 낮춰서 보여준다.

## Inbound Ports

Tracker는 화면 이름이 아니라 사용자가 묻는 질문을 기준으로 inbound port를 정의한다.

```ts
interface GetWorkHistory {
  execute(query: {
    reportId: string;
    subject:
      | { kind: 'mission'; missionId: string }
      | { kind: 'goal'; goalId: string }
      | { kind: 'workflow'; workflowId: string }
      | { kind: 'step'; stepId: string };
  }): Promise<WorkHistory>;
}

interface TraceEvidence {
  execute(query: {
    reportId: string;
    evidenceId: string;
  }): Promise<ProvenancePath[]>;
}

interface TracePublication {
  execute(query: {
    reportId: string;
    publicationId: string;
  }): Promise<ProvenancePath[]>;
}

interface CompareEvidence {
  execute(query: {
    reportId: string;
    evidenceId: string;
    mode?: 'auto' | 'before_after' | 'unified_diff' | 'summary';
  }): Promise<ChangeComparison>;
}
```

`getOutputPage`, `getSharePage`, `getWorkspacePage`처럼 페이지별 port를 만들지 않는다.
화면 adapter가 필요한 질의를 조합한다.

## Outbound Ports

application use-case가 외부에서 필요로 하는 기능만 capability로 추상화한다.

```ts
interface ReportTraceReader {
  read(reportId: string): Promise<ReportTraceSnapshot | undefined>;
}

interface TrackingHierarchyRelationInspector {
  inspect(input: InspectTrackingHierarchyRelationInput): TrackingDiagnostic[];
}

interface ArtifactRevisionReader {
  read(ref: string): Promise<ArtifactRevision | undefined>;
}

interface ArtifactComparator {
  compare(input: {
    before?: ArtifactRevision;
    after?: ArtifactRevision;
    mode: 'before_after' | 'unified_diff' | 'summary';
  }): Promise<ChangeComparison>;
}

interface TrackingIndexRepository {
  read(reportId: string): Promise<TrackingIndexRecord | undefined>;
  save(record: TrackingIndexRecord): Promise<void>;
}
```

`ReportTraceReader`는 기술 이름이 아니라 Tracker가 필요한 읽기 capability다. 초기
adapter는 로컬 `services/reporting` 모듈을 호출하고, 독립 서비스 전환 뒤에는 HTTP,
gRPC, pub/sub projection adapter로 교체할 수 있다.

## Use Cases

### Get Work History

```txt
GetWorkHistory.execute(query)
  -> ReportTraceReader.read(reportId)
  -> map Report snapshot into TrackingGraph
  -> validateTrackingGraph(graph, hierarchyRelationInspector.inspect)
  -> projectWorkHistory(graph, subject)
  -> sort by event sequence or capturedAt
  -> WorkHistory
```

이 질의는 `workspace.jsx`와 `share.jsx`에서 사용한다.

### Trace Evidence

```txt
TraceEvidence.execute(query)
  -> load TrackingGraph
  -> find evidence node
  -> walk incoming produced links
  -> walk incoming raised_during / contains links
  -> expand feedback and decision around adjustment
  -> ProvenancePath[]
```

이 질의는 결과물이 어느 Goal, workflow step, 조정 요청에서 나왔는지 설명한다.

### Trace Publication

```txt
TracePublication.execute(query)
  -> find publication node
  -> walk incoming published_as links
  -> trace each evidence origin
  -> ProvenancePath[]
```

GitHub, PDF, Notion에 포함된 결과물이 어떤 결정에 근거했는지 확인할 때 사용한다.

### Compare Evidence

```txt
CompareEvidence.execute(query)
  -> load evidence detail
  -> decideComparisonMode(evidence.kind, requestedMode)
  -> ArtifactRevisionReader.read(beforeRef)
  -> ArtifactRevisionReader.read(afterRef)
  -> ArtifactComparator.compare(...)
  -> ChangeComparison
```

이 질의는 `output.jsx`의 디자인 before-after와 코드 diff·요약 표현을 지원한다.

## Traversal Rules

탐색기는 모든 간선을 무차별적으로 따라가지 않는다. 질의별 허용 간선을 명시한다.

| Query | Direction | Allowed Links |
| --- | --- | --- |
| Mission hierarchy | outgoing | `contains` |
| Workflow sequence | outgoing | `contains`, `follows` |
| Previous Mission lineage | outgoing | `derived_from` |
| Evidence origin | incoming | `produced`, `raised_during`, `contains` |
| Adjustment discussion | incoming + outgoing | `raised_during`, `responds_to`, `resolved_by` |
| Publication sources | incoming | `published_as`, `produced` |

공통 순회기는 다음 옵션을 받는다.

```ts
type TraversalPolicy = {
  direction: 'incoming' | 'outgoing' | 'both';
  allowedLinks: TrackingLink['type'][];
  maxDepth: number;
};
```

`maxDepth`와 방문 집합을 반드시 사용한다. Report validation이 순환을 막더라도 외부
adapter나 과거 schema에서 잘못된 입력이 들어올 수 있기 때문이다.

## Read Index

초기 버전은 질의 시 Report를 읽고 graph를 만드는 방식으로 충분하다.

```txt
query
  -> read Report
  -> map TrackingGraph
  -> traverse
```

Report 수와 graph 크기가 커지면 Tracker 전용 read index를 추가한다.

```ts
type TrackingIndexRecord = {
  reportId: string;
  sourceRevision: number;
  graph: TrackingGraph;
  projectedAt: string;
};
```

index는 캐시이므로 삭제 후 재생성할 수 있어야 한다. 원본 Report event를 Tracker
저장소로 복사하여 또 다른 event source처럼 다루지 않는다.

### Refresh Strategy

1. 로컬 sidecar 단계에서는 질의 시 Report revision을 비교하고 stale index만 다시
   계산한다.
2. Report 서비스 분리 뒤에는 `report.updated` integration event를 받아 해당
   `reportId`만 재계산한다.
3. 메시지 전달 실패에 대비해 주기적인 revision reconciliation을 둔다.
4. index schema가 바뀌면 전체 index를 폐기하고 Report에서 다시 만든다.

## Diagnostics

Tracker는 불완전한 과거 데이터를 숨기지 않고 진단을 함께 반환한다.

| Code | Meaning |
| --- | --- |
| `tracker.report_not_found` | 요청한 Report가 없음 |
| `tracker.node_not_found` | 탐색 시작 정점이 없음 |
| `tracker.link_from_missing` | 간선의 시작 정점이 없음 |
| `tracker.link_to_missing` | 간선의 대상 정점이 없음 |
| `tracker.link_relationship_invalid` | 간선 type이 허용하지 않는 정점 관계 |
| `tracker.hierarchy_parent_invalid` | snapshot 부모 ID 불일치 |
| `tracker.hierarchy_depth_invalid` | snapshot depth 불일치 |
| `tracker.hierarchy_root_invalid` | snapshot root 불일치 |
| `tracker.hierarchy_path_invalid` | snapshot breadcrumb 불일치 |
| `tracker.step_snapshot_invalid` | Workflow와 step의 snapshot ID가 일치하지 않음 |
| `tracker.traversal_depth_exceeded` | 순회 최대 깊이를 초과 |
| `tracker.revision_ref_missing` | before 또는 after ref가 없음 |
| `tracker.revision_unavailable` | ref가 가리키는 revision을 읽을 수 없음 |
| `tracker.comparison_mode_unsupported` | evidence와 비교 mode 조합을 지원하지 않음 |
| `tracker.index_stale` | 저장된 read index가 Report revision보다 오래됨 |

before 또는 after가 없는 경우 전체 화면을 실패시키지 않는다. provenance와 가능한
summary를 반환하고, 비교 영역에 진단을 표시한다.

## Screen Integration

### Workspace

`workspace.jsx`는 진행 중인 Goal과 step을 중심으로 다음 정보를 사용한다.

- step별 output
- prompt adjustment 요청
- 선택지, QA 검토, 코멘트
- 이전 작업 결과를 참조하는 context

Tracker는 Goal 또는 step의 `WorkHistory`를 반환하고, Report dispatcher는 계속 상태
변경을 담당한다. 화면에서 읽기와 쓰기를 섞지 않는다.

```txt
read history     -> Tracker
record feedback  -> Report dispatcher
accept decision  -> Report dispatcher
```

### Share

`share.jsx`는 팀원이 확인할 수 있는 Goal별 검토 이력이 필요하다.

- Goal 진행 상태
- feedback quote와 본문
- adjustment와 연결된 답글
- unresolved / resolved 상태
- 선택 결과와 근거

Tracker는 Goal history와 adjustment discussion을 읽고, feedback 작성과 해결은 Report
command로 보낸다.

### Output

`output.jsx`는 Tracker의 비교 질의를 가장 많이 사용한다.

- 디자인 결과: `before_after`
- 코드 결과: `unified_diff` 또는 `summary`
- 검토 결과: adjustment, feedback, decision provenance
- 외부 저장 결과: publication source trace

AI 코멘트는 비교 결과 그 자체가 아니다. 추후 AI 요약을 추가할 때에도 Tracker가
계산한 provenance와 비교 DTO를 입력으로 전달하고, 생성된 요약은 별도 evidence 또는
publication 내용으로 기록한다.

## Implementation Order

1. `domain/graph/`에 Tracker graph, adjacency index, validation, 제한 순회기를 작성한다.
2. `adapters/outbound/report/`에 현재 `services/reporting`의 `TraceGraph`, `Report`,
   `revision`을 Tracker snapshot으로 바꾸는 adapter를 작성한다.
3. `trace-evidence`, `trace-publication` use-case를 구현해 provenance 경로부터
   검증한다.
4. `domain/history/`와 `get-work-history` use-case를 구현해 Mission, Goal, step
   timeline을 제공한다.
5. inline preview를 읽는 `ArtifactRevisionReader`와 text comparator를 작성한다.
6. `compare-evidence` use-case에 `before_after`, `unified_diff`, `summary` mode를
   추가한다.
7. 로컬 dispatcher를 작성해 프로토타입 화면에서 Tracker를 호출한다.
8. graph 크기와 조회 빈도가 커진 뒤에만 `TrackingIndexRepository`를 연결한다.
9. 독립 배포가 필요해지면 HTTP inbound adapter와 원격 Report outbound adapter를
   추가한다.

## Testing Strategy

### Domain Tests

- 올바른 `contains` 계층만 허용하는지 검사한다.
- outgoing, incoming adjacency가 동일한 links에서 계산되는지 검사한다.
- 방문 집합이 cycle을 차단하는지 검사한다.
- evidence에서 Mission까지 provenance를 역방향으로 찾는지 검사한다.
- adjustment 주변 feedback과 decision을 확장하는지 검사한다.
- evidence kind별 기본 comparison mode를 검사한다.

### Use-Case Tests

- fake `ReportTraceReader`로 Goal timeline을 계산한다.
- 존재하지 않는 evidence를 요청하면 진단을 반환한다.
- before ref가 없을 때 summary fallback을 반환한다.
- `TracePublication`이 여러 evidence provenance를 모두 반환한다.
- stale read index를 감지하면 graph를 다시 계산한다.

### Adapter Tests

- Report `TraceGraph`를 Tracker graph로 손실 없이 매핑한다.
- Report revision이 Tracker index의 `sourceRevision`으로 전달되는지 검사한다.
- Git adapter를 추가할 때 commit SHA와 file path로 정확한 내용을 읽는지 검사한다.
- text comparator가 문서와 코드의 줄 단위 diff를 안정적으로 생성하는지 검사한다.

### Fitness Rules

`fitness/provenance-fitness.mjs`에는 다음 경계를 고정한다.

- `domain/`은 `services/reporting`, framework, storage adapter를 import하지 않는다.
- application use-case는 concrete Report adapter와 Git adapter를 import하지 않는다.
- Provenance validator는 snapshot breadcrumb 비교를 직접 구현하지 않는다.
- outbound engine adapter만 `engine/graph` hierarchy inspector를 연결한다.
- event journal 구현을 Tracker domain 안에 두지 않는다.
- 모든 graph 순회는 adjacency index와 traversal policy를 사용한다.
- page 이름을 가진 application port를 만들지 않는다.
- root에는 `index.ts`, `README.md`만 둔다.

## Open Decisions

구현 전에 다음 항목은 실제 저장 방식과 함께 확정해야 한다.

| Decision | Recommendation |
| --- | --- |
| Report와 Provenance의 초기 연결 | 같은 프로세스의 로컬 Report adapter |
| 독립 서비스 전환 시 연결 | Report integration event + revision reconciliation |
| 코드 revision 주소 | repository, commit SHA, file path 조합 |
| 디자인 revision 주소 | immutable object key 또는 versioned URL |
| 문서 revision 주소 | sidecar snapshot ID 또는 content hash |
| 대용량 diff 저장 | Provenance 계산 결과 캐시, 원본은 외부 artifact storage |
| AI 요약 저장 | provenance를 입력으로 생성하고 Report evidence로 기록 |

## Summary

`services/reporting`는 작업 중 발생한 사실과 결과 자료를 보존한다. `services/provenance`는
그 사실을 그래프로 탐색하여 Mission lineage, Goal timeline, adjustment 논의,
evidence provenance, publication source, before-after와 diff를 읽기 모델로 제공한다.

핵심 규칙은 간단하다.

```txt
Report event journal = source of truth
Report TraceGraph     = upstream preprocessing
Tracking graph        = service boundary normalization
Tracking history      = screen-oriented read projection
Tracking index        = rebuildable cache
```

이 구분을 유지하면 현재 로컬 프로토타입에서 시작해도, 이후 Report와 Provenance를 별도
서비스로 분리하거나 Git, object storage, database adapter를 추가할 때 도메인 탐색
로직을 다시 작성하지 않아도 된다.
