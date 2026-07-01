import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import {
  WorkspaceEditPlanningReviewPreparation,
} from '../../../../domain/prompt-run/index.js';
import type {
  WorkspaceEditPlan,
} from '../../../../domain/prompt-run/index.js';
import type {
  RouteExecutionAuthorityAssessment,
} from '../../../../domain/prompt-run/index.js';
import type {
  SubAgentRun,
} from '../../../../domain/prompt-run/index.js';

import type {
  SubAgentRunWriter,
} from '../../../ports/outbound/run/run-state-collaboration.js';

export class WorkspaceEditPlanningReviewResponse {
  private constructor(private readonly context: {
    readonly client: ChatPromptClientPort;
    readonly runs: SubAgentRunWriter;
  }) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly runs: SubAgentRunWriter;
  }): WorkspaceEditPlanningReviewResponse {
    return new WorkspaceEditPlanningReviewResponse({
      client: input.client,
      runs: input.runs,
    });
  }

  publish(input: {
    readonly subAgentRun: SubAgentRun;
    readonly policyMode?: string;
    readonly plan: WorkspaceEditPlan;
    readonly routeExecutionAuthority: RouteExecutionAuthorityAssessment;
  }): SubAgentRun {
    const reviewPreparation = WorkspaceEditPlanningReviewPreparation.from({
      policyMode: input.policyMode,
      plan: input.plan,
      routeExecutionAuthority: input.routeExecutionAuthority,
    });
    return this.context.runs.updateSubAgentRun(
      this.context.client,
      input.subAgentRun,
      reviewPreparation.subAgentPatch(),
    );
  }
}
