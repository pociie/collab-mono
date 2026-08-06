import type { ModelConnectionCapability } from '../../../domain/model-connection/model-connection.js';

export type OpenAiImageModelAccessAttestation = Readonly<{
  providerId: 'openai';
  generatorModel: string;
  criticModel?: string;
  availableModels: string[];
  capabilities: ModelConnectionCapability[];
  checkedAt: string;
  revision: string;
}>;

/**
 * Verifies that a credential can retrieve every selected provider model and
 * that each model is compatible with the role supported by the local adapter.
 * This probe must not dispatch an image generation or evaluation request.
 */
export abstract class OpenAiImageModelAccessProbe {
  abstract verify(input: {
    apiKey: string;
    generatorModel: string;
    criticModel?: string;
  }): Promise<OpenAiImageModelAccessAttestation>;
}
