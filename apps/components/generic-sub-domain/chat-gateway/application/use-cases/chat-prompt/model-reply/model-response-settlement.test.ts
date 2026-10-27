import type { PromptRunRequestRef } from '../../../../domain/prompt-run/index.js';
import { describe, expect, it, vi } from 'vitest';
import { completeModelReplyResponse } from './model-reply-response-completion.js';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';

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
    expect(runs.updateSubAgentRun).toHaveBeenCalledWith(
      client,
      subAgentRun,
      expect.objectContaining({
        status: 'completed',
        output: expect.objectContaining({
          kind: 'text',
          content: 'hello',
        }),
      }),
    );
    expect(runs.emitRunTrace).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        runId: 'sub-1',
        type: 'output_created',
        summary: '모델 응답을 생성했습니다.',
      }),
    );
    expect(prepareDynamicWorkflowExecution.conduct).toHaveBeenCalledWith(
      expect.objectContaining({
        route: 'model_response',
        primaryRun: expect.objectContaining({
          runId: 'sub-1',
        }),
      }),
    );
    expect(runs.updateOrchestratorRun).toHaveBeenCalledWith(
      client,
      orchestratorRun,
      expect.objectContaining({
        status: 'completed',
        finalAnswer: 'hello',
      }),
    );
    expect(clientPublisher.replyCompleted).toHaveBeenCalledWith(
      client,
      expect.objectContaining({
        content: 'hello',
        requestRef,
      }),
    );
  });

  it('withholds final completion when any goal agent is not settled', async () => {
    const client = { id: 'socket-1', emit: vi.fn() } as never;
    const runs = {
      updateSubAgentRun: vi.fn((_client, current: SubAgentRun, patch: Partial<SubAgentRun>) => ({
        ...current,
        ...patch,
      })),
      createSubAgentRun: vi.fn((_client, _orchestrator, draft) => ({
        id: 'goal-run-1',
        orchestratorRunId: orchestratorRun.id,
        status: 'queued',
        createdAt: 2,
        ...draft,
      })),
      emitRunTrace: vi.fn(),
      emitConsensusTrace: vi.fn(),
      recordManifestSnapshot: vi.fn(),
      updateOrchestratorRun: vi.fn(),
      isCancelled: vi.fn(() => false),
    };
    const clientPublisher = { replyCompleted: vi.fn() };
    const prepareDynamicWorkflowExecution = {
      conduct: vi.fn(() => ({
        id: 'execution-1',
        workflowPlanId: 'plan-1',
        materializedWorkflowId: 'workflow-1',
        status: 'prepared',
        companionRunPlans: [
          {
            nodeId: 'goal-1',
            agentId: 'agent-1',
            tier: 'dynamic',
            role: 'back',
            label: 'Goal 1',
            purpose: 'Complete goal 1',
            instruction: 'Complete goal 1',
            expectedOutput: 'final_answer',
            source: 'ai-generated',
            handoff: {
              workflowPlanId: 'plan-1',
              materializedWorkflowId: 'workflow-1',
              nodeId: 'goal-1',
              upstreamRunId: 'sub-1',
              incomingEdges: [],
              initialContext: [{ kind: 'mission_doc', label: 'Mission', content: '{}' }],
              package: {
                id: 'handoff-1',
                status: 'ready',
                selectedCapabilities: {
                  skills: ['mission-goal-goal-1'],
                  mcps: [],
                  assistantHooks: [],
                  runtimePolicyHooks: [],
                  tools: [],
                },
              },
            },
            contextAssembly: { requiredContextKinds: ['mission_doc'], contextCount: 1 },
            preparedOutput: {
              summary: 'prepared',
              content: 'prepared',
              data: { expectedOutput: 'final_answer' },
            },
          },
        ],
      })),
      executeAgents: vi.fn(async input => ({
        mechanism: 'mastra' as const,
        workflowId: input.workflowId,
        status: 'incomplete' as const,
        settled: false,
        waves: [{ index: 0, unitIds: input.units.map(unit => unit.id) }],
        results: input.units.map(unit => ({
          unitId: unit.id,
          agent: unit.agent,
          status: 'failed' as const,
          error: new Error('goal failed'),
        })),
        findings: ['goal-run-1:failed'],
      })),
    };

    await expect(
      completeModelReplyResponse({
        client,
        runs: runs as never,
        clientPublisher,
        prepareDynamicWorkflowExecution: prepareDynamicWorkflowExecution as never,
        prepareCompanionAgentTurn: {} as never,
        generateAgentReply: {} as never,
        orchestratorRun,
        subAgentRun,
        requestRef,
        reply: 'primary answer',
        prepared: { manifest: {}, assemblyPlan: {} } as never,
        contextRefs: [{ kind: 'mission_doc', id: 'mission-1', label: 'Mission', body: '{}' }],
        flowId: 'flow-1',
        toolPolicy: {} as never,
        runtimeSandbox: {} as never,
      }),
    ).rejects.toThrow('did not settle every goal agent');

    expect(runs.updateOrchestratorRun).not.toHaveBeenCalled();
    expect(clientPublisher.replyCompleted).not.toHaveBeenCalled();
  });
});
