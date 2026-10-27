import { describe, expect, it } from 'vitest';
import type { SubAgentRunDto } from '@/lib/chat-client/chat-session-contract';
import { projectMissionGoalRunResult } from './mission-goal-runtime-artifact';

function run(overrides: Partial<SubAgentRunDto> = {}): SubAgentRunDto {
  return {
    id: 'run-goal-1',
    orchestratorRunId: 'run-mission-1',
    label: '관측자료 수집',
    purpose: '서울 관측자료를 수집합니다.',
    instruction: '자료를 수집합니다.',
    status: 'completed',
    contextRefs: [],
    createdAt: 10,
    completedAt: 20,
    output: {
      kind: 'text',
      summary: '완료',
      content: '관측자료와 출처를 정리했습니다.',
      data: {
        missionGoalResult: {
          schema: 'collab.mission-goal-result.v1',
          missionId: 'mission-1',
          goalId: 'goal-1',
          outcome: 'completed',
          evidence: ['KMA source checked'],
          artifacts: [
            {
              id: 'artifact-1',
              kind: 'document',
              label: '관측자료 수집 결과',
              preview: '2025년 서울 관측자료',
              content: '관측자료와 출처를 정리했습니다.',
              ref: 'sub-agent-run:run-goal-1',
              source: 'mission_goal_agent',
            },
          ],
        },
      },
    },
    ...overrides,
  };
}

describe('projectMissionGoalRunResult', () => {
  it('projects validated Mastra companion output into goal artifacts', () => {
    expect(projectMissionGoalRunResult(run())).toEqual({
      missionId: 'mission-1',
      goalId: 'goal-1',
      artifacts: [
        {
          id: 'artifact-1',
          kind: 'document',
          label: '관측자료 수집 결과',
          preview: '2025년 서울 관측자료',
          content: '관측자료와 출처를 정리했습니다.',
          ref: 'sub-agent-run:run-goal-1',
          source: 'mission_goal_agent',
          runId: 'run-goal-1',
          evidence: ['KMA source checked'],
          createdAt: 20,
        },
      ],
    });
  });

  it('does not publish failed or unvalidated output as a goal artifact', () => {
    expect(projectMissionGoalRunResult(run({ status: 'failed' }))).toBeUndefined();
    expect(
      projectMissionGoalRunResult(
        run({
          output: {
            kind: 'text',
            summary: '완료처럼 보이는 응답',
            data: { missionGoalResult: { outcome: 'completed' } },
          },
        }),
      ),
    ).toBeUndefined();
  });
});
