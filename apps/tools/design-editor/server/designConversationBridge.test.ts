import { EventEmitter } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server as SocketIoServer } from 'socket.io';
import { io, type Socket } from 'socket.io-client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDesignConversationBridgeMiddleware } from './designConversationBridge';
import { DesignEditorToolSessionRegistry } from './designEditorToolSessionRegistry';
import { DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION } from '@collab/app-tool-runtime';

const closeServerCallbacks: Array<() => Promise<void>> = [];

afterEach(async () => {
  await Promise.all(closeServerCallbacks.splice(0).map(close => close()));
});

describe('design conversation bridge durability boundary', () => {
  it('uses the cookie-bound session registry for begin and finalize commands', async () => {
    const now = Date.now();
    const sequence: string[] = [];
    const fakeSocket = new FakeSocket(sequence);
    const registry = new DesignEditorToolSessionRegistry('/workspace');
    const session = registry.register({
      userId: 'user-1',
      origin: 'http://127.0.0.1:5173',
      toolId: 'design-editor',
      tenant: { teamId: 'team-a', projectId: 'project-a' },
      scope: { appId: 'agent-runtime-observer', runId: 'run-a' },
      settingsRevision: 'settings-1',
      textExecution: {
        schemaVersion: DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
        expectedPolicyRevision: 'settings-1',
        connectionRef: 'connection-codex-cli',
        providerId: 'codex',
        modelId: 'gpt-account-supported',
        reasoningEffort: 'high',
        updatedAt: new Date(now).toISOString(),
      },
      expiresAt: new Date(now + 60_000).toISOString(),
      sessionExpiresAt: new Date(now + 60 * 60_000).toISOString(),
    });
    const call = vi.spyOn(registry, 'call').mockImplementation(async (_sessionId, tool) => {
      sequence.push(tool);
      return tool === 'designEditor.beginDesignConversationTurn'
        ? toolResponse({
            status: 'committed',
            revision: 1,
            turn: {
              revision: 1,
              assistantState: 'queued',
              assistantMessage: { content: '' },
            },
          })
        : toolResponse({
            status: 'committed',
            revision: 2,
            turn: {
              revision: 2,
              assistantState: 'completed',
              assistantMessage: { content: 'session answer' },
            },
          });
    });
    closeServerCallbacks.push(() => registry.dispose());
    const url = await serve(
      createDesignConversationBridgeMiddleware({
        repoRoot: '/workspace',
        sessionRegistry: registry,
        connectSocket: () => {
          queueMicrotask(() => fakeSocket.providerEvent('connect'));
          return fakeSocket as unknown as Socket;
        },
      }),
    );

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `collab_design_editor_session_${session.binding}=${session.sessionId}`,
        'x-collab-design-editor-session-binding': session.binding,
      },
      body: JSON.stringify({ content: 'session request' }),
    });
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('event: completed');
    expect(call).toHaveBeenCalledTimes(2);
    expect(call.mock.calls.every(args => args[0] === session.sessionId)).toBe(true);
    expect(fakeSocket.sentPrompts).toEqual([
      expect.objectContaining({
        userId: 'user-1',
        providerId: 'codex',
        model: 'gpt-account-supported',
        reasoningEffort: 'high',
        workspacePath: '/workspace',
      }),
    ]);
  });

  it('reserves before provider dispatch and finalizes before returning completion', async () => {
    const sequence: string[] = [];
    const fakeSocket = new FakeSocket(sequence);
    const callTool = vi.fn(async (_root: string, tool: string, args: Record<string, unknown>) => {
      sequence.push(tool);
      if (tool === 'designEditor.beginDesignConversationTurn') {
        return toolResponse({
          status: 'committed',
          revision: 1,
          turn: {
            revision: 1,
            assistantState: 'queued',
            assistantMessage: { content: '' },
          },
        });
      }
      expect(tool).toBe('designEditor.finalizeDesignConversationTurn');
      expect(args).toMatchObject({
        expectedTurnRevision: 1,
        assistantState: 'completed',
      });
      return toolResponse({
        status: 'committed',
        revision: 2,
        turn: {
          revision: 2,
          assistantState: 'completed',
          assistantMessage: { content: 'durable answer' },
        },
      });
    });
    const url = await serve(
      createDesignConversationBridgeMiddleware({
        repoRoot: '/workspace',
        callTool: callTool as never,
        connectSocket: () => {
          queueMicrotask(() => fakeSocket.providerEvent('connect'));
          return fakeSocket as unknown as Socket;
        },
      }),
    );

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        appId: 'agent-runtime-observer',
        runId: 'run-a',
        workspaceRoot: '/workspace',
        expectedRevision: 0,
        threadId: 'thread-a',
        turnId: 'turn-a',
        userMessageId: 'user-a',
        assistantMessageId: 'assistant-a',
        content: 'graph request',
        history: [],
      }),
    });
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(body).toContain('event: completed');
    expect(body).toContain('"conversationRevision":2');
    expect(sequence).toEqual([
      'designEditor.beginDesignConversationTurn',
      'provider:send_chat_prompt',
      'designEditor.finalizeDesignConversationTurn',
    ]);
  });

  it('terminalizes a queued turn as cancelled when its tool session is revoked', async () => {
    const now = Date.now();
    const sequence: string[] = [];
    const fakeSocket = new FakeSocket(sequence, false);
    const registry = new DesignEditorToolSessionRegistry('/workspace');
    const session = registry.register({
      userId: 'user-1',
      origin: 'http://127.0.0.1:5173',
      toolId: 'design-editor',
      tenant: { teamId: 'team-a', projectId: 'project-a' },
      scope: { appId: 'agent-runtime-observer', runId: 'run-a' },
      settingsRevision: 'settings-1',
      textExecution: {
        schemaVersion: DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
        expectedPolicyRevision: 'settings-1',
        connectionRef: 'connection-codex-cli',
        providerId: 'codex',
        modelId: 'gpt-account-supported',
        reasoningEffort: 'high',
        updatedAt: new Date(now).toISOString(),
      },
      expiresAt: new Date(now + 60_000).toISOString(),
      sessionExpiresAt: new Date(now + 60 * 60_000).toISOString(),
    });
    const terminalStates: string[] = [];
    vi.spyOn(registry, 'call').mockImplementation(async (_sessionId, tool, args) => {
      sequence.push(tool);
      if (tool === 'designEditor.finalizeDesignConversationTurn') {
        terminalStates.push(String(args.assistantState));
        return toolResponse({
          status: 'committed',
          revision: 2,
          turn: {
            revision: 2,
            assistantState: args.assistantState,
            assistantMessage: { content: 'session revoked' },
          },
        });
      }
      return toolResponse({
        status: 'committed',
        revision: 1,
        turn: {
          revision: 1,
          assistantState: 'queued',
          assistantMessage: { content: '' },
        },
      });
    });
    closeServerCallbacks.push(() => registry.dispose());
    const url = await serve(
      createDesignConversationBridgeMiddleware({
        repoRoot: '/workspace',
        sessionRegistry: registry,
        connectSocket: () => {
          queueMicrotask(() => fakeSocket.providerEvent('connect'));
          return fakeSocket as unknown as Socket;
        },
      }),
    );

    const responsePromise = fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `collab_design_editor_session_${session.binding}=${session.sessionId}`,
        'x-collab-design-editor-session-binding': session.binding,
      },
      body: JSON.stringify({ content: 'pending request' }),
    });
    await vi.waitFor(() => expect(fakeSocket.sentPrompts).toHaveLength(1));
    await registry.revoke(session.sessionId);
    const response = await responsePromise;
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(body).toContain('event: error');
    expect(body).toContain('tool-session-revoked');
    expect(terminalStates).toEqual(['cancelled']);
    expect(sequence).toEqual([
      'designEditor.beginDesignConversationTurn',
      'provider:send_chat_prompt',
      'designEditor.finalizeDesignConversationTurn',
    ]);
  });

  it('does not redispatch a replayed queued turn', async () => {
    const connectSocket = vi.fn();
    const callTool = vi.fn(async () =>
      toolResponse({
        status: 'replayed',
        revision: 1,
        turn: {
          revision: 1,
          assistantState: 'queued',
          assistantMessage: { content: '' },
        },
      }),
    );
    const url = await serve(
      createDesignConversationBridgeMiddleware({
        repoRoot: '/workspace',
        callTool: callTool as never,
        connectSocket,
      }),
    );

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        threadId: 'thread-a',
        turnId: 'turn-a',
        userMessageId: 'user-a',
        assistantMessageId: 'assistant-a',
        content: 'same request',
      }),
    });

    expect(response.status).toBe(409);
    expect(await response.text()).toContain('not dispatched again');
    expect(connectSocket).not.toHaveBeenCalled();
  });

  it('streams an unselected-target error and succeeds on a new-turn retry over the Chat Gateway Socket.IO contract', async () => {
    const gateway = await serveChatGatewayProtocol();
    const beginInputs: Array<Record<string, unknown>> = [];
    const finalizeInputs: Array<Record<string, unknown>> = [];
    let conversationRevision = 0;
    const callTool = vi.fn(async (_root: string, tool: string, args: Record<string, unknown>) => {
      if (tool === 'designEditor.beginDesignConversationTurn') {
        beginInputs.push(args);
        conversationRevision += 1;
        return toolResponse({
          status: 'committed',
          revision: conversationRevision,
          turn: {
            revision: 1,
            assistantState: 'queued',
            assistantMessage: { content: '' },
          },
        });
      }
      expect(tool).toBe('designEditor.finalizeDesignConversationTurn');
      finalizeInputs.push(args);
      conversationRevision += 1;
      return toolResponse({
        status: 'committed',
        revision: conversationRevision,
        turn: {
          revision: 2,
          assistantState: args.assistantState,
          assistantMessage: {
            content: (args.assistantMessage as { content: string }).content,
          },
        },
      });
    });
    const bridgeUrl = await serve(
      createDesignConversationBridgeMiddleware({
        repoRoot: '/workspace',
        callTool: callTool as never,
        connectSocket: () =>
          io(gateway.namespaceUrl, {
            path: '/socket.io',
            transports: ['websocket'],
            forceNew: true,
          }),
      }),
    );
    const request = (turnId: string, expectedRevision: number) =>
      fetch(bridgeUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appId: 'agent-runtime-observer',
          workspaceRoot: '/workspace',
          expectedRevision,
          threadId: 'thread-no-selection',
          turnId,
          userMessageId: `user-${turnId}`,
          assistantMessageId: `assistant-${turnId}`,
          content: '현재 표시되는 그래프 모양을 변경해줘.',
          history: [],
          targetSnapshot: null,
        }),
      });

    const firstResponse = await request('turn-failed', 0);
    const firstBody = await firstResponse.text();
    const secondResponse = await request('turn-retry', 2);
    const secondBody = await secondResponse.text();

    expect(firstResponse.status).toBe(200);
    expect(firstBody).toContain('event: delta');
    expect(firstBody).toContain('요청을 분석');
    expect(firstBody).toContain('event: error');
    expect(firstBody).toContain('"code":"chat-reply-error"');
    expect(firstBody).toContain('"retryable":true');
    expect(secondResponse.status).toBe(200);
    expect(secondBody).toContain('event: delta');
    expect(secondBody).toContain('산점도·버블·히트맵');
    expect(secondBody).toContain('event: completed');
    expect(secondBody).toContain('"content":"산점도·버블·히트맵 방향을 비교해볼게요."');
    expect(beginInputs).toHaveLength(2);
    expect(beginInputs.every(input => input.targetSnapshot === null)).toBe(true);
    expect(beginInputs.map(input => input.turnId)).toEqual(['turn-failed', 'turn-retry']);
    expect(finalizeInputs.map(input => input.assistantState)).toEqual(['failed', 'completed']);
    expect(gateway.openedSessions).toEqual(['thread-no-selection', 'thread-no-selection']);
    expect(gateway.promptTurnIds).toEqual([
      'thread-no-selection:turn-failed',
      'thread-no-selection:turn-retry',
    ]);
  });
});

