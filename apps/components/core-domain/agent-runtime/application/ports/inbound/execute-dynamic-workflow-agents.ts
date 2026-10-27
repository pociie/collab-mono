import type {
  DynamicWorkflowAgentEffectClaim,
  DynamicWorkflowAgentExecutionUnit,
  DynamicWorkflowAgentExecutionWave,
} from '../../../domain/workflow-declaration/index.js';

export type DynamicWorkflowAgentExecutionStatus = 'completed' | 'failed' | 'blocked';

export interface DynamicWorkflowAgentExecutionRequestUnit<
  TAgent,
> extends DynamicWorkflowAgentExecutionUnit {
  readonly agent: TAgent;
}

export interface DynamicWorkflowAgentExecutionResult<TAgent, TResult> {
  readonly unitId: string;
  readonly agent: TAgent;
  readonly status: DynamicWorkflowAgentExecutionStatus;
  readonly result?: TResult;
  readonly error?: unknown;
}

export interface DynamicWorkflowAgentExecutionReport<TAgent, TResult> {
  readonly mechanism: 'mastra';
  readonly workflowId: string;
  readonly status: 'completed' | 'incomplete' | 'blocked';
  readonly settled: boolean;
  readonly waves: readonly DynamicWorkflowAgentExecutionWave[];
  readonly results: readonly DynamicWorkflowAgentExecutionResult<TAgent, TResult>[];
  readonly findings: readonly string[];
}

export interface ExecuteDynamicWorkflowAgents {
  conduct<TAgent, TResult>(input: {
    readonly workflowId: string;
    readonly units: readonly DynamicWorkflowAgentExecutionRequestUnit<TAgent>[];
    readonly maxConcurrency: number;
    readonly execute: (agent: TAgent) => Promise<TResult>;
  }): Promise<DynamicWorkflowAgentExecutionReport<TAgent, TResult>>;
}

export type { DynamicWorkflowAgentEffectClaim };
