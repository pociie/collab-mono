import type {
  PromptReplyDeliverySnapshot,
} from '../reply/prompt-reply.js';
import type {
  PromptRunFinalAnswerPatch,
  PromptRunReplyDeliveryStep,
} from '../reply/prompt-run-final-answer-settlement.js';
import {
  PromptRunFinalAnswerSettlement,
} from '../reply/prompt-run-final-answer-settlement.js';
import type {
  PromptRunTraceIntent,
} from '../lifecycle/prompt-run-start.js';
import type {
  WorkspaceEditAccessPatch,
  WorkspaceEditAccessPolicy,
} from './workspace-edit-access-boundary.js';
import {
  WorkspaceEditAccessBoundary,
} from './workspace-edit-access-boundary.js';

export interface WorkspaceEditAccessBoundaryImpact<TPolicy extends WorkspaceEditAccessPolicy> {
  readonly runTrace: PromptRunTraceIntent;
  readonly subAgentPatch: WorkspaceEditAccessPatch<TPolicy>;
  readonly orchestratorPatch: PromptRunFinalAnswerPatch;
  readonly replyDelivery: PromptReplyDeliverySnapshot;
}

export class WorkspaceEditAccessBoundarySettlement<TPolicy extends WorkspaceEditAccessPolicy> {
  private constructor(
    private readonly input: {
      readonly runId: string;
      readonly routeExecutionAuthority: TPolicy;
      readonly completedAt: number;
    },
  ) {}

  static blockedByExecutionAuthority<TPolicy extends WorkspaceEditAccessPolicy>(input: {
    readonly runId: string;
    readonly routeExecutionAuthority: TPolicy;
    readonly completedAt: number;
  }): WorkspaceEditAccessBoundarySettlement<TPolicy> {
    return new WorkspaceEditAccessBoundarySettlement(input);
  }

  private accessBoundary(): WorkspaceEditAccessBoundary<TPolicy> {
    return WorkspaceEditAccessBoundary.blockedByExecutionAuthority(this.input.routeExecutionAuthority);
  }

  private finalAnswer(): PromptRunFinalAnswerSettlement {
    return PromptRunFinalAnswerSettlement.from({
      baseAnswer: this.accessBoundary().reply(),
      completedAt: this.input.completedAt,
    });
  }

  runTrace(): PromptRunTraceIntent {
    return this.accessBoundary().runTrace({ runId: this.input.runId });
  }

  subAgentPatch(): WorkspaceEditAccessPatch<TPolicy> {
    return this.accessBoundary().subAgentPatch({ completedAt: this.input.completedAt });
  }

  orchestratorPatch(): PromptRunFinalAnswerPatch {
    return this.finalAnswer().orchestratorPatch();
  }

  replyDelivery(): PromptReplyDeliverySnapshot {
    return this.finalAnswer().replyDelivery();
  }

  replyDeliveryStep(): PromptRunReplyDeliveryStep {
    return this.finalAnswer().replyDeliveryStep();
  }

  accessBoundaryImpact(): WorkspaceEditAccessBoundaryImpact<TPolicy> {
    return {
      runTrace: this.runTrace(),
      subAgentPatch: this.subAgentPatch(),
      orchestratorPatch: this.orchestratorPatch(),
      replyDelivery: this.replyDelivery(),
    };
  }
}
