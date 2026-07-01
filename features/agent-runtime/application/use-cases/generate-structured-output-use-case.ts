import type { GenerateStructuredOutput } from '../ports/inbound/generate-structured-output.js';
import type {
  WorkflowAIClient,
  WorkflowAIClientInput,
} from '../ports/outbound/workflow-ai-client.js';

export function createGenerateStructuredOutputUseCase(client: WorkflowAIClient): GenerateStructuredOutput {
  const generator = new StructuredOutputGenerator(client);

  return {
    conduct<T>(input: WorkflowAIClientInput): Promise<T> {
      return generator.generate<T>(input);
    },
  };
}

export class StructuredOutputGenerator {
  constructor(private readonly client: WorkflowAIClient) {}

  generate<T>(input: WorkflowAIClientInput): Promise<T> {
    return this.client.generateStructured<T>(input);
  }
}
