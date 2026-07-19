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
  WorkspaceEditApprovalContext,
} from './workspace-edit-approval-context.js';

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

const plan: WorkspaceEditPlan = {
  summary: 'README 수정',
  files: [{
    path: 'README.md',
    action: 'update',
    content: '# Updated',
  }],
};

describe('WorkspaceEditApprovalContext', () => {
  it('projects disabled-boundary, planning, and approval review inputs from one prompt context', () => {
    const routeExecutionAuthority = {
      runtimePolicyFor: vi.fn(() => ({
        authority: 'approval_before_write',
        requiresWorkspaceApproval: true,
        requiresHumanDecision: true,
        expectedArtifacts: [],
        requiredCapabilities: [],
        missingContextKinds: [],
        coordinationSurfaceIds: ['permission'],
        reasons: ['route requires approval'],
      })),
    };
    const context = WorkspaceEditApprovalContext.from({
      request: {
        teamId: 'team-1',
        userId: 'user-1',
        content: 'Edit files',
        history: [{ role: 'user', content: 'Create README' }],
        providerId: 'openai',
        model: 'gpt-5',
        reasoningEffort: 'medium',
        taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      },
      requestRef,
      orchestratorRun,
      primaryFlowId: 'flow-1',
      contextRefs: [{ kind: 'workspace_file', path: 'README.md', name: 'README.md' }],
      workspacePath: '/workspace',
      toolPolicy: {
        executionProfile: 'guided',
        webSearch: 'disabled',
        browserFetch: 'disabled',
        fileRead: 'workspaceOnly',
        shellCommand: 'disabled',
        workspaceEdit: 'proposalOnly',
        providerNativeTools: 'disabled',
      },
      runtimeSandbox: {} as never,
      agentRuntimeProfile: { profileId: 'profile-1' } as never,
      runtimeClaim: {
        workAreaIds: ['docs'],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'writer',
      },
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
      effectiveAttachments: [{ path: 'README.md', name: 'README.md' }],
      promptRunLookup: (() => undefined) as never,
      routeControl: { routeKind: 'workspace_edit_plan' } as never,
      routeExecutionAuthority: routeExecutionAuthority as never,
    });

    expect(context.approvalPath().step()).toEqual({
      kind: 'approval_review',
      workspaceEditRoot: '/workspace',
    });
    const authority = context.routeExecutionAuthorityFor('/workspace');

    expect(routeExecutionAuthority.runtimePolicyFor).toHaveBeenCalledWith({
      toolPolicy: expect.objectContaining({ workspaceEdit: 'proposalOnly' }),
      workspacePath: '/workspace',
    });
    expect(context.accessBoundaryResolutionInput(authority)).toMatchObject({
      orchestratorRun,
      requestRef,
      instruction: 'Edit files',
      providerId: 'openai',
      model: 'gpt-5',
      flowId: 'flow-1',
      routeExecutionAuthority: authority,
    });
    expect(context.planningPreparationInput('/workspace', authority)).toMatchObject({
      orchestratorRun,
      requestRef,
      content: 'Edit files',
      workspacePath: '/workspace',
      providerId: 'openai',
      model: 'gpt-5',
      routeExecutionAuthority: authority,
    });
    expect(context.approvalReviewInput({
      ok: true,
      subAgentRun,
      plan,
      prepared: { manifest: {}, assemblyPlan: {} } as never,
    }, '/workspace', authority)).toMatchObject({
      orchestratorRun,
      subAgentRun,
      requestRef,
      workspacePath: '/workspace',
      teamId: 'team-1',
      userId: 'user-1',
      plan,
      routeExecutionAuthority: authority,
    });
  });
});
