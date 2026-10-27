import type { MergedWorkflowStep } from '@collab/app-admin';
import type { WorkspaceMissionSnapshotDto } from '@collab/app-board';
import type { WorkflowPlan } from '@collab/feature-agent-runtime/read-model';
import type { OrchestratorRunDto, SubAgentRunDto } from '@/lib/chat-client/chat-session-contract';
import {
  createMissionGoalExecutionDocument,
  type MissionExecutionTopologyProjection,
} from './mission-chat-execution-context';

export type MissionOrchestrationReadiness = 'ready' | 'blocked' | 'settled';

export interface MissionOrchestrationGoalPlan {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly status: string;
  readonly domainObjective: string;
  readonly task: string;
  readonly completionCriteria: string;
  readonly validation: string;
  readonly stopConditions: string;
  readonly dependsOn: readonly string[];
  readonly agent: {
    readonly id: string;
    readonly role: string;
    readonly providerId?: string;
    readonly model?: string;
  };
  readonly validationStatus: 'approved' | 'approval_required' | 'blocked';
  readonly settled: boolean;
}

export interface MissionAgentAssignment {
  readonly id: string;
  readonly role: string;
  readonly origin: 'team' | 'dynamic_blueprint' | 'aggregation_owner';
  readonly responsibility: string;
  readonly contribution: string;
  readonly validationResponsibility: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly goalIds: readonly string[];
  readonly upstreamAgentIds: readonly string[];
  readonly downstreamAgentIds: readonly string[];
  readonly coordinationRole: 'aggregation_owner' | 'member';
}

export interface MissionOrchestrationPlan {
  readonly missionId: string;
  readonly missionTitle: string;
  readonly domainObjective: string;
  readonly deliverable: string;
  readonly topology: MissionExecutionTopologyProjection;
  readonly judgement: {
    readonly status: MissionExecutionTopologyProjection['decision']['status'];
    readonly sourceLabel: string;
    readonly summary: string;
    readonly confidence?: number;
    readonly evidence: readonly string[];
  };
  readonly agents: readonly MissionAgentAssignment[];
  readonly goals: readonly MissionOrchestrationGoalPlan[];
  readonly readiness: {
    readonly status: MissionOrchestrationReadiness;
    readonly blockers: readonly string[];
  };
}

export interface MissionOrchestrationRuntimeProjection {
  readonly status:
    | 'not_started'
    | 'queued'
    | 'running'
    | 'waiting_context'
    | 'waiting_approval'
    | 'completed'
    | 'failed'
    | 'cancelled';
  readonly runId?: string;
  readonly goalStatuses: Readonly<Record<string, SubAgentRunDto['status']>>;
  readonly agents: readonly MissionRuntimeAgentProjection[];
  readonly routingRequestCount: number;
}

export interface MissionRuntimeAgentProjection {
  readonly id: string;
  readonly orchestratorRunId: string;
  readonly requestRefId: string;
  readonly label: string;
  readonly purpose: string;
  readonly status: SubAgentRunDto['status'];
  readonly providerId?: string;
  readonly model?: string;
  readonly flowId?: string;
  readonly plannedAgentId?: string;
  readonly createdAt: number;
}

