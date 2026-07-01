import { describe, expect, it } from 'vitest';
import {
  ConsensusMerge,
  ConsensusEvaluation,
} from './index.js';

describe('ConsensusEvaluation', () => {
  it('proceeds when quorum is met and outputs agree', () => {
    const outcome = ConsensusEvaluation.from({
      outputs: [
        { agentId: 'a', content: 'Use the runtime session policy object' },
        { agentId: 'b', content: 'Use runtime session policy object for this change' },
      ],
    }).outcome();
    const report = outcome.report();

    expect(outcome.decision()).toBe('proceed');
    expect(outcome.requiresApprovalGate()).toBe(false);
    expect(outcome.requestsMoreContext()).toBe(false);
    expect(outcome.stopsExecution()).toBe(false);
    expect(report).toMatchObject({
      quorumStatus: 'met',
      decision: 'proceed',
      unresolvedRisks: [],
    });
    expect(report.agreementScore).toBeGreaterThanOrEqual(0.55);
  });

  it('keeps outcome report collections isolated', () => {
    const outcome = ConsensusEvaluation.from({
      outputs: [
        { agentId: 'a', content: 'Apply the workspace edit', risks: ['unsafe migration'] },
        { agentId: 'b', content: 'Apply workspace edit after review' },
      ],
    }).outcome();
    const report = outcome.report();

    (report.unresolvedRisks as string[]).push('mutated');
    (report.recommendations as string[]).push('mutated');

    expect(outcome.unresolvedRisks()).toEqual(['unsafe migration']);
    expect(outcome.report().unresolvedRisks).toEqual(['unsafe migration']);
    expect(outcome.report().recommendations).toEqual([
      '위험 또는 승인 조건이 남아 있어 사용자 승인 게이트를 거쳐야 합니다.',
    ]);
  });

  it('owns consensus outputs before evaluating quorum, risks, and approval demand', () => {
    const outputs = [
      { agentId: 'a', content: 'Apply the workspace edit', risks: ['unsafe migration'] },
      { agentId: 'b', content: 'Apply workspace edit after review' },
    ];
    const evaluation = ConsensusEvaluation.from({ outputs });

    outputs.pop();
    outputs[0]!.risks = [];

    const outcome = evaluation.outcome();

    expect(outcome.report()).toMatchObject({
      quorumStatus: 'met',
      unresolvedRisks: ['unsafe migration'],
      decision: 'proceed_with_approval',
    });
  });

  it('requests context when quorum is not met', () => {
    const outcome = ConsensusEvaluation.from({
      outputs: [
        { agentId: 'a', content: 'Need more target context' },
      ],
      quorumSize: 2,
    }).outcome();

    expect(outcome.requestsMoreContext()).toBe(true);
    expect(outcome.report()).toMatchObject({
      agreementScore: 1,
      quorumStatus: 'not_met',
      decision: 'request_context',
      recommendations: ['합의 판단에 필요한 agent output 수가 부족합니다.', '불일치 원인을 줄이기 위해 추가 컨텍스트 또는 명시적인 성공 기준이 필요합니다.'],
    });
  });

  it('requires approval when risks remain', () => {
    const outcome = ConsensusEvaluation.from({
      outputs: [
        { agentId: 'a', content: 'Apply the workspace edit', risks: ['unsafe migration'] },
        { agentId: 'b', content: 'Apply workspace edit after review' },
      ],
    }).outcome();

    expect(outcome.requiresApprovalGate()).toBe(true);
    expect(outcome.report()).toMatchObject({
      quorumStatus: 'met',
      decision: 'proceed_with_approval',
      unresolvedRisks: ['unsafe migration'],
    });
  });

  it('stops when agreement is very low', () => {
    const outcome = ConsensusEvaluation.from({
      outputs: [
        { agentId: 'a', content: 'rename billing aggregate' },
        { agentId: 'b', content: 'delete metrics dashboard' },
      ],
    }).outcome();

    expect(outcome.stopsExecution()).toBe(true);
    expect(outcome.report()).toMatchObject({
      quorumStatus: 'met',
      agreementScore: 0,
      dissentCount: 2,
      decision: 'stop',
    });
  });
});

describe('ConsensusMerge', () => {
  it('continues with the primary answer when no consensus report exists', () => {
    const merge = ConsensusMerge.from({ baseAnswer: 'primary answer' });
    const outcome = merge.outcome();

    expect(outcome.action()).toBe('proceed');
    expect(outcome.finalAnswer()).toBe('primary answer');
    expect(outcome.summary()).toBe('consensus 결과가 없어 primary output으로 진행합니다.');
    expect(outcome.requiresApprovalGate()).toBe(false);
    expect(outcome.stopsExecution()).toBe(false);
    expect(outcome.requestsMoreContext()).toBe(false);
    expect(outcome.decision()).toEqual({
      action: 'proceed',
      finalAnswer: 'primary answer',
      summary: 'consensus 결과가 없어 primary output으로 진행합니다.',
      requiresApproval: false,
      shouldStop: false,
      shouldRequestContext: false,
    });
    expect(merge.decision()).toEqual(outcome.decision());
  });

  it('projects request-context consensus into a context request answer', () => {
    const outcome = ConsensusMerge.from({
      baseAnswer: 'primary answer',
      consensus: {
        agreementScore: 0.2,
        quorumStatus: 'met',
        dissentCount: 2,
        unresolvedRisks: ['충돌'],
        decision: 'request_context',
        recommendations: ['성공 기준이 필요합니다.'],
      },
    }).outcome();

    expect(outcome.requestsMoreContext()).toBe(true);
    expect(outcome.stopsExecution()).toBe(false);
    expect(outcome.decision()).toMatchObject({
      action: 'request_context',
      requiresApproval: false,
      shouldRequestContext: true,
      shouldStop: false,
    });
    expect(outcome.finalAnswer()).toContain('추가로 제공');
    expect(outcome.finalAnswer()).toContain('성공 기준이 필요합니다.');
  });

  it('marks approval when consensus can proceed only behind a gate', () => {
    const outcome = ConsensusMerge.from({
      baseAnswer: 'primary answer',
      consensus: {
        agreementScore: 0.8,
        quorumStatus: 'met',
        dissentCount: 0,
        unresolvedRisks: ['unsafe edit'],
        decision: 'proceed_with_approval',
        recommendations: [],
      },
    }).outcome();

    expect(outcome.requiresApprovalGate()).toBe(true);
    expect(outcome.decision()).toMatchObject({
      action: 'proceed_with_approval',
      requiresApproval: true,
      shouldRequestContext: false,
      shouldStop: false,
      finalAnswer: expect.stringContaining('primary answer'),
    });
  });
});
