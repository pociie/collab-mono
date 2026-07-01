import type { WorkflowAIClientInput } from '../outbound/workflow-ai-client.js';

export interface GenerateStructuredOutput {
  conduct<T>(input: WorkflowAIClientInput): Promise<T>;
}
