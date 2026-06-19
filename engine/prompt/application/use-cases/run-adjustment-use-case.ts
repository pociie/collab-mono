import {
  createAdjustmentRequest,
  type AdjustmentRequestAny,
} from '../../../ast/index.js';
import type {
  AdjustmentMaterialization,
  AdjustmentPromptInput,
  PromptRun,
  RunAdjustment,
  RunAdjustmentResult,
} from '../ports/inbound/run-adjustment.js';
import type {
  AdjustmentAgent,
} from '../ports/outbound/adjustment-agent.js';
import type {
  AdjustmentResponseDecoder,
} from '../ports/outbound/adjustment-response-decoder.js';
import type { AdjustmentProposal } from '../../domain/adjustment-proposal.js';
import { validateAdjustmentProposal } from '../../domain/adjustment-proposal-policy.js';

export type CreateRunAdjustmentInput = {
  agent: AdjustmentAgent;
  decoder: AdjustmentResponseDecoder;
};

const toAdjustmentRequest = (
  input: AdjustmentPromptInput,
  proposal: AdjustmentProposal,
  materialization: AdjustmentMaterialization,
): AdjustmentRequestAny => createAdjustmentRequest({
  id: materialization.requestId,
  goalId: input.goal.id,
  missionId: input.mission.id,
  workflowId: input.workflow.id,
  stepId: input.workflow.stepId,
  promptTemplateId: input.promptTemplate.id,
  requestedBy: materialization.requestedBy,
  category: proposal.category,
  type: proposal.type,
  title: proposal.title,
  question: proposal.question,
  interaction: proposal.interaction,
  blocking: proposal.blocking,
  provenance: {
    promptRunId: materialization.promptRunId,
    schemaVersion: proposal.schemaVersion,
    parserVersion: materialization.parserVersion,
  },
});

export const createRunAdjustmentUseCase = ({
  agent,
  decoder,
}: CreateRunAdjustmentInput): RunAdjustment => ({
  execute: async ({
    input,
    materialization,
    createdAt = new Date().toISOString(),
  }): Promise<RunAdjustmentResult> => {
    const generated = await agent.generate(input);
    const decoded = decoder.decode(generated.output);
    const validation = decoded.proposal ? validateAdjustmentProposal(decoded.proposal) : [];
    const diagnostics = [...decoded.diagnostics, ...validation];
    const hasError = diagnostics.some((item) => item.level === 'error');
    const request = decoded.proposal && !hasError
      ? toAdjustmentRequest(input, decoded.proposal, materialization)
      : undefined;
    const promptRun = {
      id: materialization.promptRunId,
      promptTemplateId: input.promptTemplate.id,
      promptTemplateVersion: input.promptTemplate.version,
      workflowId: input.workflow.id,
      stepId: input.workflow.stepId,
      provider: agent.provider,
      model: generated.model,
      traceId: generated.traceId,
      rawResponse: generated.rawResponse ?? decoded.rawResponse,
      proposal: decoded.proposal,
      diagnostics,
      status: request ? 'materialized' : 'needs_review',
      createdAt,
    } satisfies PromptRun;

    return request
      ? { status: 'materialized', promptRun, request }
      : { status: 'needs_review', promptRun };
  },
});
