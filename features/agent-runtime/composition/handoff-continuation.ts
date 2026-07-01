import {
  createInitialHandoffRevision,
} from '../domain/handoff/handoff-continuation.js';
import type {
  HandoffRevision,
} from '../domain/handoff/handoff-continuation.js';

export type {
  HandoffRevision,
} from '../domain/handoff/handoff-continuation.js';

export function initialHandoffRevisionAt(now: string): HandoffRevision {
  return createInitialHandoffRevision(now);
}
