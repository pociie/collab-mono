# Team

`features/team-collaboration`은 Collab의 팀 조직 컨텍스트, 프로젝트 설정 컨텍스트, 에이전트 협업 하네스 설정을 담당한다.

**담당:** 팀 구성원 관리 · 프로젝트 배속 · 저장소·지식 소스 연결 · 에이전트·작업 범주 활성화 · 에이전트 협업 플로우 · 품질 지표 · 실행 환경 설정

**담당하지 않음:**

| 책임 | 담당 모듈 |
|---|---|
| 미션 생명주기, 문서·목표 워크스페이스 | `features/workspace-model` |
| 에이전트 정의·지침·스킬·품질 개선 루프 | `features/agent-runtime` |
| 채팅 채널·AI 실행 | `features/conversation` |
| 개인 프리셋 (모델 라이선스, 담당 작업 범위) | `features/agent-runtime` (personal tier) |

> **`features/agent-runtime`와의 경계**  
> `features/agent-runtime` — 에이전트가 무엇을 어떻게 수행하는가 (정의·지침·스킬)  
> `features/team-collaboration` — 이 팀에서 어떤 에이전트가 활성화되어 있는가, 에이전트 간 협업 플로우를 어떻게 설정하는가

---

## 협력 구조

4개의 독립된 협력으로 기능을 분해한다.

```
┌──────────────────────────────────┐
│        구성 (Formation)           │
│  팀 결성 · 구성원 등록 · 역할 관리  │
│  커스텀 작업 범주 관리              │
└────────────────┬─────────────────┘
                 │ Team AR
                 ▼
┌──────────────────────────────────┐
│        편성 (Enrollment)          │
│  프로젝트 배속 · 생명주기 관리      │
└────────────────┬─────────────────┘
                 │ Project AR
                 ▼
┌──────────────────────────────────┐
│        연결 (Connection)          │
│  저장소 연결 (docs/code/domain)   │
│  지식 소스 · 에이전트 · 작업 범주  │
└──────────────────────────────────┘

┌──────────────────────────────────┐
│        하네스 (Harness)           │  ← teamId로 Team AR 참조
│  에이전트 협업 플로우              │
│  품질 지표 · 실행 환경 설정         │
└──────────────────────────────────┘
         ↑ (ID 참조 — domain import 없음)
   features/agent-runtime: AgentDefinition ID, WorkArea ID
```

| # | 협력 | 핵심 AR | 변경 주체 |
|---|---|---|---|
| 1 | 구성 | Team | 팀 정체성·구성원 불변식 |
| 2 | 편성 | Project | 프로젝트 배속·보관 |
| 3 | 연결 | Project (Connection·Activation 영역) | 저장소·에이전트·지식 소스 |
| 4 | 하네스 | HarnessConfig | 협업 플로우·품질 게이트·실행 환경 |

---

## 도메인 언어 지침

| ❌ 기술 용어 | ✅ 도메인 용어 |
|---|---|
| `create team` | `teamFounded` |
| `add member` | `memberEnrolled` |
| `remove member` | `memberDeparted` |
| `change role` | `roleReassigned` |
| `archive team` | `teamArchived` |
| `add work area` | `workAreaAdded` |
| `remove work area` | `workAreaRemoved` |
| `create project` | `projectEnrolled` |
| `archive project` | `projectArchived` |
| `connect repo` | `repositoryConnected` |
| `disconnect repo` | `repositoryDisconnected` |
| `attach file` | `knowledgeSourceAttached` |
| `detach file` | `knowledgeSourceDetached` |
| `activate agent` | `agentActivated` |
| `deactivate agent` | `agentDeactivated` |
| `enable area` | `workAreaEnabled` |
| `disable area` | `workAreaDisabled` |
| `set flow` | `collaborationFlowConfigured` |
| `remove flow` | `collaborationFlowRemoved` |
| `toggle metric` | `qualityMetricToggled` |
| `update settings` | `executionSettingsUpdated` |

---

## 기능 요구사항

프로토타입(`apps/web/workspace/Collab/`)에서 도출한 기능 요구사항이다.

### FR-T: 구성 (Formation)

| ID | 요구사항 | UI 근거 |
|---|---|---|
| FR-T1 | 팀 결성 (name, handle, color, language) | `shell.jsx` TeamSwitcher · TEAM_ACCOUNTS |
| FR-T2 | 구성원 등록 (role: owner/member/observer, title: 직함) | `shell.jsx` TEAM_ACCOUNTS.role |
| FR-T3 | 구성원 이탈 (유일한 owner 이탈 방지) | 도메인 불변식 |
| FR-T4 | 역할 재배정 (owner 최소 1명 유지) | 도메인 불변식 |
| FR-T5 | 팀 보관 | 도메인 불변식 |
| FR-T6 | 커스텀 작업 범주 추가 (label, desc) | `preset.jsx` WorkAreaGrid — "작업 범주 추가" |
| FR-T7 | 커스텀 작업 범주 제거 | `preset.jsx` WorkAreaGrid |

### FR-P: 편성 (Enrollment)

