import type { ConversationInstructionRoute } from '../snapshot/prompt-run-conversation-snapshots.js';
import type { PromptRuntimeRoute } from '../route/prompt-route.js';
import type { PromptRunTraceIntent } from '../lifecycle/prompt-run-start.js';

export interface PromptRunRuntimeClaimSnapshot {
  readonly reason: string;
  readonly flowIds: readonly string[];
  readonly workAreaIds: readonly string[];
  readonly agent?: {
    readonly agent?: {
      readonly id?: string;
    };
  };
}

export interface PromptRunRuntimeClaimAgentEntry {
  readonly agent: {
    readonly id: string;
    readonly name?: string;
    readonly scope: readonly string[];
  };
}

export interface PromptRunRuntimeClaimDeclaration {
  readonly id: string;
  readonly fromAgentId: string;
  readonly toAgentId: string;
  readonly spec?: {
    readonly autoRoute?: boolean;
  };
}

export interface PromptRunRuntimeClaimProfile {
  readonly assignedWorkAreaIds: readonly string[];
}

export interface PromptRunRuntimeAgentClaimSelectionSnapshot<
  TAgentEntry extends PromptRunRuntimeClaimAgentEntry,
> extends PromptRunRuntimeClaimSnapshot {
  readonly agent?: TAgentEntry;
  readonly primaryFlowId: string;
  readonly legacyAutoRouteSelected: boolean;
}

export interface PromptRunRuntimeClaimRouteSnapshot {
  readonly id: string;
  readonly routeKind: string;
  readonly topology: string;
  readonly selectedAgentIds: readonly string[];
  readonly modelTier?: string;
  readonly approvalRequired: boolean;
  readonly requiredContextKinds: readonly string[];
  readonly missingContextKinds: readonly string[];
}

export type PromptRunRoutingMode =
  | 'communication'
  | 'investigation'
  | 'single_task'
  | 'loop'
  | 'orchestration'
  | 'session_control';

export interface PromptRunRuntimeExecutionShapeSnapshot {
  readonly routingMode: PromptRunRoutingMode;
  readonly routeLabel: string;
  readonly dynamicWorkflow: true;
  readonly agentArchitecture: {
    readonly status: 'runtime_only';
    readonly topology: string;
    readonly label: string;
  };
  readonly agentSwarm: {
    readonly status: 'not_selected';
    readonly label: '미사용';
  };
  readonly progress: string;
}

const DYNAMIC_CHAT_RUNTIME_FLOW_ID = 'orchestrator-dynamic';

function requestedWorkAreas(route: PromptRuntimeRoute): readonly string[] {
  if (route === 'status_query') return ['plan'];
  if (route === 'workspace_edit_plan') return ['front', 'back'];
  return [];
}

function agentMatchesWorkArea(
  entry: PromptRunRuntimeClaimAgentEntry,
  workAreaIds: readonly string[],
): boolean {
  if (workAreaIds.length === 0) return true;
  return entry.agent.scope.some(scope => workAreaIds.includes(scope));
}

export class PromptRunRuntimeAgentClaimSelection<
  TAgentEntry extends PromptRunRuntimeClaimAgentEntry,
> {
  private constructor(
    private readonly input: {
      readonly route: PromptRuntimeRoute;
      readonly entries: readonly TAgentEntry[];
      readonly declarations: readonly PromptRunRuntimeClaimDeclaration[];
      readonly profile?: PromptRunRuntimeClaimProfile;
    },
  ) {}

  static from<TAgentEntry extends PromptRunRuntimeClaimAgentEntry>(input: {
    readonly route: PromptRuntimeRoute;
    readonly entries: readonly TAgentEntry[];
    readonly declarations: readonly PromptRunRuntimeClaimDeclaration[];
    readonly profile?: PromptRunRuntimeClaimProfile;
  }): PromptRunRuntimeAgentClaimSelection<TAgentEntry> {
    return new PromptRunRuntimeAgentClaimSelection(input);
  }

  select(): PromptRunRuntimeAgentClaimSelectionSnapshot<TAgentEntry> {
    const requested = requestedWorkAreas(this.input.route);
    const assigned = this.input.profile?.assignedWorkAreaIds ?? [];
    const workAreaIds =
      assigned.length > 0 ? requested.filter(area => assigned.includes(area)) : requested;
    const effectiveAreas = workAreaIds.length > 0 ? workAreaIds : requested;
    const agent = this.selectClaimedAgent(effectiveAreas);
    const declarationFlows = this.selectDeclarationFlows(agent?.agent.id);
    const flowIds = [...new Set([DYNAMIC_CHAT_RUNTIME_FLOW_ID, ...declarationFlows])];
    const primaryFlowId = declarationFlows[0] ?? DYNAMIC_CHAT_RUNTIME_FLOW_ID;
    const reason = agent
      ? `${agent.agent.name ?? agent.agent.id}가 ${effectiveAreas.length ? effectiveAreas.join(', ') : '일반'} 범주를 담당합니다.`
      : '설정된 팀 agent가 없어 Dynamic Agent로 처리합니다.';
    return {
      agent,
      workAreaIds: effectiveAreas,
      flowIds,
      primaryFlowId,
      legacyAutoRouteSelected: declarationFlows.length > 0,
      reason,
    };
  }

  private selectClaimedAgent(workAreaIds: readonly string[]): TAgentEntry | undefined {
    if (this.input.entries.length === 0) return undefined;
    const assigned = new Set(this.input.profile?.assignedWorkAreaIds ?? []);
    const candidates = this.input.entries.filter(entry => agentMatchesWorkArea(entry, workAreaIds));
    return (
      candidates.find(entry => entry.agent.scope.some(scope => assigned.has(scope))) ??
      candidates[0] ??
      this.input.entries[0]
    );
  }

  private selectDeclarationFlows(claimedAgentId: string | undefined): string[] {
    const enabled = this.input.declarations.filter(
      declaration => declaration.spec?.autoRoute !== false,
    );
    const claimed = claimedAgentId
      ? enabled.filter(
          declaration =>
            declaration.fromAgentId === claimedAgentId || declaration.toAgentId === claimedAgentId,
        )
      : [];
    return [...new Set(claimed.map(declaration => declaration.id))];
  }
}

