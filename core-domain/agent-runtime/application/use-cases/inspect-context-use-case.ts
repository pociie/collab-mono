// Context Inspection use-case — 결정론적 규칙으로 context 품질을 1차 판단한다.
//
// 설계 문서: resources/plan/context-engineering-context-inspection.md §4

import type {
  ContextInspectionReport,
  InspectContext,
  InspectContextInput,
} from '../ports/inbound/inspect-context.js';
import {
  RuntimeContextInspection,
  type RuntimeContextInspectionOutcome,
} from '../../domain/context-package/index.js';

export interface RuntimeContextInspectionReportAssembly {
  assemble(input: {
    readonly outcome: RuntimeContextInspectionOutcome;
  }): ContextInspectionReport;
}

export class DefaultRuntimeContextInspectionReportAssembler
implements RuntimeContextInspectionReportAssembly {
  assemble(input: {
    readonly outcome: RuntimeContextInspectionOutcome;
  }): ContextInspectionReport {
    return input.outcome.toReport();
  }
}

export class RuntimeContextInspectionRunner {
  constructor(
    private readonly reportAssembler: RuntimeContextInspectionReportAssembly =
      new DefaultRuntimeContextInspectionReportAssembler(),
  ) {}

  conduct(input: InspectContextInput): ContextInspectionReport {
    const inspection = RuntimeContextInspection.assess(input);
    const outcome = inspection.inspectionOutcome();

    return this.reportAssembler.assemble({ outcome });
  }
}

export function createInspectContextUseCase(dependencies: {
  readonly reportAssembler?: RuntimeContextInspectionReportAssembly;
} = {}): InspectContext {
  const runner = new RuntimeContextInspectionRunner(dependencies.reportAssembler);

  return {
    conduct(input: InspectContextInput): ContextInspectionReport {
      return runner.conduct(input);
    },
  };
}