| ID | 요구사항 | UI 근거 |
|---|---|---|
| FR-P1 | 프로젝트 배속 (name, color, description) | `shell.jsx` PROJECTS — accent 색상 포함 |
| FR-P2 | 프로젝트 보관 | 도메인 불변식 |

### FR-C: 연결 (Connection)

| ID | 요구사항 | UI 근거 |
|---|---|---|
| FR-C1 | 저장소 연결 (purpose: docs/code/domain, provider, target, path, syncMode) | `preset.jsx` TeamRepositorySettings |
| FR-C2 | 저장소 연결 해제 | `preset.jsx` "연결 해제" 버튼 |
| FR-C3 | 지식 소스 첨부 (name, origin, ref) | `preset.jsx` DOMAIN_FILES_INIT |
| FR-C4 | 지식 소스 제거 | `preset.jsx` 지식 소스 행 삭제 |
| FR-C5 | 에이전트 활성화 (agentId 참조, ID만 저장) | `preset.jsx` TEAM_AGENTS_INIT |
| FR-C6 | 에이전트 비활성화 | `preset.jsx` |
| FR-C7 | 작업 범주 활성화 (built-in + custom 모두) | `preset.jsx` WorkAreaGrid 토글 |
| FR-C8 | 작업 범주 비활성화 | `preset.jsx` WorkAreaGrid 토글 |

### FR-H: 하네스 (Harness)

| ID | 요구사항 | UI 근거 |
|---|---|---|
| FR-H1 | 에이전트 협업 플로우 설정 (from, to, trigger, handoff, reviewGate, conflictRule, autoShare) | `preset.jsx` HARNESS_COLLAB_INIT |
| FR-H2 | 협업 플로우 실행 제한 설정 (triggerLimit, contextLimit, maxSessionWait, maxCoordination) | `preset.jsx` FlowLimitField |
| FR-H3 | 자동 전달 토글 (autoShare) | `preset.jsx` HarnessFlowCard toggle |
| FR-H4 | 품질 지표 활성화/비활성화 (gate: Correctness/HarnessBehavior/Efficiency/Safety 기준) | `preset.jsx` HARNESS_METRIC_CATALOG |
| FR-H5 | 실행 환경 설정 (런타임, formatter, semicolons, import 순서) | `preset.jsx` HARNESS_SECTIONS — 실행 환경 |
| FR-H6 | 산출물 형식 설정 (PRD 템플릿, API 스펙 형식, 한/영 혼용) | `preset.jsx` HARNESS_SECTIONS — 산출물 형식 |
| FR-H7 | AI 판단 게이트 설정 (결정 자동화 수준, 결정 만료 시간) | `preset.jsx` HARNESS_SECTIONS — AI 판단 게이트 |
| FR-H8 | 커뮤니케이션 설정 (요청 스타일, 결과물 형식, 상세도, 실행 전 확인, 대안 제시) | `preset.jsx` COMM_ROWS |

---

## Structure

```
features/team-collaboration/
  package.json      # @collab/feature-team
  tsconfig.json
  index.ts          # domain + application 공개 API (adapter 미포함)
  engine.ts         # Composition Root — use case 조립 + apps/services/team-api 진입점
  react.ts          # React adapter 팩토리 공개
  README.md

  domain/
    team/
      team.ts                  # Team AR + Membership Entity + WorkArea Entity
      team-role.ts             # MemberRole VO + TeamStatus VO
      team-policy.ts           # isOwner, memberOf, hasMinimumStaff, canEnrollMember
    project/
      project.ts               # Project AR
      project-status.ts        # ProjectStatus VO
      repository-connection.ts # RepositoryConnection Entity + RepositoryPurpose·Kind·SyncMode VO
      knowledge-source.ts      # KnowledgeSource Entity + KnowledgeSourceOrigin VO
      project-policy.ts        # isConfigurable, isAgentActive, isWorkAreaEnabled, hasConnection
    harness/
      harness-config.ts        # HarnessConfig AR
      collaboration-flow.ts    # AgentCollaborationFlow Entity + FlowLimits VO
      quality-metric.ts        # QualityMetric Entity + MetricGate·MetricModule VO
      execution-settings.ts    # ExecutionSettings VO + CommunicationSettings VO
      harness-policy.ts        # isFlowActive, isMetricEnabled, flowOf
    index.ts

  application/
    ports/
      inbound/
        # 구성 협력 (7)
        found-team.ts
        enroll-member.ts
        depart-member.ts
        reassign-role.ts
        archive-team.ts
        add-custom-work-area.ts
        remove-custom-work-area.ts
        # 편성 협력 (2)
        enroll-project.ts
        archive-project.ts
        # 연결 협력 (8)
        connect-repository.ts
        disconnect-repository.ts
        attach-knowledge-source.ts
        detach-knowledge-source.ts
        activate-agent.ts
        deactivate-agent.ts
        enable-work-area.ts
        disable-work-area.ts
        # 하네스 협력 (5)
        configure-collaboration-flow.ts
        remove-collaboration-flow.ts
        toggle-quality-metric.ts
        update-execution-settings.ts
        update-communication-settings.ts
      outbound/
        team-repository.ts
        project-repository.ts
        harness-config-repository.ts
        agent-reader.ts
        event-publisher.ts              # 도메인 이벤트 발행 (TeamFounded, ProjectEnrolled 등)
        harness-metric-catalog-reader.ts # features/agent-runtime 지표 카탈로그 읽기 (ACL)
    use-cases/
      # inbound ports와 1:1 대응 (22개)
    index.ts

  adapters/
    inbound/
      react/
        team/
          team-identity-panel.tsx
          member-roster-panel.tsx
          member-roster-item.tsx
          team-badge.tsx
          work-area-grid.tsx           # built-in + 커스텀 범주 추가
        project/
          project-list-panel.tsx
          project-card.tsx
          project-settings-panel.tsx
        connection/
          repository-connection-list.tsx
          repository-connection-card.tsx
          knowledge-source-list.tsx
          knowledge-source-item.tsx
        activation/
          agent-activation-list.tsx
          work-area-selector.tsx
        harness/
          collaboration-flow-list.tsx
          harness-flow-card.tsx        # FlowLimitField + autoShare 토글
          quality-metric-grid.tsx
          execution-settings-panel.tsx
          communication-settings-panel.tsx
        team-ui-action.ts
    outbound/
      in-memory/
        in-memory-team-repository.ts
        in-memory-project-repository.ts
        in-memory-harness-config-repository.ts
      agent-acl/
        create-agent-reader.ts         # features/agent-runtime AgentDefinition → AgentSummary
        create-harness-metric-catalog-reader.ts  # features/agent-runtime 지표 카탈로그 → MetricCatalogEntry

  fitness/
    team-fitness.mjs
  test/
    team-policy.test.ts
    project-policy.test.ts
    harness-policy.test.ts
    enroll-member-use-case.test.ts
    depart-member-use-case.test.ts
    connect-repository-use-case.test.ts
    activate-agent-use-case.test.ts
    configure-collaboration-flow-use-case.test.ts
    toggle-quality-metric-use-case.test.ts
```

