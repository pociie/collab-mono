import type { EventIdGenerator } from '../event-sourcing/event-id-generator.js';

export const createSequenceIdGenerator = (): EventIdGenerator => {
  let sequence = 0;
  return {
    next: (prefix) => `${prefix}-${++sequence}`,
  };
};
