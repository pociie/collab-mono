import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it } from 'vitest';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';
import {
  StatusReportExecutionContext,
} from './status-report-execution-context.js';

const requestRef: PromptRunRequestRef = {
  id: 'req-1',
  label: 'Status',
  excerpt: 'status',
};

const orchestratorRun: OrchestratorRun = {
  id: 'orch-1',
  requestRefId: 'req-1',
  userInstruction: 'status',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: [],
  createdAt: 1,
};

const subAgentRun: SubAgentRun = {
  id: 'sub-1',
  orchestratorRunId: 'orch-1',
  label: '작업 상태 보고',
  purpose: 'report',
  instruction: 'status',
  status: 'running',
  contextRefs: [],
  createdAt: 1,
};

describe('StatusReportExecutionContext', () => {
  it('projects status report inputs for each response collaborator', () => {
    const prepared = { manifest: {}, assemblyPlan: {} } as never;
    const context = StatusReportExecutionContext.from({
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      orchestratorRun,
      primaryFlowId: 'flow-1',
      content: 'status',
      contextRefs: [{ kind: 'workspace_file', path: 'docs/status.md', name: 'Run notes' }],
      workspacePath: '/workspace',
      providerId: 'openai',
      model: 'gpt-5',
      reasoningEffort: 'medium',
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
        workAreaIds: [],
        flowIds: ['flow-1'],
        primaryFlowId: 'flow-1',
        reason: 'status',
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
    });

    expect(context.runOpeningInput()).toMatchObject({
      orchestratorRun,
      providerId: 'openai',
      model: 'gpt-5',
      flowId: 'flow-1',
    });
    expect(context.runtimePreparationInput(subAgentRun)).toMatchObject({
      subAgentRun,
      requestRefId: 'req-1',
      primaryFlowId: 'flow-1',
      userRequest: 'status',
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
      workspacePath: '/workspace',
      providerId: 'openai',
      model: 'gpt-5',
    });
  });
});
