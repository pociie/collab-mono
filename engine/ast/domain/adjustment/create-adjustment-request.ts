import type {
  AdjustmentInteraction,
  AdjustmentOption,
} from './adjustment-interaction.js';
import { legacyOptionsOf } from './adjustment-interaction-visitor.js';
import type {
  AdjustmentProvenance,
  AdjustmentRequest,
  RequestedBy,
} from './adjustment-request.js';

export type CreateAdjustmentRequestInput = {
  id: string;
  goalId: string;
  missionId: string;
  workflowId: string;
  stepId?: string;
  promptTemplateId: string;
  requestedBy: RequestedBy;
  category: string;
  type: string;
  title: string;
  question: string;
  interaction: AdjustmentInteraction;
  blocking?: boolean;
  provenance: AdjustmentProvenance;
};

export const createAdjustmentRequest = ({
  interaction,
  ...input
}: CreateAdjustmentRequestInput): AdjustmentRequest<AdjustmentOption> => ({
  ...input,
  status: 'waiting_feedback',
  options: legacyOptionsOf(interaction),
  interaction,
});
