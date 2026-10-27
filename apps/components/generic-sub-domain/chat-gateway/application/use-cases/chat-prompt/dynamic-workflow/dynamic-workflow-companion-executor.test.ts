import { describe, expect, it, vi } from 'vitest';
import type { OrchestratorRun, SubAgentRun } from '../../../../domain/prompt-run/index.js';
import { runDynamicWorkflowCompanions } from './dynamic-workflow-companion-executor.js';

const orchestratorRun: OrchestratorRun = {
  id: 'orchestrator-1',
  requestRefId: 'request-1',
  userInstruction: 'Run mission goals',
  status: 'running',
  contextRefs: [],
  subAgentRunIds: ['run-a', 'run-b'],
  createdAt: 1,
};

function run(id: string): SubAgentRun {
  return {
    id,
    orchestratorRunId: orchestratorRun.id,
    label: id,
    purpose: `purpose:${id}`,
    instruction: `instruction:${id}`,
    status: 'queued',
    contextRefs: [],
    output: {
      kind: 'text',
      summary: 'prepared',
      data: { expectedOutput: 'final_answer' },
    },
    createdAt: 1,
  };
}

function missionGoalRun(id: string): SubAgentRun {
  const base = run(id);
  return {
    ...base,
    output: {
      ...base.output!,
      data: {
        expectedOutput: 'final_answer',
        dynamicAgent: {
          id: `agent-${id}`,
          role: 'worker',
          purpose: 'complete goal',
          instructions: 'complete goal',
          outputContract: 'final_answer',
          allowedContextKinds: ['mission_doc'],
          allowedTools: ['read_file'],
          deniedCapabilities: [],
          ttl: 'run',
          runtimeSkills: [
            {
              id: `skill-${id}`,
              name: `mission-goal-${id}`,
              description: 'complete goal',
              instructions: 'complete goal',
              source: 'mission_goal_runtime',
              lifetime: 'run',
              missionId: 'mission-1',
              goalId: id,
              knowledgeRefs: [],
              successEvidence: ['validated'],
              stopConditions: [],
              effectClaims: [],
            },
          ],
        },
      },
    },
  };
}

function parallelExecutionSurface() {
  return {
    conduct: vi.fn(),
    executeAgents: async (input: {
      workflowId: string;
      units: readonly { id: string; agent: unknown }[];
      execute: (agent: unknown) => Promise<unknown>;
    }) => {
      const results = await Promise.all(
        input.units.map(async unit => {
          try {
            return {
              unitId: unit.id,
              agent: unit.agent,
              status: 'completed' as const,
              result: await input.execute(unit.agent),
            };
          } catch (error) {
            return { unitId: unit.id, agent: unit.agent, status: 'failed' as const, error };
          }
        }),
      );
      const settled = results.every(result => result.status === 'completed');
      return {
        mechanism: 'mastra' as const,
        workflowId: input.workflowId,
        status: settled ? ('completed' as const) : ('incomplete' as const),
        settled,
        waves: [{ index: 0, unitIds: input.units.map(unit => unit.id) }],
        results,
        findings: results
          .filter(result => result.status !== 'completed')
          .map(result => `${result.unitId}:${result.status}`),
      };
    },
  };
}

