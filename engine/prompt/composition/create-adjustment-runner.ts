import type { AdjustmentAgent } from '../application/ports/outbound/adjustment-agent.js';
import type {
  RunAdjustmentCommand,
  RunAdjustmentResult,
} from '../application/ports/inbound/run-adjustment.js';
import {
  createRunAdjustmentUseCase,
} from '../application/use-cases/run-adjustment-use-case.js';
import { jsonAdjustmentResponseDecoder } from '../adapters/outbound/response/json-adjustment-response-decoder.js';

export type RunAdjustmentInput = RunAdjustmentCommand & {
  agent: AdjustmentAgent;
};

export const runAdjustment = async ({
  agent,
  ...command
}: RunAdjustmentInput): Promise<RunAdjustmentResult> => (
  createRunAdjustmentUseCase({
    agent,
    decoder: jsonAdjustmentResponseDecoder,
  }).execute(command)
);
