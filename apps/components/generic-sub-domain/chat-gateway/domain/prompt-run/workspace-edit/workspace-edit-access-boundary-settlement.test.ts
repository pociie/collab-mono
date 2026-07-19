import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditAccessBoundarySettlement,
} from '../index.js';

describe('WorkspaceEditAccessBoundarySettlement', () => {
  it('settles disabled workspace edit access as traces, patches, and reply delivery', () => {
    const settlement = WorkspaceEditAccessBoundarySettlement.blockedByExecutionAuthority({
      runId: 'sub-1',
      routeExecutionAuthority: {
        reasons: ['workspace edit disabled'],
      },
      completedAt: 123,
    });

    expect(settlement.runTrace()).toMatchObject({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'guardrail',
      status: 'success',
      summary: 'workspace edit disabled',
    });
    expect(settlement.subAgentPatch()).toMatchObject({
      status: 'completed',
      completedAt: 123,
      output: {
        kind: 'text',
        summary: '워크스페이스 수정 권한이 비활성화되어 작업을 중단했습니다.',
      },
    });
    expect(settlement.orchestratorPatch()).toMatchObject({
      status: 'completed',
      completedAt: 123,
      finalAnswer: expect.stringContaining('워크스페이스 수정'),
    });
    expect(settlement.replyDelivery()).toMatchObject({
      completion: {
        content: expect.stringContaining('워크스페이스 수정'),
        completedAt: 123,
      },
    });
    expect(settlement.replyDeliveryStep()).toMatchObject({
      kind: 'available',
      delivery: {
        completion: {
          content: expect.stringContaining('워크스페이스 수정'),
          completedAt: 123,
        },
      },
    });
    expect(settlement.accessBoundaryImpact()).toMatchObject({
      runTrace: {
        runId: 'sub-1',
        runKind: 'sub_agent',
        type: 'guardrail',
        status: 'success',
      },
      subAgentPatch: {
        status: 'completed',
        completedAt: 123,
        output: {
          kind: 'text',
          summary: '워크스페이스 수정 권한이 비활성화되어 작업을 중단했습니다.',
        },
      },
      orchestratorPatch: {
        status: 'completed',
        completedAt: 123,
        finalAnswer: expect.stringContaining('워크스페이스 수정'),
      },
      replyDelivery: {
        completion: {
          content: expect.stringContaining('워크스페이스 수정'),
          completedAt: 123,
        },
      },
    });
  });
});
