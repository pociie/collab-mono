import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditRouteControlNegotiationOpening,
} from './workspace-edit-route-control-negotiation-opening.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Edit files',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const primaryRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Workspace edit',
  purpose: 'plan edit',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('WorkspaceEditRouteControlNegotiationOpening', () => {
  it('opens workspace edit route control negotiations through the shared opener', () => {
    const client = { emit: vi.fn() };
    const runNegotiationSession = { conduct: vi.fn() };
    const negotiations = { open: vi.fn() };
    const runs = { emitRunTrace: vi.fn() };
    const clientPublisher = {
      negotiationSessionStarted: vi.fn(),
      coordinationRequested: vi.fn(),
    };
    const openRouteControlSurfaces = vi.fn();
    const routeControl = { negotiationRequests: vi.fn() };

    WorkspaceEditRouteControlNegotiationOpening.from({
      client,
      runNegotiationSession: runNegotiationSession as never,
      negotiations,
      runs,
      clientPublisher,
      openRouteControlSurfaces,
    }).open({
      requestRef,
      orchestratorRun,
      primaryRun,
      routeControl: routeControl as never,
      includePermissionGates: true,
    });

    expect(openRouteControlSurfaces).toHaveBeenCalledWith({
      runNegotiationSession,
      negotiations,
      runs,
      clientPublisher,
      client,
      requestRef,
      orchestratorRun,
      primaryRun,
      routeControl,
      includePermissionGates: true,
    });
  });
});
