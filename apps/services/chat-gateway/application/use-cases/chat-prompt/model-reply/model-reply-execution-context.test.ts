import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  ModelReplyExecutionContext,
} from './model-reply-execution-context.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'hello',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'hello',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: [],
  createdAt: 1,
};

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

describe('ModelReplyExecutionContext', () => {
  it('projects model reply inputs for each response collaborator', () => {
    const prepared = { manifest: {}, assemblyPlan: {} } as never;
    const context = ModelReplyExecutionContext.from({
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      primaryFlowId: 'flow-1',
      content: 'hello',
      history: [{ role: 'user', content: 'previous' }],
      contextRefs: [{ kind: 'workspace_file', path: 'resources/plan', name: 'Plan' }],
      workspacePath: '/workspace',
      providerId: 'openai',
      model: 'gpt-5',
      reasoningEffort: 'high',
      executionSurface: 'local_cli',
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
        workAreaIds: ['general'],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'test',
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
      effectiveAttachments: [{ path: 'docs/readme.md', name: 'readme' }],
      promptRunLookup: (() => undefined) as never,
      routeControl: { routeKind: 'model_response' } as never,
    });

    expect(context.runOpeningInput()).toMatchObject({
      orchestratorRun,
      content: 'hello',
      providerId: 'openai',
      model: 'gpt-5',
      flowId: 'flow-1',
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
      userRequest: 'hello',
      workspacePath: '/workspace',
    });
    expect(context.preExecutionInterruptionInput(subAgentRun, { reason: 'approval' } as never)).toMatchObject({
      requestRef,
      orchestratorRun,
      subAgentRun,
      interruption: { reason: 'approval' },
    });
    expect(context.answerGenerationInput(subAgentRun, prepared)).toMatchObject({
      requestRef,
      orchestratorRun,
      subAgentRun,
      prepared,
      content: 'hello',
      flowId: 'flow-1',
      workspacePath: '/workspace',
    });
  });
});
