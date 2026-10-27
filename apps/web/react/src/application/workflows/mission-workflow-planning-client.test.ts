import { beforeEach, describe, expect, it, vi } from 'vitest';

const socket = vi.hoisted(() => ({
  handlers: new Map<string, (value?: unknown) => void>(),
  once: vi.fn((event: string, handler: (value?: unknown) => void) => {
    socket.handlers.set(event, handler);
  }),
  emit: vi.fn(),
  removeAllListeners: vi.fn(),
  close: vi.fn(),
}));

vi.mock('socket.io-client', () => ({ io: vi.fn(() => socket) }));

import { requestMissionWorkflowPlan } from './mission-workflow-planning-client';

describe('requestMissionWorkflowPlan', () => {
  beforeEach(() => {
    socket.handlers.clear();
    socket.once.mockClear();
    socket.emit.mockReset();
    socket.removeAllListeners.mockClear();
    socket.close.mockClear();
  });

  it('requests a qualified server AI workflow and closes its isolated socket', async () => {
    socket.emit.mockImplementation(
      (_event: string, _request: unknown, acknowledge: (response: unknown) => void) => {
        acknowledge({
          status: 'qualified',
          requestId: 'request-1',
          missionId: 'mission-1',
          plan: { source: 'llm' },
          qualification: { status: 'qualified' },
        });
      },
    );
    const pending = requestMissionWorkflowPlan({
      requestId: 'request-1',
      teamId: 'team-1',
      missionId: 'mission-1',
      mission: { title: 'Mission' },
      goals: [],
    });
    socket.handlers.get('connect')?.();

    await expect(pending).resolves.toMatchObject({ status: 'qualified' });
    expect(socket.emit).toHaveBeenCalledWith(
      'request_mission_workflow_plan',
      expect.objectContaining({ missionId: 'mission-1' }),
      expect.any(Function),
    );
    expect(socket.close).toHaveBeenCalledOnce();
  });

  it('preserves a deterministic rejection without exposing an AI plan', async () => {
    socket.emit.mockImplementation(
      (_event: string, _request: unknown, acknowledge: (response: unknown) => void) => {
        acknowledge({
          status: 'rejected',
          requestId: 'request-2',
          missionId: 'mission-1',
          qualification: {
            status: 'unqualified',
            findings: ['coordination_policy_mismatch'],
          },
        });
      },
    );
    const pending = requestMissionWorkflowPlan({
      requestId: 'request-2',
      teamId: 'team-1',
      missionId: 'mission-1',
      mission: { title: 'Mission' },
      goals: [],
    });
    socket.handlers.get('connect')?.();

    await expect(pending).resolves.toMatchObject({
      status: 'rejected',
      qualification: { findings: ['coordination_policy_mismatch'] },
    });
  });

  it('rejects a stale response whose requestId does not match', async () => {
    socket.emit.mockImplementation(
      (_event: string, _request: unknown, acknowledge: (response: unknown) => void) => {
        acknowledge({
          status: 'qualified',
          requestId: 'stale-request',
          missionId: 'mission-1',
          plan: { source: 'llm' },
          qualification: { status: 'qualified' },
        });
      },
    );
    const pending = requestMissionWorkflowPlan({
      requestId: 'current-request',
      teamId: 'team-1',
      missionId: 'mission-1',
      mission: { title: 'Mission' },
      goals: [],
    });
    socket.handlers.get('connect')?.();

    await expect(pending).rejects.toThrow('응답이 유효하지 않습니다');
  });
});
