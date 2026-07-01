import type { WorkflowAIClient } from '../runtime/runtime-read-model.js';
import type {
  WorkflowModification,
  WorkflowModificationStepContext,
} from '../../../../domain/workflow-modification/index.js';

export const WORKFLOW_MODIFICATION_PARSER = Symbol('WORKFLOW_MODIFICATION_PARSER');

export interface WorkflowModificationParser {
  parse(input: {
    text: string;
    stepContext: readonly WorkflowModificationStepContext[];
    aiClient: WorkflowAIClient;
  }): Promise<WorkflowModification | null>;
}
