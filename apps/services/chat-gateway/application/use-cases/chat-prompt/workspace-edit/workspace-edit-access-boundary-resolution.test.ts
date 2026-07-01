import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditAccessBoundaryResolution,
} from './workspace-edit-access-boundary-resolution.js';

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
  subAgentRunIds: [],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Workspace permission',
  purpose: 'verify permissions',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('WorkspaceEditAccessBoundaryResolution', () => {
  it('opens an access boundary run, opens route-control negotiation, and publishes the blocked response', () => {
    const routeControl = {};
    const routeExecutionAuthority = {
      authority: 'plan_only' as const,
      requiresWorkspaceApproval: false,
      requiresHumanDecision: true,
      expectedArtifacts: [],
      requiredCapabilities: [],
      missingContextKinds: [],
      coordinationSurfaceIds: ['permission'],
      reasons: ['workspace edit disabled'],
    };
    const runOpening = {
      open: vi.fn(() => subAgentRun),
    };
    const routeControlNegotiation = {
      open: vi.fn(),
    };
    const blockedRun = {
      ...subAgentRun,
      status: 'completed' as const,
    };
    const accessBoundaryResponse = {
      publishBlockedByExecutionAuthority: vi.fn(() => blockedRun),
    };

    const result = WorkspaceEditAccessBoundaryResolution.from({
      client: { emit: vi.fn() },
      runs: {} as never,
      runNegotiationSession: {} as never,
      negotiations: {} as never,
      clientPublisher: {} as never,
      runOpening,
      routeControlNegotiation,
      accessBoundaryResponse,
    }).resolve({
      orchestratorRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task' },
      instruction: 'Edit files',
      contextRefs: [{ kind: 'workspace_file', path: 'README.md', name: 'README.md' }],
      providerId: 'openai',
      model: 'gpt-test',
      flowId: 'flow-1',
      routeControl: routeControl as never,
      routeExecutionAuthority,
    });

    expect(runOpening.open).toHaveBeenCalledWith({
      orchestratorRun,
      instruction: 'Edit files',
      contextRefs: [{ kind: 'workspace_file', path: 'README.md', name: 'README.md' }],
      providerId: 'openai',
      model: 'gpt-test',
      flowId: 'flow-1',
    });
    expect(routeControlNegotiation.open).toHaveBeenCalledWith({
      requestRef,
      orchestratorRun,
      primaryRun: subAgentRun,
      routeControl,
      includePermissionGates: true,
    });
    expect(accessBoundaryResponse.publishBlockedByExecutionAuthority).toHaveBeenCalledWith({
      subAgentRun,
      orchestratorRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task' },
      routeExecutionAuthority,
    });
    expect(result).toBe(blockedRun);
  });
});
