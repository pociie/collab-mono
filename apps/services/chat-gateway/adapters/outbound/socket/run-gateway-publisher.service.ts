import { Injectable } from '@nestjs/common';
import type {
  OrchestratorRunDto,
  RunTraceEventDto,
  RuntimeManifestSnapshotDto,
  SubAgentRunDto,
} from '../../../application/services/types.js';
import type { ChatRunClientPort, RunGatewayPublisher } from '../../../application/ports/outbound/chat-prompt-ports.js';

@Injectable()
export class RunGatewayPublisherService implements RunGatewayPublisher {
  emitOrchestratorRun(client: ChatRunClientPort, run: OrchestratorRunDto, event = 'orchestrator_run_updated'): void {
    client.emit(event, { run });
  }

  emitSubAgentRun(client: ChatRunClientPort, run: SubAgentRunDto, event = 'sub_agent_run_updated'): void {
    client.emit(event, { run });
  }

  emitRunTrace(client: ChatRunClientPort, trace: RunTraceEventDto): void {
    client.emit('run_trace_event', { event: trace });
  }

  emitManifestSnapshot(client: ChatRunClientPort, manifest: RuntimeManifestSnapshotDto): void {
    client.emit('runtime_manifest_snapshot', { manifest });
  }
}
