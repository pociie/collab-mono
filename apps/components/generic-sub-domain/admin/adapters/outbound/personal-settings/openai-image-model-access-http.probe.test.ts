import { describe, expect, it, vi } from 'vitest';
import { OpenAiImageModelAccessHttpProbe } from './openai-image-model-access-http.probe.js';

describe('OpenAiImageModelAccessHttpProbe', () => {
  it('attests only account-accessible models without dispatching a generation request', async () => {
    const fetchFn = vi.fn(async (url: string | URL | Request) => {
      const model = decodeURIComponent(String(url).split('/').at(-1) ?? '');
      return new Response(JSON.stringify({ id: model, object: 'model', owned_by: 'openai' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    const probe = new OpenAiImageModelAccessHttpProbe(
      fetchFn as typeof fetch,
      'https://provider.test/v1/models',
    );

    const attestation = await probe.verify({
      apiKey: 'sentinel-secret',
      generatorModel: 'gpt-image-2',
      criticModel: 'gpt-5.6',
    });

    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(fetchFn.mock.calls.every(call => String(call[0]).includes('/models/'))).toBe(true);
    expect(attestation).toMatchObject({
      generatorModel: 'gpt-image-2',
      criticModel: 'gpt-5.6',
      availableModels: ['gpt-image-2', 'gpt-5.6'],
      capabilities: ['image.generate', 'image.edit', 'image.evaluate'],
    });
    expect(JSON.stringify(attestation)).not.toContain('sentinel-secret');
  });

  it('rejects a non-image generator before any provider request', async () => {
    const fetchFn = vi.fn();
    const probe = new OpenAiImageModelAccessHttpProbe(fetchFn as typeof fetch);
    await expect(probe.verify({ apiKey: 'secret', generatorModel: 'gpt-5.6' })).rejects.toThrow(
      /GPT Image model/u,
    );
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('rejects a direct image model in the Responses vision critic role', async () => {
    const fetchFn = vi.fn();
    const probe = new OpenAiImageModelAccessHttpProbe(fetchFn as typeof fetch);
    await expect(
      probe.verify({
        apiKey: 'secret',
        generatorModel: 'gpt-image-2',
        criticModel: 'gpt-image-2',
      }),
    ).rejects.toThrow(/Responses API model/u);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('does not expose provider response bodies when credential access is rejected', async () => {
    const fetchFn = vi.fn(
      async () => new Response('{"error":{"message":"sentinel-provider-detail"}}', { status: 401 }),
    );
    const probe = new OpenAiImageModelAccessHttpProbe(fetchFn as typeof fetch);
    await expect(
      probe.verify({ apiKey: 'sentinel-secret', generatorModel: 'gpt-image-2' }),
    ).rejects.not.toThrow(/sentinel/u);
  });
});
