import type { GenerateAgentReply } from '../ports/inbound/generate-agent-reply.js';
import type {
  WorkflowAIChatInput,
  WorkflowAIClient,
  WorkflowAIStreamEvent,
} from '../ports/outbound/workflow-ai-client.js';

async function* textReplyEvents(
  client: WorkflowAIClient,
  input: WorkflowAIChatInput,
): AsyncIterable<WorkflowAIStreamEvent> {
  yield { type: 'started' };
  const text = await client.generateText(input);
  for (const chunk of text.match(/[\s\S]{1,180}/g) ?? [text]) {
    yield { type: 'text_delta', text: chunk };
  }
  yield { type: 'completed', text };
}

export function createGenerateAgentReplyUseCase(client: WorkflowAIClient): GenerateAgentReply {
  return {
    conduct(input) {
      return client.streamText
        ? client.streamText(input)
        : textReplyEvents(client, input);
    },
  };
}
