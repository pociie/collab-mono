import type {
  ConsensusAgentOutput,
  ProjectAgentConsensusOutputs,
  ProjectAgentConsensusOutputsInput,
} from '../ports/inbound/validate-agent-consensus.js';
import {
  ConsensusCandidateCollection,
} from '../../domain/confidence/index.js';

export interface ConsensusCandidateCollectionAssembly {
  assemble(input: ProjectAgentConsensusOutputsInput): ConsensusCandidateCollection;
}

export class DefaultConsensusCandidateCollectionAssembler
implements ConsensusCandidateCollectionAssembly {
  assemble(input: ProjectAgentConsensusOutputsInput): ConsensusCandidateCollection {
    return ConsensusCandidateCollection.fromRuns(input.runs);
  }
}

export interface ConsensusAgentOutputProjectionAssembly {
  assemble(input: {
    readonly collection: ConsensusCandidateCollection;
  }): ConsensusAgentOutput[];
}

export class DefaultConsensusAgentOutputProjectionAssembler
implements ConsensusAgentOutputProjectionAssembly {
  assemble(input: {
    readonly collection: ConsensusCandidateCollection;
  }): ConsensusAgentOutput[] {
    return input.collection.outputs().map(output => ({
      agentId: output.agentId,
      label: output.label,
      content: output.content,
      risks: output.risks ? [...output.risks] : undefined,
      requiresApproval: output.requiresApproval,
    }));
  }
}

export class ConsensusAgentOutputProjectionRunner {
  constructor(
    private readonly collectionAssembler: ConsensusCandidateCollectionAssembly =
      new DefaultConsensusCandidateCollectionAssembler(),
    private readonly outputAssembler: ConsensusAgentOutputProjectionAssembly =
      new DefaultConsensusAgentOutputProjectionAssembler(),
  ) {}

  project(input: ProjectAgentConsensusOutputsInput): ConsensusAgentOutput[] {
    const collection = this.collectionAssembler.assemble(input);
    return this.outputAssembler.assemble({ collection });
  }
}

export interface ProjectAgentConsensusOutputsUseCaseDependencies {
  readonly collectionAssembler?: ConsensusCandidateCollectionAssembly;
  readonly outputAssembler?: ConsensusAgentOutputProjectionAssembly;
}

export function createProjectAgentConsensusOutputsUseCase(
  dependencies: ProjectAgentConsensusOutputsUseCaseDependencies = {},
): ProjectAgentConsensusOutputs {
  const runner = new ConsensusAgentOutputProjectionRunner(
    dependencies.collectionAssembler,
    dependencies.outputAssembler,
  );

  return {
    conduct(input: ProjectAgentConsensusOutputsInput): ConsensusAgentOutput[] {
      return runner.project(input);
    },
  };
}
