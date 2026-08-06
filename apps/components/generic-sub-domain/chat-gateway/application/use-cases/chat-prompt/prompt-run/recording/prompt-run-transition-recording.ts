import type {
  OrchestratorRun,
  OrchestratorRunPatch,
  SubAgentRunPatch,
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';
import type { ChatRunClientPort } from '../../../../ports/client/chat-client-port.js';
import type { RunGatewayPublisher } from '../../../../ports/outbound/run/run-gateway-publisher.js';
import type { RunQualityObserver } from '../../../../ports/outbound/run/run-quality-observer.js';
import type { RunSessionPersistence } from '../../../../ports/outbound/run/run-session-persistence.js';
import type { RunStore } from '../../../../ports/outbound/run/run-store.js';
import { PromptRun, PromptRunLifecycle } from '../../../../../domain/prompt-run/index.js';
import type {
  PromptRunTerminalLifetimeNotifier,
  PromptRunTerminalStatus,
} from '../lifetime/prompt-run-terminal-lifetime-notifier.js';

export interface PromptRunTransitionRecordingContext {
  readonly store: RunStore;
  readonly publisher: RunGatewayPublisher;
  readonly persistence: RunSessionPersistence;
  readonly qualityObserver: RunQualityObserver;
  readonly terminalNotifier?: PromptRunTerminalLifetimeNotifier;
}

const noopTerminalNotifier: PromptRunTerminalLifetimeNotifier = {
  notify() {},
};

export class PromptRunTransitionRecording {
  private readonly terminalNotifier: PromptRunTerminalLifetimeNotifier;

  private constructor(private readonly context: PromptRunTransitionRecordingContext) {
    this.terminalNotifier = context.terminalNotifier ?? noopTerminalNotifier;
  }

  static from(context: PromptRunTransitionRecordingContext): PromptRunTransitionRecording {
    return new PromptRunTransitionRecording(context);
  }

  updateSubAgent(
    client: ChatRunClientPort,
    run: SubAgentRun,
    patch: SubAgentRunPatch,
  ): SubAgentRun {
    const transition = PromptRun.fromOrchestrator(run.orchestratorRunId).transitionSubAgent(
      run,
      patch,
    );
    const next = transition.run;
    this.context.store.saveSubAgentRun(next);
    this.context.persistence.updateRunStatus(next.id, transition.persistence.status);
    this.context.persistence.appendRunOutput(next, transition.persistence.runOutput);
    const qualityObservation = transition.qualityObservation.capture();
    if (qualityObservation) {
      this.context.qualityObserver.recordSubAgentObservation({
        run: next,
        status: qualityObservation.status,
        traces: this.context.store.tracesFor(next.id),
        latestConfidenceTrace: this.context.store.latestTrace(next.id, 'confidence'),
      });
    }
    this.context.publisher.subAgentRunUpdated(client, next);
    return next;
  }

  updateOrchestrator(
    client: ChatRunClientPort,
    run: OrchestratorRun,
    patch: OrchestratorRunPatch,
  ): OrchestratorRun {
    const current = this.context.store.getOrchestratorRun(run.id) ?? run;
    const transition = PromptRun.fromOrchestrator(current.id).transitionOrchestrator(
      current,
      patch,
    );
    const next = transition.run;
    this.context.store.saveOrchestratorRun(next);
    try {
      this.context.persistence.updateRunStatus(next.id, transition.persistence.status);
      this.context.persistence.appendAssistantMessage(
        next,
        transition.persistence.assistantMessage,
      );
      const qualityObservation = transition.qualityObservation.capture();
      if (qualityObservation) {
        this.context.qualityObserver.recordOrchestratorObservation({
          run: next,
          status: qualityObservation.status,
          traces: this.context.store.tracesFor(next.id),
          latestConsensusTrace: this.context.store.latestTrace(next.id, 'consensus'),
        });
      }
      this.context.publisher.orchestratorRunUpdated(client, next);
      return next;
    } finally {
      this.notifyTerminal(next.id, next.status);
    }
  }

  private notifyTerminal(orchestratorRunId: string, status: OrchestratorRun['status']): void {
    const terminalStatus = terminalStatusFromLifecycle(status);
    if (terminalStatus === undefined) return;
    try {
      this.terminalNotifier.notify({ orchestratorRunId, status: terminalStatus });
    } catch {
      // Private lifetime cleanup must never replace the existing transition outcome.
    }
  }
}

function terminalStatusFromLifecycle(
  status: OrchestratorRun['status'],
): PromptRunTerminalStatus | undefined {
  switch (PromptRunLifecycle.at(status).projectionState().bucket()) {
    case 'recent_completed':
    case 'recent_failed':
    case 'hidden':
      return status as PromptRunTerminalStatus;
    case 'active':
      return undefined;
  }
}
