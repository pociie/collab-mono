import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditDynamicWorkflowReview,
} from './workspace-edit-dynamic-workflow-review.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Edit files',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: requestRef.id,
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

const companionRun: SubAgentRun = {
  id: 'sub-reviewer',
  orchestratorRunId: 'orch-1',
  label: 'Reviewer',
  purpose: 'review edit plan',
  instruction: 'Review',
  status: 'running',
  contextRefs: [],
  createdAt: 2,
  output: {
    kind: 'structured',
    summary: 'handoff package prepared',
    data: {
      handoffPackage: {
        id: 'handoff-1',
      },
    },
  },
};

describe('WorkspaceEditDynamicWorkflowReview', () => {
  it('materializes workspace edit companion reviews and preserves handoff package ids', async () => {
    const client = { emit: vi.fn() };
    const runs = {} as never;
    const companionBatch = {
      workflowId: 'workflow-1',
      entries: [{
        run: companionRun,
        nodeId: 'node-review',
        logicalAgentId: 'reviewer',
        dependsOnRunIds: [],
        effectClaims: [],
      }],
    };
    const materializeCompanionRuns = vi.fn(() => companionBatch);
    const runCompanions = vi.fn(async () => ({
      status: 'completed' as const,
      settled: true,
      completedRuns: [{ ...companionRun, status: 'completed' as const }],
      findings: [],
    }));
    const prepareDynamicWorkflowExecution = { conduct: vi.fn() };
    const prepareCompanionAgentTurn = { conduct: vi.fn() };
    const generateAgentReply = { conduct: vi.fn() };

    const result = await WorkspaceEditDynamicWorkflowReview.from({
      client,
      runs,
      prepareDynamicWorkflowExecution: prepareDynamicWorkflowExecution as never,
      prepareCompanionAgentTurn: prepareCompanionAgentTurn as never,
      generateAgentReply: generateAgentReply as never,
      materializeCompanionRuns,
      runCompanions,
    }).conduct({
      orchestratorRun,
      primaryRun,
      requestRefId: requestRef.id,
      dynamicWorkflow: { id: 'workflow-1' } as never,
      contextRefs: [],
      providerId: 'openai',
      model: 'gpt-test',
      flowId: 'flow-1',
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
      runtimeSandbox: {
        filesystem: {
          workspacePath: '/workspace',
          writableRoots: [],
          readableRoots: ['/workspace'],
        },
      } as never,
      reasoningEffort: 'high',
    });

    expect(result).toEqual({
      companionRuns: [companionRun],
      handoffPackageIds: ['handoff-1'],
    });
    expect(materializeCompanionRuns).toHaveBeenCalledWith(expect.objectContaining({
      prepareDynamicWorkflowExecution,
      client,
      runs,
      orchestratorRun,
      primaryRun,
      requestRefId: 'req-1',
      route: 'workspace_edit_plan',
      providerId: 'openai',
      model: 'gpt-test',
      flowId: 'flow-1',
    }));
    expect(runCompanions).toHaveBeenCalledWith(expect.objectContaining({
      client,
      runs,
      prepareCompanionAgentTurn,
      prepareDynamicWorkflowExecution,
      orchestratorRun,
      companionBatch,
      workspacePath: '/workspace',
      generateAgentReply,
      reasoningEffort: 'high',
    }));
  });
});