---

## Domain Elements

### Aggregate 1 — Team

#### `domain/team/team-role.ts`

```typescript
export type MemberRole = 'owner' | 'member' | 'observer';
// owner    — 팀 설정·구성원 관리 전권. 최소 1명 유지 (hasMinimumStaff 불변식)
// member   — 일반 작업 참여 권한
// observer — 읽기 전용

export type TeamStatus = 'active' | 'archived';
```

#### `domain/team/team.ts`

```typescript
export type Membership = {
  readonly userId: string;
  readonly role: MemberRole;
  readonly title?: string;   // 직함: "Product Designer", "API Reviewer" (권한과 무관)
  readonly enrolledAt: Date;
};

export type WorkArea = {
  readonly id: string;
  readonly label: string;    // "기획 · Plan"
  readonly desc: string;
};
// Team이 직접 정의한 커스텀 작업 범주.
// built-in 작업 범주(features/agent-runtime WorkArea)는 ID로만 참조한다.

export type Team = {
  readonly id: string;
  readonly name: string;
  readonly handle: string;          // 짧은 표시명: "PT", "PA"
  readonly color?: string;          // 팀 대표 색상 (#hex)
  readonly language?: string;       // 팀 주 사용 언어: "한국어", "English"
  readonly status: TeamStatus;
  readonly memberships: ReadonlyArray<Membership>;
  readonly customWorkAreas: ReadonlyArray<WorkArea>;
};

export const teamFounded = (
  id: string, name: string, handle: string, founderUserId: string,
  options?: { color?: string; language?: string },
): Team

export const memberEnrolled = (team: Team, userId: string, role: MemberRole, enrolledAt: Date): Team
// 불변식: 이미 구성원이면 MemberAlreadyEnrolledError

export const memberDeparted = (team: Team, userId: string): Team
// 불변식: 유일한 owner 이탈 → SoleOwnerDepartureError

export const roleReassigned = (team: Team, userId: string, role: MemberRole): Team
// 불변식: 마지막 owner 역할 변경 → SoleOwnerDepartureError

export const teamArchived = (team: Team): Team
// 이미 archived면 no-op

export const workAreaAdded = (team: Team, id: string, area: Omit<WorkArea, 'id'>): Team
// 불변식: 같은 id 이미 있으면 WorkAreaAlreadyExistsError

export const workAreaRemoved = (team: Team, areaId: string): Team
// 불변식: 없는 areaId면 WorkAreaNotFoundError
```

#### `domain/team/team-policy.ts`

```typescript
export const isOwner = (team: Team, userId: string): boolean
export const memberOf = (team: Team, userId: string): Membership | undefined
export const hasMinimumStaff = (team: Team): boolean
export const canEnrollMember = (team: Team, userId: string): boolean
```

---

### Aggregate 2 — Project

#### `domain/project/repository-connection.ts`

