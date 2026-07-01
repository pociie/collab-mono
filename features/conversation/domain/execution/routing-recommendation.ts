import type { AgentWorkflowRouteContract } from './agent-workflow-route-contract.js';

export interface RoutingObservation {
  readonly requestRefId: string;
  readonly userId?: string;
  readonly teamId?: string;
  readonly projectId?: string;
  readonly routeKind: AgentWorkflowRouteContract['routeKind'];
  readonly topology: AgentWorkflowRouteContract['topology'];
  readonly selectedAgentIds: readonly string[];
  readonly modelTier: string;
  readonly confidence: number;
  readonly policyAdjustmentCount: number;
  readonly outcome:
    | 'completed'
    | 'failed'
    | 'cancelled'
    | 'approval_rejected'
    | 'context_requested'
    | 'configuration_applied';
  readonly latencyMs?: number;
  readonly failureReason?: string;
}

export interface AgentConfigurationRecommendation {
  readonly id: string;
  readonly scope: 'user' | 'team' | 'project';
  readonly target:
    | { kind: 'agent_model'; agentId: string }
    | { kind: 'agent_capability'; agentId: string }
    | { kind: 'workflow_topology'; routeKind: string }
    | { kind: 'tool_policy'; routeKind: string }
    | { kind: 'routing_phrase'; phrase: string };
  readonly proposedChange: unknown;
  readonly rationale: string;
  readonly evidence: readonly string[];
  readonly confidence: number;
  readonly status: 'pending' | 'accepted' | 'dismissed';
}

export class RoutingRecommendationAlreadySettledError extends Error {
  constructor() {
    super('RoutingRecommendationAlreadySettledError');
  }
}

export function proposeRoutingRecommendations(
  observations: readonly RoutingObservation[],
): AgentConfigurationRecommendation[] {
  return [
    ...workflowTopologyRecommendations(observations),
    ...toolPolicyRecommendations(observations),
  ];
}

export function acceptRoutingRecommendation(
  recommendation: AgentConfigurationRecommendation,
): AgentConfigurationRecommendation {
  if (recommendation.status !== 'pending') throw new RoutingRecommendationAlreadySettledError();
  return { ...recommendation, status: 'accepted' };
}

export function dismissRoutingRecommendation(
  recommendation: AgentConfigurationRecommendation,
): AgentConfigurationRecommendation {
  if (recommendation.status !== 'pending') throw new RoutingRecommendationAlreadySettledError();
  return { ...recommendation, status: 'dismissed' };
}

function workflowTopologyRecommendations(
  observations: readonly RoutingObservation[],
): AgentConfigurationRecommendation[] {
  const byRoute = groupBy(observations, observation => observation.routeKind);
  const recommendations: AgentConfigurationRecommendation[] = [];
  for (const [routeKind, items] of byRoute) {
    if (items.length < 3) continue;
    const byTopology = groupBy(items, item => item.topology);
    const ranked = [...byTopology.entries()]
      .map(([topology, topologyItems]) => ({
        topology,
        successRate: topologyItems.filter(item => item.outcome === 'completed').length / topologyItems.length,
        count: topologyItems.length,
      }))
      .sort((left, right) => right.successRate - left.successRate || right.count - left.count);
    const best = ranked[0];
    const runnerUp = ranked.find(item => item.topology !== best?.topology);
    if (!best || !runnerUp || best.count < 2 || best.successRate < runnerUp.successRate + 0.15) continue;
    recommendations.push({
      id: `routing-rec-topology-${routeKind}-${best.topology}`,
      scope: 'team',
      target: { kind: 'workflow_topology', routeKind },
      proposedChange: { preferredTopology: best.topology },
      rationale: `${routeKind} route에서 ${best.topology} topology의 완료율이 더 높습니다.`,
      evidence: items.map(item => item.requestRefId).slice(-8),
      confidence: Math.round(Math.min(95, 55 + best.successRate * 40)),
      status: 'pending',
    });
  }
  return recommendations;
}

function toolPolicyRecommendations(
  observations: readonly RoutingObservation[],
): AgentConfigurationRecommendation[] {
  const byRoute = groupBy(observations, observation => observation.routeKind);
  const recommendations: AgentConfigurationRecommendation[] = [];
  for (const [routeKind, items] of byRoute) {
    if (items.length < 2) continue;
    const adjusted = items.filter(item => item.policyAdjustmentCount > 0);
    const contextRequested = items.filter(item => item.outcome === 'context_requested');
    if (adjusted.length / items.length >= 0.5) {
      recommendations.push({
        id: `routing-rec-tool-policy-${routeKind}`,
        scope: 'team',
        target: { kind: 'tool_policy', routeKind },
        proposedChange: { authority: 'ask_first' },
        rationale: `${routeKind} route에서 정책 조정이 반복되어 기본 tool policy를 보수적으로 낮추는 편이 안전합니다.`,
        evidence: adjusted.map(item => item.requestRefId).slice(-8),
        confidence: Math.round(Math.min(90, 50 + (adjusted.length / items.length) * 40)),
        status: 'pending',
      });
    }
    if (contextRequested.length / items.length >= 0.4) {
      recommendations.push({
        id: `routing-rec-context-${routeKind}`,
        scope: 'team',
        target: { kind: 'workflow_topology', routeKind },
        proposedChange: { requiredContext: 'strengthen' },
        rationale: `${routeKind} route에서 컨텍스트 부족 전환이 반복되어 required context를 강화해야 합니다.`,
        evidence: contextRequested.map(item => item.requestRefId).slice(-8),
        confidence: Math.round(Math.min(88, 50 + (contextRequested.length / items.length) * 38)),
        status: 'pending',
      });
    }
  }
  return recommendations;
}

function groupBy<T, K>(items: readonly T[], keyFor: (item: T) => K): Map<K, T[]> {
  const grouped = new Map<K, T[]>();
  for (const item of items) {
    const key = keyFor(item);
    grouped.set(key, [...(grouped.get(key) ?? []), item]);
  }
  return grouped;
}
