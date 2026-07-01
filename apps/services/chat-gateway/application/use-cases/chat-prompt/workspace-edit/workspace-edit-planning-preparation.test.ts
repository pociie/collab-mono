import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditPlanningPreparation,
} from './workspace-edit-planning-preparation.js';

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
  label: 'Workspace edit',
  purpose: 'plan edit',
  instruction: 'Edit files',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

const plannedRun: SubAgentRun = {
  ...subAgentRun,
  output: {
    kind: 'structured',
    summary: 'plan created',
    data: {},
  },
};

const plan: WorkspaceEditPlan = {
  summary: 'README 수정',
  files: [{
    path: 'README.md',
    action: 'update',
    content: '# Updated',
  }],
};

function preparation(overrides?: {
  readonly prepared?: Record<string, unknown>;
}) {
  const runOpening = {
    open: vi.fn(() => subAgentRun),
  };
  const routeControlNegotiation = {
    open: vi.fn(),
  };
  const prepared = overrides?.prepared ?? {
    manifest: { id: 'manifest-1' },
    assemblyPlan: { agentClaim: { agentId: 'writer' } },
  };
  const runtimePreparation = {
    prepare: vi.fn(() => prepared),
  };
  const planCreation = {
    create: vi.fn(async () => ({
      plan,
      subAgentRun: plannedRun,
    })),
  };
  const preExecutionInterruptionResponse = {
    publish: vi.fn(),
  };
  return {
    runOpening,
    routeControlNegotiation,
    runtimePreparation,
    planCreation,
    preExecutionInterruptionResponse,
    collaboration: WorkspaceEditPlanningPreparation.from({
      client: { id: 'socket-1', emit: vi.fn() },
      runs: {} as never,
      promptRunLookup: (() => undefined) as never,
      runNegotiationSession: {} as never,
      negotiations: {} as never,
      clientPublisher: {} as never,
      prepareRuntimeExecution: {} as never,
      evaluateSufficiency: {} as never,
      generateStructuredOutput: {} as never,
      runOpening,
      routeControlNegotiation,
      runtimePreparation: runtimePreparation as never,
      planCreation,
      preExecutionInterruptionResponse,
    }),
  };
}

const commonInput = {
  orchestratorRun,
  requestRef,
  taskRef: { id: 'task-1', label: 'Task' },
  content: 'Edit files',
  workspacePath: '/workspace',
  history: [],
  contextRefs: [{ kind: 'workspace_file' as const, path: 'README.md', name: 'README.md' }],
  attachments: [{ path: 'README.md', name: 'README.md' }],
  runtimeClaim: {
    workAreaIds: ['docs'],
    flowIds: ['flow-1'],
    primaryFlowId: 'flow-1',
    reason: 'writer',
  },
  providerId: 'openai',
  model: 'gpt-test',
  reasoningEffort: 'medium' as const,
  primaryFlowId: 'flow-1',
  routeControl: {} as never,
  routeExecutionAuthority: {
    authority: 'approval_before_write' as const,
    requiresWorkspaceApproval: true,
    requiresHumanDecision: true,
    expectedArtifacts: [],
    requiredCapabilities: [],
    missingContextKinds: [],
    coordinationSurfaceIds: ['permission'],
    reasons: ['route requires approval'],
  },
  promptRunLookup: (() => undefined) as never,
  runtimeSandbox: {} as never,
  toolPolicy: {
    workspaceEdit: 'proposalOnly' as const,
    fileRead: 'workspaceOnly' as const,
  },
  teamSettings: {
    modelProviders: [],
    modelAuth: [],
    entries: [],
    declarations: [],
  },
};

describe('WorkspaceEditPlanningPreparation', () => {
  it('opens planning collaboration and creates a workspace edit plan when runtime is ready', async () => {
    const context = preparation();

    const result = await context.collaboration.prepare(commonInput);

    expect(context.runOpening.open).toHaveBeenCalledWith(expect.objectContaining({
      orchestratorRun,
      content: 'Edit files',
      workspacePath: '/workspace',
      flowId: 'flow-1',
    }));
    expect(context.routeControlNegotiation.open).toHaveBeenCalledWith({
      requestRef,
      orchestratorRun,
      primaryRun: subAgentRun,
      routeControl: commonInput.routeControl,
    });
    expect(context.runtimePreparation.prepare).toHaveBeenCalledWith(expect.objectContaining({
      subAgentRun,
      requestRefId: 'req-1',
      primaryFlowId: 'flow-1',
      userRequest: 'Edit files',
    }));
    expect(context.planCreation.create).toHaveBeenCalledWith(expect.objectContaining({
      subAgentRun,
      requestRef,
      content: 'Edit files',
      workspacePath: '/workspace',
      routeExecutionAuthority: commonInput.routeExecutionAuthority,
    }));
    expect(result).toEqual({
      ok: true,
      subAgentRun: plannedRun,
      plan,
      prepared: {
        manifest: { id: 'manifest-1' },
        assemblyPlan: { agentClaim: { agentId: 'writer' } },
      },
    });
  });

  it('publishes pre-execution interruption and skips plan creation when runtime preparation blocks', async () => {
    const preExecutionBlock = {
      summary: 'approval required before runtime',
    };
    const context = preparation({
      prepared: {
        manifest: { id: 'manifest-1' },
        assemblyPlan: {},
        preExecutionBlock,
      },
    });

    const result = await context.collaboration.prepare(commonInput);

    expect(context.preExecutionInterruptionResponse.publish).toHaveBeenCalledWith({
      requestRef,
      taskRef: { id: 'task-1', label: 'Task' },
      orchestratorRun,
      subAgentRun,
      interruption: preExecutionBlock,
    });
    expect(context.planCreation.create).not.toHaveBeenCalled();
    expect(result).toEqual({
      ok: false,
      reason: 'pre_execution_interruption',
      subAgentRun,
    });
  });
});
