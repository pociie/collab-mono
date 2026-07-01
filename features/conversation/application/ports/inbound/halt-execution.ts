import type { Channel } from '../../../domain/channel/index.js';
import type { Exchange } from '../../../domain/conversation/index.js';

export type ExecutionHaltRequest = {
  executionId: string;
  requestedBy: string;
};

export type ExecutionHaltSettlement = {
  exchange: Exchange;
  channel: Channel;
};

export interface HaltExecution {
  conduct(input: ExecutionHaltRequest): ExecutionHaltSettlement;
}
