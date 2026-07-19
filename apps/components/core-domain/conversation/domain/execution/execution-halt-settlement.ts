import type { Channel } from '../channel/index.js';
import type {
  Conversation,
  Exchange,
  Message,
} from '../conversation/index.js';
import {
  InstructionExchange,
  Message as ConversationMessage,
  Session,
} from '../conversation/index.js';
import type { Execution } from './execution.js';

export interface ExecutionHaltSettlementInput {
  readonly execution: Execution;
  readonly conversation: Conversation;
  readonly exchange: Exchange;
  readonly channel: Channel;
}

export interface ExecutionHaltSettlementSnapshot {
  readonly executionPatch: {
    readonly status: 'halted';
  };
  readonly conversation: Conversation;
  readonly exchange: Exchange;
  readonly channel: Channel;
  readonly notice: Message;
}

export class ExecutionHaltSettlement {
  private constructor(private readonly input: ExecutionHaltSettlementInput) {}

  static from(input: ExecutionHaltSettlementInput): ExecutionHaltSettlement {
    return new ExecutionHaltSettlement(input);
  }

  settle(): ExecutionHaltSettlementSnapshot {
    const exchange = InstructionExchange.fromSnapshot(this.input.exchange)
      .withdrawInstruction()
      .toSnapshot();
    const notice = ConversationMessage.notice(
      `${this.input.execution.id}-notice`,
      this.input.execution.channelId,
      '실행이 중단되었습니다.',
    );
    return {
      executionPatch: { status: 'halted' },
      conversation: Session.fromSnapshot(this.input.conversation)
        .settleExchange(exchange.id, exchange)
        .recordMessage(notice)
        .toSnapshot(),
      exchange,
      channel: {
        ...this.input.channel,
        status: 'open',
      },
      notice,
    };
  }
}
