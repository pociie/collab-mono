import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { io, type Socket } from 'socket.io-client';
import type { Connect } from 'vite';
import { resolveDesignEditorChatNamespace } from './chatApiConfig';
import { callSafeDesignEditorTool } from './mcpBridgeServer';
import {
  InvalidDesignEditorToolScopeError,
  InvalidDesignEditorToolSessionError,
  type DesignEditorToolSessionRegistry,
} from './designEditorToolSessionRegistry';
import { requireAuthenticatedToolSession } from './authenticatedToolSession';

interface ConversationRequest {
  appId?: string;
  runId?: string;
  workspaceRoot?: string;
  expectedRevision?: number;
  threadId?: string;
  turnId?: string;
  userMessageId?: string;
  assistantMessageId?: string;
  content?: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  targetSnapshot?: {
    nodeId: string;
    selector: string;
    targetId?: string;
    targetKind?: string;
    label?: string;
    propertyIds: string[];
  } | null;
}

const CONVERSATION_TIMEOUT_MS = 120_000;

export function createDesignConversationBridgeMiddleware(input: {
  repoRoot: string;
  callTool?: typeof callSafeDesignEditorTool;
  connectSocket?: () => Socket;
  sessionRegistry?: DesignEditorToolSessionRegistry;
}): Connect.HandleFunction {
  return async (req: IncomingMessage, res: ServerResponse) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, {
        ok: false,
        summary: 'Only POST is supported for the design conversation bridge.',
      });
      return;
    }

    let socket: Socket | undefined;
    let finished = false;
    let terminalStarted = false;
    let removeSessionAbortListener: () => void = () => undefined;
    const finish = () => {
      if (finished) return;
      finished = true;
      removeSessionAbortListener();
      socket?.close();
      res.end();
    };

    try {
      const sessionId = input.sessionRegistry
        ? requireAuthenticatedToolSession(req, input.sessionRegistry)
        : undefined;
      const sessionContext =
        input.sessionRegistry && sessionId ? input.sessionRegistry.context(sessionId) : undefined;
      if (sessionContext && !sessionContext.textExecution) {
        sendJson(res, 409, {
          ok: false,
          summary: 'Authenticated Design Editor text model selection is required.',
        });
        return;
      }
      const body = await readJsonBody<ConversationRequest>(req);
      const sessionScope =
        input.sessionRegistry && sessionId
          ? input.sessionRegistry.resolveScope(
              sessionId,
              { appId: body.appId, runId: body.runId },
              { allowRunBinding: true },
            )
          : undefined;
      const content = body.content?.trim() ?? '';
      if (!content) {
        sendJson(res, 400, {
          ok: false,
          summary: 'Conversation content must not be empty.',
        });
        return;
      }

      const threadId = body.threadId?.trim() || `design-editor-${randomUUID()}`;
      const turnId = body.turnId?.trim() || `design-turn-${randomUUID()}`;
      const userMessageId = body.userMessageId?.trim() || `message-user-${randomUUID()}`;
      const assistantMessageId =
        body.assistantMessageId?.trim() || `message-assistant-${randomUUID()}`;
      const createdAt = new Date().toISOString();
      const commonToolInput = {
        appId: sessionScope?.appId || body.appId || 'agent-runtime-observer',
        runId: sessionScope?.runId ?? body.runId,
        workspaceRoot: sessionScope?.workspaceRoot || body.workspaceRoot || input.repoRoot,
      };
      const callTool =
        input.callTool ??
        (input.sessionRegistry && sessionId
          ? (_repoRoot: string, tool: string, args: Record<string, unknown>) =>
              input.sessionRegistry!.call(sessionId, tool, args)
          : callSafeDesignEditorTool);
      const beginResult = await callTool(
        input.repoRoot,
        'designEditor.beginDesignConversationTurn',
        {
          ...commonToolInput,
          expectedRevision: body.expectedRevision,
          idempotencyKey: `${threadId}:${turnId}:begin`,
          threadId,
          turnId,
          userMessage: {
            id: userMessageId,
            content,
            createdAt,
          },
          assistantMessageId,
          targetSnapshot: body.targetSnapshot ?? null,
          createdAt,
          notes: 'Reserved by the Design Editor conversation bridge before provider dispatch.',
        },
      );
      if (!beginResult.ok || !beginResult.payload.data) {
        sendJson(res, 409, {
          ok: false,
          summary: beginResult.payload.summary,
        });
        return;
      }
      const beginData = beginResult.payload.data as {
        commandResult: {
          status: 'committed' | 'replayed';
          revision: number;
          turn: {
            revision: number;
            assistantState: 'queued' | 'completed' | 'failed' | 'cancelled' | 'unavailable';
            assistantMessage: { content: string };
          };
        };
      };
      if (beginData.commandResult.status === 'replayed') {
        const replayedTurn = beginData.commandResult.turn;
        if (replayedTurn.assistantState === 'queued') {
          sendJson(res, 409, {
            ok: false,
            summary:
              'This conversation turn is already reserved or was interrupted. It was not dispatched again.',
          });
          return;
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders();
        writeEvent(
          res,
          replayedTurn.assistantState === 'completed' ? 'completed' : 'error',
          replayedTurn.assistantState === 'completed'
            ? {
                content: replayedTurn.assistantMessage.content,
                threadId,
                turnId,
                conversationRevision: beginData.commandResult.revision,
                replayed: true,
              }
            : {
                code: `replayed-${replayedTurn.assistantState}`,
                message: replayedTurn.assistantMessage.content,
                retryable: false,
              },
        );
        finish();
        return;
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders();
      const userId =
        sessionContext?.userId ||
        process.env.COLLAB_USER_ID ||
        process.env.ACTIVE_USER_ID ||
        'design-editor';
      const teamId = process.env.COLLAB_TEAM_ID || process.env.ACTIVE_TEAM_ID || 'product';
      const effectiveTeamId = sessionContext?.teamId || teamId;
      socket =
        input.connectSocket?.() ??
        io(resolveDesignEditorChatNamespace(), {
          path: '/socket.io',
          transports: ['polling', 'websocket'],
          timeout: 20_000,
        });

      const finalize = async (
        assistantState: 'completed' | 'failed' | 'cancelled' | 'unavailable',
        event: 'completed' | 'error' | 'blocked' | 'unavailable',
        content: string,
        payload: Record<string, unknown>,
      ) => {
        if (terminalStarted) return;
        terminalStarted = true;
        clearTimeout(timer);
        const completedAt = new Date().toISOString();
        try {
          const finalResult = await callTool(
            input.repoRoot,
            'designEditor.finalizeDesignConversationTurn',
            {
              ...commonToolInput,
              idempotencyKey: `${threadId}:${turnId}:finalize`,
              threadId,
              turnId,
              expectedTurnRevision: beginData.commandResult.turn.revision,
              assistantMessage: {
                id: assistantMessageId,
                content,
                createdAt: completedAt,
              },
              assistantState,
              completedAt,
              notes: `Finalized by the Design Editor conversation bridge: ${assistantState}.`,
            },
          );
          if (!finalResult.ok || !finalResult.payload.data) {
            writeEvent(res, 'error', {
              code: 'conversation-finalize-failed',
              message: finalResult.payload.summary,
              retryable: false,
            });
            finish();
            return;
          }
          const finalData = finalResult.payload.data as {
            commandResult: { revision: number };
          };
          writeEvent(res, event, {
            ...payload,
            threadId,
            turnId,
            conversationRevision: finalData.commandResult.revision,
          });
          finish();
        } catch (error) {
          writeEvent(res, 'error', {
            code: 'conversation-finalize-failed',
            message: error instanceof Error ? error.message : String(error),
            retryable: false,
          });
          finish();
        }
      };
      const timer = setTimeout(() => {
        void finalize(
          'failed',
          'error',
          `Design conversation timed out after ${CONVERSATION_TIMEOUT_MS}ms.`,
          {
            code: 'timeout',
            message: `Design conversation timed out after ${CONVERSATION_TIMEOUT_MS}ms.`,
            retryable: true,
          },
        );
      }, CONVERSATION_TIMEOUT_MS);

      if (sessionContext) {
        const abortSession = () => {
          if (terminalStarted || finished) return;
          void finalize(
            'cancelled',
            'error',
            'Design Editor tool session was revoked or expired.',
            {
              code: 'tool-session-revoked',
              message: 'Design Editor tool session was revoked or expired.',
              retryable: true,
            },
          );
        };
        sessionContext.signal.addEventListener('abort', abortSession, { once: true });
        removeSessionAbortListener = () =>
          sessionContext.signal.removeEventListener('abort', abortSession);
        if (sessionContext.signal.aborted) abortSession();
      }

      res.on('close', () => {
        clearTimeout(timer);
        socket?.close();
        if (!terminalStarted) {
          void finalize('cancelled', 'error', 'Conversation client disconnected.', {
            code: 'client-disconnected',
            message: 'Conversation client disconnected.',
            retryable: true,
          });
        }
      });
      socket.once('connect_error', error => {
        void finalize('unavailable', 'unavailable', error.message, {
          code: 'chat-gateway-unavailable',
          message: error.message,
          retryable: true,
        });
      });
      socket.on('chat_reply_delta', payload => {
        writeEvent(res, 'delta', {
          delta: String((payload as { delta?: unknown })?.delta ?? ''),
        });
      });
      socket.on('chat_reply', payload => {
        const responseContent = String((payload as { content?: unknown })?.content ?? '');
        void finalize('completed', 'completed', responseContent, {
          content: responseContent,
        });
      });
      socket.on('approval_requested', () => {
        void finalize('failed', 'blocked', 'The conversation provider requested approval.', {
          code: 'approval-required',
          message: 'The conversation provider requested approval.',
          retryable: false,
        });
      });
      socket.on('chat_reply_error', payload => {
        const message = String(
          (payload as { message?: unknown })?.message ?? 'Chat prompt failed.',
        );
        void finalize('failed', 'error', message, {
          code: 'chat-reply-error',
          message,
          retryable: true,
        });
      });
      socket.on('exception', payload => {
        const message = String(
          (payload as { message?: unknown })?.message ?? 'Chat socket exception.',
        );
        void finalize('failed', 'error', message, {
          code: 'chat-socket-exception',
          message,
          retryable: true,
        });
      });
      socket.once('connect', () => {
        socket?.emit('open_session', {
          id: threadId,
          mode: 'sequential',
          participantIds: [userId],
          workflowRef: threadId,
        });
        socket?.emit('send_chat_prompt', {
          teamId: effectiveTeamId,
          userId,
          content,
          history: body.history ?? [],
          providerId:
            sessionContext?.textExecution?.providerId ||
            process.env.COLLAB_DESIGN_EDITOR_AI_PROVIDER ||
            'codex',
          model:
            sessionContext?.textExecution?.modelId ||
            process.env.COLLAB_DESIGN_EDITOR_AI_MODEL ||
            undefined,
          reasoningEffort: sessionContext?.textExecution?.reasoningEffort ?? 'medium',
          workspacePath: sessionContext ? input.repoRoot : body.workspaceRoot || input.repoRoot,
          contextRefs: [],
          requestRef: {
            id: `${threadId}:${turnId}`,
            label: 'Design Editor conversation',
            excerpt: compactText(content, 160),
          },
        });
      });
    } catch (error) {
      if (res.headersSent) {
        writeEvent(res, 'error', {
          code: 'bridge-error',
          message: error instanceof Error ? error.message : String(error),
          retryable: true,
        });
        finish();
        return;
      }
      sendJson(
        res,
        error instanceof InvalidDesignEditorToolSessionError
          ? 401
          : error instanceof InvalidDesignEditorToolScopeError
            ? 403
            : 500,
        {
        ok: false,
        summary: error instanceof Error ? error.message : String(error),
        },
      );
    }
  };
}

function writeEvent(res: ServerResponse, event: string, data: unknown) {
  if (res.writableEnded) return;
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

async function readJsonBody<T>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 256 * 1024) throw new Error('Design conversation request is too large.');
    chunks.push(buffer);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return (raw ? JSON.parse(raw) : {}) as T;
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload, null, 2));
}

function compactText(text: string, max: number) {
  const compact = text.replace(/\s+/g, ' ').trim();
  return compact.length > max ? `${compact.slice(0, max)}...` : compact;
}
