import type { DesignEditorAppAdapter } from './app-adapter.js';
import {
  AGENT_RUNTIME_OBSERVER_APP_ID,
  agentRuntimeObserverDesignEditorAdapter,
} from './agent-runtime-observer-adapter.js';

const adapters = new Map<string, DesignEditorAppAdapter>([
  [AGENT_RUNTIME_OBSERVER_APP_ID, agentRuntimeObserverDesignEditorAdapter],
]);

export function listDesignEditorAdapters(): DesignEditorAppAdapter[] {
  return [...adapters.values()];
}

export function getDesignEditorAdapter(appId: string): DesignEditorAppAdapter {
  const adapter = adapters.get(appId);
  if (!adapter) {
    throw new Error(
      `지원되지 않는 design editor appId입니다: ${appId}. 등록된 adapter: ${[...adapters.keys()].join(', ')}`,
    );
  }
  return adapter;
}

