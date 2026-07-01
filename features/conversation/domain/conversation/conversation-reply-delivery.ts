import {
  Session,
  type ConversationSnapshot,
} from './conversation.js';
import {
  InstructionExchange,
  type Exchange,
  type Reply,
} from './exchange.js';
import {
  Message,
  type Message as MessageSnapshot,
} from './message.js';

export interface ConversationReplyDeliveryInput {
  readonly conversation: ConversationSnapshot;
  readonly exchange: Exchange;
  readonly thinking: MessageSnapshot;
  readonly reply: Reply;
}

export interface ConversationReplyDeliveryOutcome {
  readonly conversation: ConversationSnapshot;
  readonly exchange: Exchange;
  readonly replyMessage: MessageSnapshot;
}

export class ConversationReplyDelivery {
  private constructor(private readonly input: ConversationReplyDeliveryInput) {}

  static from(input: ConversationReplyDeliveryInput): ConversationReplyDelivery {
    return new ConversationReplyDelivery(input);
  }

  deliver(): ConversationReplyDeliveryOutcome {
    const session = Session.fromSnapshot(this.input.conversation);
    const currentExchange = session.findExchangeById(this.input.exchange.id) ?? this.input.exchange;
    const settled = InstructionExchange.fromSnapshot(currentExchange)
      .deliverReply(this.input.reply)
      .toSnapshot();
    const replyMessage = Message.replyFromThinking(
      this.input.thinking,
      `${this.input.thinking.id}-reply`,
      settled.reply?.content ?? this.input.reply.content,
    );

    return {
      conversation: session
        .settleExchange(this.input.exchange.id, settled)
        .replaceMessage(this.input.thinking.id, replyMessage)
        .toSnapshot(),
      exchange: settled,
      replyMessage,
    };
  }
}
