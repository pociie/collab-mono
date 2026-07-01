import type {
  WorkflowAIToolPolicy,
} from '../ports/outbound/workflow-ai-client.js';
import {
  DEFAULT_RUNTIME_AGENT_TOOL_POLICY,
  RuntimeAgentToolPolicyInstruction,
  RuntimeAgentToolPolicyResolution,
} from '../../domain/tooling/index.js';

export const DEFAULT_AGENT_TOOL_POLICY: Required<WorkflowAIToolPolicy> =
  DEFAULT_RUNTIME_AGENT_TOOL_POLICY;

export function resolveAgentToolPolicy(
  policy: WorkflowAIToolPolicy | undefined,
): Required<WorkflowAIToolPolicy> {
  return RuntimeAgentToolPolicyResolution.from(policy).policy();
}

export function agentToolPolicyInstructions(policy: WorkflowAIToolPolicy | undefined): string {
  return RuntimeAgentToolPolicyInstruction.fromPolicy(policy).text();
}
