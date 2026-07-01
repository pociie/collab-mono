import type {
  RunQualityTrace,
} from './run-quality-observation-types.js';

export interface RunQualityRouteDecisionObservationSnapshot {
  readonly routeKind?: string;
  readonly routeTopology?: string;
  readonly routeClassifier?: string;
  readonly selectedAgentCount?: number;
  readonly selectedAgentIds?: readonly string[];
  readonly routingPolicyAdjustmentCount?: number;
  readonly missingContextKindCount?: number;
}

export class RunQualityRouteDecisionObservation {
  static from(traces: readonly RunQualityTrace[]): RunQualityRouteDecisionObservationSnapshot {
    const trace = [...traces].reverse().find(item => item.type === 'routing_decision');
    const detail = trace?.detail;
    if (!detail || typeof detail !== 'object') return {};
    const routeContract = 'routeContract' in detail && detail.routeContract && typeof detail.routeContract === 'object'
      ? detail.routeContract as {
        routeKind?: unknown;
        topology?: unknown;
        selectedAgents?: unknown;
        trace?: { classifier?: unknown; policyRuleIds?: unknown };
        contextPlan?: { missingKinds?: unknown };
      }
      : undefined;
    if (!routeContract) return {};

    return {
      routeKind: typeof routeContract.routeKind === 'string' ? routeContract.routeKind : undefined,
      routeTopology: typeof routeContract.topology === 'string' ? routeContract.topology : undefined,
      routeClassifier: typeof routeContract.trace?.classifier === 'string' ? routeContract.trace.classifier : undefined,
      selectedAgentCount: Array.isArray(routeContract.selectedAgents) ? routeContract.selectedAgents.length : undefined,
      selectedAgentIds: Array.isArray(routeContract.selectedAgents)
        ? routeContract.selectedAgents
          .map(agent => {
            if (!agent || typeof agent !== 'object') return undefined;
            const id = (agent as { agentId?: unknown }).agentId;
            return typeof id === 'string' ? id : undefined;
          })
          .filter((item): item is string => Boolean(item))
        : undefined,
      routingPolicyAdjustmentCount: Array.isArray(routeContract.trace?.policyRuleIds)
        ? routeContract.trace.policyRuleIds.length
        : undefined,
      missingContextKindCount: Array.isArray(routeContract.contextPlan?.missingKinds)
        ? routeContract.contextPlan.missingKinds.length
        : undefined,
    };
  }
}
