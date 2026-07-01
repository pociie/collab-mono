import { describe, expect, it } from 'vitest';
import {
  createMergeDynamicWorkflowConsensusUseCase,
  DefaultDynamicWorkflowConsensusMergeAssembler,
  DefaultDynamicWorkflowConsensusMergeDecisionAssembler,
  type DynamicWorkflowConsensusMergeAssembly,
  type DynamicWorkflowConsensusMergeDecisionAssembly,
} from '../application/use-cases/merge-dynamic-workflow-consensus-use-case.js';

describe('createMergeDynamicWorkflowConsensusUseCase', () => {
  it('delegates consensus merge decisions through the confidence domain', () => {
    const decision = createMergeDynamicWorkflowConsensusUseCase().conduct({
      route: 'model_response',
      baseAnswer: 'primary answer',
    });

    expect(decision).toEqual({
      action: 'proceed',
      finalAnswer: 'primary answer',
      summary: 'consensus 결과가 없어 primary output으로 진행합니다.',
      requiresApproval: false,
      shouldStop: false,
      shouldRequestContext: false,
    });
  });

  it('assembles consensus merge and decision through injected collaborators', () => {
    const received: unknown[] = [];
    const defaultMergeAssembler = new DefaultDynamicWorkflowConsensusMergeAssembler();
    const defaultDecisionAssembler = new DefaultDynamicWorkflowConsensusMergeDecisionAssembler();
    const mergeAssembler: DynamicWorkflowConsensusMergeAssembly = {
      assemble(input) {
        received.push({
          stage: 'merge',
          route: input.route,
          baseAnswer: input.baseAnswer,
        });
        return defaultMergeAssembler.assemble(input);
      },
    };
    const decisionAssembler: DynamicWorkflowConsensusMergeDecisionAssembly = {
      assemble(input) {
        received.push({
          stage: 'decision',
          action: input.outcome.action(),
          shouldStop: input.outcome.stopsExecution(),
        });
        return defaultDecisionAssembler.assemble(input);
      },
    };

    const decision = createMergeDynamicWorkflowConsensusUseCase({
      mergeAssembler,
      decisionAssembler,
    }).conduct({
      route: 'model_response',
      baseAnswer: 'primary answer',
      consensus: {
        decision: 'stop',
        agreementScore: 0.3,
        quorumStatus: 'not_met',
        dissentCount: 2,
        unresolvedRisks: ['unsafe change'],
        recommendations: ['narrow scope'],
      },
    });

    expect(decision.action).toBe('stop');
    expect(decision.shouldStop).toBe(true);
    expect(received).toEqual([
      {
        stage: 'merge',
        route: 'model_response',
        baseAnswer: 'primary answer',
      },
      {
        stage: 'decision',
        action: 'stop',
        shouldStop: true,
      },
    ]);
  });
});
