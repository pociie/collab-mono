import type { MissionGoalsWorkspace } from '../../../domain/goal-workspace.js';
import type { WorkflowOutput } from '../../../domain/workflow-output.js';

export interface GetMissionGoalsWorkspace {
  execute(input: {
    missionId: string;
    outputsByStepId?: Record<string, WorkflowOutput[]>;
  }): MissionGoalsWorkspace;
}
