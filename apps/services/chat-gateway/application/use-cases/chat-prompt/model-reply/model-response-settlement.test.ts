import type {
  PromptRunRequestRef,
} from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import {
  completeModelReplyResponse,
} from './model-reply-response-completion.js';
import type {
  OrchestratorRun,
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';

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

describe('completeModelReplyResponse', () => {
  it('completes a model reply through sub-agent output, companion review, and final answer delivery', async () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const completedSubAgent = {
      ...subAgentRun,
      status: 'completed' as const,
      output: {
        kind: 'text' as const,
        summary: '모델 응답 생성을 완료했습니다.',
        content: 'hello',
      },
    };
    const runs = {
      updateSubAgentRun: vi.fn(() => completedSubAgent),
      emitRunTrace: vi.fn(),
      emitConsensusTrace: vi.fn(),
      updateOrchestratorRun: vi.fn(),
    };
    const clientPublisher = {
      replyCompleted: vi.fn(),
    };
    const prepareDynamicWorkflowExecution = {
      conduct: vi.fn(() => ({ status: 'skipped' })),
    };

    const result = await completeModelReplyResponse({
      client,
      runs: runs as never,
      clientPublisher,
      prepareDynamicWorkflowExecution: prepareDynamicWorkflowExecution as never,
      prepareCompanionAgentTurn: {} as never,
      generateAgentReply: {} as never,
      orchestratorRun,
      subAgentRun,
      requestRef,
      taskRef: { id: 'task-1', label: 'Task', status: 'running' },
      reply: 'hello',
      prepared: {
        manifest: {},
        assemblyPlan: {},
      } as never,
      contextRefs: [],
      flowId: 'flow-1',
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
      subAgentCompletion: {
        outputSummary: '모델 응답 생성을 완료했습니다.',
        traceSummary: '모델 응답을 생성했습니다.',
      },
    });

    expect(result).toBe(completedSubAgent);
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(client, subAgentRun, expect.objectContaining({
      status: 'completed',
      output: expect.objectContaining({
        kind: 'text',
        content: 'hello',
      }),
    }));
    expect(runs.emitRunTrace).toHaveBeenCalledWith(client, expect.objectContaining({
      runId: 'sub-1',
      type: 'output_created',
      summary: '모델 응답을 생성했습니다.',
    }));
    expect(prepareDynamicWorkflowExecution.conduct).toHaveBeenCalledWith(expect.objectContaining({
      route: 'model_response',
      primaryRun: expect.objectContaining({
        runId: 'sub-1',
      }),
    }));
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(client, orchestratorRun, expect.objectContaining({
      status: 'completed',
      finalAnswer: 'hello',
    }));
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(client, expect.objectContaining({
      content: 'hello',
      requestRef,
    }));
  });
});
