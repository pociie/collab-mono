import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  ReplyCompletionPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import type {
  MergeDynamicWorkflowConsensus,
} from '../../../ports/inbound/chat-runtime-use-case-ports.js';
import {
  consensusReportFromTrace,
  PromptRunRouteExecutionProjection,
  PromptRunTextResponseCompletion,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptRunFinalAnswerDecision,
} from '../../../../domain/prompt-run/index.js';
import type {
  StatusReportCompletionCollaboration,
} from '../../../ports/outbound/run/run-response-collaboration.js';
import {
  createStatusReportCompletionContext,
  type StatusReportCompletionContext,
  type StatusReportCompletionContextInput,
} from './status-report-response-completion-collaborators.js';

export type {
  StatusReportCompletionContext,
  StatusReportCompletionContextInput,
  StatusReportFinalAnswerCompleter,
  StatusReportSubAgentCompleter,
} from './status-report-response-completion-collaborators.js';

type StatusReportCompletionRefs = {
  readonly orchestratorRun: OrchestratorRun;
  readonly requestRef: PromptRunRequestRef;
  readonly taskRef?: PromptRunTaskRef;
};

export class StatusReportResponseCompletion {
  private constructor(private readonly context: StatusReportCompletionContext) {}

  static from(input: StatusReportCompletionContextInput): StatusReportResponseCompletion {
    return new StatusReportResponseCompletion(
      createStatusReportCompletionContext(input),
    );
  }

  completeUnified(input: StatusReportCompletionRefs & {
    readonly reply: string;
  }): void {
    this.completeFinalAnswer({
      ...input,
      completedAt: this.context.now(),
    });
  }

  completeLegacy(input: StatusReportCompletionRefs & {
    readonly subAgentRun: SubAgentRun;
    readonly reply: string;
  }): SubAgentRun {
    const completedAt = this.context.now();
    const completion = PromptRunTextResponseCompletion.statusReport();
    const completedSubAgentRun = this.context.subAgentCompletion.complete({
      subAgentRun: input.subAgentRun,
      reply: input.reply,
      outputSummary: completion.outputSummary,
      traceSummary: completion.traceSummary,
      completedAt,
    });
    const consensusTraceEmission = this.context.runs.emitConsensusTrace(
      this.context.client,
      input.orchestratorRun,
    );
    const consensusTrace = consensusTraceEmission.trace();
    const mergeDecision = this.context.mergeDynamicWorkflowConsensus.conduct({
      route: 'model_response',
      baseAnswer: input.reply,
      consensus: consensusReportFromTrace(consensusTrace),
    });
    if (consensusTraceEmission.hasTrace()) {
      this.context.runs.emitRunTrace(this.context.client, PromptRunRouteExecutionProjection.consensusGateTrace({
        runId: input.orchestratorRun.id,
        runKind: 'orchestrator',
        decision: mergeDecision,
      }));
    }
    this.completeFinalAnswer({
      orchestratorRun: input.orchestratorRun,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      reply: input.reply,
      decision: mergeDecision,
      completedAt,
    });
    return completedSubAgentRun;
  }

  private completeFinalAnswer(input: StatusReportCompletionRefs & {
    readonly reply: string;
    readonly decision?: PromptRunFinalAnswerDecision;
    readonly completedAt: number;
  }): void {
    this.context.finalAnswerCompletion.complete({
      orchestratorRun: input.orchestratorRun,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
      reply: input.reply,
      decision: input.decision,
      completedAt: input.completedAt,
    });
  }
}
