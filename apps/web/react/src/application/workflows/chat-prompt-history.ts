import type { ChatHistoryMessageDto } from '@/lib/chat-client/chat-session-contract';

export interface ChatPromptHistorySourceMessage {
  readonly role: 'user' | 'assistant' | 'system';
  readonly content: string;
  readonly requestRef?: { readonly id: string };
  readonly streamState?: 'running' | 'completed' | 'failed';
}

export function buildSettledChatPromptHistory(
  messages: readonly ChatPromptHistorySourceMessage[],
  pendingRequestIds: Iterable<string>,
): ChatHistoryMessageDto[] {
  const pending = new Set(pendingRequestIds);
  return messages
    .filter(message => message.role !== 'system')
    .filter(message => !message.requestRef || !pending.has(message.requestRef.id))
    .filter(
      message =>
        message.role !== 'assistant' ||
        (message.streamState !== 'running' && message.streamState !== 'failed'),
    )
    .filter(message => message.content.trim().length > 0)
    .slice(-12)
    .map(message => ({
      role: message.role as 'user' | 'assistant',
      content: message.content,
    }));
}
