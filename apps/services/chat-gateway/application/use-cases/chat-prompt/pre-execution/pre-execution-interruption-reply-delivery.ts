import type {
  ChatPromptClientPort,
} from '../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../domain/prompt-run/index.js';
import type {
  PromptReplyDeliverySnapshot,
} from '../../../../domain/prompt-run/index.js';
import type {
  ReplyStreamPublisher,
} from '../../../ports/outbound/publisher/chat-prompt-client-publisher.js';

export class PreExecutionInterruptionReplyDelivery {
  private constructor(private readonly context: {
    readonly client: ChatPromptClientPort;
    readonly clientPublisher: ReplyStreamPublisher;
  }) {}

  static from(input: {
    readonly client: ChatPromptClientPort;
    readonly clientPublisher: ReplyStreamPublisher;
  }): PreExecutionInterruptionReplyDelivery {
    return new PreExecutionInterruptionReplyDelivery(input);
  }

  publish(input: {
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
    readonly replyDelivery: PromptReplyDeliverySnapshot;
  }): void {
    for (const delta of input.replyDelivery.chunks) {
      this.context.clientPublisher.replyDelta(this.context.client, {
        delta,
        requestRef: input.requestRef,
        taskRef: input.taskRef,
      });
    }
    this.context.clientPublisher.replyCompleted(this.context.client, {
      ...input.replyDelivery.completion,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
    });
  }
}
