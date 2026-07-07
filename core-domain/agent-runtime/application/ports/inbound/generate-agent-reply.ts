import type {
  WorkflowAIChatInput,
  WorkflowAIStreamEvent,
} from '../outbound/workflow-ai-client.js';

export interface GenerateAgentReply {
  conduct(input: WorkflowAIChatInput): AsyncIterable<WorkflowAIStreamEvent>;
}
