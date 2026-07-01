import type {
  EvaluateExecutionConfidence,
  EvaluateExecutionConfidenceInput,
} from '../ports/inbound/evaluate-execution-confidence.js';
import {
  ExecutionConfidenceEvaluator,
  type ExecutionConfidenceOutcome,
  type ExecutionConfidenceEvaluatorInput,
  type ExecutionConfidenceReport,
} from '../../domain/confidence/index.js';

export interface ExecutionConfidenceReportAssembly {
  assemble(input: {
    readonly outcome: ExecutionConfidenceOutcome;
  }): ExecutionConfidenceReport;
}

export class DefaultExecutionConfidenceReportAssembler implements ExecutionConfidenceReportAssembly {
  assemble(input: {
    readonly outcome: ExecutionConfidenceOutcome;
  }): ExecutionConfidenceReport {
    return input.outcome.report();
  }
}

export class ExecutionConfidenceEvaluationRunner {
  constructor(
    private readonly evaluator: ExecutionConfidenceEvaluator,
    private readonly reportAssembler: ExecutionConfidenceReportAssembly =
      new DefaultExecutionConfidenceReportAssembler(),
  ) {}

  evaluate(input: EvaluateExecutionConfidenceInput): ExecutionConfidenceReport {
    return this.reportAssembler.assemble({
      outcome: this.evaluator.outcome(input),
    });
  }
}

export function createEvaluateExecutionConfidenceUseCase(
  options: ExecutionConfidenceEvaluatorInput = {},
  dependencies: {
    readonly reportAssembler?: ExecutionConfidenceReportAssembly;
  } = {},
): EvaluateExecutionConfidence {
  const evaluator = ExecutionConfidenceEvaluator.create(options);
  const runner = new ExecutionConfidenceEvaluationRunner(
    evaluator,
    dependencies.reportAssembler,
  );

  return {
    conduct(input: EvaluateExecutionConfidenceInput) {
      return runner.evaluate(input);
    },
  };
}
