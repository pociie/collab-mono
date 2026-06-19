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

const msg = (
  id: string,
  channelId: string,
  authorId: string,
  role: Message['role'],
  kind: MessageKind,
  content: string,
  extra?: { exchangeId?: string; adjustmentId?: string },
): Message => ({
  id, channelId, authorId, role, kind, content,
  exchangeId: extra?.exchangeId,
  adjustmentId: extra?.adjustmentId,
  postedAt: new Date(),
});

/** 참가자가 메시지를 보냄 (realtime / comment) */
export const participantPosted = (
  id: string, channelId: string, authorId: string, content: string,
): Message => msg(id, channelId, authorId, 'participant', 'chat', content);

/** AI 지시가 채널에 기록됨 */
export const instructionPosted = (
  id: string, channelId: string, authorId: string, content: string, exchangeId: string,
): Message => msg(id, channelId, authorId, 'participant', 'instruction', content, { exchangeId });

/** AI가 응답을 생성하는 동안 대기 표시가 게시됨 */
export const thinkingPosted = (
  id: string, channelId: string, exchangeId: string,
): Message => msg(id, channelId, 'ai', 'assistant', 'thinking', '...', { exchangeId });

/** 응답이 도착해 대기 표시를 대체함 — 동일 exchangeId 유지 */
export const replyPosted = (thinking: Message, id: string, content: string): Message => ({
  ...thinking,
  id,
  kind: 'reply',
  content,
  postedAt: new Date(),
});

/** AI가 병렬 계획을 제시함 */
export const planCardPosted = (
  id: string, channelId: string, executionId: string, exchangeId: string,
): Message => msg(id, channelId, 'ai', 'assistant', 'plan-card', executionId, { exchangeId });

/** 에이전트가 사람의 결정을 요청함 */
export const coordinationCardPosted = (
  id: string, channelId: string, adjustmentId: string, exchangeId: string,
): Message => msg(id, channelId, 'ai', 'assistant', 'coordination-card', adjustmentId, { exchangeId, adjustmentId });

/** 시스템이 상황 알림을 게시함 */
export const noticePosted = (
  id: string, channelId: string, content: string,
): Message => msg(id, channelId, 'system', 'system', 'notice', content);
