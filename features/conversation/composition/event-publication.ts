import {
  DaprEventPublisher,
} from '../adapters/outbound/event/dapr-event-publisher.js';
import type {
  DaprPubSubClientLike,
} from '../adapters/outbound/event/dapr-event-publisher.js';
import type {
  EventPublisher,
} from '../application/ports/outbound/event-publisher.js';

export interface ConversationEventPublishers {
  dapr(input: DaprPubSubClientLike): EventPublisher;
}

export function conversationEventPublishers(): ConversationEventPublishers {
  return {
    dapr(input) {
      return new DaprEventPublisher(input);
    },
  };
}