class FakeSocket extends EventEmitter {
  readonly sentPrompts: unknown[] = [];

  constructor(
    private readonly sequence: string[],
    private readonly autoReply = true,
  ) {
    super();
  }

  close() {
    return this;
  }

  override emit(event: string | symbol, ...args: unknown[]) {
    if (event === 'send_chat_prompt') {
      this.sequence.push('provider:send_chat_prompt');
      this.sentPrompts.push(args[0]);
      if (this.autoReply) {
        queueMicrotask(() => this.providerEvent('chat_reply', { content: 'durable answer' }));
      }
      return true;
    }
    return super.emit(event, ...args);
  }

  providerEvent(event: string, payload?: unknown) {
    return super.emit(event, payload);
  }
}

function toolResponse(commandResult: unknown) {
  return {
    ok: true,
    tool: 'designEditor.conversation',
    payload: {
      ok: true,
      summary: 'ok',
      data: { commandResult },
    },
    rawResult: {},
  };
}

async function serve(middleware: ReturnType<typeof createDesignConversationBridgeMiddleware>) {
  const server = createServer((request, response) => {
    void (middleware as unknown as Function)(request, response, () => undefined);
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address() as AddressInfo;
  closeServerCallbacks.push(
    () =>
      new Promise<void>((resolve, reject) => {
        server.close(error => (error ? reject(error) : resolve()));
      }),
  );
  return `http://127.0.0.1:${address.port}/`;
}

async function serveChatGatewayProtocol() {
  const server = createServer();
  const socketServer = new SocketIoServer(server, {
    path: '/socket.io',
    transports: ['websocket'],
  });
  const openedSessions: string[] = [];
  const promptTurnIds: string[] = [];
  const chat = socketServer.of('/chat');
  chat.on('connection', socket => {
    socket.on('open_session', payload => {
      openedSessions.push(String((payload as { id?: unknown }).id ?? ''));
    });
    socket.on('send_chat_prompt', payload => {
      const requestRef = (payload as { requestRef?: { id?: unknown } }).requestRef;
      const turnId = String(requestRef?.id ?? '');
      promptTurnIds.push(turnId);
      if (turnId.endsWith(':turn-failed')) {
        socket.emit('chat_reply_delta', {
          delta: '요청을 분석',
          requestRef,
        });
        socket.emit('chat_reply_error', {
          message: 'temporary provider failure',
          requestRef,
        });
        return;
      }
      socket.emit('chat_reply_delta', {
        delta: '산점도·버블·히트맵',
        requestRef,
      });
      socket.emit('chat_reply', {
        content: '산점도·버블·히트맵 방향을 비교해볼게요.',
        requestRef,
        completedAt: Date.now(),
      });
    });
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address() as AddressInfo;
  closeServerCallbacks.push(
    () =>
      new Promise<void>((resolve, reject) => {
        socketServer.close(() => {
          server.close(error => {
            if (error && (error as NodeJS.ErrnoException).code !== 'ERR_SERVER_NOT_RUNNING') {
              reject(error);
              return;
            }
            resolve();
          });
        });
      }),
  );
  return {
    namespaceUrl: `http://127.0.0.1:${address.port}/chat`,
    openedSessions,
    promptTurnIds,
  };
}
