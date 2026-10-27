import type {
  GoalSummaryItem as AgentRuntimeGoalSummary,
  MissionSummaryItem as AgentRuntimeMissionSummary,
  MissionWorkflowPlanQualification as AgentRuntimeMissionWorkflowPlanQualification,
  WorkflowPlan as AgentRuntimeWorkflowPlan,
} from '@collab/feature-agent-runtime/read-model';

export const GENERATE_MISSION_WORKFLOW_PLAN = Symbol('GENERATE_MISSION_WORKFLOW_PLAN');

export interface MissionWorkflowPlanningMission extends AgentRuntimeMissionSummary {}

export interface MissionWorkflowPlanningGoal extends AgentRuntimeGoalSummary {}

export interface MissionWorkflowPlanningPlan extends AgentRuntimeWorkflowPlan {}

export interface MissionWorkflowPlanningQualification
  extends AgentRuntimeMissionWorkflowPlanQualification {}

export interface MissionWorkflowPlanningClientRequest {
  readonly requestId: string;
  readonly teamId: string;
  readonly missionId: string;
  readonly mission: MissionWorkflowPlanningMission;
  readonly goals: readonly MissionWorkflowPlanningGoal[];
}

export interface MissionWorkflowPlanningRequest {
  readonly requestId: string;
  readonly teamId: string;
  readonly userId: string;
  readonly missionId: string;
  readonly mission: MissionWorkflowPlanningMission;
  readonly goals: readonly MissionWorkflowPlanningGoal[];
}

export type MissionWorkflowPlanningResult =
  | {
      readonly status: 'qualified';
      readonly requestId: string;
      readonly missionId: string;
      readonly plan: MissionWorkflowPlanningPlan;
      readonly qualification: MissionWorkflowPlanningQualification;
    }
  | {
      readonly status: 'rejected';
      readonly requestId: string;
      readonly missionId: string;
      readonly qualification: MissionWorkflowPlanningQualification;
    };

export interface GenerateMissionWorkflowPlan {
  conduct(request: MissionWorkflowPlanningRequest): Promise<MissionWorkflowPlanningResult>;
}
