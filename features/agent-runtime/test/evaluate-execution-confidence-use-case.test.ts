import { describe, expect, it } from 'vitest';
import {
  createEvaluateExecutionConfidenceUseCase,
  DefaultExecutionConfidenceReportAssembler,
  type ExecutionConfidenceReportAssembly,
} from '../application/use-cases/evaluate-execution-confidence-use-case.js';
import { ConfidenceDimensionEvaluationSet } from '../domain/confidence/index.js';

describe('createEvaluateExecutionConfidenceUseCase', () => {
  it('evaluates execution confidence through injected confidence domain collaborators', () => {
    const report = createEvaluateExecutionConfidenceUseCase({
      dimensionSet: new ConfidenceDimensionEvaluationSet([{
        id: 'risk',
        evaluate: () => ({
          id: 'risk',
          score: 0.2,
          weight: 0.2,
          reasons: ['custom risk evaluator'],
        }),
      }]),
    }).conduct({
      requestRef: 'confidence-di',
      userInstruction: '진행해줘',
      runtimeManifest: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
        loadedContextCount: 1,
      },
      toolPolicy: { workspaceEdit: 'disabled' },
      task: {
        taskClass: 'code_change',
        threshold: 0.75,
      },
    });

    expect(report.dimensions.risk).toMatchObject({
      score: 0.2,
      reasons: ['custom risk evaluator'],
    });
    expect(report.requiredApprovals).toContain('risk_gate');
    expect(report.decision).toBe('request_approval');
  });

  it('assembles execution confidence reports through an injected collaborator', () => {
    const received: unknown[] = [];
    const defaultAssembler = new DefaultExecutionConfidenceReportAssembler();
    const reportAssembler: ExecutionConfidenceReportAssembly = {
      assemble(input) {
        received.push({
          decision: input.outcome.decision(),
          requiresApproval: input.outcome.requiresApproval(),
        });
        return defaultAssembler.assemble(input);
      },
    };

    const report = createEvaluateExecutionConfidenceUseCase({
      dimensionSet: new ConfidenceDimensionEvaluationSet([{
        id: 'risk',
        evaluate: () => ({
          id: 'risk',
          score: 0.2,
          weight: 0.2,
          reasons: ['requires review'],
        }),
      }]),
    }, { reportAssembler }).conduct({
      requestRef: 'confidence-report-assembly',
      userInstruction: '진행해줘',
      runtimeManifest: {
        provider: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
        loadedContextCount: 1,
      },
      toolPolicy: { workspaceEdit: 'disabled' },
      task: {
        taskClass: 'code_change',
        threshold: 0.8,
      },
    });

    expect(report.decision).toBe('request_approval');
    expect(received).toEqual([{
      decision: 'request_approval',
      requiresApproval: true,
    }]);
  });
});
