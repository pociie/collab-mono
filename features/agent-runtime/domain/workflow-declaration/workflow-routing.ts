import type { WorkflowDeclaration } from './workflow-declaration.js';
import type { AgentDefinition } from '../agent-definition/agent-definition.js';
import { WorkflowSpecModel } from './workflow-spec.js';

// WorkflowDeclaration의 TriggerCondition → 라우팅 전략 결정
// upstream_complete → sequential (결정적 DAG 순서 실행)
// always (단독)     → dynamic   (모델 주도 자유 라우팅)
// 혼합 / 기본       → sequential 우선 (예측 가능성)
export type RoutingStrategy = 'sequential' | 'dynamic';

export interface WorkflowRoutingDecisionSnapshot {
  readonly strategy: RoutingStrategy;
  readonly entryAgentId?: string;
}

export class WorkflowRoutingDecision {
  private constructor(private readonly value: WorkflowRoutingDecisionSnapshot) {}

  static from(input: WorkflowRoutingDecisionSnapshot): WorkflowRoutingDecision {
    return new WorkflowRoutingDecision({ ...input });
  }

  strategy(): RoutingStrategy {
    return this.value.strategy;
  }

  entryAgentId(): string | undefined {
    return this.value.entryAgentId;
  }

  usesDynamicRouting(): boolean {
    return this.value.strategy === 'dynamic';
  }

  requiresSequentialRouting(): boolean {
    return this.value.strategy === 'sequential';
  }

  snapshot(): WorkflowRoutingDecisionSnapshot {
    return { ...this.value };
  }
}

export class WorkflowRoutingPolicy {
  private constructor(
    private readonly declarations: readonly WorkflowDeclaration[],
    private readonly agents: readonly AgentDefinition[] = [],
  ) {}

  static from(
    declarations: readonly WorkflowDeclaration[],
    agents: readonly AgentDefinition[] = [],
  ): WorkflowRoutingPolicy {
    return new WorkflowRoutingPolicy([...declarations], [...agents]);
  }

  decision(): WorkflowRoutingDecision {
    return WorkflowRoutingDecision.from({
      strategy: this.routeStrategy(),
      entryAgentId: this.routeEntryAgentId(),
    });
  }

  strategy(): RoutingStrategy {
    return this.decision().strategy();
  }

  entryAgentId(): string | undefined {
    return this.decision().entryAgentId();
  }

  private routeStrategy(): RoutingStrategy {
    if (this.declarations.some(declaration =>
      WorkflowSpecModel.from(declaration.spec).behavior().requiresUpstreamCompletion(),
    )) {
      return 'sequential';
    }
    if (this.declarations.some(declaration =>
      WorkflowSpecModel.from(declaration.spec).behavior().prefersDynamicRouting(),
    )) {
      return 'dynamic';
    }
    return 'sequential';
  }

  private routeEntryAgentId(): string | undefined {
    const toAgentIds = new Set(this.declarations.map(declaration => declaration.toAgentId));
    return this.agents.find(agent => !toAgentIds.has(agent.id))?.id ?? this.agents[0]?.id;
  }
}

export const classifyRoutingStrategy = (
  declarations: WorkflowDeclaration[],
): RoutingStrategy => {
  return WorkflowRoutingPolicy.from(declarations).strategy();
};

// inbound 선언이 없는 에이전트 = 워크플로우 진입점
// metrics.md WORKFLOW 절: AdjustmentProvenance.promptRunId 추적 기점
export const findEntryAgentId = (
  declarations: WorkflowDeclaration[],
  agents: AgentDefinition[],
): string | undefined => {
  return WorkflowRoutingPolicy.from(declarations, agents).entryAgentId();
};
