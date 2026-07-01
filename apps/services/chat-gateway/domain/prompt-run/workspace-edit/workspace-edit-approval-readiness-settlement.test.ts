import { describe, expect, it } from 'vitest';
import {
  WorkspaceEditApprovalGateSettlement,
  WorkspaceEditApprovalReadinessSettlement,
  WorkspaceEditApprovalWaitingSettlement,
} from '../index.js';

describe('WorkspaceEditApprovalReadinessSettlement', () => {
  it('settles a workspace edit run into approval waiting state with trace context', () => {
    const settlement = WorkspaceEditApprovalReadinessSettlement.waitingForApproval({
      runId: 'sub-1',
      approvalFiles: [{ path: 'README.md', action: 'update' }],
      context: {
        policyMode: 'proposalOnly',
        plan: {
          summary: 'README를 수정합니다.',
          files: [{ path: 'README.md', action: 'update' }],
        },
        routeExecutionAuthority: {
          authority: 'approval_before_write',
        },
        approvalId: 'approval-1',
        negotiationSessionId: 'nego-1',
        consensus: {
          decision: 'proceed_with_approval',
        },
        gate: {
          summary: '승인 후 진행합니다.',
        },
      },
    });

    expect(settlement.subAgentPatch()).toEqual({
      status: 'waiting_approval',
      output: {
        kind: 'structured',
        summary: '워크스페이스 파일 작성 계획을 보존하고 사용자 승인/조정을 기다립니다.',
        data: {
          policyMode: 'proposalOnly',
          plan: {
            summary: 'README를 수정합니다.',
            files: [{ path: 'README.md', action: 'update' }],
          },
          routeExecutionAuthority: {
            authority: 'approval_before_write',
          },
          approvalId: 'approval-1',
          negotiationSessionId: 'nego-1',
          consensus: {
            decision: 'proceed_with_approval',
          },
          gate: {
            summary: '승인 후 진행합니다.',
          },
        },
      },
    });
    expect(settlement.waitingTrace()).toEqual({
      runId: 'sub-1',
      runKind: 'sub_agent',
      type: 'tool_call',
      status: 'running',
      summary: '워크스페이스 파일 작성 전 사용자 권한 확인을 기다리는 중입니다.',
      detail: [{ path: 'README.md', action: 'update' }],
    });
  });

  it('settles a stopped approval gate as a failed error output', () => {
    const settlement = WorkspaceEditApprovalGateSettlement.closed({
      finalAnswer: '검토 결과 파일 작성을 중단합니다.',
      completedAt: 12345,
      context: {
        policyMode: 'proposalOnly',
        plan: { summary: 'README 수정' },
        routeExecutionAuthority: { authority: 'approval_before_write' },
        consensus: { decision: 'stop' },
        gate: {
          shouldStop: true,
          summary: '위험이 해결되지 않았습니다.',
        },
        negotiationSessionId: 'nego-1',
      },
    });

    expect(WorkspaceEditApprovalGateSettlement.consensusTracePrefix()).toBe('워크스페이스 파일 작성 게이트');
    expect(settlement.subAgentPatch()).toEqual({
      status: 'failed',
      completedAt: 12345,
      output: {
        kind: 'error',
        summary: '위험이 해결되지 않았습니다.',
        content: '검토 결과 파일 작성을 중단합니다.',
        data: {
          policyMode: 'proposalOnly',
          plan: { summary: 'README 수정' },
          routeExecutionAuthority: { authority: 'approval_before_write' },
          consensus: { decision: 'stop' },
          gate: {
            shouldStop: true,
            summary: '위험이 해결되지 않았습니다.',
          },
          negotiationSessionId: 'nego-1',
        },
      },
    });
    expect(settlement.orchestratorPatch()).toEqual({
      status: 'failed',
      completedAt: 12345,
      finalAnswer: '검토 결과 파일 작성을 중단합니다.',
    });
    expect(settlement.replyDelivery()).toMatchObject({
      completion: {
        content: '검토 결과 파일 작성을 중단합니다.',
        completedAt: 12345,
      },
    });
    expect(settlement.replyDeliveryStep()).toMatchObject({
      kind: 'available',
      delivery: {
        completion: {
          content: '검토 결과 파일 작성을 중단합니다.',
          completedAt: 12345,
        },
      },
    });
    expect(settlement.closedImpact()).toMatchObject({
      subAgentPatch: {
        status: 'failed',
        completedAt: 12345,
      },
      orchestratorPatch: {
        status: 'failed',
        completedAt: 12345,
        finalAnswer: '검토 결과 파일 작성을 중단합니다.',
      },
      replyDelivery: {
        completion: {
          content: '검토 결과 파일 작성을 중단합니다.',
          completedAt: 12345,
        },
      },
    });
  });

  it('settles a context-request approval gate as a completed text output', () => {
    const settlement = WorkspaceEditApprovalGateSettlement.closed({
      finalAnswer: '추가 컨텍스트가 필요합니다.',
      completedAt: 12345,
      context: {
        plan: { summary: 'README 수정' },
        routeExecutionAuthority: { authority: 'approval_before_write' },
        gate: {
          shouldRequestContext: true,
          summary: '테스트 기준이 부족합니다.',
        },
        negotiationSessionId: 'nego-1',
      },
    });

    expect(settlement.subAgentPatch()).toMatchObject({
      status: 'completed',
      completedAt: 12345,
      output: {
        kind: 'text',
        summary: '테스트 기준이 부족합니다.',
        content: '추가 컨텍스트가 필요합니다.',
      },
    });
    expect(settlement.orchestratorPatch()).toMatchObject({
      status: 'completed',
      finalAnswer: '추가 컨텍스트가 필요합니다.',
    });
  });

  it('settles approval waiting collaboration into approval command and notifications', () => {
    const settlement = WorkspaceEditApprovalWaitingSettlement.waitingForApproval({
      runId: 'sub-1',
      agentId: 'writer',
      policyMode: 'proposalOnly',
      negotiationSessionId: 'nego-1',
      gate: {
        summary: '승인 후 진행합니다.',
      },
      approvalRequest: {
        approvalId: 'approval-1',
        requestedAt: 12345,
        orchestratorRun: { id: 'orch-1' },
        subAgentRun: { id: 'sub-1' },
        requestRef: { id: 'req-1' },
        plan: {
          summary: 'README를 수정합니다.',
          files: [{
            path: 'README.md',
            action: 'update',
            content: '# Hello',
          }],
        },
        manifest: {
          id: 'manifest-1',
          skills: [],
          mcps: [{
            name: 'filesystem',
            capabilitySnapshot: {
              descriptorHash: 'hash-1',
              source: 'local',
              version: '1.0.0',
            },
          }],
        },
        handoffPackageIds: ['handoff-1'],
        contextRefCount: 2,
        toolPolicy: {
          workspaceEdit: 'proposalOnly',
          shellCommand: 'disabled',
          webSearch: 'disabled',
        },
        routeExecutionAuthority: {
          authority: 'approval_before_write',
          requiresWorkspaceApproval: true,
          requiresHumanDecision: true,
          expectedArtifacts: [],
          requiredCapabilities: ['agent.writer'],
          missingContextKinds: [],
          coordinationSurfaceIds: ['permission'],
          reasons: ['route requires write approval'],
        },
        gateSummary: '승인 후 진행합니다.',
      },
    });

    const command = settlement.pendingApprovalCommand({
      socketId: 'socket-1',
      workspacePath: '/workspace',
      teamId: 'team-1',
      userId: 'user-1',
      requestRef: { id: 'req-1', label: 'Request', excerpt: 'Edit files' },
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
    });

    expect(command).toMatchObject({
      approval: {
        id: 'approval-1',
        status: 'pending',
        files: [{
          path: 'README.md',
          action: 'update',
          patch: '--- a/README.md\n+++ b/README.md\n+# Hello',
        }],
      },
      socketId: 'socket-1',
      workspacePath: '/workspace',
      teamId: 'team-1',
      userId: 'user-1',
      mcpDescriptorApprovalPins: [{
        agentId: 'writer',
        serverName: 'filesystem',
        descriptorHash: 'hash-1',
        source: 'local',
        version: '1.0.0',
        approvedAt: 12345,
        approvalId: 'approval-1',
      }],
    });
    expect(command.plan.summary).toBe('README를 수정합니다.');
    expect(settlement.clientTraceCommand({
      requestRef: { id: 'req-1' },
      taskRef: { id: 'task-1' },
    })).toEqual({
      event: {
        type: 'step',
        label: '권한 확인 대기',
        content: '1개 파일 작성 승인 필요',
      },
      requestRef: { id: 'req-1' },
      taskRef: { id: 'task-1' },
    });
    expect(settlement.subAgentPatch()).toMatchObject({
      status: 'waiting_approval',
      output: {
        data: {
          approvalId: 'approval-1',
          negotiationSessionId: 'nego-1',
        },
      },
    });
    expect(settlement.waitingTrace()).toMatchObject({
      runId: 'sub-1',
      runKind: 'sub_agent',
      status: 'running',
      detail: [{
        path: 'README.md',
        action: 'update',
      }],
    });

    const impact = settlement.waitingImpact({
      socketId: 'socket-1',
      workspacePath: '/workspace',
      teamId: 'team-1',
      userId: 'user-1',
      requestRef: { id: 'req-1' },
      taskRef: { id: 'task-1' },
    });
    expect(impact.subAgentPatch).toMatchObject({
      status: 'waiting_approval',
      output: {
        data: {
          approvalId: 'approval-1',
          negotiationSessionId: 'nego-1',
        },
      },
    });
    expect(impact.pendingApproval.approval.id).toBe('approval-1');
    expect(impact.clientTrace.event).toEqual({
      type: 'step',
      label: '권한 확인 대기',
      content: '1개 파일 작성 승인 필요',
    });
    expect(impact.waitingTrace).toMatchObject({
      runId: 'sub-1',
      type: 'tool_call',
    });
  });
});
