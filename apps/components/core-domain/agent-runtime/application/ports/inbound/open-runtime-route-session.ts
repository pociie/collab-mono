import type {
  RuntimeRouteSession,
} from '../../../domain/execution-configuration/runtime-route-session.js';

/** Opens one private, capability-free route-model session for one submission. */
export interface OpenRuntimeRouteSession {
  open(): RuntimeRouteSession;
}
