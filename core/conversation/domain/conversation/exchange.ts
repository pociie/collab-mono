export type ExchangeStatus = 'awaiting' | 'completed' | 'cancelled' | 'failed';

export type InstructionContext = {
  documentId?: string;
  roomId?: string;
  workflowRef?: string;
};

export type Instruction = {
  id: string;
  content: string;
  authorId: string;
  context: InstructionContext;
  sentAt: Date;
};

export type Reply = {
  content: string;
  executionId: string;
  receivedAt: Date;
};

export type Exchange = {
  id: string;
  channelId: string;
  instruction: Instruction;
  reply?: Reply;
  status: ExchangeStatus;
};

/** 지시가 접수되어 교환이 시작됨 */
export const instructionReceived = (
  id: string,
  channelId: string,
  instruction: Instruction,
): Exchange => ({ id, channelId, instruction, status: 'awaiting' });

/** 응답이 전달되어 교환이 완결됨 — 불변식: awaiting 상태여야 함 */
export const replyDelivered = (exchange: Exchange, reply: Reply): Exchange => {
  if (!isAwaiting(exchange)) return exchange;
  return { ...exchange, reply, status: 'completed' };
};

/** 지시가 철회되어 교환이 취소됨 — 불변식: awaiting 상태여야 함 */
export const instructionWithdrawn = (exchange: Exchange): Exchange => {
  if (!isAwaiting(exchange)) return exchange;
  return { ...exchange, status: 'cancelled' };
};

export const isAwaiting = (exchange: Exchange): boolean =>
  exchange.status === 'awaiting';

export const isSettled = (exchange: Exchange): boolean =>
  exchange.status !== 'awaiting';
