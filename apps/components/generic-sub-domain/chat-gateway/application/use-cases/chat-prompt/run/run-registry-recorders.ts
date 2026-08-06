import type { PromptRunRequestRef, PromptRunTaskRef } from '../../../../domain/prompt-run/index.js';
import type { PromptRunContextRef } from '../../../../domain/prompt-run/index.js';
import type {
  OrchestratorRun,
  OrchestratorRunPatch,
  RunTraceEventDraft,
  RunTraceEvent,
  SubAgentRunPatch,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type { ChatRunClientPort } from '../../../ports/client/chat-client-port.js';
import type { RunGatewayPublisher } from '../../../ports/outbound/run/run-gateway-publisher.js';
import type { RunQualityObserver } from '../../../ports/outbound/run/run-quality-observer.js';
import type { RunSessionPersistence } from '../../../ports/outbound/run/run-session-persistence.js';
import type { RunStore } from '../../../ports/outbound/run/run-store.js';
import type { SessionPersistence } from '../../../ports/outbound/session/session-persistence.js';
import { PromptRunOpeningRecording } from '../prompt-run/recording/prompt-run-opening-recording.js';
import { PromptRunReasoningRecording } from '../prompt-run/recording/prompt-run-reasoning-recording.js';
import { PromptRunTraceRecording } from '../prompt-run/recording/prompt-run-trace-recording.js';
import { PromptRunTransitionRecording } from '../prompt-run/recording/prompt-run-transition-recording.js';
import type { PromptRunTerminalLifetimeNotifier } from '../prompt-run/lifetime/prompt-run-terminal-lifetime-notifier.js';
import { gatewayReferenceId } from '../support/gateway-reference-id.js';

export interface RunRegistryRunIdProvider {
  (prefix: string): string;
}

export interface RunRegistryClock {
  now(): number;
}

const systemRunId: RunRegistryRunIdProvider = (prefix: string): string =>
  gatewayReferenceId(prefix);

const systemRunRegistryClock: RunRegistryClock = {
  now: Date.now,
};

export interface RunRegistryRecorderPorts {
  readonly store: RunStore;
  readonly publisher: RunGatewayPublisher;
  readonly persistence: RunSessionPersistence;
  readonly qualityObserver: RunQualityObserver;
  readonly terminalNotifier?: PromptRunTerminalLifetimeNotifier;
  readonly runId?: RunRegistryRunIdProvider;
  readonly clock?: RunRegistryClock;
}

export class RunRegistryRecorders {
  private constructor(
    private readonly ports: RunRegistryRecorderPorts,
    private readonly runId: RunRegistryRunIdProvider,
    private readonly clock: RunRegistryClock,
  ) {}

  static from(ports: RunRegistryRecorderPorts): RunRegistryRecorders {
    return new RunRegistryRecorders(
      ports,
      ports.runId ?? systemRunId,
      ports.clock ?? systemRunRegistryClock,
    );
  }

  emitTrace(client: ChatRunClientPort, event: RunTraceEventDraft): RunTraceEvent {
    return PromptRunTraceRecording.from({
      store: this.ports.store,
      publisher: this.ports.publisher,
      persistence: this.ports.persistence,
      traceId: () => this.runId('trace'),
      now: () => this.clock.now(),
    }).record(client, event);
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
    return this.opening().createOrchestratorRun(client, input, persist);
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
    return this.opening().createSubAgentRun(client, orchestratorRun, input);
  }

  appendOrchestratorReasoning(
    client: ChatRunClientPort,
    run: OrchestratorRun,
    text: string,
  ): OrchestratorRun {
    return this.reasoning().appendOrchestrator(client, run, text);
  }

  appendSubAgentReasoning(client: ChatRunClientPort, run: SubAgentRun, text: string): SubAgentRun {
    return this.reasoning().appendSubAgent(client, run, text);
  }

  updateSubAgentRun(
    client: ChatRunClientPort,
    run: SubAgentRun,
    patch: SubAgentRunPatch,
  ): SubAgentRun {
    return this.transition().updateSubAgent(client, run, patch);
  }

  updateOrchestratorRun(
    client: ChatRunClientPort,
    run: OrchestratorRun,
    patch: OrchestratorRunPatch,
  ): OrchestratorRun {
    return this.transition().updateOrchestrator(client, run, patch);
  }

  private transition(): PromptRunTransitionRecording {
    return PromptRunTransitionRecording.from({
      store: this.ports.store,
      publisher: this.ports.publisher,
      persistence: this.ports.persistence,
      qualityObserver: this.ports.qualityObserver,
      terminalNotifier: this.ports.terminalNotifier,
    });
  }

  private opening(): PromptRunOpeningRecording {
    return PromptRunOpeningRecording.from({
      store: this.ports.store,
      publisher: this.ports.publisher,
      persistence: this.ports.persistence,
      runId: this.runId,
      now: () => this.clock.now(),
      recordTrace: (client, event) => this.emitTrace(client, event),
    });
  }

  private reasoning(): PromptRunReasoningRecording {
    return PromptRunReasoningRecording.from({
      store: this.ports.store,
      publisher: this.ports.publisher,
    });
  }
}