```typescript
export type RepositoryPurpose = 'docs' | 'code' | 'domain';
// docs   — 문서형 산출물 (PRD, 회의록, Output 리포트): Notion / GitHub / Confluence
// code   — 코드·기술 문서 (API 스펙, ADR, PR diff): GitHub / GitLab / Bitbucket
// domain — 도메인 지식 (유비쿼터스 언어, 아키텍처 결정): Notion / Confluence / GitHub Wiki

export type RepositoryKind = 'github' | 'notion' | 'gitlab' | 'bitbucket' | 'confluence' | 'github-wiki' | 'other';

export type SyncMode = 'bidirectional' | 'pr-creation' | 'read-only' | 'manual';

export type RepositoryConnection = {
  readonly id: string;
  readonly purpose: RepositoryPurpose;
  readonly kind: RepositoryKind;
  readonly label: string;
  readonly target: string;       // "pebble-app/spec", "Pebble v2 / Product Docs"
  readonly path?: string;        // "main · docs/payments", "PRDs · Mission Reports"
  readonly syncMode: SyncMode;
  readonly connectedAt: Date;
};

export const repositoryConnected = (
  project: Project, id: string,
  conn: Omit<RepositoryConnection, 'id' | 'connectedAt'>,
  connectedAt: Date,
): Project
// 불변식: archived → ConfigurationFrozenError

export const repositoryDisconnected = (project: Project, connectionId: string): Project
// 불변식: 없는 connectionId → ConnectionNotFoundError
```

#### `domain/project/project.ts`

```typescript
export type Project = {
  readonly id: string;
  readonly teamId: string;
  readonly name: string;
  readonly description?: string;
  readonly color?: string;
  readonly status: ProjectStatus;
  readonly connections: ReadonlyArray<RepositoryConnection>;
  readonly knowledgeSources: ReadonlyArray<KnowledgeSource>;
  readonly activeAgentIds: ReadonlyArray<string>;       // features/agent-runtime AgentDefinition ID
  readonly activeWorkAreaIds: ReadonlyArray<string>;    // built-in WorkArea ID + custom WorkArea ID
  readonly createdAt: Date;
};

export const projectEnrolled = (id, teamId, name, createdAt, options?): Project
export const projectArchived = (project): Project

// 지식 소스
export const knowledgeSourceAttached = (project, id, source, attachedAt): Project
// 불변식: archived → ConfigurationFrozenError
export const knowledgeSourceDetached = (project, sourceId): Project

// 에이전트 활성화 (멱등성 보장)
export const agentActivated = (project, agentId): Project
// 불변식: archived → ConfigurationFrozenError
export const agentDeactivated = (project, agentId): Project

// 작업 범주 활성화 (멱등성 보장)
export const workAreaEnabled = (project, areaId): Project
// 불변식: archived → ConfigurationFrozenError
export const workAreaDisabled = (project, areaId): Project
```

#### `domain/project/project-policy.ts`

```typescript
export const isConfigurable = (project: Project): boolean
export const isAgentActive = (project: Project, agentId: string): boolean
export const isWorkAreaEnabled = (project: Project, areaId: string): boolean
export const hasConnection = (project: Project, purpose: RepositoryPurpose): boolean
export const connectionOf = (project: Project, connectionId: string): RepositoryConnection | undefined
export const knowledgeSourceOf = (project: Project, sourceId: string): KnowledgeSource | undefined
```

---

### Aggregate 3 — HarnessConfig

팀 단위 하네스 설정. 팀의 모든 프로젝트에 적용되는 에이전트 협업 규칙과 실행 환경을 관리한다.

#### `domain/harness/collaboration-flow.ts`

```typescript
export type FlowLimits = {
  readonly triggerLimit: string;      // "승인된 이벤트만", "항상 허용" 등
  readonly contextLimit: string;      // "최근 산출물 + 핵심 결정만", "32k tokens" 등
  readonly maxSessionWait: string;    // "4시간", "없음" 등
  readonly maxCoordination: string;   // "3회", "제한 없음" 등
};

export type AgentCollaborationFlow = {
  readonly id: string;
  readonly fromAgentId: string;    // features/agent-runtime AgentDefinition ID
  readonly toAgentId: string;
  readonly trigger: string;        // "PRD 섹션 승인 시"
  readonly handoff: string;        // "요구사항 + API 계약 + 보류 결정"
  readonly reviewGate: string;     // "코드 생성 전 확인"
  readonly conflictRule: string;   // "스펙 우선"
  readonly autoShare: boolean;
  readonly limits: FlowLimits;
};
```

#### `domain/harness/quality-metric.ts`

```typescript
export type MetricGate = 'Correctness' | 'HarnessBehavior' | 'Efficiency' | 'Safety';
export type MetricModule = 'DOCS' | 'MISSION' | 'GOAL' | 'WORKFLOW';

export type QualityMetric = {
  readonly id: string;
  readonly gate: MetricGate;
  readonly module: MetricModule;
  readonly label: string;         // "compile 오류 수"
  readonly warnCondition: string; // "≥ 1건"
  readonly enabled: boolean;
};
```

#### `domain/harness/execution-settings.ts`

