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
	  readonly routeGovernanceStatus?: string;
	  readonly routeGovernanceAllowed?: boolean;
	  readonly blockedReason?: string;
	  readonly stopCondition?: string;
	  readonly requiredActions?: readonly string[];
	  readonly planningOnlySkillPackageRefs?: readonly string[];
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
	        governanceOutcome?: {
	          allowed?: unknown;
	          status?: unknown;
	          blockedReason?: unknown;
	          stopCondition?: unknown;
	          requiredActions?: unknown;
	        };
	        skillPackagePlanning?: {
	          permissionBoundary?: unknown;
	          selectedSkillIds?: unknown;
	        };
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
	      routeGovernanceStatus: typeof routeContract.governanceOutcome?.status === 'string'
	        ? routeContract.governanceOutcome.status
	        : undefined,
	      routeGovernanceAllowed: typeof routeContract.governanceOutcome?.allowed === 'boolean'
	        ? routeContract.governanceOutcome.allowed
	        : undefined,
	      blockedReason: typeof routeContract.governanceOutcome?.blockedReason === 'string'
	        ? routeContract.governanceOutcome.blockedReason
	        : undefined,
	      stopCondition: typeof routeContract.governanceOutcome?.stopCondition === 'string'
	        ? routeContract.governanceOutcome.stopCondition
	        : undefined,
	      requiredActions: Array.isArray(routeContract.governanceOutcome?.requiredActions)
	        ? routeContract.governanceOutcome.requiredActions
	          .filter((item): item is string => typeof item === 'string')
	        : undefined,
	      planningOnlySkillPackageRefs: routeContract.skillPackagePlanning?.permissionBoundary === 'planning_only_no_runtime_permission' &&
	        Array.isArray(routeContract.skillPackagePlanning.selectedSkillIds)
	        ? routeContract.skillPackagePlanning.selectedSkillIds
	          .filter((item): item is string => typeof item === 'string')
	        : undefined,
	    };
	  }
	}
