import type {
  TeamModelSettings,
} from '../../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  RuntimeFilesystemSandboxPolicy,
  WorkflowAIToolPolicy,
} from '@collab/feature-agent-runtime/read-model';
import type {
  OrchestratorRun,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunRouteExecutionHandoff,
} from './prompt-run-route-execution-handoff.js';
import type {
  PromptRouteControl,
  PromptRouteExecutionAuthority,
} from '../../prompt-route/index.js';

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

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Write docs',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: [],
  createdAt: 1,
};

const teamSettings: TeamModelSettings = {
  modelProviders: [],
  modelAuth: [],
  entries: [],
  declarations: [],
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

describe('PromptRunRouteExecutionHandoff', () => {
  it('assembles route-specific handoff inputs from the prepared prompt-run context', () => {
    const generateAgentReply = { conduct: vi.fn() };
    const generateStructuredOutput = { conduct: vi.fn() };
    const routeControl = {} as PromptRouteControl;
    const routeExecutionAuthority = {} as PromptRouteExecutionAuthority;
    const promptRunLookup = {};
    const handoff = PromptRunRouteExecutionHandoff.from({
      client: { id: 'socket-1', emit: vi.fn() },
      request: {
        teamId: 'team-1',
        userId: 'user-1',
        content: 'Write docs',
        history: [{ role: 'user', content: 'Earlier' }],
        requestRef: { id: 'req-1', label: 'Request', excerpt: 'Write docs' },
        taskRef: { id: 'task-1', label: 'Task' },
        providerId: 'openai',
        model: 'gpt-test',
        reasoningEffort: 'medium',
      },
      requestRef: { id: 'req-1', label: 'Request', excerpt: 'Write docs' },
      orchestratorRun,
      primaryFlowId: 'flow-1',
      contextRefs: [{ kind: 'workspace_file', path: 'docs/a.md', name: 'a.md' }],
      workspacePath: '/workspace/project',
      executionSurface: 'local_cli',
      useUnifiedRuntimeDriver: true,
      toolPolicy,
      runtimeSandbox,
      runtimeClaim: {
        reason: 'Dynamic agent',
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        workAreaIds: ['front'],
      },
      teamSettings,
      handoffReloadPlan: {
        requestIds: [],
        includeRefIds: [],
        excludeRefIds: [],
        requiredContextKinds: ['workspace_file'],
        requiresOperatorReview: false,
      },
      runtimeKnowledgeEvidence: [],
      routeWorkflowExpectation,
      evaluateSufficiency: { conduct: vi.fn() },
      generateAgentReply,
      generateStructuredOutput,
      effectiveAttachments: [{ path: 'docs/a.md', name: 'a.md' }],
      promptRunLookup,
      routeControl,
      routeExecutionAuthority,
    });

    expect(handoff.statusReport()).toMatchObject({
      content: 'Write docs',
      taskRef: { id: 'task-1', label: 'Task' },
      useUnifiedRuntimeDriver: true,
      generateAgentReply,
      runtimeSandbox,
      routeWorkflowExpectation,
    });
    expect(handoff.workspaceEditApproval()).toMatchObject({
      request: { content: 'Write docs' },
      generateStructuredOutput,
      promptRunLookup,
      routeExecutionAuthority,
    });
    expect(handoff.modelReply()).toMatchObject({
      content: 'Write docs',
      history: [{ role: 'user', content: 'Earlier' }],
      effectiveAttachments: [{ path: 'docs/a.md', name: 'a.md' }],
      routeControl,
    });
  });
});
