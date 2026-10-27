export type RunQualityStatus = 'queued' | 'running' | 'waiting_context' | 'waiting_approval' | 'completed' | 'failed' | 'cancelled';

export interface RunQualityTrace {
  readonly runId: string;
  readonly ts: number;
  readonly type: string;
  readonly status?: 'running' | 'success' | 'failed';
  readonly summary: string;
  readonly detail?: unknown;
}

export interface RunQualityObservedRun {
  readonly id: string;
  readonly createdAt: number;
  readonly startedAt?: number;
  readonly completedAt?: number;
  readonly contextRefs: readonly unknown[];
  readonly output?: {
    readonly data?: unknown;
  };
}

export interface RunQualityObservedSubAgentRun extends RunQualityObservedRun {
  readonly flowId?: string;
}

export interface RunQualityObservedOrchestratorRun extends RunQualityObservedRun {
  readonly boundFlowIds?: readonly string[];
  readonly subAgentRunIds: readonly string[];
}