export function createMissionOrchestrationPlan(
  mission: WorkspaceMissionSnapshotDto | undefined,
  workflowSteps: readonly MergedWorkflowStep[],
  workflowPlan?: WorkflowPlan | null,
): MissionOrchestrationPlan | undefined {
  const document = createMissionGoalExecutionDocument(mission, workflowSteps, workflowPlan);
  if (!document) return undefined;
  const stepsByGoalId = new Map(workflowSteps.map(step => [step.goalId, step]));
  const missionPurpose = document.mission.detail?.purpose ?? document.mission.title;
  const goals = document.goals.map(goal => {
    const step = stepsByGoalId.get(goal.id);
    const detail = goal.detail ?? document.mission.detail;
    return {
      id: goal.id,
      title: goal.title,
      category: goal.category,
      status: goal.status,
      domainObjective: detail?.purpose ?? missionPurpose,
      task: detail?.deliverable ?? step?.systemPrompt ?? goal.title,
      completionCriteria:
        detail?.completionCriteria ?? '선언된 결과와 검증 증거를 함께 제출합니다.',
      validation: detail?.validation ?? '허용된 실행 경계 안에서 결과를 검증합니다.',
      stopConditions:
        detail?.stopConditions ?? '권한, 의존성 또는 안전 경계가 불명확하면 실행을 중단합니다.',
      dependsOn: goal.dependsOn,
      agent: {
        id: goal.agent.id,
        role: goal.agent.role,
        providerId: goal.agent.providerId,
        model: goal.agent.model,
      },
      validationStatus: goal.validationStatus,
      settled: goal.settled,
    } satisfies MissionOrchestrationGoalPlan;
  });
  const executableGoals = goals.filter(goal => !goal.settled);
  const blockers = executableGoals.flatMap(goal => {
    if (goal.validationStatus === 'blocked') {
      return [`${goal.title}: 실행 가능한 agent/workflow 바인딩이 없습니다.`];
    }
    if (goal.validationStatus === 'approval_required') {
      return [`${goal.title}: 실행 전 승인이 필요합니다.`];
    }
    return [];
  });
  const readiness: MissionOrchestrationPlan['readiness'] =
    executableGoals.length === 0
      ? { status: 'settled', blockers: [] }
      : blockers.length > 0
        ? { status: 'blocked', blockers }
        : { status: 'ready', blockers: [] };
  const agents = agentAssignments(goals, document.topology);

  return {
    missionId: document.mission.id,
    missionTitle: document.mission.title,
    domainObjective: missionPurpose,
    deliverable: document.mission.detail?.deliverable ?? document.mission.title,
    topology: document.topology,
    judgement: {
      status: document.topology.decision.status,
      sourceLabel: decisionSourceLabel(document.topology.decision.source),
      summary: document.topology.decision.rationale,
      confidence: document.topology.decision.confidence,
      evidence: document.topology.decision.evidence,
    },
    agents,
    goals,
    readiness,
  };
}

function agentAssignments(
  goals: readonly MissionOrchestrationGoalPlan[],
  topology: MissionExecutionTopologyProjection,
): readonly MissionAgentAssignment[] {
  const agentByGoalId = new Map(goals.map(goal => [goal.id, goal.agent.id]));
  const grouped = new Map<string, MissionOrchestrationGoalPlan[]>();
  for (const goal of goals) {
    grouped.set(goal.agent.id, [...(grouped.get(goal.agent.id) ?? []), goal]);
  }

  const members = [...grouped.entries()].map(([agentId, assignedGoals]) => {
    const first = assignedGoals[0]!;
    const blueprint = topology.dynamicAgentBlueprints.find(
      candidate => candidate.agentId === agentId,
    );
    const upstreamAgentIds = [
      ...new Set(
        [
          ...assignedGoals.flatMap(goal =>
            goal.dependsOn
              .map(dependencyId => agentByGoalId.get(dependencyId))
              .filter(
                (candidate): candidate is string => Boolean(candidate) && candidate !== agentId,
              ),
          ),
          ...(blueprint?.dependsOnAgentIds ?? []),
        ].filter(candidate => candidate !== agentId),
      ),
    ];
    const assignedGoalIds = new Set(assignedGoals.map(goal => goal.id));
    const downstreamAgentIds = [
      ...new Set(
        goals.flatMap(goal =>
          goal.dependsOn.some(dependencyId => assignedGoalIds.has(dependencyId)) &&
          goal.agent.id !== agentId
            ? [goal.agent.id]
            : [],
        ),
      ),
    ];
    const contribution = assignedGoals.map(goal => `${goal.title}: ${goal.task}`).join('\n');
    const validationResponsibility = assignedGoals
      .map(goal => `${goal.title}: ${goal.validation}`)
      .join('\n');

    return {
      id: agentId,
      role: first.agent.role,
      origin: blueprint ? ('dynamic_blueprint' as const) : ('team' as const),
      responsibility:
        blueprint?.responsibility ?? roleResponsibility(first.agent.role, assignedGoals),
      contribution: blueprint?.expectedContribution ?? contribution,
      validationResponsibility: blueprint?.validationResponsibility ?? validationResponsibility,
      providerId: first.agent.providerId,
      model: first.agent.model,
      goalIds: assignedGoals.map(goal => goal.id),
      upstreamAgentIds,
      downstreamAgentIds,
      coordinationRole: 'member' as const,
    };
  });
  if (members.length === 0) return [];
  return [
    ...members,
    {
      id: topology.aggregationOwnerAgentId,
      role: 'orchestrator',
      origin: 'aggregation_owner',
      responsibility:
        'Agent 기여를 수렴하고 출처·누락·검증 결과를 보존해 미션의 최종 disposition을 결정합니다.',
      contribution: '모든 Agent 결과의 무손실 집계와 미션 단위 settlement',
      validationResponsibility:
        '누락된 기여와 검증 실패를 명시하고 완료 주장 전 증거를 확인합니다.',
      goalIds: [],
      upstreamAgentIds: members.map(agent => agent.id),
      downstreamAgentIds: [],
      coordinationRole: 'aggregation_owner',
    },
  ];
}

