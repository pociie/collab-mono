import type {
  WorkflowAIChatInput,
  WorkflowAIToolPolicy,
} from '../../../application/ports/outbound/workflow-ai-client.js';
import {
  DEFAULT_AGENT_TOOL_POLICY,
  agentToolPolicyInstructions,
  resolveAgentToolPolicy,
} from '../../../application/tool-runtime/index.js';
import {
  runtimeFilesystemSandboxInstructions,
} from '../../../application/runtime-filesystem-sandbox.js';

export const DEFAULT_WORKFLOW_AI_TOOL_POLICY: Required<WorkflowAIToolPolicy> = {
  ...DEFAULT_AGENT_TOOL_POLICY,
};

export function normalizedToolPolicy(
  policy: WorkflowAIToolPolicy | undefined,
): Required<WorkflowAIToolPolicy> {
  return resolveAgentToolPolicy(policy);
}

export function toolPolicyInstructions(policy: WorkflowAIToolPolicy | undefined): string {
  return agentToolPolicyInstructions(policy);
}

export function withToolPolicyInstructions(input: WorkflowAIChatInput): WorkflowAIChatInput {
  const policy = [
    toolPolicyInstructions(input.toolPolicy),
    runtimeFilesystemSandboxInstructions(input.runtimeSandbox),
  ].filter(Boolean).join('\n\n');
  return {
    ...input,
    system: input.system ? `${input.system}\n\n${policy}` : policy,
  };
}
