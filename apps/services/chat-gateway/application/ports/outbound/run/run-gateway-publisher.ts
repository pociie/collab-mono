import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
  RuntimeManifestSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type { ChatRunClientPort } from '../../client/chat-client-port.js';

export const RUN_GATEWAY_PUBLISHER = Symbol('RUN_GATEWAY_PUBLISHER');

export interface RunGatewayPublisher {
  orchestratorRunStarted(client: ChatRunClientPort, run: OrchestratorRun): void;
  orchestratorRunUpdated(client: ChatRunClientPort, run: OrchestratorRun): void;
  subAgentRunStarted(client: ChatRunClientPort, run: SubAgentRun): void;
  subAgentRunUpdated(client: ChatRunClientPort, run: SubAgentRun): void;
  runTraceRecorded(client: ChatRunClientPort, trace: RunTraceEvent): void;
  runtimeManifestSnapshotRecorded(client: ChatRunClientPort, manifest: RuntimeManifestSnapshot): void;
}
