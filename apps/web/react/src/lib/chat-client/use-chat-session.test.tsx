// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const runtime = vi.hoisted(() => {
  let statusHandler: ((status: string, error?: string) => void) | undefined;
  let eventHandler: ((event: unknown) => void) | undefined;
  return {
    client: {
      connect: vi.fn(),
      send: vi.fn(),
      disconnect: vi.fn(),
      onEvent: vi.fn((handler: (event: unknown) => void) => {
        eventHandler = handler;
        return vi.fn();
      }),
      onStatusChange: vi.fn((handler: (status: string, error?: string) => void) => {
        statusHandler = handler;
        return vi.fn();
      }),
    },
    emitStatus(status: string) {
      statusHandler?.(status);
    },
    emitEvent(event: unknown) {
      eventHandler?.(event);
    },
    reset() {
      statusHandler = undefined;
      eventHandler = undefined;
      this.client.connect.mockReset();
      this.client.send.mockReset();
      this.client.disconnect.mockReset();
      this.client.onEvent.mockClear();
      this.client.onStatusChange.mockClear();
    },
  };
});

vi.mock('./chat-service-client.js', () => ({
  createChatServiceClient: () => runtime.client,
}));

vi.mock('@/application/authorization/use-session-authority.js', () => ({
  useTeamSessionAuthority: () => ({ canWrite: true }),
}));

vi.mock('@/stores/useProjectWorkspaceStore', () => {
  const state = {
    currentUserId: 'user-1',
    activeTeamId: 'team-1',
    activeProjectId: 'project-1',
  };
  return {
    useProjectWorkspaceStore: (selector: (value: typeof state) => unknown) => selector(state),
  };
});

vi.mock('@/stores/workspace-mission-ui-store', () => ({
  useWorkspaceMissionUiStore: () => undefined,
}));

import { useChatSession } from './use-chat-session.js';

let latestSession: ReturnType<typeof useChatSession> | undefined;

function Harness({ requestRunStatusOnConnect }: { requestRunStatusOnConnect?: boolean }) {
  latestSession = useChatSession('document-editor:team-1:project-1', '/chat', {
    requestRunStatusOnConnect,
  });
  return null;
}

