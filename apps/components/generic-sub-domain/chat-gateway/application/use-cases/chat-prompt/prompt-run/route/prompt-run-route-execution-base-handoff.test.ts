import { describe, expect, it, vi } from 'vitest';
import type {
  RuntimeFilesystemSandboxPolicy,
  WorkflowAIToolPolicy,
} from '@collab/feature-agent-runtime/read-model';
import type {
  OrchestratorRun,
} from '../../../../../domain/prompt-run/index.js';
import { PromptRunRouteExecutionBaseHandoff } from './prompt-run-route-execution-base-handoff.js';

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Write docs',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: [],
  createdAt: 1,
};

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

describe('PromptRunRouteExecutionBaseHandoff', () => {
  it('projects common route execution handoff fields', () => {
    const snapshot = PromptRunRouteExecutionBaseHandoff.from({
      client: { id: 'socket-1', emit: vi.fn() },
      request: {
        teamId: 'team-1',
        userId: 'user-1',
        content: 'Write docs',
        history: [],
        providerId: 'openai',
        model: 'gpt-test',
        reasoningEffort: 'high',
        executionShape: {
          kind: 'bounded_task',
          primaryTaskBoundaryRef: 'request:dashboard-document-draft',
          outputContractRef: 'contract:markdown-document-draft',
        },
        taskRef: { id: 'task-1', label: 'Task' },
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
        workAreaIds: ['docs'],
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      routeWorkflowExpectation,
      evaluateSufficiency: { conduct: vi.fn() },
      generateAgentReply: { conduct: vi.fn() },
      generateStructuredOutput: { conduct: vi.fn() },
      promptRunLookup: {},
      routeControl: {} as never,
      routeExecutionAuthority: {} as never,
    }).snapshot();

    expect(snapshot).toMatchObject({
      requestRef: { id: 'req-1' },
      taskRef: { id: 'task-1' },
      orchestratorRun,
      primaryFlowId: 'flow-1',
      workspacePath: '/workspace/project',
      providerId: 'openai',
      model: 'gpt-test',
      reasoningEffort: 'high',
      executionSurface: 'local_cli',
      outputContractRef: 'contract:markdown-document-draft',
      useUnifiedRuntimeDriver: true,
      toolPolicy,
      runtimeSandbox,
      routeWorkflowExpectation,
      interruptionProjection: {
        requestRefId: 'req-1',
        routeId: 'route-1',
        status: 'clear',
        interruptions: [],
        findingCount: 0,
        source: 'gateway_internal_projection',
      },
    });
  });
});
