import type {
  ModelAuthEntry,
} from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  RuntimeFilesystemSandboxPolicy,
  WorkflowAIToolPolicy,
} from '@collab/feature-agent-runtime/read-model';
import {
  PromptRunRouteExecutionReadiness,
} from './prompt-run-route-execution-readiness.js';
import type {
  PromptRunRouteExecutionHandoffInput,
} from './prompt-run-route-execution-handoff-types.js';

const toolPolicy: WorkflowAIToolPolicy = {
  workspaceEdit: 'proposalOnly',
  fileRead: 'workspaceOnly',
};

const runtimeSandbox: RuntimeFilesystemSandboxPolicy = {
  kind: 'runtime-filesystem-sandbox',
  mode: 'proposal_only',
  workspaceRoot: '/workspace/project',
  readRoots: ['/workspace/project'],
  writeRoots: [],
  mounts: [],
  blockedPatterns: [],
  allowSymlink: false,
  maxReadBytes: 200_000,
  maxWriteBytes: 1_000_000,
  execution: {
    surface: 'local_cli',
    allowedExecutables: [],
    inheritEnvironment: false,
    providerNativeTools: 'disabled',
  },
};

const routeWorkflowExpectation = {
  routeId: 'route-1',
  requestRefId: 'req-1',
  routeKind: 'model_response' as const,
  topology: 'direct' as const,
  workflowRefs: [],
  routeLevelAgentRoles: [],
  requiredEvidenceKinds: ['route_contract'],
  outputContractKinds: ['route_workflow_expectation'],
  coordinationRequired: false,
  coordinationKinds: [],
  findings: [],
  source: 'gateway_route_handoff_projection' as const,
};

describe('PromptRunRouteExecutionReadiness', () => {
  it('prepares runtime access and creates a route execution handoff from the prompt-run context', () => {
    const routeExecutionHandoff = {};
    const runtimeReadiness = {
      prepare: vi.fn(() => ({
        executionSurface: 'local_cli' as const,
        useUnifiedRuntimeDriver: true,
        toolPolicy,
        runtimeSandbox,
        effectiveAttachments: [{ path: '/workspace/project/a.md', name: 'a.md' }],
      })),
    };
    const createHandoff = vi.fn((_input: PromptRunRouteExecutionHandoffInput) => routeExecutionHandoff as never);
    const modelAuth: ModelAuthEntry[] = [{
      providerId: 'openai',
      selectedModel: 'gpt-test',
    }];

    const handoff = PromptRunRouteExecutionReadiness.from({
      runtimeExecutionEnvironment: {} as never,
      runtimeReadiness: runtimeReadiness as never,
      createHandoff,
    }).prepare({
      client: { id: 'socket-1', emit: vi.fn() },
      request: {
        teamId: 'team-1',
        userId: 'user-1',
        content: 'Write docs',
        history: [],
        providerId: 'openai',
        model: 'gpt-test',
        attachments: [{ path: '/workspace/project/a.md', name: 'a.md' }],
      },
      modelAuth,
      requestRef: { id: 'req-1', label: 'Request', excerpt: 'Write docs' },
      orchestratorRun: {
        id: 'orch-1',
        requestRefId: 'req-1',
        userInstruction: 'Write docs',
        status: 'running',
        contextRefs: [],
        subAgentRunIds: [],
        createdAt: 1,
      },
      primaryFlowId: 'flow-1',
      contextRefs: [],
      workspacePath: '/workspace/project',
      agentRuntimeProfile: undefined,
      runtimeClaim: {
        reason: 'Dynamic agent',
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        workAreaIds: ['docs'],
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      handoffFlow: undefined,
      continuationState: undefined,
      handoffReloadPlan: undefined,
      runtimeKnowledgeEvidence: [],
      routeWorkflowExpectation,
      evaluateSufficiency: { conduct: vi.fn() },
      generateAgentReply: { conduct: vi.fn() },
      generateStructuredOutput: { conduct: vi.fn() },
      promptRunLookup: {},
      routeControl: {} as never,
      routeExecutionAuthority: {} as never,
    });

    expect(handoff).toBe(routeExecutionHandoff);
    expect(runtimeReadiness.prepare).toHaveBeenCalledWith({
      providerId: 'openai',
      modelAuth,
      workspacePath: '/workspace/project',
      attachments: [{ path: '/workspace/project/a.md', name: 'a.md' }],
    });
    expect(createHandoff).toHaveBeenCalledWith(expect.objectContaining({
      executionSurface: 'local_cli',
      useUnifiedRuntimeDriver: true,
      toolPolicy,
      runtimeSandbox,
      effectiveAttachments: [{ path: '/workspace/project/a.md', name: 'a.md' }],
      workspacePath: '/workspace/project',
      routeWorkflowExpectation,
    }));
    expect(createHandoff.mock.calls[0][0]).not.toHaveProperty('modelAuth');
  });
});