describe('useChatSession connection options', () => {
  let container: HTMLDivElement;
  let root: Root;
  let queryClient: QueryClient;

  beforeEach(() => {
    runtime.reset();
    latestSession = undefined;
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    queryClient.clear();
    container.remove();
  });

  it('does not request the protected run registry for a document-only chat session', async () => {
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <Harness requestRunStatusOnConnect={false} />
        </QueryClientProvider>,
      );
    });

    expect(runtime.client.connect).toHaveBeenCalledWith(
      'document-editor:team-1:project-1',
      'user-1',
    );

    await act(async () => runtime.emitStatus('connected'));

    expect(runtime.client.send).not.toHaveBeenCalledWith({ kind: 'request_run_status' });
  });

  it('does not request the protected run registry unless a caller explicitly opts in', async () => {
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <Harness />
        </QueryClientProvider>,
      );
    });

    await act(async () => runtime.emitStatus('connected'));

    expect(runtime.client.send).not.toHaveBeenCalledWith({ kind: 'request_run_status' });
  });

  it('turns a protected-resource socket rejection into an actionable message', async () => {
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <Harness />
        </QueryClientProvider>,
      );
    });

    await act(async () =>
      runtime.emitEvent({
        kind: 'error',
        code: 'CHAT_SOCKET_ERROR',
        message: 'resource.not-found',
      }),
    );

    expect(latestSession?.messages[latestSession.messages.length - 1]?.content).toContain(
      '요청한 팀·미션 실행 리소스를 찾을 수 없거나',
    );
  });

  it('projects the first registered orchestrator request into the visible chat', async () => {
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <Harness />
        </QueryClientProvider>,
      );
    });

    await act(async () =>
      runtime.emitEvent({
        kind: 'orchestrator_run_started',
        run: {
          id: 'orchestrator-1',
          requestRefId: 'request-1',
          taskRef: { id: 'mission-1', label: 'Mission', status: 'running' },
          userInstruction: '첫 미션 요청을 실행해줘',
          status: 'running',
          contextRefs: [{ kind: 'mission_doc', id: 'mission-1', label: 'Mission' }],
          subAgentRunIds: [],
          createdAt: 100,
        },
      }),
    );

    expect(latestSession?.messages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          role: 'user',
          content: '첫 미션 요청을 실행해줘',
          requestRef: expect.objectContaining({ id: 'request-1' }),
          taskRef: expect.objectContaining({ id: 'mission-1' }),
        }),
      ]),
    );
  });

  it('keeps concurrent reply and reasoning streams isolated by request reference', async () => {
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <Harness />
        </QueryClientProvider>,
      );
    });

    const firstRequest = { id: 'request-1', label: '첫 요청', excerpt: '안녕' };
    const secondRequest = {
      id: 'request-2',
      label: '둘째 요청',
      excerpt: '현재 컨텍스트 설명',
    };
    await act(async () => {
      latestSession?.sendChatPrompt('안녕', [], { requestRef: firstRequest });
      latestSession?.sendChatPrompt('현재 컨텍스트를 설명해줘.', [], {
        requestRef: secondRequest,
      });
    });

    expect(Object.keys(latestSession?.pendingRequests ?? {}).sort()).toEqual([
      'request-1',
      'request-2',
    ]);

    await act(async () => {
      runtime.emitEvent({ kind: 'chat_reply_started', requestRef: firstRequest, startedAt: 100 });
      runtime.emitEvent({ kind: 'chat_reply_started', requestRef: secondRequest, startedAt: 101 });
    });
    await act(async () => {
      runtime.emitEvent({
        kind: 'chat_reasoning_delta',
        requestRef: firstRequest,
        delta: '**첫 요청 확인 중**',
        source: 'model',
        format: 'summary_delta',
      });
      runtime.emitEvent({
        kind: 'chat_reasoning_delta',
        requestRef: secondRequest,
        delta: '**컨텍스트 확인 중**',
        source: 'model',
        format: 'summary_delta',
      });
      runtime.emitEvent({
        kind: 'chat_reply_delta',
        requestRef: secondRequest,
        delta: '컨텍스트 답변',
      });
    });
    await act(async () => {
      runtime.emitEvent({
        kind: 'chat_reply',
        requestRef: secondRequest,
        content: '컨텍스트 답변 완료',
        completedAt: 200,
      });
    });

    expect(latestSession?.pendingRequests).toHaveProperty('request-1');
    expect(latestSession?.pendingRequests).not.toHaveProperty('request-2');
    expect(
      latestSession?.messages.find(message => message.id === 'stream-request-1'),
    ).toMatchObject({
      content: '',
      reasoningSummary: '**첫 요청 확인 중**',
      streamState: 'running',
    });
    expect(
      latestSession?.messages.find(message => message.id === 'stream-request-2'),
    ).toMatchObject({
      content: '컨텍스트 답변 완료',
      reasoningSummary: '**컨텍스트 확인 중**',
      streamState: 'completed',
    });

    await act(async () => {
      runtime.emitEvent({
        kind: 'chat_reply',
        requestRef: firstRequest,
        content: '안녕하세요!',
        completedAt: 201,
      });
    });

    expect(latestSession?.pendingRequests).toEqual({});
    expect(
      latestSession?.messages.find(message => message.id === 'stream-request-1'),
    ).toMatchObject({
      content: '안녕하세요!',
      reasoningSummary: '**첫 요청 확인 중**',
      streamState: 'completed',
    });
  });

  it('keeps the mission context snapshot on the sent user message', async () => {
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}>
          <Harness />
        </QueryClientProvider>,
      );
    });

    const requestRef = { id: 'request-mission-1', label: '미션 요청', excerpt: '진행해줘' };
    const missionContext = {
      kind: 'mission_doc' as const,
      id: 'mission-reference:mission-1',
      label: '관측자료 분석 · context',
      excerpt: '2 goals · reference only',
      body: JSON.stringify({
        schema: 'collab.mission-context.v1',
        mission: { id: 'mission-1', title: '관측자료 분석', status: 'active', detail: {} },
        goals: [
          { id: 'goal-1', title: '관측자료 수집', status: 'pending' },
          { id: 'goal-2', title: '통계 산출', status: 'pending' },
        ],
      }),
    };

    await act(async () => {
      latestSession?.sendChatPrompt('미션 작업을 진행해줘.', [], {
        requestRef,
        contextRefs: [missionContext],
      });
    });

    expect(
      latestSession?.messages.find(message => message.requestRef?.id === requestRef.id),
    ).toMatchObject({
      role: 'user',
      contextRefs: [missionContext],
    });
  });
});
