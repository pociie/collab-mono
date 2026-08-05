import type {
  CloseRuntimeRouteSession,
} from './ports/inbound/close-runtime-route-session.js';
import type {
  OpenRuntimeRouteSession,
} from './ports/inbound/open-runtime-route-session.js';
import type {
  RuntimeExecutionCompatibilityAuthority,
} from './ports/outbound/runtime-execution-compatibility-authority.js';
import type {
  Configuration,
} from '../domain/execution-configuration/configuration.js';
import type {
  RuntimeFullExecutionEdge,
  RuntimeRouteModelEdge,
  RuntimeRouteSession,
} from '../domain/execution-configuration/runtime-route-session.js';

/** A narrow façade shared by the preparation and model/driver adapters. */
export class RuntimeExecutionCompatibilityPreflight
implements OpenRuntimeRouteSession, CloseRuntimeRouteSession {
  constructor(private readonly authority: RuntimeExecutionCompatibilityAuthority) {}

  open(): RuntimeRouteSession {
    return this.authority.openRouteSession();
  }

  close(session: RuntimeRouteSession): void {
    this.authority.closeRouteSession(session);
  }

  bindFullExecution(input: {
    readonly session: RuntimeRouteSession;
    readonly configuration: Configuration;
  }): void {
    this.authority.bindFullExecution(input);
  }

  assertRoute(input: {
    readonly session: RuntimeRouteSession;
    readonly edge: RuntimeRouteModelEdge;
  }): void {
    this.authority.assertRouteCompatibility(input);
  }

  assertFull(input: {
    readonly session: RuntimeRouteSession;
    readonly edge: RuntimeFullExecutionEdge;
  }): void {
    this.authority.assertFullExecutionCompatibility(input);
  }
}
