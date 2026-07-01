import type {
  EvaluateHandoffEvidenceGate,
  EvaluateHandoffEvidenceGateInput,
  HandoffEvidenceGateReport,
} from '../ports/inbound/evaluate-handoff-evidence-gate.js';
import type {
  HandoffEvidenceGateEvaluator,
  HandoffEvidenceGateOutcome,
} from '../../domain/handoff/index.js';

export interface HandoffEvidenceGateReportAssembly {
  assemble(input: {
    readonly outcome: HandoffEvidenceGateOutcome;
  }): HandoffEvidenceGateReport;
}

export class DefaultHandoffEvidenceGateReportAssembler implements HandoffEvidenceGateReportAssembly {
  assemble(input: {
    readonly outcome: HandoffEvidenceGateOutcome;
  }): HandoffEvidenceGateReport {
    return input.outcome.report();
  }
}

export class HandoffEvidenceGateEvaluationRunner {
  constructor(
    private readonly evaluator: HandoffEvidenceGateEvaluator,
    private readonly reportAssembler: HandoffEvidenceGateReportAssembly =
      new DefaultHandoffEvidenceGateReportAssembler(),
  ) {}

  evaluate(input: EvaluateHandoffEvidenceGateInput): HandoffEvidenceGateReport {
    return this.reportAssembler.assemble({
      outcome: this.evaluator.outcome(input),
    });
  }
}

export function createEvaluateHandoffEvidenceGateUseCase(deps: {
  readonly evaluator: HandoffEvidenceGateEvaluator;
  readonly reportAssembler?: HandoffEvidenceGateReportAssembly;
}): EvaluateHandoffEvidenceGate {
  const runner = new HandoffEvidenceGateEvaluationRunner(
    deps.evaluator,
    deps.reportAssembler,
  );

  return {
    conduct(input: EvaluateHandoffEvidenceGateInput): HandoffEvidenceGateReport {
      return runner.evaluate(input);
    },
  };
}
