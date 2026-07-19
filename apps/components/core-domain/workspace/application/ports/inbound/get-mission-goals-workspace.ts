import type { MissionGoalsWorkspace } from '../../../domain/goal-workspace/goal-workspace.js';
import type { WorkflowOutput } from '../../../domain/workflow/workflow-output.js';

export interface GetMissionGoalsWorkspace {
  execute(input: {
    missionId: string;
    outputsByStepId?: Record<string, WorkflowOutput[]>;
  }): MissionGoalsWorkspace;
}