```typescript
export type RuntimeEnvironment = 'ts5-node20' | 'ts4-node18' | 'js-node20' | 'python312';
export type ImportOrder = 'external-internal-relative' | 'alphabetical' | 'group-by-directory';
export type ApiSpecFormat = 'openapi31' | 'graphql-sdl' | 'markdown-table';

export type ExecutionSettings = {
  readonly runtime: RuntimeEnvironment;
  readonly formatterEnabled: boolean;
  readonly semicolons: boolean;
  readonly importOrder: ImportOrder;
  readonly prdTemplate: string;         // "Notion 표준 · 9 sections" 등
  readonly apiSpecFormat: ApiSpecFormat;
  readonly mixedLanguageAllowed: boolean;
  readonly decisionAutomation: string;  // "확신도 ≥ 85%" 등
  readonly decisionTimeout: string;     // "4시간" 등
};

export type CommunicationSettings = {
  readonly requestStyle: string;        // "자연어 (한국어)" 등
  readonly outputFormat: string;        // "Markdown" 등
  readonly detailLevel: string;         // "중간 (핵심 설명 포함)" 등
  readonly confirmBeforeExecute: boolean;
  readonly showAlternatives: boolean;
};
```

#### `domain/harness/harness-config.ts`

```typescript
export type HarnessConfig = {
  readonly id: string;
  readonly teamId: string;
  readonly flows: ReadonlyArray<AgentCollaborationFlow>;
  readonly metrics: ReadonlyArray<QualityMetric>;
  readonly execution: ExecutionSettings;
  readonly communication: CommunicationSettings;
};

export const harnessConfigInitialized = (id: string, teamId: string): HarnessConfig

export const collaborationFlowConfigured = (
  config: HarnessConfig, flow: AgentCollaborationFlow,
): HarnessConfig
// 같은 id 존재하면 교체, 없으면 추가

export const collaborationFlowRemoved = (config: HarnessConfig, flowId: string): HarnessConfig
// 불변식: 없는 flowId → FlowNotFoundError

export const qualityMetricToggled = (config: HarnessConfig, metricId: string): HarnessConfig
// 불변식: 없는 metricId → MetricNotFoundError

export const executionSettingsUpdated = (
  config: HarnessConfig, patch: Partial<ExecutionSettings>,
): HarnessConfig

export const communicationSettingsUpdated = (
  config: HarnessConfig, patch: Partial<CommunicationSettings>,
): HarnessConfig
```

#### `domain/harness/harness-policy.ts`

```typescript
export const isFlowActive = (config: HarnessConfig, flowId: string): boolean
export const isMetricEnabled = (config: HarnessConfig, metricId: string): boolean
export const flowOf = (config: HarnessConfig, flowId: string): AgentCollaborationFlow | undefined
export const metricOf = (config: HarnessConfig, metricId: string): QualityMetric | undefined
```

---

## Application — Ports

### Outbound Ports

```typescript
export interface TeamRepository {
  findById(id: string): Team | undefined;
  findAll(): Team[];
  findByMember(userId: string): Team[];
  save(team: Team): void;
}

export interface ProjectRepository {
  findById(id: string): Project | undefined;
  findByTeam(teamId: string): Project[];
  save(project: Project): void;
}

export interface HarnessConfigRepository {
  findByTeam(teamId: string): HarnessConfig | undefined;
  save(config: HarnessConfig): void;
}

export interface AgentReader {
  findSummaries(agentIds: string[]): AgentSummary[];
}

export type AgentSummary = {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly color?: string;
  readonly tier: 'team' | 'personal';
};

// 도메인 이벤트 발행 — Dapr pubsub 'team-events' 토픽 (apps/services/team-api에서 어댑터 주입)
export type TeamDomainEvent =
  | { kind: 'TeamFounded';    teamId: string; name: string; handle: string; founderUserId: string; occurredAt: Date }
  | { kind: 'ProjectEnrolled'; teamId: string; projectId: string; name: string; occurredAt: Date }
  | { kind: 'MemberEnrolled'; teamId: string; userId: string; role: MemberRole; occurredAt: Date };

export interface EventPublisher {
  publish(event: TeamDomainEvent): Promise<void>;
}

// features/agent-runtime 지표 카탈로그 읽기 — HarnessConfig 초기화 시 전체 지표 목록을 가져온다.
// [Phase 1] features/agent-runtime에서 in-process import
// [Phase 2] apps/services/agent 분리 후 HTTP/gRPC 호출로 교체
export type MetricCatalogEntry = {
  readonly id: string;
  readonly gate: MetricGate;
  readonly module: MetricModule;
  readonly label: string;
  readonly warnCondition: string;
};

export interface HarnessMetricCatalogReader {
  findAll(): MetricCatalogEntry[];
}
```

### Inbound Ports 요약

| 협력 | Port | conduct() 반환 |
|---|---|---|
| 구성 | FoundTeam | Team |
| 구성 | EnrollMember | Team |
| 구성 | DepartMember | Team |
| 구성 | ReassignRole | Team |
| 구성 | ArchiveTeam | Team |
| 구성 | AddCustomWorkArea | Team |
| 구성 | RemoveCustomWorkArea | Team |
| 편성 | EnrollProject | Project |
| 편성 | ArchiveProject | Project |
| 연결 | ConnectRepository | Project |
| 연결 | DisconnectRepository | Project |
| 연결 | AttachKnowledgeSource | Project |
| 연결 | DetachKnowledgeSource | Project |
| 연결 | ActivateAgent | Project |
| 연결 | DeactivateAgent | Project |
| 연결 | EnableWorkArea | Project |
| 연결 | DisableWorkArea | Project |
| 하네스 | ConfigureCollaborationFlow | HarnessConfig |
| 하네스 | RemoveCollaborationFlow | HarnessConfig |
| 하네스 | ToggleQualityMetric | HarnessConfig |
| 하네스 | UpdateExecutionSettings | HarnessConfig |
| 하네스 | UpdateCommunicationSettings | HarnessConfig |

