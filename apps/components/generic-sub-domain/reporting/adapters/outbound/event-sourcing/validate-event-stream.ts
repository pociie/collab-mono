import type { EventEnvelope } from './event-envelope.js';

export const validateEventStream = (events: EventEnvelope[]): void => {
  events.forEach((event, index) => {
    const expectedSequence = index + 1;
    if (event.sequence !== expectedSequence) {
      throw new Error(`Invalid event sequence: expected ${expectedSequence}, actual ${event.sequence}`);
    }
  });
};