function roleResponsibility(
  role: string,
  assignedGoals: readonly MissionOrchestrationGoalPlan[],
): string {
  const rolePurpose: Record<string, string> = {
    plan: '미션 범위와 실행 기준을 정리하고 후속 역할이 사용할 작업 계약을 만듭니다.',
    design: '목표를 사용자 경험과 상태별 인터랙션 요구사항으로 변환합니다.',
    front: '사용자 접점의 구현 결과를 만들고 UI 동작을 검증합니다.',
    back: '도메인 규칙과 서비스 동작을 구현하고 실행 증거를 만듭니다.',
    data: '필요한 자료를 수집·품질 점검하고 분석 가능한 결과를 만듭니다.',
    devops: '실행 환경과 배포·관측 경계를 준비하고 운영 검증을 담당합니다.',
    review: '다른 Agent의 결과를 독립적으로 검토하고 수용 또는 수정 필요를 판정합니다.',
    doc: '결과와 근거를 소비자가 이해할 수 있는 문서로 통합합니다.',
  };
  const goalScope = assignedGoals.map(goal => goal.title).join(', ');
  return `${rolePurpose[role] ?? '할당된 기여 범위를 수행하고 검증 가능한 결과를 전달합니다.'} 담당 범위: ${goalScope}.`;
}

function decisionSourceLabel(
  source: MissionExecutionTopologyProjection['decision']['source'],
): string {
  if (source === 'llm') return 'AI 분석 결과';
  if (source === 'manual') return '사용자 조정 결과';
  if (source === 'fallback') return '미션 메타데이터 기반 안전 후보';
  return '분석 근거 대기';
}

export function projectMissionOrchestrationRuntime(
  plan: MissionOrchestrationPlan,
  orchestratorRuns: Readonly<Record<string, OrchestratorRunDto>>,
  subAgentRuns: Readonly<Record<string, SubAgentRunDto>>,
): MissionOrchestrationRuntimeProjection {
  const missionRuns = Object.values(orchestratorRuns)
    .filter(candidate => candidate.taskRef?.id === plan.missionId)
    .sort((left, right) => right.createdAt - left.createdAt);
  const run = missionRuns[0];
  if (!run) return { status: 'not_started', goalStatuses: {}, agents: [], routingRequestCount: 0 };

  const relatedRuns = run.subAgentRunIds
    .map(runId => subAgentRuns[runId])
    .filter((candidate): candidate is SubAgentRunDto => Boolean(candidate));
  const goalStatuses = Object.fromEntries(
    plan.goals.flatMap(goal => {
      const goalRun = relatedRuns.find(
        candidate =>
          candidate.instruction.includes(`(${goal.id})`) || candidate.label === goal.title,
      );
      return goalRun ? [[goal.id, goalRun.status] as const] : [];
    }),
  );
  const missionRunById = new Map(missionRuns.map(candidate => [candidate.id, candidate]));
  const agents = Object.values(subAgentRuns)
    .filter(candidate => missionRunById.has(candidate.orchestratorRunId))
    .filter(candidate => candidate.status !== 'completed')
    .sort((left, right) => right.createdAt - left.createdAt)
    .slice(0, 16)
    .reverse()
    .map(candidate => {
      const ownerRun = missionRunById.get(candidate.orchestratorRunId)!;
      const goal = plan.goals.find(
        plannedGoal =>
          candidate.instruction.includes(`(${plannedGoal.id})`) ||
          candidate.label === plannedGoal.title,
      );
      return {
        id: candidate.id,
        orchestratorRunId: candidate.orchestratorRunId,
        requestRefId: ownerRun.requestRefId,
        label: candidate.label,
        purpose: candidate.purpose,
        status: candidate.status,
        providerId: candidate.providerId,
        model: candidate.model,
        flowId: candidate.flowId,
        plannedAgentId: goal?.agent.id,
        createdAt: candidate.createdAt,
      } satisfies MissionRuntimeAgentProjection;
    });

  return {
    status: run.status,
    runId: run.id,
    goalStatuses,
    agents,
    routingRequestCount: missionRuns.filter(
      candidate =>
        ['queued', 'running', 'waiting_context', 'waiting_approval'].includes(candidate.status) &&
        candidate.subAgentRunIds.length === 0,
    ).length,
  };
}
