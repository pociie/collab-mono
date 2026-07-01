import type { Exchange } from '../../../domain/index.js';
import type { Channel } from '../../../domain/index.js';

export interface HaltExecution {
  conduct(input: {
    executionId: string;
    requestedBy: string;
  }): { exchange: Exchange; channel: Channel };
}
