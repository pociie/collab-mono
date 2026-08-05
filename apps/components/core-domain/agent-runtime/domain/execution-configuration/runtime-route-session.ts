/**
 * The route-session values are deliberately capability-free carriers.  Their
 * usefulness comes exclusively from identity checks performed by the
 * composition-owned authority; copying their visible fields does not confer
 * permission.
 */

declare const runtimeRouteSessionBrand: unique symbol;

/** Opaque, per-submission identity issued only by Agent Runtime composition. */
export interface RuntimeRouteSession {
  readonly [runtimeRouteSessionBrand]: 'runtime-route-session';
}

export type RuntimeRouteModelEdge =
  | 'route_model_client_create'
  | 'route_model_generate_structured'
  | 'route_model_generate_text'
  | 'route_model_stream_text';

/**
 * These are the existing, later execution edges.  They intentionally do not
 * include a route-model edge: the two view families are non-interchangeable.
 */
export type RuntimeFullExecutionEdge =
  | 'outer_driver_create'
  | 'driver_stream'
  | 'driver_run'
  | 'workflow_ai_client_create'
  | 'provider_mechanism_probe'
  | 'provider_support_construct'
  | 'sdk_agent_construct'
  | 'model_host_invoke'
  | 'provider_tool_invoke'
  | 'mcp_registry_lookup'
  | 'mcp_server_construct'
  | 'mcp_transport_construct'
  | 'mcp_client_construct'
  | 'mcp_connect'
  | 'runtime_policy_hook_dispatch';

export interface RuntimeRouteCompatibility {
  readonly policyVersion: 'g2-a4-route-session-v1';
  readonly view: 'route_model';
  readonly zeroGrant: true;
  readonly coveredEdges: readonly RuntimeRouteModelEdge[];
}

export interface RuntimeFullExecutionCompatibility {
  readonly policyVersion: 'g2-a4-route-session-v1';
  readonly view: 'full_execution';
  readonly zeroGrant: true;
  readonly coveredEdges: readonly RuntimeFullExecutionEdge[];
}

export type RuntimeExecutionCompatibility =
  | RuntimeRouteCompatibility
  | RuntimeFullExecutionCompatibility;

export class RuntimeExecutionCompatibilityError extends Error {
  readonly code = 'runtime_execution_compatibility_unavailable' as const;

  constructor() {
    super('Runtime execution compatibility is unavailable.');
    this.name = 'RuntimeExecutionCompatibilityError';
  }
}
