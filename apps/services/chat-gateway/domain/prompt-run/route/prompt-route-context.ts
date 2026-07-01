import type {
  AgentWorkflowRouteContract,
} from '../snapshot/prompt-run-conversation-snapshots.js';
import type {
  PromptRunContextEvidenceRouteContext,
} from '../context/prompt-run-context-evidence-projection.js';
import type {
  PromptRunContinuationRouteContext,
} from '../context/prompt-run-continuation-state-projection.js';
import type {
  PromptRunRuntimeClaimRouteSnapshot,
} from '../runtime/prompt-run-runtime-claim-projection.js';
import type {
  PromptRunRoutingRouteSnapshot,
} from './prompt-run-routing-decision-projection.js';

export class PromptRouteContext {
  private constructor(private readonly routeContract: AgentWorkflowRouteContract) {}

  static fromRouteContract(routeContract: AgentWorkflowRouteContract): PromptRouteContext {
    return new PromptRouteContext(routeContract);
  }

  id(): string {
    return this.routeContract.id;
  }

  missingRequirementKinds(): readonly string[] {
    return this.routeContract.contextPlan.missingKinds;
  }

  contextEvidenceRouteContext(): PromptRunContextEvidenceRouteContext {
    return {
      id: this.routeContract.id,
      requiredKinds: this.routeContract.contextPlan.requiredKinds,
      missingKinds: this.routeContract.contextPlan.missingKinds,
    };
  }

  continuationRouteContext(): PromptRunContinuationRouteContext {
    return {
      id: this.routeContract.id,
      routeKind: this.routeContract.routeKind,
      topology: this.routeContract.topology,
      evidenceRefs: this.routeContract.trace.evidenceIds,
      requiredContextKinds: this.routeContract.contextPlan.requiredKinds,
      optionalContextKinds: this.routeContract.contextPlan.optionalKinds,
    };
  }

  runtimeClaimRouteSnapshot(): PromptRunRuntimeClaimRouteSnapshot {
    return {
      id: this.routeContract.id,
      routeKind: this.routeContract.routeKind,
      topology: this.routeContract.topology,
      selectedAgentIds: this.routeContract.selectedAgents.map(agent => agent.agentId),
      modelTier: this.routeContract.modelSelection.tier,
      approvalRequired: this.routeContract.approvalPolicy.required,
      requiredContextKinds: this.routeContract.contextPlan.requiredKinds,
      missingContextKinds: this.routeContract.contextPlan.missingKinds,
    };
  }

  routingRouteSnapshot(): PromptRunRoutingRouteSnapshot {
    return {
      id: this.routeContract.id,
      routeKind: this.routeContract.routeKind,
      topology: this.routeContract.topology,
      classifier: this.routeContract.trace.classifier,
      confidence: this.routeContract.trace.confidence,
      evidenceRefs: this.routeContract.trace.evidenceIds,
      policyRuleIds: this.routeContract.trace.policyRuleIds,
    };
  }
}
