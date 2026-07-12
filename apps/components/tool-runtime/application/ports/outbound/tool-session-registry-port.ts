import type { ToolRuntimeSession } from '../../../domain/tool-session/index.js';

export type ToolRuntimeTarget = Pick<Window, 'postMessage'> & {
  readonly closed?: boolean;
};

export type ToolRuntimeSessionRegistration = {
  session: ToolRuntimeSession;
  target: ToolRuntimeTarget;
};

export type ToolSessionRegistryPort = {
  listSessions(): ToolRuntimeSession[];
  register(registration: ToolRuntimeSessionRegistration): () => void;
  unregister(sessionId: string): void;
  findTarget(sessionId: string): ToolRuntimeTarget | null;
  pruneClosedSessions(): void;
};

