export interface PromptRunLookupRunOutput {
  readonly content?: string;
  readonly data?: unknown;
}

export interface PromptRunLookupOrchestratorRun {
  readonly userInstruction?: string;
  readonly finalAnswer?: string;
}

export interface PromptRunLookupSubAgentRun {
  readonly instruction?: string;
  readonly output?: PromptRunLookupRunOutput;
}

export interface PromptRunContextPromptLookup {
  readonly orchestratorRunById?: (runId: string) => PromptRunLookupOrchestratorRun | undefined;
  readonly subAgentRunById?: (runId: string) => PromptRunLookupSubAgentRun | undefined;
}

export type PromptRunContextPromptRef =
  | {
      readonly kind: 'chat_message';
      readonly id: string;
      readonly label: string;
      readonly excerpt: string;
      readonly content: string;
    }
  | {
      readonly kind: 'workspace_file';
      readonly path: string;
      readonly name: string;
      readonly content?: string;
      readonly truncated?: boolean;
    }
  | {
      readonly kind: 'workspace_directory';
      readonly path: string;
      readonly name: string;
      readonly role?: 'target' | 'context';
      readonly tree?: string;
      readonly fileCount?: number;
      readonly contextFiles?: readonly {
        readonly name: string;
        readonly path: string;
        readonly content: string;
        readonly truncated: boolean;
      }[];
    }
  | {
      readonly kind: 'mission_doc';
      readonly id: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly body?: string;
    }
  | {
      readonly kind: 'git_diff';
      readonly id: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly summary?: string;
      readonly files?: readonly {
        readonly path: string;
        readonly additions?: number;
        readonly deletions?: number;
        readonly binary?: boolean;
        readonly status?: string;
        readonly patch?: string;
      }[];
    }
  | {
      readonly kind: 'orchestrator_run';
      readonly runId: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly userInstruction?: string;
      readonly finalAnswer?: string;
      readonly recalled?: boolean;
    }
  | {
      readonly kind: 'sub_agent_run';
      readonly runId: string;
      readonly label: string;
      readonly excerpt?: string;
      readonly instruction?: string;
      readonly outputContent?: string;
      readonly recalled?: boolean;
    };
