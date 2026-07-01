import type {
  InstructionIntent,
  InstructionSignalProfile,
} from '../input/instruction-intent.js';

export type ConversationInstructionRoute =
  | 'status_query'
  | 'workspace_edit_plan'
  | 'model_response'
  | 'context_request'
  | 'approval_flow'
  | 'agent_configuration'
  | 'workflow_management'
  | 'failure_recovery';

export type ConversationRequestRef = {
  readonly id: string;
  readonly label: string;
  readonly excerpt: string;
};

export type ConversationTaskRef = {
  readonly id: string;
  readonly label: string;
  readonly status?: 'queued' | 'running' | 'completed' | 'failed';
};

export function instructionExcerpt(content: string, maxLength = 48): string {
  return content.replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

export function createConversationRequestRef(input: {
  readonly id: string;
  readonly content: string;
  readonly label?: string;
  readonly requestRef?: ConversationRequestRef;
}): ConversationRequestRef {
  return input.requestRef ?? {
    id: input.id,
    label: input.label ?? '요청',
    excerpt: instructionExcerpt(input.content),
  };
}

export function routeForInstructionIntent(input: {
  readonly intent: InstructionIntent;
  readonly hasWorkspacePath: boolean;
}): ConversationInstructionRoute {
  return InstructionRoute.from({
    intent: input.intent,
    signalProfile: {
      evidence: input.intent.evidence,
      targetType: input.intent.targetType,
      targetRefs: input.intent.targetRefs,
      continuationSignal: { present: false, phrases: [], scopeHint: 'unknown', confidence: 0, shouldRequireStateMatch: false },
    },
    hasWorkspacePath: input.hasWorkspacePath,
  }).routeKind();
}

export function deterministicRouteFallback(input: {
  readonly intent: InstructionIntent;
  readonly signalProfile: Pick<InstructionSignalProfile, 'evidence' | 'targetType' | 'targetRefs' | 'continuationSignal'>;
  readonly hasWorkspacePath: boolean;
}): ConversationInstructionRoute {
  return InstructionRoute.from(input).routeKind();
}

export class InstructionRoute {
  private constructor(
    private readonly intent: InstructionIntent,
    private readonly hasWorkspacePath: boolean,
  ) {}

  static from(input: {
    readonly intent: InstructionIntent;
    readonly signalProfile: Pick<InstructionSignalProfile, 'evidence' | 'targetType' | 'targetRefs' | 'continuationSignal'>;
    readonly hasWorkspacePath: boolean;
  }): InstructionRoute {
    return new InstructionRoute(input.intent, input.hasWorkspacePath);
  }

  routeKind(): ConversationInstructionRoute {
    if (this.isStatusInspection()) return 'status_query';
    if (this.needsContext()) return 'context_request';
    if (this.needsApproval()) return 'approval_flow';
    if (this.configuresAgent()) return 'agent_configuration';
    if (this.controlsWorkflow()) return 'workflow_management';
    if (this.recoversFailure()) return 'failure_recovery';
    if (this.canEditWorkspace()) return 'workspace_edit_plan';
    if (this.needsWorkspaceContext()) return 'context_request';
    return 'model_response';
  }

  private isStatusInspection(): boolean {
    return this.intent.kind === 'status_requested';
  }

  private needsContext(): boolean {
    return this.intent.kind === 'context_requested';
  }

  private needsApproval(): boolean {
    return this.intent.kind === 'confirmation_requested';
  }

  private configuresAgent(): boolean {
    return this.intent.kind === 'agent_configuration_requested';
  }

  private controlsWorkflow(): boolean {
    return this.intent.kind === 'workflow_management_requested' || this.intent.kind === 'cancel_requested';
  }

  private recoversFailure(): boolean {
    return this.intent.kind === 'failure_recovery_requested';
  }

  private canEditWorkspace(): boolean {
    return this.hasWorkspacePath && this.intent.kind === 'workspace_change_requested';
  }

  private needsWorkspaceContext(): boolean {
    return !this.hasWorkspacePath && this.intent.kind === 'workspace_change_requested';
  }
}
