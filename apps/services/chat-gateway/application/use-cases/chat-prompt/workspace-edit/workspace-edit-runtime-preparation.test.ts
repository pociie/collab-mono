import { describe, expect, it, vi } from 'vitest';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  WorkspaceEditRuntimePreparation,
} from './workspace-edit-runtime-preparation.js';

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

describe('WorkspaceEditRuntimePreparation', () => {
  it('prepares runtime manifest input in workspace edit domain language', () => {
    const client = { emit: vi.fn() };
    const runs = {} as never;
    const prepareRuntimeExecution = { conduct: vi.fn() };
    const evaluateSufficiency = { conduct: vi.fn() };
    const handoffReloadRequests = { record: vi.fn() };
    const prepared = {
      manifest: { id: 'manifest-1' },
      assemblyPlan: { agentClaim: { agentId: 'writer' } },
    };
    const prepareRuntimeManifest = vi.fn(() => prepared);

    const result = WorkspaceEditRuntimePreparation.from({
      client,
      runs,
      prepareRuntimeExecution: prepareRuntimeExecution as never,
      evaluateSufficiency: evaluateSufficiency as never,
      handoffReloadRequests: handoffReloadRequests as never,
      prepareRuntimeManifest: prepareRuntimeManifest as never,
    }).prepare({
      subAgentRun,
      providerId: 'openai',
      model: 'gpt-test',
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
      runtimeClaim: {
        agent: {
          agent: {
            id: 'writer',
            name: 'Writer',
            tier: 'personal',
            scope: ['workspace'],
            instructions: 'Edit files safely',
          },
          policy: {
            allowModelOverride: true,
            allowInstructionAppend: true,
            requiresApproval: false,
            preferredModel: 'gpt-test',
          },
        },
        workAreaIds: ['area-1'],
        flowIds: ['flow-1', 'flow-2'],
        primaryFlowId: 'flow-1',
        reason: 'workspace edit',
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [{
          agent: {
            id: 'writer',
            name: 'Writer',
            tier: 'personal',
            scope: ['workspace'],
          },
          policy: {
            allowModelOverride: true,
            allowInstructionAppend: true,
            requiresApproval: false,
            preferredModel: 'gpt-test',
          },
        }],
        declarations: [],
      },
      contextRefs: [{
        kind: 'workspace_file',
        path: 'README.md',
        name: 'README.md',
      }],
      runtimeKnowledgeEvidence: [{
        kind: 'workflow',
        id: 'knowledge-1',
        label: 'Workspace edit guide',
        score: 0.9,
      }] as never,
      requestRefId: 'req-1',
      primaryFlowId: 'flow-1',
      userRequest: 'Edit README',
    });

    expect(result).toBe(prepared);
    expect(prepareRuntimeManifest).toHaveBeenCalledWith(
      client,
      runs,
      prepareRuntimeExecution,
      subAgentRun,
      expect.objectContaining({
        providerId: 'openai',
        model: 'gpt-test',
        workspacePath: '/workspace',
        claimedAgent: expect.objectContaining({
          agent: expect.objectContaining({ id: 'writer' }),
        }),
        agentCandidates: expect.arrayContaining([
          expect.objectContaining({
            agent: expect.objectContaining({ id: 'writer' }),
          }),
        ]),
        contextRefs: [expect.objectContaining({ kind: 'workspace_file', path: 'README.md' })],
        handoffReloadRequests,
        runtimeKnowledgeEvidence: [expect.objectContaining({ id: 'knowledge-1' })],
        requestRefId: 'req-1',
        route: 'workspace_edit_plan',
        workAreaIds: ['area-1'],
        boundFlowIds: ['flow-1', 'flow-2'],
        primaryFlowId: 'flow-1',
        evaluateSufficiency,
        userRequest: 'Edit README',
      }),
    );
  });
});
