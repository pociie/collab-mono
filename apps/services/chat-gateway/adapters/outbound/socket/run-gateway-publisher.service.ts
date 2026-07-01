import { Injectable } from '@nestjs/common';
import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
} from '../../../domain/prompt-run/index.js';
import type {
  RuntimeManifestSnapshot,
} from '../../../domain/prompt-run/index.js';
import type { ChatRunClientPort } from '../../../application/ports/client/chat-client-port.js';
import type { RunGatewayPublisher } from '../../../application/ports/outbound/run/run-gateway-publisher.js';

@Injectable()
export class RunGatewayPublisherService implements RunGatewayPublisher {
  orchestratorRunStarted(client: ChatRunClientPort, run: OrchestratorRun): void {
    client.emit('orchestrator_run_started', { run });
  }

  orchestratorRunUpdated(client: ChatRunClientPort, run: OrchestratorRun): void {
    client.emit('orchestrator_run_updated', { run });
  }

  subAgentRunStarted(client: ChatRunClientPort, run: SubAgentRun): void {
    client.emit('sub_agent_run_started', { run });
  }

  subAgentRunUpdated(client: ChatRunClientPort, run: SubAgentRun): void {
    client.emit('sub_agent_run_updated', { run });
  }

  runTraceRecorded(client: ChatRunClientPort, trace: RunTraceEvent): void {
    client.emit('run_trace_event', { event: trace });
  }

  runtimeManifestSnapshotRecorded(client: ChatRunClientPort, manifest: RuntimeManifestSnapshot): void {
    client.emit('runtime_manifest_snapshot', { manifest });
  }
}
