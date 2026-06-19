import type { AdjustmentPromptInput } from '../inbound/run-adjustment.js';

export type AdjustmentAgentResult = {
  output: unknown;
  rawResponse?: string;
  model?: string;
  traceId?: string;
};

export type AdjustmentAgent = {
  provider: string;
  generate: (input: AdjustmentPromptInput) => Promise<AdjustmentAgentResult>;
};
