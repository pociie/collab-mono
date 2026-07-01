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
  WorkspaceEditApprovalGateContext,
  WorkspaceEditApprovalGateDecision,
  WorkspaceEditApprovalGatePatch,
} from './workspace-edit-approval-gate.js';

export class WorkspaceEditApprovalGateSettlement<
  TPlan = unknown,
  TRouteExecutionAuthority = unknown,
  TConsensus = unknown,
  TGate extends WorkspaceEditApprovalGateDecision = WorkspaceEditApprovalGateDecision,
> {
  private constructor(
    private readonly input: {
      readonly baseAnswer: string;
      readonly completedAt: number;
      readonly context: WorkspaceEditApprovalGateContext<
        TPlan,
        TRouteExecutionAuthority,
        TConsensus,
        TGate
      >;
    },
  ) {}

  static closed<TPlan, TRouteExecutionAuthority, TConsensus, TGate extends WorkspaceEditApprovalGateDecision>(input: {
    readonly finalAnswer?: string;
    readonly baseAnswer?: string;
    readonly completedAt: number;
    readonly context: WorkspaceEditApprovalGateContext<
      TPlan,
      TRouteExecutionAuthority,
      TConsensus,
      TGate
    >;
  }): WorkspaceEditApprovalGateSettlement<
    TPlan,
    TRouteExecutionAuthority,
    TConsensus,
    TGate
  > {
    return new WorkspaceEditApprovalGateSettlement({
      ...input,
      baseAnswer: input.baseAnswer ?? input.finalAnswer ?? '동적 워크플로 검토 결과에 따라 워크스페이스 파일 작성 승인을 생성하지 않았습니다.',
    });
  }

  static consensusTracePrefix(): string {
    return '워크스페이스 파일 작성 게이트';
  }

  private finalAnswerSettlement(): PromptRunFinalAnswerSettlement {
    return PromptRunFinalAnswerSettlement.from({
      baseAnswer: this.input.baseAnswer,
      decision: this.input.context.gate,
      completedAt: this.input.completedAt,
    });
  }

  finalAnswer(): string {
    return this.finalAnswerSettlement().finalAnswer();
  }

  subAgentPatch(): WorkspaceEditApprovalGatePatch<
    TPlan,
    TRouteExecutionAuthority,
    TConsensus,
    TGate
  > {
    const completion = this.finalAnswerSettlement().completionStep();
    return {
      status: completion.runStatus,
      completedAt: this.input.completedAt,
      output: {
        kind: completion.outputKind,
        summary: this.input.context.gate.summary,
        content: this.finalAnswer(),
        data: this.input.context,
      },
    };
  }

  orchestratorPatch(): PromptRunFinalAnswerPatch {
    return this.finalAnswerSettlement().orchestratorPatch();
  }

  replyDelivery(): PromptReplyDeliverySnapshot {
    return this.finalAnswerSettlement().replyDelivery();
  }

  replyDeliveryStep(): PromptRunReplyDeliveryStep {
    return this.finalAnswerSettlement().replyDeliveryStep();
  }

  closedImpact(): {
    readonly subAgentPatch: WorkspaceEditApprovalGatePatch<
      TPlan,
      TRouteExecutionAuthority,
      TConsensus,
      TGate
    >;
    readonly orchestratorPatch: PromptRunFinalAnswerPatch;
    readonly replyDelivery: PromptReplyDeliverySnapshot;
  } {
    return {
      subAgentPatch: this.subAgentPatch(),
      orchestratorPatch: this.orchestratorPatch(),
      replyDelivery: this.replyDelivery(),
    };
  }
}