---

## Aggregate 경계 요약

| 이름 | 유형 | 소속 AR | 외부 참조 방식 |
|---|---|---|---|
| Team | AR | — | `teamId` |
| Membership | Entity | Team 내부 | — |
| WorkArea (custom) | Entity | Team 내부 | — |
| Project | AR | — | `projectId` |
| RepositoryConnection | Entity | Project 내부 | — |
| KnowledgeSource | Entity | Project 내부 | — |
| HarnessConfig | AR | — | `teamId`로 Team 참조 |
| AgentCollaborationFlow | Entity | HarnessConfig 내부 | `fromAgentId`, `toAgentId` |
| QualityMetric | Entity | HarnessConfig 내부 | — |
| `activeAgentIds` | ID 목록 | Project 내부 | `features/agent-runtime` 불가지 |
| `activeWorkAreaIds` | ID 목록 | Project 내부 | `features/agent-runtime` 불가지 |

```typescript
// ✅ ID 참조 — Aggregate 경계 준수
type Project = {
  teamId: string;            // Team AR은 ID로만 참조
  activeAgentIds: string[];  // features/agent-runtime AgentDefinition은 ID로만 참조
};

// ✅ HarnessConfig의 fromAgentId, toAgentId도 ID 참조
type AgentCollaborationFlow = {
  fromAgentId: string;  // features/agent-runtime AgentDefinition ID
  toAgentId: string;
};

// ❌ 직접 참조 — Aggregate 경계 침범
type Project = { agents: AgentDefinition[] };
type AgentCollaborationFlow = { from: AgentDefinition };
```

---

## 마이크로서비스 컴포넌트

`features/team-collaboration`은 Phase 1에서 React SPA 내부 in-process 컴포넌트로 동작하고, Phase 2에서 `apps/services/team-api` NestJS 앱으로 분리된다. 두 단계 모두 동일한 `engine.ts` Composition Root를 공유한다.

### 3-entry-point 패턴

```
features/team-collaboration/index.ts    — domain types + application ports (공개 API)
features/team-collaboration/engine.ts   — Composition Root: 모든 use case 조립
features/team-collaboration/react.ts    — React UI action 타입
```

`apps/services/team-api/app.module.ts`는 `engine.ts`에서 `createTeamComposition`만 import한다. `domain/`이나 `application/`을 직접 import하지 않는다.

### `engine.ts` Composition Root

```typescript
// features/team-collaboration/engine.ts
//
// [Phase 1 — In-process / React SPA]
//   createTeamComposition()으로 In-Memory 구현체를 조립.
//   apps/web에서 직접 import해 사용한다.
//
// [Phase 2 — apps/services/team-api 분리]
//   동일한 팩토리를 NestJS AppModule이 import한다.
//   In-Memory 구현체 → Document DB 구현체로 교체.
//   Dapr EventPublisher 어댑터를 주입한다.

export type TeamComposition = {
  foundTeam: FoundTeam;
  enrollMember: EnrollMember;
  departMember: DepartMember;
  reassignRole: ReassignRole;
  archiveTeam: ArchiveTeam;
  addCustomWorkArea: AddCustomWorkArea;
  removeCustomWorkArea: RemoveCustomWorkArea;
  enrollProject: EnrollProject;
  archiveProject: ArchiveProject;
  connectRepository: ConnectRepository;
  disconnectRepository: DisconnectRepository;
  attachKnowledgeSource: AttachKnowledgeSource;
  detachKnowledgeSource: DetachKnowledgeSource;
  activateAgent: ActivateAgent;
  deactivateAgent: DeactivateAgent;
  enableWorkArea: EnableWorkArea;
  disableWorkArea: DisableWorkArea;
  configureCollaborationFlow: ConfigureCollaborationFlow;
  removeCollaborationFlow: RemoveCollaborationFlow;
  toggleQualityMetric: ToggleQualityMetric;
  updateExecutionSettings: UpdateExecutionSettings;
  updateCommunicationSettings: UpdateCommunicationSettings;
};

export const createTeamComposition = (ports?: {
  eventPublisher?: EventPublisher;
  harnessMetricCatalogReader?: HarnessMetricCatalogReader;
}): TeamComposition => {
  const teamRepo    = new InMemoryTeamRepository();
  const projectRepo = new InMemoryProjectRepository();
  const harnessRepo = new InMemoryHarnessConfigRepository();
  const agentReader = createAgentReader();                          // agent-acl
  const catalogReader = ports?.harnessMetricCatalogReader
    ?? createHarnessMetricCatalogReader();                          // agent-acl

  return {
    foundTeam:             createFoundTeamUseCase(teamRepo, ports?.eventPublisher),
    enrollProject:         createEnrollProjectUseCase(projectRepo, ports?.eventPublisher),
    activateAgent:         createActivateAgentUseCase(projectRepo, agentReader),
    toggleQualityMetric:   createToggleQualityMetricUseCase(harnessRepo, catalogReader),
    // ... 나머지 18개 use case
  };
};
```

