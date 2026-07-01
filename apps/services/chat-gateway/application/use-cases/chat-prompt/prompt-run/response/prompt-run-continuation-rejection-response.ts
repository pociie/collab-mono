import type {
  ChatPromptClientPort,
} from '../../../../ports/client/chat-client-port.js';
import type {
  PromptRunRequestRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  ReplyErrorPublisher,
} from '../../../../ports/outbound/publisher/chat-prompt-client-publisher.js';
import {
  PromptRunContextEvidenceContinuation,
} from '../../../../../domain/prompt-run/index.js';

export class PromptRunContinuationRejectionResponse {
  private constructor(private readonly input: {
    readonly clientPublisher: ReplyErrorPublisher;
  }) {}

  static from(input: {
    readonly clientPublisher: ReplyErrorPublisher;
  }): PromptRunContinuationRejectionResponse {
    return new PromptRunContinuationRejectionResponse(input);
  }

  publishMissingOriginalRequest(input: {
    readonly client: ChatPromptClientPort;
    readonly requestRef: PromptRunRequestRef;
  }): void {
    this.input.clientPublisher.replyError(input.client, {
      message: PromptRunContextEvidenceContinuation.missingOriginalRequestMessage(),
      requestRef: input.requestRef,
    });
  }
}
