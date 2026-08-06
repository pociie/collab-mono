import { describe, expect, it } from 'vitest';
import { configuredOpenAIImageGenerationPort } from './openai-images-http-adapter.js';
import { configuredOpenAIImageQualityCriticPort } from './openai-responses-image-quality-critic.js';

describe('OpenAI image provider composition', () => {
  it('can opt the generator and vision critic into one runtime without sharing model settings', async () => {
    const env = {
      COLLAB_DESIGN_EDITOR_IMAGE_PROVIDER: 'openai',
      COLLAB_DESIGN_EDITOR_IMAGE_MODEL: 'explicit-image-model',
      COLLAB_DESIGN_EDITOR_IMAGE_COST_PER_CANDIDATE_MINOR: '1',
      COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_PROVIDER: 'openai',
      COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_MODEL: 'explicit-vision-model',
      COLLAB_DESIGN_EDITOR_IMAGE_CRITIC_COST_PER_EVALUATION_MINOR: '2',
      OPENAI_API_KEY: 'test-key',
    };
    const generator = configuredOpenAIImageGenerationPort({
      env,
      stagingRoot: '/tmp/not-used-by-capability',
    });
    const critic = configuredOpenAIImageQualityCriticPort({
      env,
      artifactRoot: '/tmp/not-used-by-capability',
    });

    await expect(generator.capability()).resolves.toMatchObject({
      status: 'available',
      providerId: 'openai-images',
      modelIds: ['explicit-image-model'],
    });
    await expect(critic.capability()).resolves.toMatchObject({
      status: 'available',
      providerId: 'openai-responses-vision',
      modelId: 'explicit-vision-model',
    });
  });
});