### `apps/services/team-api/` 서비스 진입점

| 항목 | 값 |
|---|---|
| 프로토콜 | REST (HTTP) |
| 포트 | 3003 |
| Dapr app-id | `app-team` |
| Dapr pubsub 역할 | **발행** (`team-events` 토픽) |

```
apps/services/team-api/
  package.json              # @collab/app-team
  tsconfig.json
  main.ts                   # NestJS bootstrap — port 3003
  app.module.ts             # TeamComposition 주입 + (Phase 2) Dapr 어댑터 연결
  team.controller.ts        # POST /teams, POST /teams/:id/members, ...
  project.controller.ts     # POST /teams/:id/projects, ...
  harness.controller.ts     # PUT /teams/:id/harness/flows, ...
  dapr-event.publisher.ts   # Dapr pubsub → EventPublisher 어댑터 (Phase 2)
```

```typescript
// apps/services/team-api/app.module.ts (Phase 1 — In-Memory)
import { createTeamComposition } from '@collab/feature-team/engine';

const TEAM = 'TEAM_COMPOSITION';

@Module({
  controllers: [TeamController, ProjectController, HarnessController],
  providers: [{ provide: TEAM, useValue: createTeamComposition() }],
})
export class AppModule {}
```

### 도메인 이벤트 — Dapr pubsub `team-events`

| 이벤트 | 발행 조건 | 예상 구독자 |
|---|---|---|
| `TeamFounded` | 팀 결성 | (추후 결정) |
| `ProjectEnrolled` | 프로젝트 배속 | (추후 결정) |
| `MemberEnrolled` | 구성원 등록 | (추후 결정) |

> `team → workspace` 방향 이벤트 흐름은 관련 기능 요구사항이 생길 때 추가한다. Phase 2 전환 시 `EventPublisher` 포트 계약은 이미 있으므로 어댑터만 추가하면 된다.

### AgentReader 전환 전략

```
[Phase 1]  adapters/outbound/agent-acl/create-agent-reader.ts
           → features/agent-runtime를 in-process import해 AgentSummary 변환

[Phase 2]  apps/services/agent 분리 후
           → HTTP GET /agents?ids=... 또는 gRPC AgentService.FindSummaries 호출로 교체
           → AgentReader 포트 계약은 동일하게 유지 (어댑터 구현체만 교체)
```

`HarnessMetricCatalogReader`도 동일한 전환 경로를 따른다.

### 저장소 영속성 전략

| 단계 | 구현체 | 전환 조건 |
|---|---|---|
| Phase 1 | `InMemory*Repository` | React SPA 내 단일 세션 |
| Phase 2 | MongoDB | `apps/services/team-api` 분리 후 — 다중 클라이언트·세션 간 영속성 필요 |

Team·Project·HarnessConfig는 구조적 쿼리(`findByTeam`, `findByMember`)가 필요하므로 Dapr statestore보다 MongoDB가 적합하다. 전환 시 `TeamRepository` 포트 계약은 유지하고 구현체만 교체한다.

### 패키지 독립화

```
features/team-collaboration/package.json → "name": "@collab/feature-team-collaboration"
apps/services/team-api/package.json      → "name": "@collab/app-team-api"
```

루트 `package.json` workspaces에 두 패키지를 추가해야 Turborepo가 인식한다.

### Fitness Functions

```javascript
// features/team-collaboration/fitness/team-fitness.mjs

// 1. domain/이 다른 feature를 직접 import하지 않는지
const domainImports = execSync(
  'grep -rn "@collab/feature-" features/team-collaboration/domain --include="*.ts"'
).toString();
assert(domainImports === '', 'domain/ must not import other features');

// 2. agent-acl/ 외의 team 코드가 features/agent-runtime를 import하지 않는지
const agentImports = execSync(
  'grep -rn "from.*feature-agent" features/team-collaboration --include="*.ts"'
).toString().split('\n').filter(l => !l.includes('agent-acl'));
assert(agentImports.length === 0, 'Only agent-acl/ may import features/agent-runtime');

// 3. apps/services/team-api이 features/team-collaboration 내부를 직접 import하지 않는지
const serviceImports = execSync(
  'grep -rn "@collab/feature-team/domain\\|@collab/feature-team/application" apps/services/team-api --include="*.ts"'
).toString();
assert(serviceImports === '', 'apps/services/team-api must only import via engine.ts');
```

---

## 의존성 규칙

- `domain/`은 React, engine, 다른 feature를 import하지 않는다.
- `application/`은 adapter를 import하지 않는다.
- `agent-acl/` 외의 코드는 `features/agent-runtime`를 import하지 않는다.
- `index.ts`는 adapter를 export하지 않는다.

```
features/team-collaboration  (leaf — domain은 다른 feature를 import하지 않는다)
       ↑
features/workspace-model  (Mission.teamId로 Team 참조)
       ↑
features/goal · features/conversation
```

---

## 현재 Feature capsule 계약

