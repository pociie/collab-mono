import { io, type Socket } from 'socket.io-client';
import type {
  ChatInboundCommand,
  ChatOutboundEvent,
  ChatConnectionStatus,
  ChatContextRefDto,
} from './chat-session-contract';

export type ChatEventHandler = (event: ChatOutboundEvent) => void;
export type ChatStatusHandler = (status: ChatConnectionStatus, error?: string) => void;

export interface ChatServiceClient {
  connect(channelId: string, userId: string): void;
  send(command: ChatInboundCommand): void;
  disconnect(): void;
  onEvent(handler: ChatEventHandler): () => void;
  onStatusChange(handler: ChatStatusHandler): () => void;
}

type SocketAck = Record<string, unknown> | undefined;

function errorEvent(message: string, code = 'CHAT_SOCKET_ERROR'): ChatOutboundEvent {
  return { kind: 'error', code, message };
}

function connectionErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (/websocket error|xhr poll error|transport error|econnrefused|fetch failed/i.test(message)) {
    return 'Chat Gateway에 연결할 수 없습니다. 웹 프록시의 COLLAB_CHAT_HTTP_ORIGIN과 Chat Gateway 실행 상태를 확인해 주세요.';
  }
  return message || 'Socket.IO 연결을 시작할 수 없습니다';
}

function instructionOutcomeEvent(ack: SocketAck): ChatOutboundEvent | undefined {
  if (!ack) return undefined;
  if (ack['outcome'] === 'accepted') {
    return {
      kind: 'instruction_accepted',
      channelId: String(ack['channelId'] ?? ''),
      executionId: String(ack['executionId'] ?? ''),
    };
  }
  if (ack['outcome'] === 'forked') {
    return {
      kind: 'instruction_accepted',
      channelId: String(ack['childChannelId'] ?? ack['parentChannelId'] ?? ''),
      executionId: String(ack['executionId'] ?? ''),
    };
  }
  return undefined;
}

function emitSocketCommand(
  socket: Socket,
  command: ChatInboundCommand,
  emitEvent: (event: ChatOutboundEvent) => void,
) {
  switch (command.kind) {
    case 'open_session':
      socket.emit(
        'open_session',
        {
          id: command.channelId,
          mode: 'sequential',
          participantIds: [command.userId],
          workflowRef: command.channelId,
        },
        (ack: SocketAck) => {
          if (ack?.['id']) {
            emitEvent({ kind: 'session_opened', channelId: String(ack['id']) });
          }
        },
      );
      return;

    case 'send_instruction':
      socket.emit(
        'receive_instruction',
        {
          channelId: command.channelId,
          content: command.content,
          authorId: command.authorId,
          ids: {
            exchangeId: command.exchangeId,
            executionId: command.executionId,
          },
        },
        (ack: SocketAck) => {
          const event = instructionOutcomeEvent(ack);
          if (event) emitEvent(event);
        },
      );
      return;

    case 'halt_execution':
      socket.emit('halt_execution', {
        channelId: command.channelId,
        executionId: command.executionId,
      });
      return;

    case 'submit_adjustment':
      socket.emit('submit_adjustment', {
        adjustmentId: command.adjustmentId,
        executionId: command.executionId,
        responderId: command.responderId,
        response: command.response,
      });
      return;

    case 'submit_coordination_response':
      socket.emit('submit_coordination_response', {
        sessionId: command.sessionId,
        responderId: command.responderId,
        response: command.response,
      });
      return;

    case 'resolve_coordination':
      socket.emit('resolve_coordination', {
        coordinationId: command.coordinationId,
        approved: command.approved,
        resolution: command.action ? { action: command.action } : undefined,
      });
      return;

    case 'parse_workflow_modification':
      socket.emit('parse_workflow_modification', {
        teamId: command.teamId,
        userId: command.userId,
        text: command.text,
        stepContext: command.stepContext,
      });
      return;

    case 'resolve_approval':
      socket.emit('resolve_approval', {
        approvalId: command.approvalId,
        approved: command.approved,
      });
      return;

    case 'resolve_negotiation':
      socket.emit('resolve_negotiation', {
        sessionId: command.sessionId,
        approved: command.approved,
      });
      return;

    case 'submit_context_response':
      socket.emit('submit_context_response', {
        contextRequestId: command.contextRequestId,
        requestRefId: command.requestRefId,
        disposition: command.disposition,
        content: command.content,
      });
      return;

    case 'cancel_run':
      socket.emit('cancel_run', {
        runId: command.runId,
      });
      return;

    case 'request_run_status':
      socket.emit('request_run_status', {});
      return;

    case 'settle_routing_recommendation':
      socket.emit('settle_routing_recommendation', {
        id: command.id,
        status: command.status,
      });
      return;

    case 'search_session':
      socket.emit('search_session', {
        queryId: command.queryId,
        query: command.query,
        workspacePath: command.workspacePath,
      });
      return;

    case 'send_chat_prompt': {
      const contextRefs = browserSafePromptContextRefs(command);
      socket.emit('send_chat_prompt', {
        teamId: command.teamId,
        userId: command.userId,
        content: command.content,
        history: command.history,
        providerId: command.providerId,
        model: command.model,
        reasoningEffort: command.reasoningEffort,
        // Browser-selected filesystem paths are not authority-bearing inputs.
        // Content-bearing attachments are projected into bounded chat context below.
        attachments: undefined,
        contextRefs,
        workspacePath: undefined,
        executionShape: command.executionShape,
        requestRef: command.requestRef,
        taskRef: command.taskRef,
      });
      return;
    }
  }
}

