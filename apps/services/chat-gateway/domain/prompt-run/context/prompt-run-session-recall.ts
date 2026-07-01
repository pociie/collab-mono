export type PromptRunSessionRunKind = 'orchestrator' | 'sub_agent';

export type PromptRunSessionRecallKind = 'message' | 'run_output' | 'trace' | 'manifest_context';

export interface PromptRunSessionRecallHit {
  readonly kind: PromptRunSessionRecallKind;
  readonly refId: string;
  readonly sessionId: string;
  readonly runId?: string;
  readonly excerpt: string;
  readonly source: string;
  readonly createdAt: number;
}

export interface PromptRunSessionRunRecallSnapshot {
  readonly runId: string;
  readonly kind: PromptRunSessionRunKind;
  readonly agentLabel?: string;
  readonly instruction?: string;
  readonly outputSummary?: string;
  readonly outputContent?: string;
  readonly userInstruction?: string;
  readonly finalAnswer?: string;
}

export interface PromptRunSessionSearchResults {
  readonly queryId: string;
  readonly hits: readonly PromptRunSessionRecallHit[];
}