`features/team-collaboration`은 하나의 package 안에서 실행 대상별 공개 표면을 분리한다. 소비자는
package 내부 경로 대신 아래 subpath export를 사용한다.

| import | pipeline | 역할 |
|---|---|---|
| `@collab/feature-team` | core | domain, application port, use-case factory |
| `@collab/feature-team/runtime` | runtime | repository adapter를 조립하는 Composition Root |
| `@collab/feature-team/react` | react | 직렬화 가능한 view model의 동기 렌더링 |
| `@collab/feature-team/rsc` | rsc | outbound reader를 주입받는 Server Component factory |
| `@collab/feature-team/contracts` | contracts | inbound schema, 계약 registry, JSON Schema 생성 |
| `@collab/feature-team/testing` | testing | 테스트 adapter 공개 |

`tsconfig.core.json`, `tsconfig.runtime.json`, `tsconfig.react.json`,
`tsconfig.rsc.json`은 각 공개 표면을 독립적으로 typecheck한다. RSC pipeline은
`react-server` condition을 사용하며 서비스 client나 환경 변수를 직접 참조하지
않는다.

```text
apps/services/team-api/rsc/entry.rsc.tsx
├── @collab/service-team/client
├── TeamDashboardReader adapter
└── createTeamRscComponents({ dashboardReader })
    └── feature 소유 React Server Component
```

실행 앱이 URL, 인증, 환경 변수와 원격 service client를 소유한다. Feature RSC는
application outbound port만 알고 있으므로 in-memory, HTTP, RPC adapter 중 어느
것으로도 교체할 수 있다.

### Inbound schema

Command와 use-case 입력 schema는 `application/ports/inbound/`가 소유한다. transport
adapter는 raw payload를 handler에 넘기기 전에 계약으로 검증해야 한다.

```typescript
const foundTeam = bindInbound(
  FoundTeamContract,
  input => useCase.conduct(input),
);

await foundTeam(rawPayload);
```

`defineInboundContract`는 계약 ID와 Zod schema를 묶고, `bindInbound`는 parsing에
성공한 값만 handler에 전달한다. `npm run build`는 같은 schema에서
`dist/contracts/inbound.schema.json`을 생성한다. HTTP, message broker, RSC action
등의 프로토콜 명세는 TypeScript 입력 타입과 별도로 재작성하지 않는다.

기존 `/commands`와 `/server` export는 이전 import 호환용이다. 신규 코드는 각각
`/contracts`와 `/rsc`를 사용한다.

---

## 구현 순서

| 단계 | 항목 | 협력 |
|---|---|---|
| 1 | `domain/team/team-role.ts` | 구성 |
| 2 | `domain/team/team.ts` + `team-policy.ts` | 구성 |
| 3 | `domain/project/project-status.ts` | 편성 |
| 4 | `domain/project/repository-connection.ts` | 연결 |
| 5 | `domain/project/knowledge-source.ts` | 연결 |
| 6 | `domain/project/project.ts` + `project-policy.ts` | 편성·연결 |
| 7 | `domain/harness/collaboration-flow.ts` + `quality-metric.ts` | 하네스 |
| 8 | `domain/harness/execution-settings.ts` + `harness-config.ts` + `harness-policy.ts` | 하네스 |
| 9 | `application/ports/outbound` (4개 Repository + AgentReader + EventPublisher + HarnessMetricCatalogReader) | 전체 |
| 10 | 구성 협력 inbound ports + use cases (7개) | 구성 |
| 11 | 편성 협력 inbound ports + use cases (2개) | 편성 |
| 12 | 연결 협력 inbound ports + use cases (8개) | 연결 |
| 13 | 하네스 협력 inbound ports + use cases (5개) | 하네스 |
| 14 | In-Memory Repository 구현체 (3개) | 전체 |
| 15 | `agent-acl/create-agent-reader.ts` + `create-harness-metric-catalog-reader.ts` | 연결·하네스 |
| 16 | React adapters: 구성 협력 (`TeamIdentityPanel`, `MemberRosterPanel`, `WorkAreaGrid`) | 구성 |
| 17 | React adapters: 편성 협력 (`ProjectListPanel`, `ProjectCard`) | 편성 |
| 18 | React adapters: 연결 협력 (`RepositoryConnectionCard`, `KnowledgeSourceItem`, `AgentActivationList`) | 연결 |
| 19 | React adapters: 하네스 협력 (`CollaborationFlowList`, `QualityMetricGrid`, `ExecutionSettingsPanel`) | 하네스 |
| 20 | Fitness 검사 (`fitness/team-fitness.mjs`) | 전체 |
| 21 | `engine.ts` Composition Root (`createTeamComposition` + `TeamComposition`) | 전체 |
| 22 | `package.json` + `tsconfig.json` 패키지 독립화 → 루트 workspaces 등록 | 전체 |
| 23 | `apps/services/team-api/` 진입점 (Phase 1 — In-Memory, REST, port 3003) | 서비스 |
| 24 | (Phase 2) MongoDB 구현체 교체 — `apps/services/team-api/app.module.ts` | 서비스 |
| 25 | (Phase 2) Dapr `EventPublisher` 어댑터 — `team-events` 토픽 발행 | 서비스 |
