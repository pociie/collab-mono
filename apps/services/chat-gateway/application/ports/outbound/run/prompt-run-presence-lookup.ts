export interface PromptRunPresenceLookup {
  hasOrchestratorRun(runId: string): boolean;
  hasSubAgentRun(runId: string): boolean;
}
