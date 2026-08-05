import type {
  RuntimeExecutionCompatibilityAuthority,
} from '../../../application/ports/outbound/runtime-execution-compatibility-authority.js';
import type {
  Configuration,
} from '../../../domain/execution-configuration/configuration.js';
import {
  RuntimeExecutionCompatibilityError,
  type RuntimeFullExecutionCompatibility,
  type RuntimeFullExecutionEdge,
  type RuntimeRouteCompatibility,
  type RuntimeRouteModelEdge,
  type RuntimeRouteSession,
} from '../../../domain/execution-configuration/runtime-route-session.js';

const ROUTE_EDGES = Object.freeze([
  'route_model_client_create',
  'route_model_generate_structured',
  'route_model_generate_text',
  'route_model_stream_text',
] as const satisfies readonly RuntimeRouteModelEdge[]);

const FULL_EDGES = Object.freeze([
  'outer_driver_create',
  'driver_stream',
  'driver_run',
  'workflow_ai_client_create',
  'provider_mechanism_probe',
  'provider_support_construct',
  'sdk_agent_construct',
  'model_host_invoke',
  'provider_tool_invoke',
  'mcp_registry_lookup',
  'mcp_server_construct',
  'mcp_transport_construct',
  'mcp_client_construct',
  'mcp_connect',
  'runtime_policy_hook_dispatch',
] as const satisfies readonly RuntimeFullExecutionEdge[]);

// A4 creates no positive capability. Full preparation may observe a
// configuration that describes future grant-backed work, but its private view
// only admits the already-existing zero-grant execution surfaces.
const GRANT_BACKED_EDGES = new Set<RuntimeFullExecutionEdge>([
  'provider_tool_invoke',
  'mcp_registry_lookup',
  'mcp_server_construct',
  'mcp_transport_construct',
  'mcp_client_construct',
  'mcp_connect',
  'runtime_policy_hook_dispatch',
]);

interface SessionRecord {
  readonly routeCompatibility: RuntimeRouteCompatibility;
  fullCompatibility?: RuntimeFullExecutionCompatibility;
  /** Retain configuration identity privately; never project its material. */
  configuration?: Configuration;
}

function routeCompatibility(): RuntimeRouteCompatibility {
  return Object.freeze({
    policyVersion: 'g2-a4-route-session-v1',
    view: 'route_model',
    zeroGrant: true,
    coveredEdges: ROUTE_EDGES,
  });
}

function fullCompatibility(): RuntimeFullExecutionCompatibility {
  return Object.freeze({
    policyVersion: 'g2-a4-route-session-v1',
    view: 'full_execution',
    zeroGrant: true,
    coveredEdges: FULL_EDGES,
  });
}

/**
 * The Map is scoped to this composition instance, not a module/global
 * registry. Deletion on close makes all retained/copy views fail immediately.
 */
export class InMemoryRuntimeExecutionCompatibilityAuthority
implements RuntimeExecutionCompatibilityAuthority {
  private readonly sessions = new Map<RuntimeRouteSession, SessionRecord>();

  openRouteSession(): RuntimeRouteSession {
    const session = Object.freeze({}) as RuntimeRouteSession;
    const compatibility = routeCompatibility();
    this.sessions.set(session, { routeCompatibility: compatibility });
    return session;
  }

  closeRouteSession(session: RuntimeRouteSession): void {
    // Unknown/foreign sessions are deliberately a no-op so close remains an
    // idempotent cleanup operation without exposing scope information.
    this.sessions.delete(session);
  }

  bindFullExecution(input: {
    readonly session: RuntimeRouteSession;
    readonly configuration: Configuration;
  }): void {
    const record = this.sessions.get(input.session);
    if (!record) throw new RuntimeExecutionCompatibilityError();
    if (record.fullCompatibility) {
      if (record.configuration !== input.configuration) {
        throw new RuntimeExecutionCompatibilityError();
      }
      return;
    }
    const compatibility = fullCompatibility();
    record.fullCompatibility = compatibility;
    record.configuration = input.configuration;
  }

  assertRouteCompatibility(input: {
    readonly session: RuntimeRouteSession;
    readonly edge: RuntimeRouteModelEdge;
  }): void {
    const record = this.sessions.get(input.session);
    if (
      !record
      || !ROUTE_EDGES.includes(input.edge)
    ) {
      throw new RuntimeExecutionCompatibilityError();
    }
  }

  assertFullExecutionCompatibility(input: {
    readonly session: RuntimeRouteSession;
    readonly edge: RuntimeFullExecutionEdge;
  }): void {
    const record = this.sessions.get(input.session);
    if (
      !record
      || !record.fullCompatibility
      || !record.configuration
      || !FULL_EDGES.includes(input.edge)
      || GRANT_BACKED_EDGES.has(input.edge)
    ) {
      throw new RuntimeExecutionCompatibilityError();
    }
  }
}
