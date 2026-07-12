export const TOOL_RUNTIME_BRIDGE_CHANNEL = 'collab.tool-runtime' as const;
export const TOOL_RUNTIME_BRIDGE_VERSION = 1 as const;

export type ToolRuntimeBridgeMessage =
  | {
      channel: typeof TOOL_RUNTIME_BRIDGE_CHANNEL;
      version: typeof TOOL_RUNTIME_BRIDGE_VERSION;
      type: 'tool.runtime.hello';
      toolId: string;
      surfaceId?: string;
      sessionId?: string;
    }
  | {
      channel: typeof TOOL_RUNTIME_BRIDGE_CHANNEL;
      version: typeof TOOL_RUNTIME_BRIDGE_VERSION;
      type: 'tool.runtime.goodbye';
      toolId: string;
      surfaceId?: string;
      sessionId?: string;
    };

export function createToolRuntimeHelloMessage(input: {
  toolId: string;
  surfaceId?: string;
  sessionId?: string;
}): ToolRuntimeBridgeMessage {
  return {
    channel: TOOL_RUNTIME_BRIDGE_CHANNEL,
    version: TOOL_RUNTIME_BRIDGE_VERSION,
    type: 'tool.runtime.hello',
    toolId: input.toolId,
    surfaceId: input.surfaceId,
    sessionId: input.sessionId,
  };
}

export function createToolRuntimeGoodbyeMessage(input: {
  toolId: string;
  surfaceId?: string;
  sessionId?: string;
}): ToolRuntimeBridgeMessage {
  return {
    channel: TOOL_RUNTIME_BRIDGE_CHANNEL,
    version: TOOL_RUNTIME_BRIDGE_VERSION,
    type: 'tool.runtime.goodbye',
    toolId: input.toolId,
    surfaceId: input.surfaceId,
    sessionId: input.sessionId,
  };
}

export function isToolRuntimeBridgeMessage(value: unknown): value is ToolRuntimeBridgeMessage {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ToolRuntimeBridgeMessage>;
  if (candidate.channel !== TOOL_RUNTIME_BRIDGE_CHANNEL || candidate.version !== TOOL_RUNTIME_BRIDGE_VERSION) {
    return false;
  }
  if (candidate.type === 'tool.runtime.hello' || candidate.type === 'tool.runtime.goodbye') {
    return typeof candidate.toolId === 'string' && candidate.toolId.trim().length > 0;
  }
  return false;
}

