import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditApprovalDecision,
  WorkspaceEditApprovalConclusionSettlement,
} from '../index.js';

const decision = WorkspaceEditApprovalDecision.forRequest({
  requestRef: {
    id: 'req-1',
    label: '문서 작성',
    excerpt: 'README를 작성해줘.',
  },
});

describe('WorkspaceEditApprovalDecision', () => {
  it('concludes denied approval as execution cancellation', () => {
    expect(decision.denyExecution()).toMatchObject({
      kind: 'workspace_edit_denied',
      runTransitions: [
        {
          target: 'sub_agent',
          status: 'cancelled',
          output: { kind: 'error', summary: '사용자가 권한 확인을 거부했습니다.' },
        },
        {
          target: 'orchestrator',
          status: 'cancelled',
          finalAnswer: '사용자가 권한 확인을 거부해 작업을 중단했습니다.',
        },
      ],
      reply: {
        kind: 'error',
        message: '사용자가 권한 확인을 거부해 작업을 중단했습니다.',
      },
    });
  });

  it('concludes approved edit resumption before filesystem work begins', () => {
    expect(decision.resumeApprovedEdit({ summary: 'README 작성' })).toMatchObject({
      kind: 'approved_edit_resumed',
      runTransitions: [{
        target: 'sub_agent',
        status: 'running',
        output: {
          kind: 'structured',
          summary: '사용자 승인을 받아 보존된 작업 컨텍스트로 재개합니다.',
          data: { summary: 'README 작성' },
        },
      }],
      runTraces: [{
        type: 'file_edit',
        status: 'running',
      }],
    });
  });

  it('projects applied workspace edits into traces, run output, and reply', () => {
    const conclusion = decision.completeAppliedEdit({
      plan: {
        summary: 'README 작성 완료',
        verification: ['npm test'],
      },
      relativePaths: ['README.md', 'docs/intro.md'],
      diff: {
        summary: '2 files · +20 -0',
        files: [{ path: 'README.md' }],
      },
    });

    expect(conclusion.kind).toBe('workspace_edit_completed');
    expect(conclusion.clientTraces).toHaveLength(4);
    expect(conclusion.runTraces).toContainEqual(expect.objectContaining({
      type: 'verification',
      status: 'success',
      summary: 'git diff: 2 files · +20 -0',
    }));
    expect(conclusion.runTransitions).toContainEqual(expect.objectContaining({
      target: 'sub_agent',
      status: 'completed',
      output: expect.objectContaining({
        kind: 'workspace_edit',
        content: expect.stringContaining('README.md'),
        data: { files: ['README.md', 'docs/intro.md'], verification: ['npm test'] },
      }),
    }));
    expect(conclusion.reply).toMatchObject({
      kind: 'completed',
      content: expect.stringContaining('README 작성 완료'),
    });
  });

  it('settles a completed approval conclusion into run patches, trace intents, and reply delivery', () => {
    const conclusion = decision.completeAppliedEdit({
      plan: {
        summary: 'README 작성 완료',
        verification: ['npm test'],
      },
      relativePaths: ['README.md'],
      diff: {
        summary: '1 file changed',
        files: [{ path: 'README.md' }],
      },
    });
    const settlement = WorkspaceEditApprovalConclusionSettlement.from(conclusion);

    expect(settlement.runTransitionPatches({ completedAt: 3000 })).toEqual([
      expect.objectContaining({
        target: 'sub_agent',
        patch: expect.objectContaining({
          status: 'completed',
          completedAt: 3000,
          output: expect.objectContaining({ kind: 'workspace_edit' }),
        }),
      }),
      expect.objectContaining({
        target: 'orchestrator',
        patch: expect.objectContaining({
          status: 'completed',
          completedAt: 3000,
          finalAnswer: expect.stringContaining('README 작성 완료'),
        }),
      }),
    ]);
    expect(settlement.runPatches({ completedAt: 3000 })).toEqual({
      subAgent: expect.objectContaining({
        status: 'completed',
        completedAt: 3000,
        output: expect.objectContaining({ kind: 'workspace_edit' }),
      }),
      orchestrator: expect.objectContaining({
        status: 'completed',
        completedAt: 3000,
        finalAnswer: expect.stringContaining('README 작성 완료'),
      }),
    });
    expect(settlement.runTraceIntents({ subAgentRunId: 'sub-1' })).toContainEqual(expect.objectContaining({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'verification',
      summary: 'git diff: 1 file changed',
    }));
    expect(settlement.replyDelivery({ completedAt: 3000, maxChunkLength: 12 })).toEqual(expect.objectContaining({
      completion: expect.objectContaining({
        completedAt: 3000,
        content: expect.stringContaining('README 작성 완료'),
      }),
    }));
    expect(settlement.replyStep()).toMatchObject({
      kind: 'available',
      reply: {
        kind: 'completed',
      },
    });
    expect(settlement.replyDeliveryStep({ completedAt: 3000, maxChunkLength: 12 })).toMatchObject({
      kind: 'available',
      delivery: {
        completion: {
          completedAt: 3000,
        },
      },
    });
    expect(settlement.clientDelivery({
      completedAt: 3000,
      publishReplyDeltas: true,
      maxChunkLength: 12,
    })).toEqual(expect.objectContaining({
      traceEvents: expect.arrayContaining([
        expect.objectContaining({ type: 'workspace_file_edit' }),
      ]),
      replyDeltas: expect.arrayContaining([
        expect.stringContaining('README'),
      ]),
      consensusTraceRequested: true,
      completion: expect.objectContaining({
        completedAt: 3000,
        content: expect.stringContaining('README 작성 완료'),
      }),
    }));
    expect(settlement.conclusionImpact({
      completedAt: 3000,
      publishReplyDeltas: true,
      subAgentRunId: 'sub-1',
      maxChunkLength: 12,
    })).toEqual(expect.objectContaining({
      runPatches: {
        subAgent: expect.objectContaining({
          status: 'completed',
          completedAt: 3000,
          output: expect.objectContaining({ kind: 'workspace_edit' }),
        }),
        orchestrator: expect.objectContaining({
          status: 'completed',
          completedAt: 3000,
          finalAnswer: expect.stringContaining('README 작성 완료'),
        }),
      },
      runTraceIntents: expect.arrayContaining([
        expect.objectContaining({
          runId: 'sub-1',
          runKind: 'sub_agent',
          type: 'verification',
        }),
      ]),
      clientDelivery: expect.objectContaining({
        replyDeltas: expect.arrayContaining([
          expect.stringContaining('README'),
        ]),
        consensusTraceRequested: true,
      }),
    }));
  });

  it('settles denied approval into a client error action without completion delivery', () => {
    const settlement = WorkspaceEditApprovalConclusionSettlement.from(decision.denyExecution());

    expect(settlement.replyStep()).toMatchObject({
      kind: 'available',
      reply: {
        kind: 'error',
      },
    });
    expect(settlement.replyDeliveryStep({
      completedAt: 3000,
    })).toEqual({ kind: 'none' });
    expect(settlement.clientDelivery({
      completedAt: 3000,
      publishReplyDeltas: true,
    })).toEqual({
      traceEvents: [],
      errorMessage: '사용자가 권한 확인을 거부해 작업을 중단했습니다.',
      replyDeltas: [],
      consensusTraceRequested: false,
    });
    expect(settlement.conclusionImpact({
      completedAt: 3000,
      publishReplyDeltas: true,
    })).toEqual({
      runPatches: {
        subAgent: expect.objectContaining({
          status: 'cancelled',
          completedAt: 3000,
        }),
        orchestrator: expect.objectContaining({
          status: 'cancelled',
          completedAt: 3000,
        }),
      },
      runTraceIntents: [],
      clientDelivery: {
        traceEvents: [],
        errorMessage: '사용자가 권한 확인을 거부해 작업을 중단했습니다.',
        replyDeltas: [],
        consensusTraceRequested: false,
      },
    });
  });

  it('concludes failed filesystem application as failed execution', () => {
    expect(decision.failAppliedEdit('보호된 경로는 수정할 수 없습니다.')).toMatchObject({
      kind: 'workspace_edit_failed',
      runTransitions: [
        {
          target: 'sub_agent',
          status: 'failed',
          output: { kind: 'error', summary: '보호된 경로는 수정할 수 없습니다.' },
        },
        {
          target: 'orchestrator',
          status: 'failed',
          finalAnswer: '보호된 경로는 수정할 수 없습니다.',
        },
      ],
      runTraces: [{
        type: 'error',
        status: 'failed',
        summary: '보호된 경로는 수정할 수 없습니다.',
      }],
      reply: {
        kind: 'error',
        message: '보호된 경로는 수정할 수 없습니다.',
      },
    });
  });
});
