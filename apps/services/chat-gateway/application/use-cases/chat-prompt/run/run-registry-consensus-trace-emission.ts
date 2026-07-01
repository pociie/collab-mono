import type {
  OrchestratorRun,
  RunTraceEvent,
  RunTraceEventDraft,
} from '../../../../domain/prompt-run/index.js';
import {
  PromptRunConsensusTraceEmission,
} from '../../../../domain/prompt-run/index.js';
import type {
  ChatRunClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  RunQualityObserver,
} from '../../../ports/outbound/run/run-quality-observer.js';
import type {
  RunStore,
} from '../../../ports/outbound/run/run-store.js';

export interface RunRegistryTraceRecorder {
  record(client: ChatRunClientPort, trace: RunTraceEventDraft): RunTraceEvent;
}

export interface RunRegistryConsensusTraceEmissionPorts {
  readonly store: RunStore;
  readonly qualityObserver: RunQualityObserver;
  readonly traceRecorder: RunRegistryTraceRecorder;
}

export class RunRegistryConsensusTraceEmission {
  private constructor(private readonly ports: RunRegistryConsensusTraceEmissionPorts) {}

  static from(ports: RunRegistryConsensusTraceEmissionPorts): RunRegistryConsensusTraceEmission {
    return new RunRegistryConsensusTraceEmission(ports);
  }

  emit(
    client: ChatRunClientPort,
    orchestratorRun: OrchestratorRun,
  ): PromptRunConsensusTraceEmission {
    const current = this.ports.store.getOrchestratorRun(orchestratorRun.id) ?? orchestratorRun;
    const trace = this.ports.qualityObserver.consensusTraceFor({
      orchestratorRun: current,
      subAgentRuns: this.ports.store.consensusOutputsFor(current),
    });
    if (!trace) return PromptRunConsensusTraceEmission.none();
    return PromptRunConsensusTraceEmission.emitted(this.ports.traceRecorder.record(client, trace));
  }
}
