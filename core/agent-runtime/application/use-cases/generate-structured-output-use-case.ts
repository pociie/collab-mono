import type { GenerateStructuredOutput } from '../ports/inbound/generate-structured-output.js';
import type {
  WorkflowAIClient,
  WorkflowAIClientInput,
} from '../ports/outbound/workflow-ai-client.js';

export function createGenerateStructuredOutputUseCase(client: WorkflowAIClient): GenerateStructuredOutput {
  return {
    conduct<T>(input: WorkflowAIClientInput): Promise<T> {
      return client.generateStructured<T>(input);
    },
  };
}
