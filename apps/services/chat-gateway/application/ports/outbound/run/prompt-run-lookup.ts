import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';

export interface PromptRunLookup {
  orchestratorRunById?: (runId: string) => OrchestratorRun | undefined;
  subAgentRunById?: (runId: string) => SubAgentRun | undefined;
}