function browserSafePromptContextRefs(
  command: Extract<ChatInboundCommand, { kind: 'send_chat_prompt' }>,
) {
  const maxContextBytes = 256 * 1024;
  const safeRefs: ChatContextRefDto[] = [];
  for (const ref of command.contextRefs ?? []) {
    if (ref.kind === 'chat_message') {
      if (ref.content.length <= maxContextBytes) safeRefs.push(ref);
      continue;
    }
    if (ref.kind === 'mission_doc') {
      if (ref.body === undefined || ref.body.length <= maxContextBytes) safeRefs.push(ref);
      continue;
    }
    if (
      ref.kind === 'workspace_file' &&
      typeof ref.content === 'string' &&
      ref.content.length <= maxContextBytes
    ) {
      safeRefs.push({
        kind: 'chat_message',
        id: `workspace-file:${ref.path}`,
        label: ref.name,
        excerpt: ref.content.replace(/\s+/g, ' ').trim().slice(0, 160),
        content: ref.content,
      });
    }
  }
  for (const [index, attachment] of (command.attachments ?? []).entries()) {
    if (typeof attachment.content !== 'string' || attachment.content.length > maxContextBytes)
      continue;
    safeRefs.push({
      kind: 'chat_message',
      id: `attachment:${index}:${attachment.name}`,
      label: attachment.name,
      excerpt: attachment.content.replace(/\s+/g, ' ').trim().slice(0, 160),
      content: attachment.content,
    });
  }
  return safeRefs.length > 0 ? safeRefs.slice(0, 500) : undefined;
}

