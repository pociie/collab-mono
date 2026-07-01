import type { ContinuationSignal } from '../input/continuation-signal.js';
import type {
  InstructionIntent,
  InstructionSignalProfile,
} from '../input/instruction-intent.js';
import type { RequestSurfaceSignal } from '../input/request-surface-signal.js';
import type {
  LlmRouteJudgement,
  AgentRoutingCapability,
} from './agent-workflow-route-contract.js';
import type {
  ConversationRequestRef,
} from './instruction-correlation.js';

export interface WorkflowRoutingRequest {
  readonly requestRef: ConversationRequestRef;
  readonly signalProfile: InstructionSignalProfile;
  readonly requestSurface: RequestSurfaceSignal;
  readonly legacyIntent: InstructionIntent;
  readonly continuationSignal: ContinuationSignal;
  readonly workspacePath?: string;
  readonly hasWriteAccess?: boolean;
  readonly contextRefKinds?: readonly string[];
  readonly availableAgents?: readonly AgentRoutingCapability[];
  readonly providerId?: string;
  readonly modelId?: string;
  readonly structuredJudgement?: LlmRouteJudgement;
}

export type RouteReadinessSnapshot = {
  readonly requestRefId: string;
  readonly hasWorkspacePath: boolean;
  readonly usesStructuredJudgement: boolean;
  readonly availableContextKinds: readonly string[];
  readonly requiredContextKinds: readonly string[];
  readonly missingContextKinds: readonly string[];
  readonly availableAgentIds: readonly string[];
  readonly providerId?: string;
  readonly modelId?: string;
};

export class RouteReadiness {
  private constructor(private readonly snapshot: RouteReadinessSnapshot) {}

  static from(request: WorkflowRoutingRequest): RouteReadiness {
    const availableContextKinds = request.contextRefKinds ?? [];
    const requiredContextKinds = request.structuredJudgement?.requiredContextKinds ?? [];
    return new RouteReadiness({
      requestRefId: request.requestRef.id,
      hasWorkspacePath: Boolean(request.workspacePath?.trim()),
      usesStructuredJudgement: request.structuredJudgement !== undefined,
      availableContextKinds: [...availableContextKinds],
      requiredContextKinds: [...requiredContextKinds],
      missingContextKinds: requiredContextKinds
        .filter(kind => !availableContextKinds.includes(kind)),
      availableAgentIds: (request.availableAgents ?? []).map(agent => agent.agentId),
      providerId: request.providerId,
      modelId: request.modelId,
    });
  }

  hasWorkspacePath(): boolean {
    return this.snapshot.hasWorkspacePath;
  }

  usesStructuredJudgement(): boolean {
    return this.snapshot.usesStructuredJudgement;
  }

  missingContextKinds(): string[] {
    return [...this.snapshot.missingContextKinds];
  }

  toSnapshot(): RouteReadinessSnapshot {
    return {
      ...this.snapshot,
      availableContextKinds: [...this.snapshot.availableContextKinds],
      requiredContextKinds: [...this.snapshot.requiredContextKinds],
      missingContextKinds: this.missingContextKinds(),
      availableAgentIds: [...this.snapshot.availableAgentIds],
    };
  }
}

export class WorkflowRouting {
  private constructor(private readonly request: WorkflowRoutingRequest) {}

  static fromSnapshot(request: WorkflowRoutingRequest): WorkflowRouting {
    return new WorkflowRouting(cloneRoutingRequest(request));
  }

  routeReadiness(): RouteReadiness {
    return RouteReadiness.from(this.request);
  }

  toSnapshot(): WorkflowRoutingRequest {
    return cloneRoutingRequest(this.request);
  }
}

export function createWorkflowRoutingRequest(input: {
  readonly requestRef: ConversationRequestRef;
  readonly signalProfile: InstructionSignalProfile;
  readonly requestSurface?: RequestSurfaceSignal;
  readonly legacyIntent: InstructionIntent;
  readonly workspacePath?: string;
  readonly hasWriteAccess?: boolean;
  readonly contextRefKinds?: readonly string[];
  readonly availableAgents?: readonly AgentRoutingCapability[];
  readonly providerId?: string;
  readonly modelId?: string;
  readonly structuredJudgement?: LlmRouteJudgement;
}): WorkflowRoutingRequest {
  return {
    requestRef: input.requestRef,
    signalProfile: input.signalProfile,
    requestSurface: input.requestSurface ?? input.signalProfile.surface,
    legacyIntent: input.legacyIntent,
    continuationSignal: input.signalProfile.continuationSignal,
    workspacePath: input.workspacePath,
    hasWriteAccess: input.hasWriteAccess,
    contextRefKinds: input.contextRefKinds,
    availableAgents: input.availableAgents,
    providerId: input.providerId,
    modelId: input.modelId,
    structuredJudgement: input.structuredJudgement,
  };
}

function cloneRoutingRequest(request: WorkflowRoutingRequest): WorkflowRoutingRequest {
  return {
    ...request,
    contextRefKinds: request.contextRefKinds ? [...request.contextRefKinds] : undefined,
    availableAgents: request.availableAgents
      ? request.availableAgents.map(agent => ({
          ...agent,
          capabilities: [...agent.capabilities],
          preferredTopologies: [...agent.preferredTopologies],
          toolPolicyHints: [...agent.toolPolicyHints],
          contextRequirements: [...agent.contextRequirements],
        }))
      : undefined,
    structuredJudgement: request.structuredJudgement
      ? {
          ...request.structuredJudgement,
          selectedAgentIds: [...request.structuredJudgement.selectedAgentIds],
          requiredCapabilities: [...request.structuredJudgement.requiredCapabilities],
          requiredContextKinds: [...request.structuredJudgement.requiredContextKinds],
        }
      : undefined,
  };
}