describe('runDynamicWorkflowCompanions', () => {
  it('uses the Mastra execution surface to run independent companion agents in parallel', async () => {
    let active = 0;
    let peak = 0;
    const runs = {
      isCancelled: vi.fn(() => false),
      updateSubAgentRun: vi.fn((_client, current: SubAgentRun, patch: Partial<SubAgentRun>) => ({
        ...current,
        ...patch,
      })),
      appendSubAgentReasoning: vi.fn((_client, current: SubAgentRun) => current),
      emitRunTrace: vi.fn(),
    };
    const generateAgentReply = {
      async *conduct() {
        active += 1;
        peak = Math.max(peak, active);
        await new Promise(resolve => setTimeout(resolve, 20));
        active -= 1;
        yield { type: 'completed' as const, text: 'done' };
      },
    };
    const report = await runDynamicWorkflowCompanions({
      client: { emit: vi.fn() },
      runs: runs as never,
      prepareDynamicWorkflowExecution: parallelExecutionSurface() as never,
      prepareCompanionAgentTurn: {
        conduct: input => ({
          chatInput: {
            instruction: input.companion.instruction,
            system: 'system',
            messages: [],
          } as never,
          traceSummary: 'started',
          outputSummary: 'completed',
        }),
      },
      orchestratorRun,
      companionBatch: {
        workflowId: 'workflow-1',
        entries: [
          {
            run: run('run-a'),
            nodeId: 'a',
            logicalAgentId: 'a',
            dependsOnRunIds: [],
            effectClaims: [],
          },
          {
            run: run('run-b'),
            nodeId: 'b',
            logicalAgentId: 'b',
            dependsOnRunIds: [],
            effectClaims: [],
          },
        ],
      },
      toolPolicy: {} as never,
      runtimeSandbox: {} as never,
      generateAgentReply: generateAgentReply as never,
    });

    expect(report.settled).toBe(true);
    expect(report.completedRuns).toHaveLength(2);
    expect(peak).toBe(2);
  });

  it('withholds mission goal settlement when the agent omits validation evidence', async () => {
    const runs = {
      isCancelled: vi.fn(() => false),
      updateSubAgentRun: vi.fn((_client, current: SubAgentRun, patch: Partial<SubAgentRun>) => ({
        ...current,
        ...patch,
      })),
      appendSubAgentReasoning: vi.fn((_client, current: SubAgentRun) => current),
      emitRunTrace: vi.fn(),
    };
    const report = await runDynamicWorkflowCompanions({
      client: { emit: vi.fn() },
      runs: runs as never,
      prepareDynamicWorkflowExecution: parallelExecutionSurface() as never,
      prepareCompanionAgentTurn: {
        conduct: () => ({
          chatInput: { system: 'system', messages: [] } as never,
          traceSummary: 'started',
          outputSummary: 'completed',
        }),
      },
      orchestratorRun,
      companionBatch: {
        workflowId: 'workflow-goal',
        entries: [
          {
            run: missionGoalRun('goal-a'),
            nodeId: 'goal-a',
            logicalAgentId: 'agent-goal-a',
            dependsOnRunIds: [],
            effectClaims: [],
          },
        ],
      },
      toolPolicy: {} as never,
      runtimeSandbox: {} as never,
      generateAgentReply: {
        async *conduct() {
          yield { type: 'completed' as const, text: 'work finished without evidence' };
        },
      } as never,
    });

    expect(report.settled).toBe(false);
    expect(report.findings).toEqual(['goal-a:failed']);
    expect(report.completedRuns[0]?.status).toBe('failed');
  });

  it('publishes the validated AI response and declared outputs as mission goal artifacts', async () => {
    const runs = {
      isCancelled: vi.fn(() => false),
      updateSubAgentRun: vi.fn((_client, current: SubAgentRun, patch: Partial<SubAgentRun>) => ({
        ...current,
        ...patch,
      })),
      appendSubAgentReasoning: vi.fn((_client, current: SubAgentRun) => current),
      emitRunTrace: vi.fn(),
    };
    const report = await runDynamicWorkflowCompanions({
      client: { emit: vi.fn() },
      runs: runs as never,
      prepareDynamicWorkflowExecution: parallelExecutionSurface() as never,
      prepareCompanionAgentTurn: {
        conduct: () => ({
          chatInput: { system: 'system', messages: [] } as never,
          traceSummary: 'started',
          outputSummary: 'completed',
        }),
      },
      orchestratorRun,
      companionBatch: {
        workflowId: 'workflow-goal',
        entries: [
          {
            run: missionGoalRun('goal-a'),
            nodeId: 'goal-a',
            logicalAgentId: 'agent-goal-a',
            dependsOnRunIds: [],
            effectClaims: [],
          },
        ],
      },
      toolPolicy: {} as never,
      runtimeSandbox: {} as never,
      generateAgentReply: {
        async *conduct() {
          yield {
            type: 'completed' as const,
            text: [
              '서울 관측자료와 품질 점검 결과를 정리했습니다.',
              'COLLAB_GOAL_RESULT: {"outcome":"completed","evidence":["표본 재계산 통과"],"artifacts":[{"kind":"link","label":"기상청 원자료","ref":"https://example.test/kma"}]}',
            ].join('\n'),
          };
        },
      } as never,
    });

    expect(report.settled).toBe(true);
    expect(report.completedRuns[0]?.output?.data).toMatchObject({
      missionGoalResult: {
        schema: 'collab.mission-goal-result.v1',
        missionId: 'mission-1',
        goalId: 'goal-a',
        outcome: 'completed',
        evidence: ['표본 재계산 통과'],
        artifacts: [
          {
            kind: 'document',
            content: '서울 관측자료와 품질 점검 결과를 정리했습니다.',
            ref: 'sub-agent-run:goal-a',
          },
          {
            kind: 'link',
            label: '기상청 원자료',
            ref: 'https://example.test/kma',
          },
        ],
      },
    });
  });
});
