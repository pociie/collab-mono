import type { WorkflowAIChatMessage } from '../ports/outbound/workflow-ai-client.js';
import type { AgentToolPlan } from './tool-runtime.js';
import { resolveAgentToolPolicy } from './tool-policy.js';
import type { WorkflowAIToolPolicy } from '../ports/outbound/workflow-ai-client.js';
import { WorkflowAIChatTranscript } from '../../domain/runtime-session/index.js';
import {
  ToolCapabilityRecommendationSet,
  ToolRecommendationPolicyAllowance,
  ToolRecommendationRequestText,
  type ToolCapabilityRecommendationEvidence,
} from '../../domain/tooling/index.js';

export type { ToolCapabilityRecommendationEvidence } from '../../domain/tooling/index.js';

export interface AgentToolPlanningInput {
  readonly messages: readonly WorkflowAIChatMessage[];
  readonly toolPolicy?: WorkflowAIToolPolicy;
  readonly recommendations?: readonly ToolCapabilityRecommendationEvidence[];
}

export interface AgentToolPlanner {
  plan(input: AgentToolPlanningInput): AgentToolPlan;
}

export interface ToolRecommendationEvidenceSource {
  recommend(input: AgentToolPlanningInput): readonly ToolCapabilityRecommendationEvidence[];
}

export interface ToolPolicyResolver {
  resolve(policy: WorkflowAIToolPolicy | undefined): Required<WorkflowAIToolPolicy>;
}

export class MessageUrlToolRecommendationEvidenceSource implements ToolRecommendationEvidenceSource {
  recommend(input: AgentToolPlanningInput): readonly ToolCapabilityRecommendationEvidence[] {
    const request = WorkflowAIChatTranscript.from(input.messages).latestUserContent();
    return ToolRecommendationRequestText.from(request).publicUrlRecommendationEvidence();
  }
}

export interface CreateAgentToolPlannerInput {
  readonly policyResolver?: ToolPolicyResolver;
  readonly evidenceSources?: readonly ToolRecommendationEvidenceSource[];
}

export function createAgentToolPlanner(input: CreateAgentToolPlannerInput = {}): AgentToolPlanner {
  const policyResolver = input.policyResolver ?? { resolve: resolveAgentToolPolicy };
  const evidenceSources = input.evidenceSources ?? [
    new MessageUrlToolRecommendationEvidenceSource(),
  ];
  const session = new AgentToolPlanningSession({
    policyResolver,
    evidenceSources,
  });

  return {
    plan(request: AgentToolPlanningInput): AgentToolPlan {
      return session.plan(request);
    },
  };
}

class AgentToolPlanningSession {
  constructor(
    private readonly dependencies: {
      readonly policyResolver: ToolPolicyResolver;
      readonly evidenceSources: readonly ToolRecommendationEvidenceSource[];
    },
  ) {}

  plan(request: AgentToolPlanningInput): AgentToolPlan {
    const policy = this.dependencies.policyResolver.resolve(request.toolPolicy);
    const material = AgentToolPlanningMaterial.from({
      request,
      evidenceSources: this.dependencies.evidenceSources,
      policy,
    });

    return {
      items: ToolCapabilityRecommendationSet.from(material.sourceEvidence())
        .withEvidence(material.requestEvidence())
        .select(material.selectionInput())
        .items(),
    };
  }
}

class AgentToolPlanningMaterial {
  private constructor(
    private readonly input: {
      readonly request: AgentToolPlanningInput;
      readonly evidenceSources: readonly ToolRecommendationEvidenceSource[];
      readonly policy: Required<WorkflowAIToolPolicy>;
    },
  ) {}

  static from(input: {
    readonly request: AgentToolPlanningInput;
    readonly evidenceSources: readonly ToolRecommendationEvidenceSource[];
    readonly policy: Required<WorkflowAIToolPolicy>;
  }): AgentToolPlanningMaterial {
    return new AgentToolPlanningMaterial(input);
  }

  sourceEvidence(): readonly ToolCapabilityRecommendationEvidence[] {
    return this.input.evidenceSources.flatMap(source => [...source.recommend(this.input.request)]);
  }

  requestEvidence(): readonly ToolCapabilityRecommendationEvidence[] | undefined {
    return this.input.request.recommendations;
  }

  selectionInput(): Parameters<
    ReturnType<ToolCapabilityRecommendationSet['withEvidence']>['select']
  >[0] {
    const allowance = ToolRecommendationPolicyAllowance.from(this.input.policy);
    return { allowedCapabilities: allowance.allowedCapabilities() };
  }
}

export function planAgentTools(input: AgentToolPlanningInput): AgentToolPlan {
  return createAgentToolPlanner().plan(input);
}
