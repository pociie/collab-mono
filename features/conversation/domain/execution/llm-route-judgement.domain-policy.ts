import type { ConversationInstructionRoute } from './instruction-correlation.js';
import type { LlmRouteJudgement } from './agent-workflow-route-contract.js';

export function routeForLlmRouteJudgement(input: {
  readonly judgement: LlmRouteJudgement;
  readonly hasWorkspacePath: boolean;
}): ConversationInstructionRoute {
  return JudgementRoute.from(input).routeKind();
}

export class JudgementRoute {
  private constructor(
    private readonly judgement: LlmRouteJudgement,
    private readonly hasWorkspacePath: boolean,
  ) {}

  static from(input: {
    readonly judgement: LlmRouteJudgement;
    readonly hasWorkspacePath: boolean;
  }): JudgementRoute {
    return new JudgementRoute(input.judgement, input.hasWorkspacePath);
  }

  routeKind(): ConversationInstructionRoute {
    if (this.judgement.primaryIntent === 'inspect_status') return 'status_query';
    if (this.judgement.primaryIntent === 'request_context') return 'context_request';
    if (this.judgement.primaryIntent === 'edit_workspace') {
      return this.hasWorkspacePath ? 'workspace_edit_plan' : 'context_request';
    }
    if (this.judgement.primaryIntent === 'approve_or_reject') return 'approval_flow';
    if (this.judgement.primaryIntent === 'configure_agent') return 'agent_configuration';
    if (this.controlsWorkflow()) return 'workflow_management';
    if (this.judgement.primaryIntent === 'recover_failure') return 'failure_recovery';
    return 'model_response';
  }

  private controlsWorkflow(): boolean {
    return this.judgement.primaryIntent === 'continue_task' ||
      this.judgement.primaryIntent === 'manage_workflow';
  }
}
