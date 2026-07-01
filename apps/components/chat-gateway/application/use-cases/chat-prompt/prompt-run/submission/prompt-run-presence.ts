import type {
  PromptRunPresenceLookup,
} from '../../../../ports/outbound/run/prompt-run-presence-lookup.js';

export interface PromptRunPresenceInput {
  readonly runs: PromptRunPresenceLookup;
}

export class PromptRunPresence implements PromptRunPresenceLookup {
  private constructor(private readonly runs: PromptRunPresenceInput['runs']) {}

  static from(input: PromptRunPresenceInput): PromptRunPresence {
    return new PromptRunPresence(input.runs);
  }

  hasOrchestratorRun(runId: string): boolean {
    return this.runs.hasOrchestratorRun(runId);
  }

  hasSubAgentRun(runId: string): boolean {
    return this.runs.hasSubAgentRun(runId);
  }
}
