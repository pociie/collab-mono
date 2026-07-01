import type {
  ChatPromptClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  ReplyErrorPublisher,
} from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';

export class PromptRunUnavailableResponse {
  private constructor(private readonly input: {
    readonly clientPublisher: ReplyErrorPublisher;
  }) {}

  static from(input: {
    readonly clientPublisher: ReplyErrorPublisher;
  }): PromptRunUnavailableResponse {
    return new PromptRunUnavailableResponse(input);
  }

  publish(input: {
    readonly client: ChatPromptClientPort;
    readonly message: string;
    readonly requestRef: PromptRunRequestRef;
    readonly taskRef?: PromptRunTaskRef;
  }): void {
    this.input.clientPublisher.replyError(input.client, {
      message: input.message,
      requestRef: input.requestRef,
      taskRef: input.taskRef,
    });
  }
}
