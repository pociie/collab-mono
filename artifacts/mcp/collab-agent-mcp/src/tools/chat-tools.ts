import { io, type Socket } from 'socket.io-client';
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { RuntimeContext } from '../context/runtime-context.js';
import { summarizeError, toolError, toolResult } from './tool-result.js';

const scopeSchema = {
  userId: z.string().optional(),
  teamId: z.string().optional(),
  projectId: z.string().optional(),
};

const historyMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string(),
});

const attachmentSchema = z.object({
  path: z.string(),
  name: z.string(),
  content: z.string().optional(),
});

const contextRefSchema = z.any();

type ChatRequestRef = {
  id: string;
  label: string;
  excerpt: string;
};

type ChatEventRecord = {
  kind: string;
  payload: unknown;
};

type ChatPromptResult = {
  status: 'completed' | 'failed' | 'waiting_approval' | 'timeout';
  requestRef: ChatRequestRef;
  finalContent?: string;
  error?: string;
  approvals: unknown[];
  events: ChatEventRecord[];
};

type ChatPromptDryRunResult = {
  ok: boolean;
  mode: 'dry-run';
  route?: string;
  requestRef?: ChatRequestRef;
  requiresApproval?: boolean;
  toolPolicy?: unknown;
  contextRefCount?: number;
  attachmentCount?: number;
  expectedEvents?: string[];
  notes?: string[];
  error?: string;
};

function chatNamespaceUrl(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/$/, '');
  return trimmed.endsWith('/chat') ? trimmed : `${trimmed}/chat`;
}

function compactText(text: string, max = 72): string {
  const compact = text.replace(/\s+/g, ' ').trim();
  return compact.length > max ? `${compact.slice(0, max)}…` : compact;
}

function createRequestRef(content: string): ChatRequestRef {
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: `mcp-req-${suffix}`,
    label: 'MCP prompt',
    excerpt: compactText(content, 80),
  };
}

function eventSummary(events: readonly ChatEventRecord[]): Record<string, number> {
  return events.reduce<Record<string, number>>((acc, event) => {
    acc[event.kind] = (acc[event.kind] ?? 0) + 1;
    return acc;
  }, {});
}

function socketPayload(payload: unknown): unknown {
  if (payload === undefined) return {};
  return payload;
}

function connectChatSocket(input: {
  url: string;
  channelId: string;
  userId: string;
  timeoutMs: number;
}): Promise<Socket> {
  return new Promise((resolve, reject) => {
    const socket = io(input.url, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      timeout: Math.min(input.timeoutMs, 20_000),
    });

    const timer = setTimeout(() => {
      socket.close();
      reject(new Error(`Chat socket connection timed out after ${input.timeoutMs}ms.`));
    }, input.timeoutMs);

    socket.once('connect', () => {
      clearTimeout(timer);
      socket.emit('open_session', {
        id: input.channelId,
        mode: 'sequential',
        participantIds: [input.userId],
        workflowRef: input.channelId,
      });
      resolve(socket);
    });

    socket.once('connect_error', error => {
      clearTimeout(timer);
      socket.close();
      reject(error);
    });
  });
}

