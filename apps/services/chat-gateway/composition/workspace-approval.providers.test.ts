import { describe, expect, it, vi } from 'vitest';
import {
  ResolveWorkspaceApprovalCommand,
} from '../adapters/inbound/cqrs/commands/resolve-workspace-approval.command.js';
import {
  WorkspaceApprovalAcceptedEvent,
  WorkspaceApprovalRejectedEvent,
} from '../adapters/inbound/cqrs/events/workspace-approval-resolved.event.js';
import {
  createWorkspaceApprovalResolutionEvents,
  createWorkspaceApprovalResolutionRequester,
} from './workspace-approval.providers.js';

describe('workspace approval providers', () => {
  it('adapts resolution requests to the Nest command bus command', async () => {
    const resolution = { outcome: 'missing' };
    const commandBus = {
      execute: vi.fn(async () => resolution),
    };
    const request = {
      approvalId: 'approval-1',
      approved: true,
      resolvedAt: 1000,
    };

    const requester = createWorkspaceApprovalResolutionRequester(commandBus as never);

    await expect(requester.resolve(request)).resolves.toBe(resolution);
    expect(commandBus.execute).toHaveBeenCalledWith(expect.any(ResolveWorkspaceApprovalCommand));
    const calls = commandBus.execute.mock.calls as unknown as [[ResolveWorkspaceApprovalCommand]];
    expect(calls[0][0].input).toEqual(request);
  });

  it('adapts approval resolution events to the Nest event bus events', () => {
    const eventBus = {
      publish: vi.fn(),
    };
    const eventPublisher = createWorkspaceApprovalResolutionEvents(eventBus as never);
    const input = {
      approval: {
        id: 'approval-1',
        requestRefId: 'request-1',
        orchestratorRunId: 'orch-1',
        subAgentRunId: 'sub-1',
        status: 'approved' as const,
        title: 'Approve workspace edit',
        summary: 'Need write access',
        reason: 'Workspace edit requires approval',
        action: 'workspace_edit' as const,
        requestedAt: 1000,
        resolvedAt: 2000,
      },
      pending: {
        approval: {
          id: 'approval-1',
          requestRefId: 'request-1',
          orchestratorRunId: 'orch-1',
          subAgentRunId: 'sub-1',
          status: 'pending' as const,
          title: 'Approve workspace edit',
          summary: 'Need write access',
          reason: 'Workspace edit requires approval',
          action: 'workspace_edit' as const,
          requestedAt: 1000,
        },
        socketId: 'client-1',
        workspacePath: '/workspace',
        plan: {
          summary: 'Update docs',
          files: [],
        },
        requestRef: {
          id: 'request-1',
          label: 'Request',
          excerpt: 'Need write access',
        },
      },
      decision: {
        kind: 'coordination_resolved' as const,
        approvalId: 'approval-1',
        executionId: 'sub-1',
        resolvedAt: new Date(2000),
      },
    };

    eventPublisher.accepted(input);
    eventPublisher.rejected({
      ...input,
      approval: {
        ...input.approval,
        status: 'rejected',
      },
      decision: {
        kind: 'coordination_rejected',
        approvalId: 'approval-1',
        executionId: 'sub-1',
        rejectedAt: new Date(3000),
      },
    });

    expect(eventBus.publish).toHaveBeenNthCalledWith(1, expect.any(WorkspaceApprovalAcceptedEvent));
    expect(eventBus.publish).toHaveBeenNthCalledWith(2, expect.any(WorkspaceApprovalRejectedEvent));
  });
});