export class PromptRunRuntimeClaimProjection {
  static executionShape(input: {
    readonly routingMode: PromptRunRoutingMode;
    readonly routeLabel: string;
    readonly runtimeRoute: PromptRuntimeRoute;
    readonly routeSnapshot: PromptRunRuntimeClaimRouteSnapshot;
    readonly runtimeClaim: PromptRunRuntimeClaimSnapshot;
  }): PromptRunRuntimeExecutionShapeSnapshot {
    return {
      routingMode: input.routingMode,
      routeLabel: input.routeLabel,
      dynamicWorkflow: true,
      agentArchitecture: {
        status: 'runtime_only',
        topology: input.routeSnapshot.topology,
        label: runtimeArchitectureLabel(input.routeSnapshot.topology, input.runtimeClaim),
      },
      agentSwarm: {
        status: 'not_selected',
        label: '미사용',
      },
      progress: progressMessage(input.runtimeRoute),
    };
  }

  static progressMessages(input: {
    readonly executionShape: PromptRunRuntimeExecutionShapeSnapshot;
  }): readonly string[] {
    const shape = input.executionShape;
    return [
      `현재 요청은 ${routingModeLabel(shape.routingMode)} 모드의 ${shape.routeLabel} 작업으로 라우팅했습니다.`,
      `에이전트 아키텍처는 '${shape.agentArchitecture.label}' 실행 구조로 구성했습니다.`,
      'Agent Swarm은 선택되지 않아 현재 실행에는 사용하지 않습니다.',
      `Dynamic workflow에서 ${shape.progress}`,
    ];
  }

  static executionTrace(input: {
    readonly runId: string;
    readonly runKind: PromptRunTraceIntent['runKind'];
    readonly routeLabel: string;
    readonly route: ConversationInstructionRoute;
    readonly runtimeRoute: PromptRuntimeRoute;
    readonly routeSnapshot: PromptRunRuntimeClaimRouteSnapshot;
    readonly routingContextSummary: unknown;
    readonly contextEvidenceSettings: unknown;
    readonly boundFlowIds: readonly string[];
    readonly runtimeClaim: PromptRunRuntimeClaimSnapshot;
    readonly executionShape: PromptRunRuntimeExecutionShapeSnapshot;
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: input.runKind,
      type: 'routing_decision',
      status: 'success',
      summary: `라우팅 모드: ${input.executionShape.routingMode} · ${input.routeLabel}`,
      detail: {
        route: input.route,
        runtimeRoute: input.runtimeRoute,
        routeContract: input.routeSnapshot,
        routingContextSummary: input.routingContextSummary,
        contextEvidenceSettings: input.contextEvidenceSettings,
        boundFlowIds: input.boundFlowIds,
        claimedAgentId: input.runtimeClaim.agent?.agent?.id,
        claimedWorkAreaIds: input.runtimeClaim.workAreaIds,
        executionShape: input.executionShape,
      },
    };
  }
}

function routingModeLabel(mode: PromptRunRoutingMode): string {
  switch (mode) {
    case 'communication':
      return 'communication';
    case 'investigation':
      return 'investigation';
    case 'single_task':
      return 'single_task';
    case 'loop':
      return 'loop';
    case 'orchestration':
      return 'orchestration';
    case 'session_control':
      return 'session_control';
  }
}

function runtimeArchitectureLabel(
  topology: string,
  runtimeClaim: PromptRunRuntimeClaimSnapshot,
): string {
  const subject = runtimeClaim.agent ? '설정된 팀 Agent' : 'run-private Dynamic Agent';
  switch (topology) {
    case 'chain':
      return `순차 Agent 체인 / ${subject}`;
    case 'parallel':
      return `병렬 Agent / ${subject}`;
    case 'orchestrator_worker':
      return `Orchestrator-Worker / ${subject}`;
    case 'evaluator_optimizer':
      return `Generator-Validator / ${subject}`;
    case 'human_interrupt':
      return `HITL / ${subject}`;
    case 'configuration_update':
      return `설정 전용 Agent / ${subject}`;
    case 'direct':
    default:
      return `단일 Agent / ${subject}`;
  }
}

function progressMessage(route: PromptRuntimeRoute): string {
  switch (route) {
    case 'status_query':
      return '현재 작업 상태를 확인하고 핵심 내용을 정리하고 있습니다.';
    case 'workspace_edit_plan':
      return '변경 범위와 검증 기준을 확인해 편집 계획을 준비하고 있습니다.';
    case 'context_request':
      return '부족한 컨텍스트를 확인해 필요한 질문을 정리하고 있습니다.';
    case 'approval_flow':
      return '승인 대상과 영향을 확인해 선택지를 정리하고 있습니다.';
    case 'agent_configuration':
      return '요청한 역할과 범위를 확인해 설정안을 준비하고 있습니다.';
    case 'workflow_management':
      return '현재 흐름과 변경 요청을 확인해 워크플로를 정리하고 있습니다.';
    case 'failure_recovery':
      return '실패 지점과 재개 조건을 확인해 복구 방안을 준비하고 있습니다.';
    case 'model_response':
    default:
      return '연결된 컨텍스트를 바탕으로 답변을 생성하고 있습니다.';
  }
}
