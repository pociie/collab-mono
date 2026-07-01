import { describe, expect, it, vi } from 'vitest';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  StatusReportRuntimePreparation,
} from './status-report-runtime-preparation.js';

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: '작업 상태 보고',
  purpose: 'report status',
  instruction: 'Report status',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('StatusReportRuntimePreparation', () => {
  it('prepares runtime manifest input in status report domain language', () => {
    const client = { emit: vi.fn() };
    const runs = {} as never;
    const prepareRuntimeExecution = { conduct: vi.fn() };
    const evaluateSufficiency = { conduct: vi.fn() };
    const handoffReloadRequests = { record: vi.fn() };
    const prepared = {
      manifest: { id: 'manifest-1' },
      assemblyPlan: { agentClaim: { agentId: 'observer' } },
    };
    const prepareRuntimeManifest = vi.fn(() => prepared);

    const result = StatusReportRuntimePreparation.from({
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
            id: 'observer',
            name: 'Observer',
            tier: 'personal',
            scope: ['status'],
            instructions: 'Report run status',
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
        reason: 'status report',
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [{
          agent: {
            id: 'observer',
            name: 'Observer',
            tier: 'personal',
            scope: ['status'],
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
        kind: 'sub_agent_run',
        runId: 'sub-previous',
        label: 'Previous status run',
      }],
      runtimeKnowledgeEvidence: [{
        kind: 'workflow',
        id: 'knowledge-1',
        label: 'Status report guide',
        score: 0.9,
      }] as never,
      requestRefId: 'req-1',
      primaryFlowId: 'flow-1',
      userRequest: 'status',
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
          agent: expect.objectContaining({ id: 'observer' }),
        }),
        agentCandidates: expect.arrayContaining([
          expect.objectContaining({
            agent: expect.objectContaining({ id: 'observer' }),
          }),
        ]),
        contextRefs: [expect.objectContaining({ kind: 'sub_agent_run', runId: 'sub-previous' })],
        handoffReloadRequests,
        runtimeKnowledgeEvidence: [expect.objectContaining({ id: 'knowledge-1' })],
        requestRefId: 'req-1',
        route: 'status_query',
        workAreaIds: ['area-1'],
        boundFlowIds: ['flow-1', 'flow-2'],
        primaryFlowId: 'flow-1',
        evaluateSufficiency,
        userRequest: 'status',
      }),
    );
  });
});
