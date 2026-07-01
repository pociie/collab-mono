import { describe, expect, it, vi } from 'vitest';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  ModelReplyRuntimePreparation,
} from './model-reply-runtime-preparation.js';

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: '모델 응답 생성',
  purpose: 'answer',
  instruction: 'hello',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('ModelReplyRuntimePreparation', () => {
  it('prepares runtime manifest input in model reply domain language', () => {
    const client = { emit: vi.fn() };
    const runs = {} as never;
    const prepareRuntimeExecution = { conduct: vi.fn() };
    const evaluateSufficiency = { conduct: vi.fn() };
    const handoffReloadRequests = { record: vi.fn() };
    const prepared = {
      manifest: { id: 'manifest-1' },
      assemblyPlan: { agentClaim: { agentId: 'responder' } },
    };
    const prepareRuntimeManifest = vi.fn(() => prepared);

    const result = ModelReplyRuntimePreparation.from({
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
            id: 'responder',
            name: 'Responder',
            tier: 'personal',
            scope: ['chat'],
            instructions: 'Answer carefully',
          },
          policy: {
            allowModelOverride: true,
            allowInstructionAppend: true,
            requiresApproval: false,
            preferredModel: 'gpt-test',
          },
        },
        workAreaIds: ['general'],
        flowIds: ['flow-1', 'flow-2'],
        primaryFlowId: 'flow-1',
        reason: 'model reply',
      },
      teamSettings: {
        modelProviders: [],
        modelAuth: [],
        entries: [{
          agent: {
            id: 'responder',
            name: 'Responder',
            tier: 'personal',
            scope: ['chat'],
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
        kind: 'chat_message',
        id: 'msg-1',
        label: 'User message',
        excerpt: 'hello',
        content: 'hello',
      }],
      runtimeKnowledgeEvidence: [{
        kind: 'workflow',
        id: 'knowledge-1',
        label: 'Reply guide',
        score: 0.9,
      }] as never,
      requestRefId: 'req-1',
      primaryFlowId: 'flow-1',
      userRequest: 'hello',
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
          agent: expect.objectContaining({ id: 'responder' }),
        }),
        agentCandidates: expect.arrayContaining([
          expect.objectContaining({
            agent: expect.objectContaining({ id: 'responder' }),
          }),
        ]),
        contextRefs: [expect.objectContaining({ kind: 'chat_message', id: 'msg-1' })],
        handoffReloadRequests,
        runtimeKnowledgeEvidence: [expect.objectContaining({ id: 'knowledge-1' })],
        requestRefId: 'req-1',
        route: 'model_response',
        workAreaIds: ['general'],
        boundFlowIds: ['flow-1', 'flow-2'],
        primaryFlowId: 'flow-1',
        evaluateSufficiency,
        userRequest: 'hello',
      }),
    );
  });
});
