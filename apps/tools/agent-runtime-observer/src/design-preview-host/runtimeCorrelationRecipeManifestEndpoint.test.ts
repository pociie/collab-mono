import { describe, expect, it, vi } from 'vitest';
import {
  handleRuntimeCorrelationRecipeManifestRequest,
  RUNTIME_CORRELATION_RECIPE_MANIFEST_PATH,
} from './runtimeCorrelationRecipeManifestEndpoint';
import { RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST } from './runtimeCorrelationRecipeRegistryManifest';

describe('runtime correlation recipe manifest endpoint', () => {
  it('serves the immutable manifest from the read-only GET endpoint', () => {
    const response = responseFixture();
    const next = vi.fn();

    handleRuntimeCorrelationRecipeManifestRequest(
      { method: 'GET', url: `${RUNTIME_CORRELATION_RECIPE_MANIFEST_PATH}?ignored=true` },
      response,
      next,
    );

    expect(next).not.toHaveBeenCalled();
    expect(response.statusCode).toBe(200);
    expect(response.headers).toEqual({
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8',
    });
    expect(JSON.parse(response.body)).toEqual(RUNTIME_CORRELATION_RECIPE_REGISTRY_MANIFEST);
  });

  it('rejects writes and delegates unrelated paths', () => {
    const writeResponse = responseFixture();
    handleRuntimeCorrelationRecipeManifestRequest(
      { method: 'POST', url: RUNTIME_CORRELATION_RECIPE_MANIFEST_PATH },
      writeResponse,
      vi.fn(),
    );
    expect(writeResponse.statusCode).toBe(405);
    expect(writeResponse.headers.Allow).toBe('GET');
    expect(JSON.parse(writeResponse.body)).toEqual({
      error: 'Component recipe registry manifest is read-only.',
    });

    const next = vi.fn();
    handleRuntimeCorrelationRecipeManifestRequest(
      { method: 'GET', url: '/unrelated' },
      responseFixture(),
      next,
    );
    expect(next).toHaveBeenCalledOnce();
  });
});

function responseFixture() {
  return {
    statusCode: 0,
    headers: {} as Record<string, string>,
    body: '',
    setHeader(name: string, value: string) {
      this.headers[name] = value;
    },
    end(body = '') {
      this.body = body;
    },
  };
}
