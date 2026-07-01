import { describe, expect, it, vi } from 'vitest';
import { ChatSocketEmitterService } from './chat-socket-emitter.service.js';

describe('ChatSocketEmitterService', () => {
  it('registers sockets and publishes approval updates by socket id', () => {
    const service = new ChatSocketEmitterService();
    const socket = {
      id: 'socket-1',
      emit: vi.fn(),
    };
    const approval = {
      id: 'approval-1',
      orchestratorRunId: 'orch-1',
      subAgentRunId: 'sub-1',
      requestRefId: 'req-1',
      title: 'Workspace edit',
      summary: 'Edit files',
      reason: 'Needs approval',
      action: 'workspace_edit',
      status: 'approved',
      requestedAt: 1000,
    };

    service.register(socket as never);
    service.approvalUpdated('socket-1', approval as never);

    expect(socket.emit).toHaveBeenCalledWith('connected', { socketId: 'socket-1' });
    expect(socket.emit).toHaveBeenCalledWith('approval_updated', { approval });
  });
});
