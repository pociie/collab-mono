import type {
  PromptReplyDeliverySnapshot,
} from '../reply/prompt-reply.js';
import {
  PromptReply,
} from '../reply/prompt-reply.js';
import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';
import type {
  WorkspaceEditApprovalClientDelivery,
  WorkspaceEditApprovalConclusion,
  WorkspaceEditApprovalRunPatches,
  WorkspaceEditClientTrace,
  WorkspaceEditReplyProjection,
  WorkspaceEditRunPatch,
  WorkspaceEditRunTransitionPatch,
} from './workspace-edit-approval-conclusion.js';

export type WorkspaceEditApprovalReplyStep =
  | {
      readonly kind: 'available';
      readonly reply: WorkspaceEditReplyProjection;
    }
  | {
      readonly kind: 'none';
    };

export type WorkspaceEditApprovalReplyDeliveryStep =
  | {
      readonly kind: 'available';
      readonly delivery: PromptReplyDeliverySnapshot;
    }
  | {
      readonly kind: 'none';
    };

export interface WorkspaceEditApprovalConclusionImpact {
  readonly runPatches: WorkspaceEditApprovalRunPatches;
  readonly runTraceIntents: readonly PromptRunTraceIntent[];
  readonly clientDelivery: WorkspaceEditApprovalClientDelivery;
}

export class WorkspaceEditApprovalConclusionSettlement {
  private constructor(private readonly conclusion: WorkspaceEditApprovalConclusion) {}

  static from(conclusion: WorkspaceEditApprovalConclusion): WorkspaceEditApprovalConclusionSettlement {
    return new WorkspaceEditApprovalConclusionSettlement(conclusion);
  }

  runTransitionPatches(input: { readonly completedAt: number }): readonly WorkspaceEditRunTransitionPatch[] {
    return this.conclusion.runTransitions.map(transition => ({
      target: transition.target,
      patch: {
        status: transition.status,
        completedAt: transition.status === 'running' ? undefined : input.completedAt,
        output: transition.output,
        finalAnswer: transition.finalAnswer,
      },
    }));
  }

  runPatches(input: { readonly completedAt: number }): WorkspaceEditApprovalRunPatches {
    return this.runTransitionPatches(input).reduce<{
      subAgent?: WorkspaceEditRunPatch;
      orchestrator?: WorkspaceEditRunPatch;
    }>((patches, transition) => {
      if (transition.target === 'sub_agent') return { ...patches, subAgent: transition.patch };
      return { ...patches, orchestrator: transition.patch };
    }, {});
  }

  runTraceIntents(input: { readonly subAgentRunId: string }): readonly PromptRunTraceIntent[] {
    return this.conclusion.runTraces.map(trace => ({
      runId: input.subAgentRunId,
      runKind: trace.runKind,
      type: trace.type,
      status: trace.status,
      summary: trace.summary,
      detail: trace.detail,
    }));
  }

  clientTraces(): readonly WorkspaceEditClientTrace[] {
    return this.conclusion.clientTraces;
  }

  reply(): WorkspaceEditReplyProjection | undefined {
    const step = this.replyStep();
    return step.kind === 'available' ? step.reply : undefined;
  }

  replyStep(): WorkspaceEditApprovalReplyStep {
    return this.conclusion.reply
      ? {
          kind: 'available',
          reply: this.conclusion.reply,
        }
      : {
          kind: 'none',
        };
  }

  replyDelivery(input: {
    readonly completedAt: number;
    readonly maxChunkLength?: number;
  }): PromptReplyDeliverySnapshot | undefined {
    const step = this.replyDeliveryStep(input);
    return step.kind === 'available' ? step.delivery : undefined;
  }

  replyDeliveryStep(input: {
    readonly completedAt: number;
    readonly maxChunkLength?: number;
  }): WorkspaceEditApprovalReplyDeliveryStep {
    const replyStep = this.replyStep();
    if (replyStep.kind === 'none' || replyStep.reply.kind !== 'completed') return { kind: 'none' };
    return {
      kind: 'available',
      delivery: PromptReply.fromText(replyStep.reply.content).delivery(input),
    };
  }

  clientDelivery(input: {
    readonly completedAt: number;
    readonly publishReplyDeltas: boolean;
    readonly maxChunkLength?: number;
  }): WorkspaceEditApprovalClientDelivery {
    const replyStep = this.replyStep();
    if (replyStep.kind === 'available' && replyStep.reply.kind === 'error') {
      return {
        traceEvents: this.clientTraces().map(trace => trace.event),
        errorMessage: replyStep.reply.message,
        replyDeltas: [],
        consensusTraceRequested: false,
      };
    }
    const deliveryStep = this.replyDeliveryStep(input);
    return {
      traceEvents: this.clientTraces().map(trace => trace.event),
      replyDeltas: input.publishReplyDeltas && deliveryStep.kind === 'available' ? deliveryStep.delivery.chunks : [],
      consensusTraceRequested: deliveryStep.kind === 'available',
      completion: deliveryStep.kind === 'available' ? deliveryStep.delivery.completion : undefined,
    };
  }

  conclusionImpact(input: {
    readonly completedAt: number;
    readonly publishReplyDeltas: boolean;
    readonly subAgentRunId?: string;
    readonly maxChunkLength?: number;
  }): WorkspaceEditApprovalConclusionImpact {
    return {
      runPatches: this.runPatches({ completedAt: input.completedAt }),
      runTraceIntents: input.subAgentRunId
        ? this.runTraceIntents({ subAgentRunId: input.subAgentRunId })
        : [],
      clientDelivery: this.clientDelivery({
        completedAt: input.completedAt,
        publishReplyDeltas: input.publishReplyDeltas,
        maxChunkLength: input.maxChunkLength,
      }),
    };
  }
}
