import type {
  OrchestratorRun,
  OrchestratorRunPatch,
  SubAgentRunPatch,
  SubAgentRun,
} from '../../../../../domain/prompt-run/index.js';
import type {
  ChatRunClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  RunGatewayPublisher,
} from '../../../../ports/outbound/run/run-gateway-publisher.js';
import type {
  RunQualityObserver,
} from '../../../../ports/outbound/run/run-quality-observer.js';
import type {
  RunSessionPersistence,
} from '../../../../ports/outbound/run/run-session-persistence.js';
import type {
  RunStore,
} from '../../../../ports/outbound/run/run-store.js';
import {
  PromptRun,
} from '../../../../../domain/prompt-run/index.js';

export interface PromptRunTransitionRecordingContext {
  readonly store: RunStore;
  readonly publisher: RunGatewayPublisher;
  readonly persistence: RunSessionPersistence;
  readonly qualityObserver: RunQualityObserver;
}

export class PromptRunTransitionRecording {
  private constructor(private readonly context: PromptRunTransitionRecordingContext) {}

  static from(context: PromptRunTransitionRecordingContext): PromptRunTransitionRecording {
    return new PromptRunTransitionRecording(context);
  }

  updateSubAgent(
    client: ChatRunClientPort,
    run: SubAgentRun,
    patch: SubAgentRunPatch,
  ): SubAgentRun {
    const transition = PromptRun
      .fromOrchestrator(run.orchestratorRunId)
      .transitionSubAgent(run, patch);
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
    const transition = PromptRun
      .fromOrchestrator(current.id)
      .transitionOrchestrator(current, patch);
    const next = transition.run;
    this.context.store.saveOrchestratorRun(next);
    this.context.persistence.updateRunStatus(next.id, transition.persistence.status);
    this.context.persistence.appendAssistantMessage(next, transition.persistence.assistantMessage);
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
  }
}
