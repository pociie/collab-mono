import type {
  Configuration,
} from '../../../domain/execution-configuration/configuration.js';
import type {
  RuntimeFullExecutionEdge,
  RuntimeRouteModelEdge,
  RuntimeRouteSession,
} from '../../../domain/execution-configuration/runtime-route-session.js';

/**
 * Composition-private authority.  This port is intentionally never exported
 * from the feature boundary: Gateway can carry views but cannot issue, bind,
 * mutate, or inspect authority state.
 */
export interface RuntimeExecutionCompatibilityAuthority {
  openRouteSession(): RuntimeRouteSession;
  closeRouteSession(session: RuntimeRouteSession): void;
  bindFullExecution(input: {
    readonly session: RuntimeRouteSession;
    readonly configuration: Configuration;
  }): void;
  assertRouteCompatibility(input: {
    readonly session: RuntimeRouteSession;
    readonly edge: RuntimeRouteModelEdge;
  }): void;
  assertFullExecutionCompatibility(input: {
    readonly session: RuntimeRouteSession;
    readonly edge: RuntimeFullExecutionEdge;
  }): void;
}
