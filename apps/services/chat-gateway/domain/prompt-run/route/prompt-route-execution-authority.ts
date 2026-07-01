import type {
  AgentWorkflowRouteContract,
} from '../snapshot/prompt-run-conversation-snapshots.js';
import type {
  WorkflowAIToolPolicy,
} from '../runtime/prompt-run-runtime-snapshots.js';
import {
  assessRouteExecutionAuthority,
  type RouteExecutionAuthorityAssessment,
} from './route-execution-authority-assessment.js';

export class PromptRouteExecutionAuthority {
  private constructor(private readonly routeContract: AgentWorkflowRouteContract) {}

  static fromRouteContract(routeContract: AgentWorkflowRouteContract): PromptRouteExecutionAuthority {
    return new PromptRouteExecutionAuthority(routeContract);
  }

  runtimePolicyFor(input: {
    readonly toolPolicy: WorkflowAIToolPolicy;
    readonly workspacePath?: string;
  }): RouteExecutionAuthorityAssessment {
    return assessRouteExecutionAuthority({
      contract: this.routeContract,
      toolPolicy: input.toolPolicy,
      workspacePath: input.workspacePath,
    });
  }
}
