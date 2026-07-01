import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  PromptRunContextRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  RunTraceEventDraft,
  RunTraceEvent,
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';
import type {
  ChatRunClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  RunGatewayPublisher,
} from '../../../../ports/outbound/run/run-gateway-publisher.js';
import type {
  RunSessionPersistence,
} from '../../../../ports/outbound/run/run-session-persistence.js';
import type {
  RunStore,
} from '../../../../ports/outbound/run/run-store.js';
import type {
  SessionPersistence,
} from '../../../../ports/outbound/session/session-persistence.js';
import {
  PromptRun,
} from '../../../../../domain/prompt-run/index.js';

export interface PromptRunOpeningRecordingContext {
  readonly store: RunStore;
  readonly publisher: RunGatewayPublisher;
  readonly persistence: RunSessionPersistence;
  readonly runId: (prefix: string) => string;
  readonly now: () => number;
  readonly recordTrace: (
    client: ChatRunClientPort,
    event: RunTraceEventDraft,
  ) => RunTraceEvent;
}

export class PromptRunOpeningRecording {
  private constructor(private readonly context: PromptRunOpeningRecordingContext) {}

  static from(context: PromptRunOpeningRecordingContext): PromptRunOpeningRecording {
    return new PromptRunOpeningRecording(context);
  }

  createOrchestratorRun(
    client: ChatRunClientPort,
    input: {
      requestRef: PromptRunRequestRef;
      taskRef?: PromptRunTaskRef;
      content: string;
      contextRefs?: readonly PromptRunContextRef[];
    },
    persist?: SessionPersistence,
  ): OrchestratorRun {
    const changeSet = PromptRun.openInstruction<PromptRunTaskRef, PromptRunContextRef>({
      runId: this.context.runId('orch'),
      requestRefId: input.requestRef.id,
      taskRef: input.taskRef,
      instruction: input.content,
      contextRefs: input.contextRefs,
      now: this.context.now(),
    });
    const run: OrchestratorRun = changeSet.orchestratorRun;
    this.context.store.saveOrchestratorRun(run);
    this.context.persistence.attachOrchestratorRun(run, input.content, persist);
    this.context.publisher.orchestratorRunStarted(client, run);
    for (const trace of changeSet.traces) this.context.recordTrace(client, trace);
    return run;
  }

  createSubAgentRun(
    client: ChatRunClientPort,
    orchestratorRun: OrchestratorRun,
    input: {
      label: string;
      purpose: string;
      instruction: string;
      contextRefs?: readonly PromptRunContextRef[];
      providerId?: string;
      model?: string;
      flowId?: string;
    },
  ): SubAgentRun {
    const changeSet = PromptRun
      .fromOrchestrator(orchestratorRun.id)
      .delegateSubAgent<PromptRunContextRef>({
      runId: this.context.runId('sub'),
      label: input.label,
      purpose: input.purpose,
      instruction: input.instruction,
      contextRefs: input.contextRefs,
      providerId: input.providerId,
      model: input.model,
      flowId: input.flowId,
      existingSubAgentRunIds: orchestratorRun.subAgentRunIds,
      now: this.context.now(),
    });
    const run: SubAgentRun = changeSet.subAgentRun;
    const nextOrchestratorRun: OrchestratorRun = {
      ...orchestratorRun,
      subAgentRunIds: [...changeSet.orchestratorSubAgentRunIds],
    };
    this.context.store.saveSubAgentRun(run);
    this.context.store.saveOrchestratorRun(nextOrchestratorRun);
    this.context.persistence.attachSubAgentRun(run, nextOrchestratorRun.id);
    this.context.publisher.subAgentRunStarted(client, run);
    this.context.publisher.orchestratorRunUpdated(client, nextOrchestratorRun);
    for (const trace of changeSet.traces) this.context.recordTrace(client, trace);
    return run;
  }
}
