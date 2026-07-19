import type {
  GoalWorkflowExecution,
} from '@collab/feature-workspace-model/read-model';
import {
  createGoalWorkflowRegistry,
} from '../adapters/outbound/goal/create-goal-workflow-registry.js';
import type {
  WorkflowRegistry,
} from '../application/ports/outbound/workflow-registry.js';

export interface ConversationWorkflowRegistries {
  goal(executions: GoalWorkflowExecution[]): WorkflowRegistry;
}

export function conversationWorkflowRegistries(): ConversationWorkflowRegistries {
  return {
    goal(executions) {
      return createGoalWorkflowRegistry(executions);
    },
  };
}
