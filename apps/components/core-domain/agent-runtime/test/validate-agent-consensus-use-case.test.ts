import { describe, expect, it } from 'vitest';
import {
  createValidateAgentConsensusUseCase,
  type AgentConsensusEvaluationInputAssembly,
  type AgentConsensusReportAssembly,
} from '../application/use-cases/validate-agent-consensus-use-case.js';

describe('createValidateAgentConsensusUseCase', () => {
  it('validates agent consensus through the confidence domain', () => {
    const report = createValidateAgentConsensusUseCase().conduct({
      requestRef: 'request-1',
      outputs: [
        { agentId: 'a', content: 'Use runtime session policy object' },
        { agentId: 'b', content: 'Use runtime session policy object for this change' },
      ],
    });

    expect(report).toMatchObject({
      quorumStatus: 'met',
      decision: 'proceed',
      unresolvedRisks: [],
    });
    expect(report.agreementScore).toBeGreaterThanOrEqual(0.55);
  });

  it('assembles consensus evaluation input and report through injected collaborators', () => {
    const received: unknown[] = [];
    const inputAssembler: AgentConsensusEvaluationInputAssembly = {
      assemble(input) {
        received.push({
          stage: 'input',
          requestRef: input.requestRef,
          sourceOutputCount: input.outputs.length,
        });
        return {
          outputs: [
            { agentId: 'a', content: 'Use runtime package boundary' },
            { agentId: 'b', content: 'Use runtime package boundary for this change' },
          ],
          quorumSize: 2,
          minAgreementScore: 0.55,
        };
      },
    };
    const reportAssembler: AgentConsensusReportAssembly = {
      assemble(input) {
        const report = input.outcome.report();
        received.push({
          stage: 'report',
          decision: report.decision,
          quorumStatus: report.quorumStatus,
        });
        return {
          ...report,
          recommendations: [...report.recommendations, 'Injected report projection.'],
        };
      },
    };

    const report = createValidateAgentConsensusUseCase({
      inputAssembler,
      reportAssembler,
    }).conduct({
      requestRef: 'request-injected',
      outputs: [{ agentId: 'source', content: 'source content' }],
    });

    expect(report).toMatchObject({
      quorumStatus: 'met',
      decision: 'proceed',
      recommendations: ['Injected report projection.'],
    });
    expect(received).toEqual([
      {
        stage: 'input',
        requestRef: 'request-injected',
        sourceOutputCount: 1,
      },
      {
        stage: 'report',
        decision: 'proceed',
        quorumStatus: 'met',
      },
    ]);
  });
});
