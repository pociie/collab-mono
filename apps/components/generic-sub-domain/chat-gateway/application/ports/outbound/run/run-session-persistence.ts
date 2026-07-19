import type {
  OrchestratorRun,
  RunTraceEvent,
  SubAgentRun,
  PromptRunLifecycleStatus,
  RuntimeManifestSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type { SessionPersistence } from '../session/session-persistence.js';

export interface RunSessionPersistence {
  attachOrchestratorRun(run: OrchestratorRun, content: string, persist?: SessionPersistence): void;
  attachSubAgentRun(run: SubAgentRun, orchestratorRunId: string): void;
  appendTrace(trace: RunTraceEvent): void;
  updateRunStatus(runId: string, status: PromptRunLifecycleStatus | undefined): void;
  appendRunOutput(run: SubAgentRun, output: SubAgentRun['output']): void;
  appendAssistantMessage(run: OrchestratorRun, finalAnswer: string | undefined): void;
  appendManifest(manifest: RuntimeManifestSnapshot): void;
}
