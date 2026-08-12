import { randomUUID } from 'node:crypto';
import type { EventIdGenerator } from '../event-sourcing/event-id-generator.js';

export const createUuidEventIdGenerator = (): EventIdGenerator => ({
  next: () => randomUUID(),
});
