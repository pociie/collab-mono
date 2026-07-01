import type {
  DynamicAgentDescriptor,
  DynamicWorkflowExpectedOutput,
} from './plan-dynamic-workflow.js';
import type {
  RuntimeFilesystemSandboxPolicy,
} from '../../runtime-filesystem-sandbox.js';
import type {
  WorkflowAIChatInput,
  WorkflowAIReasoningEffort,
  WorkflowAIToolPolicy,
} from '../outbound/workflow-ai-client.js';

export interface CompanionAgentTurnContext {
  readonly kind: string;
  readonly label: string;
  readonly path?: string;
  readonly excerpt?: string;
  readonly content?: string;
}

export interface CompanionAgentTurnProfile {
  readonly runId: string;
  readonly label: string;
  readonly purpose: string;
  readonly instruction: string;
  readonly expectedOutput?: DynamicWorkflowExpectedOutput;
  readonly dynamicAgent?: DynamicAgentDescriptor;
}

export interface PrepareCompanionAgentTurnInput {
  readonly systemPreamble?: string;
  readonly companion: CompanionAgentTurnProfile;
  readonly context: readonly CompanionAgentTurnContext[];
  readonly model?: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly toolPolicy?: WorkflowAIToolPolicy;
  readonly runtimeSandbox?: RuntimeFilesystemSandboxPolicy;
}

export interface CompanionAgentTurnPreparation {
  readonly chatInput: WorkflowAIChatInput;
  readonly traceSummary: string;
  readonly outputSummary: string;
}

export interface PrepareCompanionAgentTurn {
  conduct(input: PrepareCompanionAgentTurnInput): CompanionAgentTurnPreparation;
}
