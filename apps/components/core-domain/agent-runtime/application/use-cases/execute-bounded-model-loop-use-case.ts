import {
  openBoundedModelLoop,
  settleBoundedModelStep,
  type BoundedModelLoopState,
  type ModelStepReceipt,
  type ModelStepTerminalStatus,
} from '../../domain/model-execution/index.js';
import {
  defaultScopedAgentConfigurationChain,
  resolveScopedAgentConfiguration,
} from '../../domain/agent-configuration/index.js';
import type { BoundedModelStepExecutionEngine } from '../ports/outbound/bounded-model-step-execution-engine.js';
import type {
  ExecuteBoundedModelLoop,
  ExecuteBoundedModelLoopInput,
  ExecuteBoundedModelLoopResult,
} from '../ports/inbound/execute-bounded-model-loop.js';

export class ExecuteBoundedModelLoopUseCase implements ExecuteBoundedModelLoop {
  constructor(private readonly executionEngine: BoundedModelStepExecutionEngine) {}

  async conduct<TStepInput, TStepOutput>(
    input: ExecuteBoundedModelLoopInput<TStepInput, TStepOutput>,
  ): Promise<ExecuteBoundedModelLoopResult<TStepOutput>> {
    let state = openBoundedModelLoop(input.plan);
    let stepInput = input.initialInput;
    let output: TStepOutput | undefined;
    const receipts: ModelStepReceipt[] = [];
    const agentConfiguration = resolveScopedAgentConfiguration(
      input.agentConfiguration ?? defaultScopedAgentConfigurationChain(input.plan.maxIterations),
    );
    if (input.plan.maxIterations > agentConfiguration.maxTurns) {
      throw new Error('bounded model loop exceeds scoped agent turn budget');
    }

    if (input.cancellationSignal?.aborted) {
      return terminalResult(
        'aborted',
        state,
        output,
        receipts,
        this.executionEngine.mechanism,
        agentConfiguration.configurationRef,
      );
    }

    while (state.completedStepCount < state.maxIterations) {
      const stepCount = state.completedStepCount + 1;
      const execution = await this.executionEngine.execute({
        context: {
          loopRef: state.loopRef,
          stepCount,
          agentConfiguration,
        },
        delegate: () =>
          input.runner.execute({
            stepInput,
            stepCount,
            cancellationSignal: input.cancellationSignal,
          }),
      });
      output = execution.output;
      const validation = await input.validator.validate({
        stepOutput: execution.output,
        candidateRef: execution.candidateRef,
        ...(execution.candidateDigest === undefined
          ? {}
          : { candidateDigest: execution.candidateDigest }),
        stepCount,
      });
      const transition = settleBoundedModelStep({
        state,
        observation: {
          candidateRef: execution.candidateRef,
          ...(execution.candidateDigest === undefined
            ? {}
            : { candidateDigest: execution.candidateDigest }),
          effectStatus: execution.effectStatus,
        },
        validation,
        aborted: input.cancellationSignal?.aborted ?? false,
      });
      state = transition.state;
      receipts.push(transition.receipt);

      if (transition.decisionStatus !== 'continue') {
        return terminalResult(
          transition.decisionStatus,
          state,
          output,
          receipts,
          this.executionEngine.mechanism,
          agentConfiguration.configurationRef,
        );
      }

      if (validation.kind !== 'revise') {
        throw new Error('bounded model loop continuation requires a revise decision');
      }
      stepInput = validation.nextInput;
    }

    return terminalResult(
      'iteration_budget_exhausted',
      state,
      output,
      receipts,
      this.executionEngine.mechanism,
      agentConfiguration.configurationRef,
    );
  }
}

function terminalResult<TStepOutput>(
  status: ModelStepTerminalStatus,
  state: BoundedModelLoopState,
  output: TStepOutput | undefined,
  receipts: readonly ModelStepReceipt[],
  executionMechanism: 'native' | 'mastra',
  agentConfigurationRef: string,
): ExecuteBoundedModelLoopResult<TStepOutput> {
  return Object.freeze({
    status,
    finalDecision: status,
    completedStepCount: state.completedStepCount,
    ...(output === undefined ? {} : { output }),
    receipts: Object.freeze([...receipts]),
    executionMechanism,
    agentConfigurationRef,
  });
}
