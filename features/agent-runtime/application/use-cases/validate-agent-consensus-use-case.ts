import type {
  ConsensusEvaluationInput,
  ConsensusEvaluationOutcome,
  ConsensusReport,
} from '../../domain/confidence/index.js';
import {
  ConsensusEvaluation,
} from '../../domain/confidence/index.js';
import type {
  ValidateAgentConsensus,
  ValidateAgentConsensusInput,
} from '../ports/inbound/validate-agent-consensus.js';

export interface AgentConsensusEvaluationInputAssembly {
  assemble(input: ValidateAgentConsensusInput): ConsensusEvaluationInput;
}

export class DefaultAgentConsensusEvaluationInputAssembler
implements AgentConsensusEvaluationInputAssembly {
  assemble(input: ValidateAgentConsensusInput): ConsensusEvaluationInput {
    return {
      outputs: input.outputs,
      quorumSize: input.quorumSize,
      minAgreementScore: input.minAgreementScore,
      riskyAction: input.riskyAction,
    };
  }
}

export interface AgentConsensusReportAssembly {
  assemble(input: {
    readonly outcome: ConsensusEvaluationOutcome;
  }): ConsensusReport;
}

export class DefaultAgentConsensusReportAssembler implements AgentConsensusReportAssembly {
  assemble(input: {
    readonly outcome: ConsensusEvaluationOutcome;
  }): ConsensusReport {
    return input.outcome.report();
  }
}

export class AgentConsensusValidationRunner {
  constructor(
    private readonly inputAssembler: AgentConsensusEvaluationInputAssembly =
      new DefaultAgentConsensusEvaluationInputAssembler(),
    private readonly reportAssembler: AgentConsensusReportAssembly =
      new DefaultAgentConsensusReportAssembler(),
  ) {}

  validate(input: ValidateAgentConsensusInput): ConsensusReport {
    const evaluationInput = this.inputAssembler.assemble(input);
    const outcome = ConsensusEvaluation.from(evaluationInput).outcome();
    return this.reportAssembler.assemble({ outcome });
  }
}

export interface ValidateAgentConsensusUseCaseDependencies {
  readonly inputAssembler?: AgentConsensusEvaluationInputAssembly;
  readonly reportAssembler?: AgentConsensusReportAssembly;
}

export function createValidateAgentConsensusUseCase(
  dependencies: ValidateAgentConsensusUseCaseDependencies = {},
): ValidateAgentConsensus {
  const runner = new AgentConsensusValidationRunner(
    dependencies.inputAssembler,
    dependencies.reportAssembler,
  );

  return {
    conduct(input: ValidateAgentConsensusInput): ConsensusReport {
      return runner.validate(input);
    },
  };
}
