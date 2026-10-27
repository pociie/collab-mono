import type {
  BoundedModelLoopPlan,
  ModelStepDecisionStatus,
  ModelStepEffectStatus,
  ModelStepReceipt,
  ModelStepTerminalStatus,
  ModelStepValidationDecision,
} from '../../../domain/model-execution/index.js';
import type { ScopedAgentConfigurationChain } from '../../../domain/agent-configuration/index.js';

export interface BoundedModelStepExecution<TStepOutput> {
  readonly output: TStepOutput;
  readonly candidateRef: string;
  readonly candidateDigest?: string;
  readonly effectStatus: ModelStepEffectStatus;
}

export interface BoundedModelStepRunner<TStepInput, TStepOutput> {
  execute(input: {
    readonly stepInput: TStepInput;
    readonly stepCount: number;
    readonly cancellationSignal?: AbortSignal;
  }): Promise<BoundedModelStepExecution<TStepOutput>>;
}

export interface BoundedModelStepValidator<TStepInput, TStepOutput> {
  validate(input: {
    readonly stepOutput: TStepOutput;
    readonly candidateRef: string;
    readonly candidateDigest?: string;
    readonly stepCount: number;
  }): ModelStepValidationDecision<TStepInput> | Promise<ModelStepValidationDecision<TStepInput>>;
}

export interface ExecuteBoundedModelLoopInput<TStepInput, TStepOutput> {
  readonly plan: BoundedModelLoopPlan;
  readonly initialInput: TStepInput;
  readonly runner: BoundedModelStepRunner<TStepInput, TStepOutput>;
  readonly validator: BoundedModelStepValidator<TStepInput, TStepOutput>;
  readonly agentConfiguration?: ScopedAgentConfigurationChain;
  readonly cancellationSignal?: AbortSignal;
}

export interface ExecuteBoundedModelLoopResult<TStepOutput> {
  readonly status: ModelStepTerminalStatus;
  readonly completedStepCount: number;
  readonly output?: TStepOutput;
  readonly receipts: readonly ModelStepReceipt[];
  readonly finalDecision: Exclude<ModelStepDecisionStatus, 'continue'>;
  readonly executionMechanism: 'native' | 'mastra';
  readonly agentConfigurationRef: string;
}

export interface ExecuteBoundedModelLoop {
  conduct<TStepInput, TStepOutput>(
    input: ExecuteBoundedModelLoopInput<TStepInput, TStepOutput>,
  ): Promise<ExecuteBoundedModelLoopResult<TStepOutput>>;
}
