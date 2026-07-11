import type {
  ConversationRouteExecutionExpectation,
} from '../snapshot/prompt-run-conversation-snapshots.js';

export type PromptRunRouteExpectationProjectionStatus =
  | 'ready'
  | 'needs_context'
  | 'needs_approval';

export interface PromptRunRouteExpectationProjectionSnapshot {
  readonly runId: string;
  readonly routeId: string;
  readonly routeKind: ConversationRouteExecutionExpectation['routeKind'];
  readonly topology: ConversationRouteExecutionExpectation['topology'];
  readonly selectedAgentIds: readonly string[];
  readonly modelTier: ConversationRouteExecutionExpectation['modelTier'];
  readonly missingContextKinds: readonly string[];
  readonly approvalRequired: boolean;
  readonly workspaceEdit: ConversationRouteExecutionExpectation['workspaceEdit'];
  readonly webSearch: ConversationRouteExecutionExpectation['webSearch'];
  readonly localTools: ConversationRouteExecutionExpectation['localTools'];
  readonly canExecuteWithoutHumanDecision: boolean;
  readonly status: PromptRunRouteExpectationProjectionStatus;
}

export class PromptRunRouteExpectationProjection {
  static from(input: {
    readonly runId: string;
    readonly expectation: ConversationRouteExecutionExpectation;
  }): PromptRunRouteExpectationProjectionSnapshot {
    const { expectation } = input;
    return {
      runId: input.runId,
      routeId: expectation.routeId,
      routeKind: expectation.routeKind,
      topology: expectation.topology,
      selectedAgentIds: [...expectation.selectedAgentIds],
      modelTier: expectation.modelTier,
      missingContextKinds: [...expectation.missingContextKinds],
      approvalRequired: expectation.approvalRequired,
      workspaceEdit: expectation.workspaceEdit,
      webSearch: expectation.webSearch,
      localTools: expectation.localTools,
      canExecuteWithoutHumanDecision: expectation.canExecuteWithoutHumanDecision,
      status: projectStatus(expectation),
    };
  }
}

function projectStatus(
  expectation: ConversationRouteExecutionExpectation,
): PromptRunRouteExpectationProjectionStatus {
  if (expectation.missingContextKinds.length > 0) return 'needs_context';
  if (expectation.approvalRequired) return 'needs_approval';
  return 'ready';
}
