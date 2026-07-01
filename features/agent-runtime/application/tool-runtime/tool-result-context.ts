import type {
  WorkflowAIChatInput,
} from '../ports/outbound/workflow-ai-client.js';
import {
  WorkflowAIChatTranscript,
} from '../../domain/runtime-session/index.js';
import {
  ToolRuntimeContextMaterial,
} from '../../domain/tooling/index.js';
import type {
  AgentToolContextSnapshot,
} from './tool-runtime.js';

export function withAgentToolResultContext(
  input: WorkflowAIChatInput,
  snapshot: AgentToolContextSnapshot,
): WorkflowAIChatInput {
  const material = ToolRuntimeContextMaterial.from(snapshot);

  return material.select({
    empty: () => input,
    material: text => ({
      ...input,
      messages: WorkflowAIChatTranscript
        .from(input.messages)
        .withUserContext(text)
        .messages(),
    }),
  });
}
