import type {
  ChatRunClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  RoutingRecommendationPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import {
  RoutingRecommendationDecision,
  type RoutingRecommendationDecision as RoutingRecommendationDecisionState,
} from '../../../../domain/prompt-run/index.js';
import type {
  RunStatusSnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  RoutingRecommendationSettlementRequest,
  SettleRoutingRecommendation,
} from '../../../ports/inbound/routing-recommendation-use-case-ports.js';

export interface RoutingRecommendationDecisions {
  applyRoutingRecommendationDecision(decision: RoutingRecommendationDecisionState): void;
}

export interface RoutingRecommendationRunStatus {
  snapshot(): RunStatusSnapshot;
}

export class RoutingRecommendationWorkflowService implements SettleRoutingRecommendation {
  constructor(
    private readonly runs: RoutingRecommendationDecisions,
    private readonly runStatus: RoutingRecommendationRunStatus,
    private readonly clientPublisher: RoutingRecommendationPublisher,
  ) {}

  settle(client: ChatRunClientPort, request: RoutingRecommendationSettlementRequest): void {
    const decision = RoutingRecommendationDecision.decisionFromSettlementRequest({
      recommendationId: request.id,
      decision: request.status,
    });
    if (!decision) return;

    this.runs.applyRoutingRecommendationDecision(decision);
    this.clientPublisher.runStatusSnapshot(client, this.runStatus.snapshot());
  }
}
