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

export type ExchangeSnapshot = {
  id: string;
  channelId: string;
  instruction: Instruction;
  reply?: Reply;
  status: ExchangeStatus;
};

export type Exchange = ExchangeSnapshot;

export type ExchangeSettlementStateSnapshot = {
  readonly exchangeId: string;
  readonly status: ExchangeStatus;
  readonly awaiting: boolean;
  readonly settled: boolean;
  readonly hasReply: boolean;
};

export class ExchangeSettlementState {
  private constructor(private readonly snapshot: ExchangeSettlementStateSnapshot) {}

  static from(exchange: ExchangeSnapshot): ExchangeSettlementState {
    return new ExchangeSettlementState({
      exchangeId: exchange.id,
      status: exchange.status,
      awaiting: exchange.status === 'awaiting',
      settled: exchange.status !== 'awaiting',
      hasReply: exchange.reply !== undefined,
    });
  }

  isAwaiting(): boolean {
    return this.snapshot.awaiting;
  }

  isSettled(): boolean {
    return this.snapshot.settled;
  }

  toSnapshot(): ExchangeSettlementStateSnapshot {
    return { ...this.snapshot };
  }
}

export class InstructionExchange {
  private constructor(private readonly snapshot: ExchangeSnapshot) {}

  static receive(
    id: string,
    channelId: string,
    instruction: Instruction,
  ): InstructionExchange {
    return new InstructionExchange({
      id,
      channelId,
      instruction,
      status: 'awaiting',
    });
  }

  static fromSnapshot(snapshot: ExchangeSnapshot): InstructionExchange {
    return new InstructionExchange({
      ...snapshot,
      instruction: {
        ...snapshot.instruction,
        sentAt: new Date(snapshot.instruction.sentAt),
      },
      reply: snapshot.reply
        ? { ...snapshot.reply, receivedAt: new Date(snapshot.reply.receivedAt) }
        : undefined,
    });
  }

  get id(): string { return this.snapshot.id; }
  get channelId(): string { return this.snapshot.channelId; }
  get instruction(): Instruction { return this.snapshot.instruction; }
  get reply(): Reply | undefined { return this.snapshot.reply; }
  get status(): ExchangeStatus { return this.snapshot.status; }

  settlementState(): ExchangeSettlementState {
    return ExchangeSettlementState.from(this.snapshot);
  }

  deliverReply(reply: Reply): InstructionExchange {
    if (!this.isAwaiting()) return this;
    return new InstructionExchange({
      ...this.snapshot,
      reply,
      status: 'completed',
    });
  }

  withdrawInstruction(): InstructionExchange {
    if (!this.isAwaiting()) return this;
    return new InstructionExchange({
      ...this.snapshot,
      status: 'cancelled',
    });
  }

  isAwaiting(): boolean {
    return this.settlementState().isAwaiting();
  }

  isSettled(): boolean {
    return this.settlementState().isSettled();
  }

  toSnapshot(): ExchangeSnapshot {
    return {
      ...this.snapshot,
      instruction: this.snapshot.instruction,
      reply: this.snapshot.reply,
    };
  }
}

/** 지시가 접수되어 교환이 시작됨 */
export const instructionReceived = (
  id: string,
  channelId: string,
  instruction: Instruction,
): Exchange => InstructionExchange.receive(id, channelId, instruction).toSnapshot();

/** 응답이 전달되어 교환이 완결됨 — 불변식: awaiting 상태여야 함 */
export const replyDelivered = (exchange: Exchange, reply: Reply): Exchange => {
  return InstructionExchange.fromSnapshot(exchange)
    .deliverReply(reply)
    .toSnapshot();
};

/** 지시가 철회되어 교환이 취소됨 — 불변식: awaiting 상태여야 함 */
export const instructionWithdrawn = (exchange: Exchange): Exchange => {
  return InstructionExchange.fromSnapshot(exchange)
    .withdrawInstruction()
    .toSnapshot();
};

/**
 * @deprecated Use `InstructionExchange.fromSnapshot(exchange).settlementState()`
 * for domain collaboration. Kept for snapshot compatibility.
 */
export const isAwaiting = (exchange: Exchange): boolean =>
  InstructionExchange.fromSnapshot(exchange).isAwaiting();

/**
 * @deprecated Use `InstructionExchange.fromSnapshot(exchange).settlementState()`
 * for domain collaboration. Kept for snapshot compatibility.
 */
export const isSettled = (exchange: Exchange): boolean =>
  InstructionExchange.fromSnapshot(exchange).isSettled();
