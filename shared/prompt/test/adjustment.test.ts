import { describe, expect, it } from 'vitest';
import type {
  AdjustmentAgent,
  AdjustmentPromptInput,
} from '../index.js';
import { runAdjustment } from '../runner.js';
import { decodeAdjustmentProposal } from '../response.js';

const input: AdjustmentPromptInput = {
  userQuestion: '결제 실패 메시지를 어떻게 보여주면 좋을까요?',
  goal: {
    id: 'goal-error-policy',
    title: '결제 오류 안내 정책 결정',
    dod: '실패 유형별 사용자 안내 문구를 확정한다.',
  },
  mission: {
    id: 'mission-payment-v2',
    title: '결제 모듈 v2',
  },
  workflow: {
    id: 'workflow-error-policy',
    stepId: 'step-policy-review',
  },
  promptTemplate: {
    id: 'prompt-spec-policy',
    version: 1,
    title: '오류 안내 정책 조정',
    agent: 'spec',
    category: 'Spec',
    purpose: 'adjustment_request',
    inputs: ['goal.title', 'goal.dod'],
    template: '결정이 필요한 정책을 질문과 선택지로 작성한다.',
    outputSchema: {
      type: 'adjustment_proposal',
      interactionKinds: ['single_select'],
    },
  },
};

const materialization = {
  requestId: 'adj-error-policy',
  promptRunId: 'prompt-run-error-policy',
  parserVersion: '1',
  requestedBy: { userId: '@me', agentId: 'spec' },
};

describe('runAdjustment', () => {
  it('normalizes interaction aliases at the response adapter boundary', () => {
    const aliases = [
      decodeAdjustmentProposal({ type: 'visual_decision', options: [] }),
      decodeAdjustmentProposal({ type: 'code-select', options: [] }),
      decodeAdjustmentProposal({ type: 'direction', questions: [] }),
      decodeAdjustmentProposal({ type: 'unknown', options: [] }),
    ];

    expect(aliases.map((decoded) => decoded.proposal?.interaction.kind)).toEqual([
      'visual_select',
      'code_direction',
      'form',
      'single_select',
    ]);
  });

  it('normalizes a fenced JSON answer and materializes an AST request', async () => {
    const agent: AdjustmentAgent = {
      provider: 'fixture',
      generate: async () => ({
        output: `결정 요청입니다.
\`\`\`json
{
  "category": "Spec",
  "type": "option_select",
  "label": "오류 메시지 정책",
  "prompt": "사용자 화면에 PG 코드를 노출할까요?",
  "blocking": true,
  "options": [
    { "id": "expose", "name": "코드 노출", "desc": "화면에 PG 코드를 함께 표시합니다." },
    { "id": "generic", "name": "일반 메시지", "desc": "화면에는 일반화된 문구만 표시합니다." }
  ]
}
\`\`\``,
      }),
    };

    const result = await runAdjustment({ agent, input, materialization, createdAt: '2026-06-02T00:00:00Z' });

    expect(result.status).toBe('materialized');
    expect(result.promptRun.status).toBe('materialized');
    if (result.status !== 'materialized') throw new Error('Expected materialized adjustment');
    expect(result.request).toMatchObject({
      id: 'adj-error-policy',
      goalId: 'goal-error-policy',
      workflowId: 'workflow-error-policy',
      promptTemplateId: 'prompt-spec-policy',
      title: '오류 메시지 정책',
      question: '사용자 화면에 PG 코드를 노출할까요?',
      interaction: { kind: 'single_select' },
      provenance: {
        promptRunId: 'prompt-run-error-policy',
        schemaVersion: 1,
        parserVersion: '1',
      },
    });
    expect(result.request.options).toHaveLength(2);
  });

  it('keeps invalid free text for manual review', async () => {
    const agent: AdjustmentAgent = {
      provider: 'fixture',
      generate: async () => ({ output: '일반 메시지만 노출하는 편이 좋습니다.' }),
    };

    const result = await runAdjustment({ agent, input, materialization });

    expect(result.status).toBe('needs_review');
    expect(result.promptRun.status).toBe('needs_review');
    expect(result.promptRun.rawResponse).toContain('일반 메시지만');
    expect('request' in result).toBe(false);
  });

  it('keeps qa review items in interaction without creating legacy options', async () => {
    const agent: AdjustmentAgent = {
      provider: 'fixture',
      generate: async () => ({
        output: {
          category: 'QA',
          type: 'qa_review',
          title: '결제 실패 시나리오 검토',
          question: '재현 조건을 확인해주세요.',
          interaction: {
            kind: 'qa_review',
            items: [{ id: 'timeout', label: 'PG timeout 재현' }],
          },
        },
      }),
    };

    const result = await runAdjustment({ agent, input, materialization });

    expect(result.status).toBe('materialized');
    if (result.status !== 'materialized') throw new Error('Expected materialized adjustment');
    expect(result.request.options).toEqual([]);
    expect(result.request.interaction).toMatchObject({
      kind: 'qa_review',
      items: [{ id: 'timeout', label: 'PG timeout 재현' }],
    });
  });
});
