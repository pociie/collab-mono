import { describe, expect, it, vi } from 'vitest';
import type {
  PendingWorkspaceEditApproval,
  WorkspaceEditApprovalRequest,
  WorkspaceEditApprovalResolution,
} from '../../../../domain/prompt-run/index.js';
import { ResolveWorkspaceApprovalCommand } from '../commands/resolve-workspace-approval.command.js';
import {
  WorkspaceApprovalAcceptedEvent,
  WorkspaceApprovalRejectedEvent,
} from '../events/workspace-approval-resolved.event.js';
import { ResolveWorkspaceApprovalHandler } from './resolve-workspace-approval.handler.js';
import {
  WorkspaceApprovalAcceptedHandler,
  WorkspaceApprovalRejectedHandler,
} from './workspace-approval-events.handler.js';

const approval: WorkspaceEditApprovalRequest = {
  id: 'approval-1',
  orchestratorRunId: 'orchestrator-1',
  subAgentRunId: 'sub-agent-1',
  requestRefId: 'request-1',
  title: 'Approve workspace edit',
  summary: 'Update docs',
  reason: 'Workspace write requires approval',
  action: 'workspace_edit',
  status: 'approved',
  requestedAt: 1,
  resolvedAt: 2,
};

const pending: PendingWorkspaceEditApproval = {
  approval,
  socketId: 'socket-1',
  workspacePath: '/workspace',
  plan: {
    summary: 'Update docs',
    files: [
      {
        path: 'docs/README.md',
        action: 'update',
        content: '# Docs',
      },
    ],
  },
  requestRef: {
    id: 'request-1',
    label: 'Update docs',
    excerpt: 'update docs',
  },
};

describe('workspace approval CQRS boundary smoke', () => {
  it('delegates command execution to the workspace approval resolution request port', async () => {
    const resolution: WorkspaceEditApprovalResolution = {
      outcome: 'accepted',
      approval,
      pending,
    };
    const resolutionRequests = {
      resolve: vi.fn(() => resolution),
    };
    const handler = new ResolveWorkspaceApprovalHandler(resolutionRequests);
    const command = new ResolveWorkspaceApprovalCommand({
      approvalId: 'approval-1',
      approved: true,
      resolvedAt: 2,
    });

    await expect(handler.execute(command)).resolves.toBe(resolution);
    expect(resolutionRequests.resolve).toHaveBeenCalledWith(command.input);
  });

  it('publishes accepted approval updates through the client registry', () => {
    const sockets = {
      register: vi.fn(),
      unregister: vi.fn(),
      approvalUpdated: vi.fn(),
    };
    const handler = new WorkspaceApprovalAcceptedHandler(sockets);

    handler.handle(new WorkspaceApprovalAcceptedEvent({
      approval,
      pending,
      decision: { kind: 'coordination_resolved' } as never,
    }));

    expect(sockets.approvalUpdated).toHaveBeenCalledWith('socket-1', approval);
  });

  it('publishes rejected approval updates through the client registry', () => {
    const rejectedApproval: WorkspaceEditApprovalRequest = {
      ...approval,
      status: 'rejected',
    };
    const sockets = {
      register: vi.fn(),
      unregister: vi.fn(),
      approvalUpdated: vi.fn(),
    };
    const handler = new WorkspaceApprovalRejectedHandler(sockets);

    handler.handle(new WorkspaceApprovalRejectedEvent({
      approval: rejectedApproval,
      pending: {
        ...pending,
        approval: rejectedApproval,
      },
      decision: { kind: 'coordination_rejected' } as never,
    }));

    expect(sockets.approvalUpdated).toHaveBeenCalledWith('socket-1', rejectedApproval);
  });
});
