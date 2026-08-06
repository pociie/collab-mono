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
  static reasoningMessage(input: {
    readonly routeLabel: string;
    readonly boundFlowIds: readonly string[];
    readonly runtimeClaim: PromptRunRuntimeClaimSnapshot;
    readonly agentRuntimeProfileSummary: string;
  }): string {
    return [
      `요청을 분석했습니다. 처리 경로: ${input.routeLabel}.`,
      `묶을 협업 흐름: ${input.boundFlowIds.join(', ')}.`,
      `담당 agent claim: ${input.runtimeClaim.reason}`,
      input.agentRuntimeProfileSummary,
      '동적 sub-agent에게 작업을 위임합니다.',
    ].join('\n');
  }

  static reasoningTrace(input: {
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
  }): PromptRunTraceIntent {
    return {
      runId: input.runId,
      runKind: input.runKind,
      type: 'reasoning_delta',
      status: 'running',
      summary: `처리 경로 판단: ${input.routeLabel} · 협업 흐름 ${input.boundFlowIds.length}개 적용`,
      detail: {
        route: input.route,
        runtimeRoute: input.runtimeRoute,
        routeContract: input.routeSnapshot,
        routingContextSummary: input.routingContextSummary,
        contextEvidenceSettings: input.contextEvidenceSettings,
        boundFlowIds: input.boundFlowIds,
        claimedAgentId: input.runtimeClaim.agent?.agent?.id,
        claimedWorkAreaIds: input.runtimeClaim.workAreaIds,
      },
    };
  }
}
