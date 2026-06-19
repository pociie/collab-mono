import type { WorkflowDeclaration } from './workflow-declaration.js';
import type { AgentDefinition } from '../agent-definition/agent-definition.js';

// WorkflowDeclaration의 TriggerCondition → 라우팅 전략 결정
// upstream_complete → sequential (결정적 DAG 순서 실행)
// always (단독)     → dynamic   (모델 주도 자유 라우팅)
// 혼합 / 기본       → sequential 우선 (예측 가능성)
export type RoutingStrategy = 'sequential' | 'dynamic';

export const classifyRoutingStrategy = (
  declarations: WorkflowDeclaration[],
): RoutingStrategy => {
  if (declarations.some(d => d.spec.trigger === 'upstream_complete')) return 'sequential';
  if (declarations.some(d => d.spec.trigger === 'always')) return 'dynamic';
  return 'sequential';
};

// inbound 선언이 없는 에이전트 = 워크플로우 진입점
// metrics.md WORKFLOW 절: AdjustmentProvenance.promptRunId 추적 기점
export const findEntryAgentId = (
  declarations: WorkflowDeclaration[],
  agents: AgentDefinition[],
): string | undefined => {
  const toAgentIds = new Set(declarations.map(d => d.toAgentId));
  return agents.find(a => !toAgentIds.has(a.id))?.id ?? agents[0]?.id;
};
