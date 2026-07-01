import type {
  DynamicWorkflowConsensusMergeDecision,
  MergeDynamicWorkflowConsensus,
  MergeDynamicWorkflowConsensusInput,
} from '../ports/inbound/merge-dynamic-workflow-consensus.js';
import {
  ConsensusMerge,
  type ConsensusMergeOutcome,
} from '../../domain/confidence/index.js';

export interface DynamicWorkflowConsensusMergeAssembly {
  assemble(input: MergeDynamicWorkflowConsensusInput): ConsensusMerge;
}

export class DefaultDynamicWorkflowConsensusMergeAssembler
implements DynamicWorkflowConsensusMergeAssembly {
  assemble(input: MergeDynamicWorkflowConsensusInput): ConsensusMerge {
    return ConsensusMerge.from(input);
  }
}

export interface DynamicWorkflowConsensusMergeDecisionAssembly {
  assemble(input: {
    readonly outcome: ConsensusMergeOutcome;
  }): DynamicWorkflowConsensusMergeDecision;
}

export class DefaultDynamicWorkflowConsensusMergeDecisionAssembler
implements DynamicWorkflowConsensusMergeDecisionAssembly {
  assemble(input: {
    readonly outcome: ConsensusMergeOutcome;
  }): DynamicWorkflowConsensusMergeDecision {
    return input.outcome.decision();
  }
}

export class DynamicWorkflowConsensusMergeRunner {
  constructor(
    private readonly mergeAssembler: DynamicWorkflowConsensusMergeAssembly =
      new DefaultDynamicWorkflowConsensusMergeAssembler(),
    private readonly decisionAssembler: DynamicWorkflowConsensusMergeDecisionAssembly =
      new DefaultDynamicWorkflowConsensusMergeDecisionAssembler(),
  ) {}

  merge(input: MergeDynamicWorkflowConsensusInput): DynamicWorkflowConsensusMergeDecision {
    return this.decisionAssembler.assemble({
      outcome: this.mergeAssembler.assemble(input).outcome(),
    });
  }
}

export function createMergeDynamicWorkflowConsensusUseCase(dependencies: {
  readonly mergeAssembler?: DynamicWorkflowConsensusMergeAssembly;
  readonly decisionAssembler?: DynamicWorkflowConsensusMergeDecisionAssembly;
} = {}): MergeDynamicWorkflowConsensus {
  const runner = new DynamicWorkflowConsensusMergeRunner(
    dependencies.mergeAssembler,
    dependencies.decisionAssembler,
  );

  return {
    conduct(input: MergeDynamicWorkflowConsensusInput): DynamicWorkflowConsensusMergeDecision {
      return runner.merge(input);
    },
  };
}
