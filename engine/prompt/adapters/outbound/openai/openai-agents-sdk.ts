import type {
  AdjustmentAgent,
  AdjustmentAgentResult,
} from '../../../application/ports/outbound/adjustment-agent.js';
import type { AdjustmentPromptInput } from '../../../application/ports/inbound/run-adjustment.js';
import type { StoredPrompt } from '../../../../ast/index.js';

export type OpenAIPromptVariable = string | {
  type: string;
  [key: string]: unknown;
};

export type OpenAIAgentSettings = {
  name: string;
  instructions?: string;
  model?: string;
  outputType: unknown;
  prompt: {
    promptId: string;
    version?: string;
    variables: Record<string, OpenAIPromptVariable>;
  };
};

export type OpenAIAgentsSdk = {
  Agent: new (settings: OpenAIAgentSettings) => unknown;
  run: (
    agent: unknown,
    question: string,
  ) => Promise<{
    finalOutput: unknown;
    traceId?: string;
  }>;
};

export type OpenAIAgentsSdkAdjustmentInput = {
  sdk: OpenAIAgentsSdk;
  outputType: unknown;
  name?: string;
  instructions?: string;
  model?: string;
  variables?: Record<string, OpenAIPromptVariable>;
};

const storedPrompt = (input: AdjustmentPromptInput): StoredPrompt => {
  if (!input.promptTemplate.storedPrompt || input.promptTemplate.storedPrompt.provider !== 'openai') {
    throw new Error(`OpenAI stored prompt is missing: ${input.promptTemplate.id}`);
  }
  return input.promptTemplate.storedPrompt;
};

const json = (value: unknown): string => JSON.stringify(value ?? null);

export const buildOpenAIPromptVariables = (
  input: AdjustmentPromptInput,
  additions: Record<string, OpenAIPromptVariable> = {},
): Record<string, OpenAIPromptVariable> => ({
  user_question: input.userQuestion,
  goal_id: input.goal.id,
  goal_title: input.goal.title ?? '',
  goal_dod: input.goal.dod ?? '',
  mission_id: input.mission.id,
  mission_title: input.mission.title ?? '',
  mission_report: input.mission.report ?? '',
  workflow_id: input.workflow.id,
  workflow_step_id: input.workflow.stepId ?? '',
  related_data: json(input.relatedData),
  ...additions,
});

export const createOpenAIAgentsSdkAdjustment = ({
  sdk,
  outputType,
  name = 'Goal adjustment agent',
  instructions,
  model,
  variables,
}: OpenAIAgentsSdkAdjustmentInput): AdjustmentAgent => ({
  provider: 'openai-agents-sdk',
  generate: async (input): Promise<AdjustmentAgentResult> => {
    const prompt = storedPrompt(input);
    const agent = new sdk.Agent({
      name,
      instructions,
      model,
      outputType,
      prompt: {
        promptId: prompt.id,
        version: prompt.version,
        variables: buildOpenAIPromptVariables(input, variables),
      },
    });
    const result = await sdk.run(agent, input.userQuestion);
    return {
      output: result.finalOutput,
      traceId: result.traceId,
      model,
    };
  },
});
