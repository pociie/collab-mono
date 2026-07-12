import type {
  ToolRuntimeSessionRegistration,
  ToolRuntimeTarget,
  ToolSessionRegistryPort,
} from '../../../application/ports/outbound/tool-session-registry-port.js';

export function createBrowserToolSessionRegistry(): ToolSessionRegistryPort {
  const sessions = new Map<string, ToolRuntimeSessionRegistration>();

  return {
    listSessions() {
      this.pruneClosedSessions();
      return [...sessions.values()].map(registration => registration.session);
    },
    register(registration) {
      sessions.set(registration.session.id, registration);
      return () => {
        sessions.delete(registration.session.id);
      };
    },
    unregister(sessionId) {
      sessions.delete(sessionId);
    },
    findTarget(sessionId): ToolRuntimeTarget | null {
      this.pruneClosedSessions();
      return sessions.get(sessionId)?.target ?? null;
    },
    pruneClosedSessions() {
      [...sessions.entries()].forEach(([sessionId, registration]) => {
        if (registration.target.closed) sessions.delete(sessionId);
      });
    },
  };
}
