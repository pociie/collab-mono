import type {
  OrchestratorRun,
  SubAgentRun,
} from './prompt-run-record.js';

export interface PromptRunSnapshot {
  readonly orchestratorRun: OrchestratorRun;
  readonly subAgentRuns: readonly SubAgentRun[];
}

export class PromptRunSubAgentRunSelection {
  private constructor(private readonly runs: readonly SubAgentRun[]) {}

  static from(runs: readonly SubAgentRun[]): PromptRunSubAgentRunSelection {
    return new PromptRunSubAgentRunSelection([...runs]);
  }

  candidatesMatching(predicate: (run: SubAgentRun) => boolean): readonly SubAgentRun[] {
    return this.runs.filter(predicate);
  }
}
