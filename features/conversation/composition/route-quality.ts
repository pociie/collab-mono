import {
  proposeRoutingRecommendations,
} from '../domain/execution/routing-recommendation.js';
import type {
  AgentConfigurationRecommendation,
  RoutingObservation,
} from '../domain/execution/routing-recommendation.js';

export type {
  AgentConfigurationRecommendation,
  RoutingObservation,
} from '../domain/execution/routing-recommendation.js';

export function routeQualityRecommendationsFor(
  observations: readonly RoutingObservation[],
): AgentConfigurationRecommendation[] {
  return proposeRoutingRecommendations(observations);
}
