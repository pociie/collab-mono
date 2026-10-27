import { describe, expect, it } from 'vitest';
import {
  DERIVE_RUNTIME_EXECUTION_PROFILE,
  EVALUATE_RUNTIME_MODE_TRANSITION,
  NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY,
  SELECT_OPERATING_SHAPE,
} from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import { RUNTIME_MODE_USE_CASES_COMPOSITION } from './chat-gateway.tokens.js';
import { RUNTIME_MODE_SHADOW_PROVIDERS } from './runtime-mode-shadow.providers.js';

describe('Runtime mode shadow providers', () => {
  it('exposes Runtime-owned mode roles from one composition bundle', () => {
    const tokens = RUNTIME_MODE_SHADOW_PROVIDERS.map(provider =>
      typeof provider === 'object' && 'provide' in provider ? provider.provide : undefined,
    );
    expect(tokens).toEqual([
      RUNTIME_MODE_USE_CASES_COMPOSITION,
      DERIVE_RUNTIME_EXECUTION_PROFILE,
      EVALUATE_RUNTIME_MODE_TRANSITION,
      NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY,
      SELECT_OPERATING_SHAPE,
    ]);
    for (const token of [
      DERIVE_RUNTIME_EXECUTION_PROFILE,
      EVALUATE_RUNTIME_MODE_TRANSITION,
      NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY,
      SELECT_OPERATING_SHAPE,
    ]) {
      const provider = RUNTIME_MODE_SHADOW_PROVIDERS.find(
        entry => typeof entry === 'object' && 'provide' in entry && entry.provide === token,
      );
      expect(provider).toMatchObject({ inject: [RUNTIME_MODE_USE_CASES_COMPOSITION] });
    }
  });
});
