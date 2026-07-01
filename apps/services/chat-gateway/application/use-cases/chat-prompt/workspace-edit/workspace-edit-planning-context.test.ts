import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditPlanningContext,
} from './workspace-edit-planning-context.js';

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

describe('WorkspaceEditPlanningContext', () => {
  it('projects workspace edit planning inputs for each collaborator', () => {
    const context = WorkspaceEditPlanningContext.from({
      orchestratorRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      content: 'Edit files',
      workspacePath: '/workspace',
      history: [{ role: 'user', content: 'Create README' }],
      contextRefs: [{ kind: 'workspace_file', path: 'README.md', name: 'README.md' }],
      attachments: [{ path: 'README.md', name: 'README.md', content: '# Existing' }],
      runtimeClaim: {
        workAreaIds: ['docs'],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'writer',
        agent: {
          agent: {
            id: 'writer',
            name: '문서 작성자',
            instructions: '문서를 간결하게 작성하세요.',
          },
        },
      } as never,
      providerId: 'openai',
      model: 'gpt-5',
      primaryFlowId: 'flow-1',
      routeControl: { routeKind: 'workspace_edit_plan' } as never,
      routeExecutionAuthority: {
        authority: 'approval_before_write',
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
        executionProfile: 'guided',
        webSearch: 'disabled',
        browserFetch: 'disabled',
        fileRead: 'workspaceOnly',
        shellCommand: 'disabled',
        workspaceEdit: 'proposalOnly',
        providerNativeTools: 'disabled',
      },
      agentRuntimeProfile: { profileId: 'profile-1' } as never,
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [],
        declarations: [],
      },
      handoffFlow: { id: 'handoff-1' } as never,
      continuationState: { mode: 'fresh' } as never,
      handoffReloadPlan: { shouldReload: false } as never,
      runtimeKnowledgeEvidence: [{ id: 'evidence-1' }] as never,
    });

    expect(context.runOpeningInput()).toMatchObject({
      orchestratorRun,
      content: 'Edit files',
      workspacePath: '/workspace',
      flowId: 'flow-1',
      providerId: 'openai',
      model: 'gpt-5',
    });
    expect(context.routeControlNegotiationInput(subAgentRun)).toMatchObject({
      requestRef,
      orchestratorRun,
      primaryRun: subAgentRun,
    });
    expect(context.runtimePreparationInput(subAgentRun)).toMatchObject({
      subAgentRun,
      requestRefId: 'req-1',
      primaryFlowId: 'flow-1',
      userRequest: 'Edit files',
      workspacePath: '/workspace',
    });
    expect(context.preExecutionInterruptionInput(subAgentRun, { reason: 'approval' } as never)).toMatchObject({
      requestRef,
      orchestratorRun,
      subAgentRun,
      interruption: { reason: 'approval' },
    });
    expect(context.planCreationInput(subAgentRun)).toMatchObject({
      subAgentRun,
      requestRef,
      content: 'Edit files',
      workspacePath: '/workspace',
      claimedAgentInstructions: '문서를 간결하게 작성하세요.',
      routeExecutionAuthority: {
        authority: 'approval_before_write',
      },
    });
  });
});
