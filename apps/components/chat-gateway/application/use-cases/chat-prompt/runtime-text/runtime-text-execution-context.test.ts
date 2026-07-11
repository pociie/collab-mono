import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  RuntimeTextExecutionContext,
} from './runtime-text-execution-context.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Request',
  excerpt: 'Answer me',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'Answer me',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['sub-1'],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: 'Model response',
  purpose: 'answer user',
  instruction: 'Answer me',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

async function* emptyEvents() {}

describe('RuntimeTextExecutionContext', () => {
  it('projects runtime driver, stream, and completion inputs', () => {
    const context = RuntimeTextExecutionContext.from({
      client: { id: 'socket-1', emit() {} } as never,
      agentRuntimeDriverFactory: {} as never,
      runs: {} as never,
      clientPublisher: {} as never,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      subAgentRun,
      teamSettings: {
        modelProviders: [{ id: 'openai', kind: 'openai', models: ['gpt-5'] }],
        modelAuth: [{ providerId: 'openai', authenticated: true }],
        entries: [],
        declarations: [],
      },
      prepared: {
        manifest: { mcps: [{ name: 'filesystem' }] },
        assemblyPlan: { id: 'assembly-1' },
        handoffPackage: { id: 'handoff-1' },
        handoffReloadPlan: { shouldReload: false },
        dynamicWorkflow: { id: 'workflow-1' },
        capabilityCards: [{
          id: 'reviewer',
          skillRefs: [{ name: 'review-skill', packageRef: 'pkg-review' }],
        }],
      } as never,
      route: 'model_response',
      instruction: 'Answer me',
      system: 'system',
      history: [{ role: 'user', content: 'Answer me' }],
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
      continuationState: { mode: 'fresh' } as never,
      outputSummary: '모델 응답 생성을 완료했습니다.',
      completedTraceSummary: '모델 응답을 생성했습니다.',
    });

    expect(context.driverRequest()).toMatchObject({
      preferredProviderId: 'openai',
      preferredModel: 'gpt-5',
      preferredReasoningEffort: 'high',
      preferredSurface: 'local_cli',
      requiresNativeHandoff: true,
      requiresNativeMcp: true,
    });
    expect(context.driverExecutionInput({
      surface: 'local_cli',
      modelProviderId: 'openai',
      model: 'gpt-5',
      fallbackSurfaces: [],
      reason: 'configured',
    })).toMatchObject({
      runId: 'sub-1',
      requestRefId: 'req-1',
      route: 'model_response',
      instruction: 'Answer me',
      outputContract: {
        kind: 'text',
        summary: '모델 응답 생성을 완료했습니다.',
      },
      dynamicWorkflowCapabilityCards: [{
        id: 'reviewer',
        skillRefs: [{ name: 'review-skill', packageRef: 'pkg-review' }],
      }],
      selection: {
        surface: 'local_cli',
      },
    });
    expect(context.streamConsumptionInput(emptyEvents())).toMatchObject({
      orchestratorRun,
      subAgentRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
    });
    expect(context.completionInput(subAgentRun, 'done')).toEqual({
      subAgentRun,
      reply: 'done',
      outputSummary: '모델 응답 생성을 완료했습니다.',
      traceSummary: '모델 응답을 생성했습니다.',
    });
  });
});
