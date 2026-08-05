import type {
  RuntimeRouteSession,
} from '../../../domain/execution-configuration/runtime-route-session.js';

/** Idempotently disposes both route and full views belonging to a session. */
export interface CloseRuntimeRouteSession {
  close(session: RuntimeRouteSession): void;
}
