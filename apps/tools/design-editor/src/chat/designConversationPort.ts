import { designEditorToolSessionHeaders } from '../mcp/toolSessionBinding';

export type DesignConversationServerEvent =
  | { type: 'delta'; delta: string }
  | {
      type: 'completed';
      content: string;
      threadId: string;
      turnId?: string;
      conversationRevision?: number;
      replayed?: boolean;
    }
  | {
      type: 'unavailable' | 'blocked' | 'error';
      code: string;
      message: string;
      retryable: boolean;
    };

export interface DesignConversationPort {
  send(input: {
    threadId?: string;
    turnId?: string;
    appId?: string;
    runId?: string;
    workspaceRoot?: string;
    expectedRevision?: number;
    userMessageId?: string;
    assistantMessageId?: string;
    targetSnapshot?: {
      nodeId: string;
      selector: string;
      targetId?: string;
      targetKind?: string;
      label?: string;
      propertyIds: string[];
    } | null;
    content: string;
    history?: Array<{ role: 'user' | 'assistant'; content: string }>;
    signal?: AbortSignal;
    onEvent?(event: DesignConversationServerEvent): void;
  }): Promise<{
    threadId: string;
    turnId?: string;
    content: string;
    conversationRevision?: number;
    replayed?: boolean;
  }>;
}

export class DesignConversationTransportError extends Error {
  constructor(
    message: string,
    readonly state: 'unavailable' | 'blocked' | 'failed',
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = 'DesignConversationTransportError';
  }
}

export class DesignConversationRevisionConflictTransportError extends DesignConversationTransportError {
  constructor(
    readonly expectedRevision: number,
    readonly currentRevision: number,
  ) {
    super(
      `design conversation revision conflict: expected ${expectedRevision}, current ${currentRevision}`,
      'failed',
      true,
    );
    this.name = 'DesignConversationRevisionConflictTransportError';
  }
}

export function parseDesignConversationRevisionConflict(
  message: string,
): { expectedRevision: number; currentRevision: number } | null {
  const match = message.match(
    /design conversation revision conflict: expected (\d+), current (\d+)/,
  );
  if (!match) return null;
  return {
    expectedRevision: Number(match[1]),
    currentRevision: Number(match[2]),
  };
}

export const designConversationPort: DesignConversationPort = {
  async send(input) {
    const response = await fetch('/api/design-conversation', {
      method: 'POST',
      headers: designEditorToolSessionHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        threadId: input.threadId,
        turnId: input.turnId,
        appId: input.appId,
        runId: input.runId,
        workspaceRoot: input.workspaceRoot,
        expectedRevision: input.expectedRevision,
        userMessageId: input.userMessageId,
        assistantMessageId: input.assistantMessageId,
        targetSnapshot: input.targetSnapshot,
        content: input.content,
        history: input.history ?? [],
      }),
      signal: input.signal,
    });
    if (!response.ok || !response.body) {
      const payload = (await response.json().catch(() => null)) as { summary?: string } | null;
      const message = payload?.summary ?? `Design conversation bridge failed: ${response.status}`;
      const conflict = parseDesignConversationRevisionConflict(message);
      if (conflict) {
        throw new DesignConversationRevisionConflictTransportError(
          conflict.expectedRevision,
          conflict.currentRevision,
        );
      }
      throw new DesignConversationTransportError(
        message,
        response.status >= 500 ? 'unavailable' : 'failed',
        response.status >= 500,
      );
    }

    let completed:
      | {
          threadId: string;
          turnId?: string;
          content: string;
          conversationRevision?: number;
          replayed?: boolean;
        }
      | undefined;
    await readSseStream(response.body, event => {
      input.onEvent?.(event);
      if (event.type === 'completed') {
        completed = {
          threadId: event.threadId,
          turnId: event.turnId,
          content: event.content,
          conversationRevision: event.conversationRevision,
          replayed: event.replayed,
        };
      }
      if (event.type === 'unavailable' || event.type === 'blocked' || event.type === 'error') {
        throw new DesignConversationTransportError(
          event.message,
          event.type === 'error' ? 'failed' : event.type,
          event.retryable,
        );
      }
    });

    if (!completed) {
      throw new DesignConversationTransportError(
        'Design conversation ended without a completed response.',
        'failed',
        true,
      );
    }
    return completed;
  },
};

export function parseDesignConversationSseBlock(
  block: string,
): DesignConversationServerEvent | null {
  let eventName = '';
  const data: string[] = [];
  for (const line of block.split(/\r?\n/)) {
    if (line.startsWith('event:')) eventName = line.slice('event:'.length).trim();
    if (line.startsWith('data:')) data.push(line.slice('data:'.length).trimStart());
  }
  if (!eventName || data.length === 0) return null;
  const payload = JSON.parse(data.join('\n')) as Record<string, unknown>;
  if (eventName === 'delta') {
    return { type: 'delta', delta: String(payload.delta ?? '') };
  }
  if (eventName === 'completed') {
    return {
      type: 'completed',
      content: String(payload.content ?? ''),
      threadId: String(payload.threadId ?? ''),
      ...(payload.turnId ? { turnId: String(payload.turnId) } : {}),
      ...(typeof payload.conversationRevision === 'number'
        ? { conversationRevision: payload.conversationRevision }
        : {}),
      ...(payload.replayed === true ? { replayed: true } : {}),
    };
  }
  if (eventName === 'unavailable' || eventName === 'blocked' || eventName === 'error') {
    return {
      type: eventName,
      code: String(payload.code ?? eventName),
      message: String(payload.message ?? 'Design conversation failed.'),
      retryable: Boolean(payload.retryable),
    };
  }
  return null;
}

async function readSseStream(
  stream: ReadableStream<Uint8Array>,
  onEvent: (event: DesignConversationServerEvent) => void,
) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const blocks = buffer.split(/\r?\n\r?\n/);
    buffer = blocks.pop() ?? '';
    for (const block of blocks) {
      const event = parseDesignConversationSseBlock(block);
      if (event) onEvent(event);
    }
    if (done) break;
  }
  const trailing = parseDesignConversationSseBlock(buffer);
  if (trailing) onEvent(trailing);
}
