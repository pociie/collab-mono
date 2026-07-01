export type MessageKind =
  | 'chat'
  | 'instruction'
  | 'thinking'
  | 'reply'
  | 'plan-card'
  | 'coordination-card'
  | 'notice';

export type Message = {
  id: string;
  channelId: string;
  authorId: string;
  role: 'participant' | 'assistant' | 'system';
  kind: MessageKind;
  content: string;
  exchangeId?: string;
  adjustmentId?: string;
  postedAt: Date;
};

type MessageRole = Message['role'];

const posted = (
  id: string,
  channelId: string,
  authorId: string,
  role: MessageRole,
  kind: MessageKind,
  content: string,
  extra?: { exchangeId?: string; adjustmentId?: string },
): Message => ({
  id, channelId, authorId, role, kind, content,
  exchangeId: extra?.exchangeId,
  adjustmentId: extra?.adjustmentId,
  postedAt: new Date(),
});

export type ReplySourceSnapshot = {
  readonly messageId: string;
  readonly kind: MessageKind;
  readonly exchangeId?: string;
  readonly replyable: boolean;
};

export class ReplySource {
  private constructor(private readonly snapshot: ReplySourceSnapshot) {}

  static from(message: Message): ReplySource {
    return new ReplySource({
      messageId: message.id,
      kind: message.kind,
      exchangeId: message.exchangeId,
      replyable: message.kind === 'thinking',
    });
  }

  canReply(): boolean {
    return this.snapshot.replyable;
  }

  toSnapshot(): ReplySourceSnapshot {
    return { ...this.snapshot };
  }
}

export const Message = {
  participant(
    id: string,
    channelId: string,
    authorId: string,
    content: string,
  ): Message {
    return posted(id, channelId, authorId, 'participant', 'chat', content);
  },

  instruction(
    id: string,
    channelId: string,
    authorId: string,
    content: string,
    exchangeId: string,
  ): Message {
    return posted(id, channelId, authorId, 'participant', 'instruction', content, { exchangeId });
  },

  thinking(
    id: string,
    channelId: string,
    exchangeId: string,
  ): Message {
    return posted(id, channelId, 'ai', 'assistant', 'thinking', '...', { exchangeId });
  },

  replySource(message: Message): ReplySource {
    return ReplySource.from(message);
  },

  canReplyFrom(message: Message): boolean {
    return Message.replySource(message).canReply();
  },

  replyFromThinking(thinking: Message, id: string, content: string): Message {
    if (!Message.canReplyFrom(thinking)) {
      throw new Error('ReplySourceNotThinkingError');
    }
    return {
      ...thinking,
      id,
      kind: 'reply',
      content,
      postedAt: new Date(),
    };
  },

  replyFrom(thinking: Message, id: string, content: string): Message {
    if (thinking.kind !== 'thinking') return thinking;
    return Message.replyFromThinking(thinking, id, content);
  },

  planCard(
    id: string,
    channelId: string,
    executionId: string,
    exchangeId: string,
  ): Message {
    return posted(id, channelId, 'ai', 'assistant', 'plan-card', executionId, { exchangeId });
  },

  coordinationCard(
    id: string,
    channelId: string,
    adjustmentId: string,
    exchangeId: string,
  ): Message {
    return posted(id, channelId, 'ai', 'assistant', 'coordination-card', adjustmentId, {
      exchangeId,
      adjustmentId,
    });
  },

  notice(id: string, channelId: string, content: string): Message {
    return posted(id, channelId, 'system', 'system', 'notice', content);
  },
};

/** 참가자가 메시지를 보냄 (realtime / comment) */
export const participantPosted = (
  id: string, channelId: string, authorId: string, content: string,
): Message => Message.participant(id, channelId, authorId, content);

/** AI 지시가 채널에 기록됨 */
export const instructionPosted = (
  id: string, channelId: string, authorId: string, content: string, exchangeId: string,
): Message => Message.instruction(id, channelId, authorId, content, exchangeId);

/** AI가 응답을 생성하는 동안 대기 표시가 게시됨 */
export const thinkingPosted = (
  id: string, channelId: string, exchangeId: string,
): Message => Message.thinking(id, channelId, exchangeId);

/** 응답이 도착해 대기 표시를 대체함 — 동일 exchangeId 유지 */
export const replyPosted = (thinking: Message, id: string, content: string): Message =>
  Message.replyFrom(thinking, id, content);

/** AI가 병렬 계획을 제시함 */
export const planCardPosted = (
  id: string, channelId: string, executionId: string, exchangeId: string,
): Message => Message.planCard(id, channelId, executionId, exchangeId);

/** 에이전트가 사람의 결정을 요청함 */
export const coordinationCardPosted = (
  id: string, channelId: string, adjustmentId: string, exchangeId: string,
): Message => Message.coordinationCard(id, channelId, adjustmentId, exchangeId);

/** 시스템이 상황 알림을 게시함 */
export const noticePosted = (
  id: string, channelId: string, content: string,
): Message => Message.notice(id, channelId, content);