async function runChatPrompt(input: {
  ctx: RuntimeContext;
  userId: string;
  teamId: string;
  projectId: string;
  content: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  providerId?: string;
  model?: string;
  reasoningEffort?: 'low' | 'medium' | 'high';
  attachments?: unknown[];
  contextRefs?: unknown[];
  workspacePath?: string;
  channelId?: string;
  timeoutMs: number;
  stopOnApproval: boolean;
}): Promise<ChatPromptResult> {
  const requestRef = createRequestRef(input.content);
  const events: ChatEventRecord[] = [];
  const approvals: unknown[] = [];
  const url = chatNamespaceUrl(input.ctx.env.chatApi);
  const socket = await connectChatSocket({
    url,
    channelId: input.channelId || `mcp-${input.projectId}`,
    userId: input.userId,
    timeoutMs: input.timeoutMs,
  });

  return new Promise(resolve => {
    let settled = false;
    let finalContent = '';
    let errorMessage = '';

    const settle = (status: ChatPromptResult['status']) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.close();
      resolve({
        status,
        requestRef,
        finalContent: finalContent || undefined,
        error: errorMessage || undefined,
        approvals,
        events,
      });
    };

    const push = (kind: string, payload: unknown) => {
      events.push({ kind, payload: socketPayload(payload) });
    };

    const timer = setTimeout(() => {
      errorMessage = `Chat prompt timed out after ${input.timeoutMs}ms.`;
      settle('timeout');
    }, input.timeoutMs);

    socket.on('orchestrator_run_started', payload => push('orchestrator_run_started', payload));
    socket.on('orchestrator_run_updated', payload => push('orchestrator_run_updated', payload));
    socket.on('sub_agent_run_started', payload => push('sub_agent_run_started', payload));
    socket.on('sub_agent_run_updated', payload => push('sub_agent_run_updated', payload));
    socket.on('runtime_manifest_snapshot', payload => push('runtime_manifest_snapshot', payload));
    socket.on('run_trace_event', payload => push('run_trace_event', payload));
    socket.on('chat_reply_started', payload => push('chat_reply_started', payload));
    socket.on('chat_reasoning_delta', payload => push('chat_reasoning_delta', payload));
    socket.on('chat_trace_event', payload => push('chat_trace_event', payload));
    socket.on('chat_reply_delta', payload => {
      push('chat_reply_delta', payload);
      finalContent += String(payload?.delta ?? '');
    });
    socket.on('approval_requested', payload => {
      push('approval_requested', payload);
      approvals.push(payload?.approval ?? payload);
      if (input.stopOnApproval) settle('waiting_approval');
    });
    socket.on('approval_updated', payload => {
      push('approval_updated', payload);
      approvals.push(payload?.approval ?? payload);
    });
    socket.on('chat_reply', payload => {
      push('chat_reply', payload);
      finalContent = String(payload?.content ?? finalContent);
      settle('completed');
    });
    socket.on('chat_reply_error', payload => {
      push('chat_reply_error', payload);
      errorMessage = String(payload?.message ?? 'Chat prompt failed.');
      settle('failed');
    });
    socket.on('exception', payload => {
      push('exception', payload);
      errorMessage = String(payload?.message ?? 'Chat socket exception.');
      settle('failed');
    });

    socket.emit('send_chat_prompt', {
      teamId: input.teamId,
      userId: input.userId,
      content: input.content,
      history: input.history,
      providerId: input.providerId,
      model: input.model,
      reasoningEffort: input.reasoningEffort,
      attachments: input.attachments,
      contextRefs: input.contextRefs,
      workspacePath: input.workspacePath,
      requestRef,
    });
  });
}

async function runChatPromptDryRun(input: {
  ctx: RuntimeContext;
  userId: string;
  teamId: string;
  projectId: string;
  content: string;
  providerId?: string;
  model?: string;
  reasoningEffort?: 'low' | 'medium' | 'high';
  attachments?: unknown[];
  contextRefs?: unknown[];
  workspacePath?: string;
  channelId?: string;
  timeoutMs: number;
}): Promise<ChatPromptDryRunResult> {
  const requestRef = createRequestRef(input.content);
  const url = chatNamespaceUrl(input.ctx.env.chatApi);
  const socket = await connectChatSocket({
    url,
    channelId: input.channelId || `mcp-${input.projectId}`,
    userId: input.userId,
    timeoutMs: input.timeoutMs,
  });

  return new Promise(resolve => {
    let settled = false;

    const settle = (result: ChatPromptDryRunResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.close();
      resolve(result);
    };

    const timer = setTimeout(() => {
      settle({
        ok: false,
        mode: 'dry-run',
        requestRef,
        error: `Chat prompt dry-run timed out after ${input.timeoutMs}ms.`,
      });
    }, input.timeoutMs);

    socket.once('chat_prompt_dry_run', payload => {
      settle(payload as ChatPromptDryRunResult);
    });
    socket.once('exception', payload => {
      settle({
        ok: false,
        mode: 'dry-run',
        requestRef,
        error: String(payload?.message ?? 'Chat dry-run socket exception.'),
      });
    });

    socket.emit('dry_run_chat_prompt', {
      teamId: input.teamId,
      userId: input.userId,
      content: input.content,
      providerId: input.providerId,
      model: input.model,
      reasoningEffort: input.reasoningEffort,
      attachments: input.attachments,
      contextRefs: input.contextRefs,
      workspacePath: input.workspacePath,
      requestRef,
    }, (ack: unknown) => {
      if (ack && typeof ack === 'object') {
        settle(ack as ChatPromptDryRunResult);
      }
    });
  });
}

