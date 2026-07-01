import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';
import type {
  ChatRunClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  RunGatewayPublisher,
} from '../../../../ports/outbound/run/run-gateway-publisher.js';
import type {
  RunStore,
} from '../../../../ports/outbound/run/run-store.js';

export class PromptRunReasoningRecording {
  private constructor(private readonly context: {
    readonly store: RunStore;
    readonly publisher: RunGatewayPublisher;
  }) {}

  static from(input: {
    readonly store: RunStore;
    readonly publisher: RunGatewayPublisher;
  }): PromptRunReasoningRecording {
    return new PromptRunReasoningRecording(input);
  }

  appendOrchestrator(
    client: ChatRunClientPort,
    run: OrchestratorRun,
    text: string,
  ): OrchestratorRun {
    const current = this.context.store.getOrchestratorRun(run.id) ?? run;
    const next = { ...current, reasoningStream: `${current.reasoningStream ?? ''}${text}` };
    this.context.store.saveOrchestratorRun(next);
    this.context.publisher.orchestratorRunUpdated(client, next);
    return next;
  }

  appendSubAgent(
    client: ChatRunClientPort,
    run: SubAgentRun,
    text: string,
  ): SubAgentRun {
    const next = { ...run, reasoningStream: `${run.reasoningStream ?? ''}${text}` };
    this.context.store.saveSubAgentRun(next);
    this.context.publisher.subAgentRunUpdated(client, next);
    return next;
  }
}