export function createChatServiceClient(namespace = '/chat'): ChatServiceClient {
  let socket: Socket | null = null;
  const eventHandlers = new Set<ChatEventHandler>();
  const statusHandlers = new Set<ChatStatusHandler>();

  function emitStatus(status: ChatConnectionStatus, error?: string) {
    for (const handler of statusHandlers) handler(status, error);
  }

  function emitEvent(event: ChatOutboundEvent) {
    if (event.kind === 'error' && event.code === 'PROCESSOR_UNCONFIGURED') {
      emitStatus('processor_unconfigured');
    }
    for (const handler of eventHandlers) handler(event);
  }

  function attachServerEvents(nextSocket: Socket) {
    nextSocket.on('orchestrator_run_started', payload => {
      if (payload?.run) emitEvent({ kind: 'orchestrator_run_started', run: payload.run });
    });
    nextSocket.on('orchestrator_run_updated', payload => {
      if (payload?.run) emitEvent({ kind: 'orchestrator_run_updated', run: payload.run });
    });
    nextSocket.on('sub_agent_run_started', payload => {
      if (payload?.run) emitEvent({ kind: 'sub_agent_run_started', run: payload.run });
    });
    nextSocket.on('sub_agent_run_updated', payload => {
      if (payload?.run) emitEvent({ kind: 'sub_agent_run_updated', run: payload.run });
    });
    nextSocket.on('run_trace_event', payload => {
      if (payload?.event) emitEvent({ kind: 'run_trace_event', event: payload.event });
    });
    nextSocket.on('run_status_snapshot', payload => {
      if (payload?.snapshot) emitEvent({ kind: 'run_status_snapshot', snapshot: payload.snapshot });
    });
    nextSocket.on('chat_component_ready', payload => {
      if (payload?.component)
        emitEvent({ kind: 'chat_component_ready', component: payload.component });
    });
    nextSocket.on('chat_component_updated', payload => {
      if (payload?.component)
        emitEvent({ kind: 'chat_component_updated', component: payload.component });
    });
    nextSocket.on('chat_component_removed', payload => {
      if (payload?.component)
        emitEvent({ kind: 'chat_component_removed', component: payload.component });
    });
    nextSocket.on('runtime_manifest_snapshot', payload => {
      if (payload?.manifest)
        emitEvent({ kind: 'runtime_manifest_snapshot', manifest: payload.manifest });
    });
    nextSocket.on('session_search_results', payload => {
      emitEvent({
        kind: 'session_search_results',
        queryId: String(payload?.queryId ?? ''),
        hits: Array.isArray(payload?.hits) ? payload.hits : [],
      });
    });
    nextSocket.on('approval_requested', payload => {
      if (payload?.approval) emitEvent({ kind: 'approval_requested', approval: payload.approval });
    });
    nextSocket.on('approval_updated', payload => {
      if (payload?.approval) emitEvent({ kind: 'approval_updated', approval: payload.approval });
    });
    nextSocket.on('coordination_requested', payload => {
      if (payload?.coordination)
        emitEvent({ kind: 'coordination_requested', coordination: payload.coordination });
    });
    nextSocket.on('coordination_updated', payload => {
      if (payload?.coordination)
        emitEvent({ kind: 'coordination_updated', coordination: payload.coordination });
    });
    nextSocket.on('coordination_resolved', payload => {
      if (payload?.coordination)
        emitEvent({ kind: 'coordination_resolved', coordination: payload.coordination });
    });
    nextSocket.on('negotiation_session_started', payload => {
      if (payload?.session)
        emitEvent({ kind: 'negotiation_session_started', session: payload.session });
    });
    nextSocket.on('negotiation_session_updated', payload => {
      if (payload?.session)
        emitEvent({ kind: 'negotiation_session_updated', session: payload.session });
    });
    nextSocket.on('context_required', payload => {
      if (payload?.request) emitEvent({ kind: 'context_required', request: payload.request });
    });
    nextSocket.on('workflow_modification_proposed', payload => {
      emitEvent({
        kind: 'workflow_modification_proposed',
        modification: payload?.modification ?? null,
      });
    });
    nextSocket.on('chat_reply_started', payload => {
      emitEvent({
        kind: 'chat_reply_started',
        requestRef: payload?.requestRef,
        taskRef: payload?.taskRef,
        startedAt: Number(payload?.startedAt ?? Date.now()),
      });
    });
    nextSocket.on('chat_reply_delta', payload => {
      emitEvent({
        kind: 'chat_reply_delta',
        delta: String(payload?.delta ?? ''),
        requestRef: payload?.requestRef,
        taskRef: payload?.taskRef,
      });
    });
    nextSocket.on('chat_reasoning_delta', payload => {
      if (payload?.source !== 'model' || payload?.format !== 'summary_delta') return;
      emitEvent({
        kind: 'chat_reasoning_delta',
        delta: String(payload?.delta ?? ''),
        source: payload.source,
        format: payload.format,
        requestRef: payload?.requestRef,
        taskRef: payload?.taskRef,
      });
    });
    nextSocket.on('chat_trace_event', payload => {
      if (!payload?.event) return;
      emitEvent({
        kind: 'chat_trace_event',
        event: payload.event,
        requestRef: payload?.requestRef,
        taskRef: payload?.taskRef,
      });
    });
    nextSocket.on('chat_reply', payload => {
      emitEvent({
        kind: 'chat_reply',
        content: String(payload?.content ?? ''),
        requestRef: payload?.requestRef,
        taskRef: payload?.taskRef,
        completedAt: Number(payload?.completedAt ?? Date.now()),
      });
    });
    nextSocket.on('chat_reply_error', payload => {
      emitEvent({
        kind: 'chat_reply_error',
        message: String(payload?.message ?? '응답 생성 실패'),
        requestRef: payload?.requestRef,
        taskRef: payload?.taskRef,
      });
    });
    nextSocket.on('execution_event', payload => {
      if (payload?.kind) emitEvent(payload as ChatOutboundEvent);
    });
    nextSocket.on('exception', payload => {
      emitEvent(errorEvent(String(payload?.message ?? 'Socket.IO 예외가 발생했습니다.')));
    });
  }

  return {
    connect(channelId, userId) {
      if (socket) {
        socket.removeAllListeners();
        socket.close();
        socket = null;
      }

      emitStatus('connecting');

      const nextSocket = io(namespace, {
        path: '/socket.io',
        transports: ['websocket', 'polling'],
      });
      socket = nextSocket;

      attachServerEvents(nextSocket);

      nextSocket.on('connect', () => {
        emitStatus('connected');
        emitSocketCommand(
          nextSocket,
          {
            kind: 'open_session',
            channelId,
            userId,
          },
          emitEvent,
        );
      });

      nextSocket.on('connect_error', err => {
        emitStatus('error', connectionErrorMessage(err));
      });

      nextSocket.on('disconnect', () => {
        if (socket === nextSocket) emitStatus('closed');
      });
    },

    send(command) {
      if (!socket || !socket.connected) {
        emitEvent(
          errorEvent('채팅 서버에 연결되어 있지 않습니다. chat service 실행 상태를 확인해 주세요.'),
        );
        return;
      }
      emitSocketCommand(socket, command, emitEvent);
    },

    disconnect() {
      socket?.removeAllListeners();
      socket?.close();
      socket = null;
    },

    onEvent(handler) {
      eventHandlers.add(handler);
      return () => eventHandlers.delete(handler);
    },

    onStatusChange(handler) {
      statusHandlers.add(handler);
      return () => statusHandlers.delete(handler);
    },
  };
}