async function resolveChatApproval(input: {
  ctx: RuntimeContext;
  userId: string;
  projectId: string;
  approvalId: string;
  approved: boolean;
  channelId?: string;
  timeoutMs: number;
}) {
  const url = chatNamespaceUrl(input.ctx.env.chatApi);
  const socket = await connectChatSocket({
    url,
    channelId: input.channelId || `mcp-${input.projectId}`,
    userId: input.userId,
    timeoutMs: input.timeoutMs,
  });

  return new Promise<ChatPromptResult>(resolve => {
    const requestRef = createRequestRef(`resolve approval ${input.approvalId}`);
    const events: ChatEventRecord[] = [];
    const approvals: unknown[] = [];
    let finalContent = '';
    let errorMessage = '';
    let settled = false;

    const settle = (status: ChatPromptResult['status']) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.close();
      resolve({
        status,
        requestRef,
        finalContent: finalContent || undefined,
        error: errorMessage || undefined,
        approvals,
        events,
      });
    };

    const push = (kind: string, payload: unknown) => {
      events.push({ kind, payload: socketPayload(payload) });
    };

    const timer = setTimeout(() => {
      errorMessage = `Approval resolution timed out after ${input.timeoutMs}ms.`;
      settle('timeout');
    }, input.timeoutMs);

    socket.on('approval_updated', payload => {
      push('approval_updated', payload);
      approvals.push(payload?.approval ?? payload);
    });
    socket.on('chat_trace_event', payload => push('chat_trace_event', payload));
    socket.on('run_trace_event', payload => push('run_trace_event', payload));
    socket.on('sub_agent_run_updated', payload => push('sub_agent_run_updated', payload));
    socket.on('orchestrator_run_updated', payload => push('orchestrator_run_updated', payload));
    socket.on('chat_reply_delta', payload => {
      push('chat_reply_delta', payload);
      finalContent += String(payload?.delta ?? '');
    });
    socket.on('chat_reply', payload => {
      push('chat_reply', payload);
      finalContent = String(payload?.content ?? finalContent);
      settle('completed');
    });
    socket.on('chat_reply_error', payload => {
      push('chat_reply_error', payload);
      errorMessage = String(payload?.message ?? 'Approval resolution failed.');
      settle('failed');
    });

    socket.emit('resolve_approval', {
      approvalId: input.approvalId,
      approved: input.approved,
    });
  });
}

