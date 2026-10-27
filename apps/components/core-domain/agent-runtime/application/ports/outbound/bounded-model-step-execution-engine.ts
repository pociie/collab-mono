import type { ResolvedScopedAgentConfiguration } from '../../../domain/agent-configuration/index.js';

export interface BoundedModelStepExecutionContext {
  readonly loopRef: string;
  readonly stepCount: number;
  readonly agentConfiguration: ResolvedScopedAgentConfiguration;
}

export interface BoundedModelStepExecutionEngine {
  readonly mechanism: 'native' | 'mastra';
  execute<T>(input: {
    readonly context: BoundedModelStepExecutionContext;
    readonly delegate: () => Promise<T>;
  }): Promise<T>;
}
