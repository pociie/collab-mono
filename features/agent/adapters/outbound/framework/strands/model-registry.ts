import { BedrockModel } from '@strands-agents/sdk';
import { OpenAIModel } from '@strands-agents/sdk/models/openai';
import type { StrandsModelConfig } from './types.js';

export const resolveModel = (config: StrandsModelConfig): BedrockModel | OpenAIModel => {
  if (config.provider === 'bedrock') {
    return new BedrockModel({
      ...(config.region    ? { region:    config.region }    : {}),
      ...(config.maxTokens ? { maxTokens: config.maxTokens } : {}),
      modelId: config.modelId,
    });
  }
  // openai provider: OPENAI_API_KEY 환경변수 사용
  return new OpenAIModel({ api: 'chat' });
};
