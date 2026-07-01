import type {
  ChatRunClientPort,
} from '../client/chat-client-port.js';

export const SETTLE_ROUTING_RECOMMENDATION = Symbol('SETTLE_ROUTING_RECOMMENDATION');

export interface RoutingRecommendationSettlementRequest {
  readonly id?: string;
  readonly status?: 'accepted' | 'dismissed';
}

export interface SettleRoutingRecommendation {
  settle(client: ChatRunClientPort, request: RoutingRecommendationSettlementRequest): void;
}
