import { describe, expect, it } from 'vitest';
import {
  createGoalWorkspace,
  createMissionGoalsWorkspace,
} from '../adapters/outbound/engine/project-goal-workspace.js';
import { preparedWorkflow } from './fixture.js';

describe('Goal Workspace', () => {
  it('aggregates an agent workflow around a stable Goal id', () => {
    const goal = createGoalWorkspace({
      prepared: preparedWorkflow,
      missionId: 'mission-prd',
      goalId: 'goal-error-map',
      outputsByStepId: {
        'step-context': [
          {
            id: 'output-context-note',
            label: '분석 노트',
            kind: 'document',
            source: 'workflow_step',
          },
        ],
      },
    });

    expect(goal).toMatchObject({
      id: 'goal-error-map',
      missionId: 'mission-prd',
      // 'waiting_feedback' → 'decision_pending' (GoalAchievementStatus 재명명)
      status: 'decision_pending',
      progress: 50,
      summary: {
        primaryAgent: 'spec',
        workflowStepCount: 2,
        completedStepCount: 1,
        outputCount: 1,
        pendingAdjustmentCount: 1,
        blockingAdjustmentCount: 1,
      },
    });
  });

  it('keeps a Goal without a workflow available as planned work', () => {
    const goal = createGoalWorkspace({
      prepared: preparedWorkflow,
      missionId: 'mission-prd',
      goalId: 'goal-report',
    });

    expect(goal).toMatchObject({
      id: 'goal-report',
      status: 'planned',
      progress: 0,
      outputs: [],
      // 'adjustments' → 'pendingDecisions' (GoalWorkspace 필드명 변경)
      pendingDecisions: [],
    });
  });

  it('orders Mission Goals for Workspace consumption', () => {
    const workspace = createMissionGoalsWorkspace({
      prepared: preparedWorkflow,
      missionId: 'mission-prd',
    });

    expect(workspace.goals.map((goal) => goal.id)).toEqual([
      'goal-error-map',
      'goal-report',
    ]);
    // 'workflow' → 'executionHistory' (GoalWorkspace 필드명 변경)
    expect(workspace.goalsById['goal-error-map']?.executionHistory?.id).toBe('workflow-error-map');
  });
});
