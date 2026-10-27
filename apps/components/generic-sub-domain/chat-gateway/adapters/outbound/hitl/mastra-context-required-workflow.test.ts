import { describe, expect, it } from 'vitest';
import { MastraContextRequiredWorkflow } from './mastra-context-required-workflow.js';

const openInput = {
  connectionId: 'socket-1',
  requestRef: {
    id: 'request-1',
    label: '문서 초안',
    excerpt: '서울시 날씨 조사 계획 문서를 작성해줘.',
  },
  score: 0.62,
  threshold: 0.75,
  missingContext: ['조사 기간 범위', '완료 기준'],
  risks: [],
  instructionContext: {
    kind: 'plan_document_generation',
    profile: 'plan-document-generation/v1',
    sourceRefs: [
      'artifacts/agent-loop/document/plan-execution-readiness/skill/loop-plan-generation/SKILL.md',
      'artifacts/agent-loop/document/plan-execution-readiness/skill/plan-execution-readiness-review/SKILL.md',
    ],
    outputContractRefs: ['contract:markdown-document-draft', 'contract:collab-mission-anchor/v1'],
    retainedAcrossResume: true,
  },
} as const;

describe('MastraContextRequiredWorkflow', () => {
  it('suspends with concrete user-owned questions and resumes only for the owning socket', async () => {
    const workflow = new MastraContextRequiredWorkflow();
    const suspension = await workflow.open(openInput);

    expect(suspension.request).toMatchObject({
      status: 'presented',
      purpose: 'clarification',
      resumeTarget: 'prompt_run_pre_execution_re_evaluation',
      authorityEffect: 'none',
      feedbackUse: 'request_re_evaluation_only',
      missingContext: ['조사 기간 범위', '완료 기준'],
      instructionContext: {
        profile: 'plan-document-generation/v1',
        retainedAcrossResume: true,
      },
    });
    expect(suspension.request.questions).toHaveLength(2);
    expect(suspension.request.questions[0]).toMatchObject({
      sourceGap: '조사 기간 범위',
      informationClass: 'effect_boundary',
    });
    expect(suspension.request.gapFingerprint).toMatch(/^[a-f0-9]{64}$/);

    await expect(
      workflow.resume({
        connectionId: 'socket-other',
        contextRequestId: suspension.request.id,
        requestRefId: 'request-1',
        response: { disposition: 'provided', content: '최근 30일을 대상으로 합니다.' },
      }),
    ).rejects.toThrow('unavailable');

    await expect(
      workflow.resume({
        connectionId: 'socket-1',
        contextRequestId: suspension.request.id,
        requestRefId: 'request-1',
        response: { disposition: 'provided', content: '최근 30일을 대상으로 합니다.' },
      }),
    ).resolves.toEqual({
      disposition: 'provided',
      content: '최근 30일을 대상으로 합니다.',
    });
    await expect(suspension.response).resolves.toEqual({
      disposition: 'provided',
      content: '최근 30일을 대상으로 합니다.',
    });
  });

  it('rejects technical evidence and unchanged repeated question sets', async () => {
    const workflow = new MastraContextRequiredWorkflow();
    await expect(
      workflow.open({
        ...openInput,
        missingContext: ['src/app.ts 파일 경로'],
      }),
    ).rejects.toThrow('No user-owned context gap');

    const suspension = await workflow.open(openInput);
    await workflow.resume({
      connectionId: 'socket-1',
      contextRequestId: suspension.request.id,
      requestRefId: 'request-1',
      response: { disposition: 'defer' },
    });
    await expect(workflow.open(openInput)).rejects.toThrow('unchanged');
  });
});
