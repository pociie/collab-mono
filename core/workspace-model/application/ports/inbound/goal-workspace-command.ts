import { z } from 'zod';
import { defineInboundContract } from './inbound-contract.js';

export const GoalWorkspaceCommand = z.discriminatedUnion('type', [
  z.object({ type: z.literal('open_goal'),                goalId: z.string() }),
  z.object({ type: z.literal('open_goal_output'),         goalId: z.string(), outputId: z.string() }),
  z.object({ type: z.literal('open_goal_workflow'),       goalId: z.string(), workflowId: z.string() }),
  z.object({ type: z.literal('edit_goal_in_mission'),     missionId: z.string(), goalId: z.string() }),
  z.object({ type: z.literal('open_workflow_step'),       workflowId: z.string(), stepId: z.string() }),
  z.object({ type: z.literal('select_adjustment_option'), adjustmentRequestId: z.string(), optionId: z.string() }),
  z.object({ type: z.literal('submit_adjustment_feedback'), shareSessionId: z.string(), body: z.string() }),
  z.object({ type: z.literal('resolve_adjustment'),       adjustmentRequestId: z.string() }),
  z.object({ type: z.literal('reject_adjustment'),        adjustmentRequestId: z.string() }),
]);

export const GoalWorkspaceCommandContract = defineInboundContract({
  id: 'workspace.goal-workspace',
  version: 1,
  input: GoalWorkspaceCommand,
});

export type GoalWorkspaceCommand = z.infer<typeof GoalWorkspaceCommand>;