export function registerChatTools(server: McpServer, ctx: RuntimeContext) {
  server.registerTool(
    'chat.promptDryRun',
    {
      title: 'Dry-run Collab Workspace Chat prompt',
      description: 'Classifies a Workspace Chat prompt through the real Chat Gateway policy path without calling an AI model. Use this for fast UI, routing, context, and approval-flow development.',
      inputSchema: {
        ...scopeSchema,
        content: z.string(),
        providerId: z.string().optional().default('claude'),
        model: z.string().optional().default('claude-sonnet-4-6'),
        reasoningEffort: z.enum(['low', 'medium', 'high']).optional().default('medium'),
        attachments: z.array(attachmentSchema).optional(),
        contextRefs: z.array(contextRefSchema).optional(),
        workspacePath: z.string().optional(),
        channelId: z.string().optional(),
        timeoutMs: z.number().int().positive().max(120_000).optional().default(30_000),
      },
    },
    async input => {
      try {
        const scope = await ctx.resolveScope(input);
        const workspacePath = input.workspacePath || ctx.env.workspaceRoots[0];
        const result = await runChatPromptDryRun({
          ctx,
          userId: scope.userId,
          teamId: scope.teamId,
          projectId: scope.projectId,
          content: input.content,
          providerId: input.providerId,
          model: input.model,
          reasoningEffort: input.reasoningEffort,
          attachments: input.attachments,
          contextRefs: input.contextRefs,
          workspacePath,
          channelId: input.channelId,
          timeoutMs: input.timeoutMs,
        });

        return toolResult({
          ok: result.ok,
          summary: result.ok
            ? `Chat dry-run 완료: ${result.route ?? 'unknown'} 경로로 분류되었습니다.`
            : result.error ?? 'Chat dry-run을 완료하지 못했습니다.',
          data: result,
          nextActions: result.requiresApproval
            ? ['chat.prompt', 'chat.resolveApproval']
            : ['chat.prompt'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'chat.prompt',
    {
      title: 'Run Collab Workspace Chat prompt',
      description: 'Runs the real Collab Chat Gateway prompt path through Socket.IO and returns streamed reply, trace, and approval events. This is a thin MCP test harness over the existing chat service.',
      inputSchema: {
        ...scopeSchema,
        content: z.string(),
        history: z.array(historyMessageSchema).optional().default([]),
        providerId: z.string().optional().default('claude'),
        model: z.string().optional().default('claude-sonnet-4-6'),
        reasoningEffort: z.enum(['low', 'medium', 'high']).optional().default('medium'),
        attachments: z.array(attachmentSchema).optional(),
        contextRefs: z.array(contextRefSchema).optional(),
        workspacePath: z.string().optional(),
        channelId: z.string().optional(),
        timeoutMs: z.number().int().positive().max(900_000).optional().default(600_000),
        stopOnApproval: z.boolean().optional().default(true),
      },
    },
    async input => {
      try {
        const scope = await ctx.resolveScope(input);
        const workspacePath = input.workspacePath || ctx.env.workspaceRoots[0];
        const result = await runChatPrompt({
          ctx,
          userId: scope.userId,
          teamId: scope.teamId,
          projectId: scope.projectId,
          content: input.content,
          history: input.history ?? [],
          providerId: input.providerId,
          model: input.model,
          reasoningEffort: input.reasoningEffort,
          attachments: input.attachments,
          contextRefs: input.contextRefs,
          workspacePath,
          channelId: input.channelId,
          timeoutMs: input.timeoutMs,
          stopOnApproval: input.stopOnApproval,
        });

        return toolResult({
          ok: result.status === 'completed' || result.status === 'waiting_approval',
          summary: result.status === 'completed'
            ? 'Collab Chat prompt 실행이 완료되었습니다.'
            : result.status === 'waiting_approval'
            ? 'Collab Chat prompt가 사용자 승인 대기 상태에서 멈췄습니다.'
            : result.error ?? 'Collab Chat prompt 실행이 완료되지 않았습니다.',
          data: {
            ...result,
            eventSummary: eventSummary(result.events),
          },
          nextActions: result.status === 'waiting_approval'
            ? ['chat.resolveApproval']
            : ['workspace.getCurrentContext', 'dashboard.getOverview'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );

  server.registerTool(
    'chat.resolveApproval',
    {
      title: 'Resolve pending Collab Chat approval',
      description: 'Approves or rejects a pending Chat Gateway approval request and returns streamed continuation events. Business logic remains in the chat service.',
      inputSchema: {
        ...scopeSchema,
        approvalId: z.string(),
        approved: z.boolean(),
        channelId: z.string().optional(),
        timeoutMs: z.number().int().positive().max(900_000).optional().default(600_000),
      },
    },
    async input => {
      try {
        const scope = await ctx.resolveScope(input);
        const result = await resolveChatApproval({
          ctx,
          userId: scope.userId,
          projectId: scope.projectId,
          approvalId: input.approvalId,
          approved: input.approved,
          channelId: input.channelId,
          timeoutMs: input.timeoutMs,
        });

        return toolResult({
          ok: result.status === 'completed' || result.status === 'failed',
          summary: result.status === 'completed'
            ? '승인 요청 처리 후 Chat 실행이 완료되었습니다.'
            : result.error ?? '승인 요청 처리 결과를 확인했습니다.',
          data: {
            ...result,
            eventSummary: eventSummary(result.events),
          },
          nextActions: ['chat.prompt', 'dashboard.getOverview'],
        });
      } catch (error) {
        return toolError(summarizeError(error));
      }
    },
  );
}
