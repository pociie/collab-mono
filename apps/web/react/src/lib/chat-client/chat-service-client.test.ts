import { beforeEach, describe, expect, it, vi } from 'vitest';

const socket = vi.hoisted(() => {
  const listeners = new Map<string, (payload?: unknown) => void>();
  return {
    connected: true,
    emit: vi.fn(),
    on: vi.fn((event: string, handler: (payload?: unknown) => void) => {
      listeners.set(event, handler);
      return socket;
    }),
    removeAllListeners: vi.fn(),
    close: vi.fn(),
    trigger(event: string, payload?: unknown) {
      listeners.get(event)?.(payload);
    },
    reset() {
      listeners.clear();
      this.connected = true;
      this.emit.mockClear();
      this.on.mockClear();
      this.removeAllListeners.mockClear();
      this.close.mockClear();
    },
  };
});

const io = vi.hoisted(() => vi.fn(() => socket));

vi.mock('socket.io-client', () => ({ io }));

import { createChatServiceClient } from './chat-service-client.js';

describe('createChatServiceClient', () => {
  beforeEach(() => {
    io.mockClear();
    socket.reset();
  });

  it('connects to /chat and sends document prompts through send_chat_prompt', () => {
    const client = createChatServiceClient('/chat');
    const eventHandler = vi.fn();
    client.onEvent(eventHandler);

    client.connect('document-editor:team-1:project-1', 'user-1');

    expect(io).toHaveBeenCalledWith('/chat', {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
    });

    socket.trigger('connect');
    expect(socket.emit).toHaveBeenCalledWith(
      'open_session',
      {
        id: 'document-editor:team-1:project-1',
        mode: 'sequential',
        participantIds: ['user-1'],
        workflowRef: 'document-editor:team-1:project-1',
      },
      expect.any(Function),
    );

    client.send({
      kind: 'send_chat_prompt',
      teamId: 'team-1',
      userId: 'user-1',
      content: '문서 초안을 작성해줘',
      history: [],
      executionShape: {
        kind: 'bounded_task',
        primaryTaskBoundaryRef: 'request:dashboard-document-draft',
        outputContractRef: 'contract:markdown-document-draft',
      },
      requestRef: { id: 'draft-1', label: '문서 초안', excerpt: '문서 초안을 작성해줘' },
      taskRef: { id: 'draft-1', label: 'Markdown 문서 초안 생성', status: 'running' },
    });

    expect(socket.emit).toHaveBeenCalledWith('send_chat_prompt', {
      teamId: 'team-1',
      userId: 'user-1',
      content: '문서 초안을 작성해줘',
      history: [],
      providerId: undefined,
      model: undefined,
      reasoningEffort: undefined,
      attachments: undefined,
      contextRefs: undefined,
      workspacePath: undefined,
      executionShape: {
        kind: 'bounded_task',
        primaryTaskBoundaryRef: 'request:dashboard-document-draft',
        outputContractRef: 'contract:markdown-document-draft',
      },
      requestRef: { id: 'draft-1', label: '문서 초안', excerpt: '문서 초안을 작성해줘' },
      taskRef: { id: 'draft-1', label: 'Markdown 문서 초안 생성', status: 'running' },
    });
  });

  it('reports an actionable proxy error and remains usable after an automatic reconnect', () => {
    const client = createChatServiceClient('/chat');
    const statusHandler = vi.fn();
    client.onStatusChange(statusHandler);
    client.connect('document-editor:team-1:project-1', 'user-1');

    socket.trigger('connect_error', new Error('websocket error'));
    expect(statusHandler).toHaveBeenLastCalledWith(
      'error',
      'Chat Gateway에 연결할 수 없습니다. 웹 프록시의 COLLAB_CHAT_HTTP_ORIGIN과 Chat Gateway 실행 상태를 확인해 주세요.',
    );

    socket.connected = false;
    socket.trigger('disconnect', 'transport close');
    expect(statusHandler).toHaveBeenLastCalledWith('closed', undefined);

    socket.connected = true;
    socket.trigger('connect');
    expect(statusHandler).toHaveBeenLastCalledWith('connected', undefined);

    client.send({ kind: 'request_run_status' });
    expect(socket.emit).toHaveBeenCalledWith('request_run_status', {});
  });

  it('accepts only model reasoning summary deltas from the /chat stream', () => {
    const client = createChatServiceClient('/chat');
    const eventHandler = vi.fn();
    client.onEvent(eventHandler);
    client.connect('mission-1', 'user-1');

    socket.trigger('chat_reasoning_delta', {
      delta: '실행 범위를 확인했습니다.',
      source: 'model',
      format: 'summary_delta',
      requestRef: { id: 'request-1' },
    });
    socket.trigger('chat_reasoning_delta', {
      delta: '정적으로 만든 진행 문구',
      source: 'runtime',
      format: 'summary_delta',
      requestRef: { id: 'request-1' },
    });

    expect(eventHandler).toHaveBeenCalledTimes(1);
    expect(eventHandler).toHaveBeenCalledWith({
      kind: 'chat_reasoning_delta',
      delta: '실행 범위를 확인했습니다.',
      source: 'model',
      format: 'summary_delta',
      requestRef: { id: 'request-1' },
    });
  });

  it('strips browser filesystem authority and keeps only bounded prompt context', () => {
    const client = createChatServiceClient('/chat');
    client.connect('mission-1', 'user-1');
    socket.trigger('connect');

    client.send({
      kind: 'send_chat_prompt',
      teamId: 'team-1',
      userId: 'user-1',
      content: '미션을 실행해줘',
      history: [],
      workspacePath: '/browser-selected/workspace',
      attachments: [
        { path: '/browser-selected/secret.txt', name: 'secret.txt' },
        { path: '/browser-selected/context.md', name: 'context.md', content: 'bounded context' },
      ],
      contextRefs: [
        { kind: 'workspace_directory', path: '/browser-selected/workspace', name: 'workspace' },
        { kind: 'mission_doc', id: 'mission-1', label: 'Mission', body: '{"schema":"v1"}' },
      ],
    });

    expect(socket.emit).toHaveBeenLastCalledWith(
      'send_chat_prompt',
      expect.objectContaining({
        attachments: undefined,
        workspacePath: undefined,
        contextRefs: [
          { kind: 'mission_doc', id: 'mission-1', label: 'Mission', body: '{"schema":"v1"}' },
          {
            kind: 'chat_message',
            id: 'attachment:1:context.md',
            label: 'context.md',
            excerpt: 'bounded context',
            content: 'bounded context',
          },
        ],
      }),
    );
  });
});
