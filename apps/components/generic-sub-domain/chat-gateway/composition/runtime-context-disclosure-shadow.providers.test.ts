import { describe, expect, it } from 'vitest';
import { RUNTIME_CONTEXT_DISCLOSURE_SHADOW_OBSERVER } from './chat-gateway.tokens.js';
import {
  RUNTIME_CONTEXT_DISCLOSURE_SHADOW_PROVIDERS,
  runtimeContextDisclosureShadowEnabled,
} from './runtime-context-disclosure-shadow.providers.js';

describe('runtime context disclosure shadow providers', () => {
  it('enables only the dedicated explicit true values', () => {
    expect(runtimeContextDisclosureShadowEnabled({})).toBe(false);
    expect(
      runtimeContextDisclosureShadowEnabled({
        COLLAB_RUNTIME_CONTEXT_DISCLOSURE_SHADOW: 'false',
      }),
    ).toBe(false);
    expect(
      runtimeContextDisclosureShadowEnabled({
        COLLAB_PROMPT_RUN_SHADOW_MODE: 'true',
      }),
    ).toBe(false);
    expect(
      runtimeContextDisclosureShadowEnabled({
        COLLAB_RUNTIME_CONTEXT_DISCLOSURE_SHADOW: '1',
      }),
    ).toBe(true);
    expect(
      runtimeContextDisclosureShadowEnabled({
        COLLAB_RUNTIME_CONTEXT_DISCLOSURE_SHADOW: ' TRUE ',
      }),
    ).toBe(true);
  });

  it('registers one private observer provider', () => {
    expect(RUNTIME_CONTEXT_DISCLOSURE_SHADOW_PROVIDERS).toHaveLength(1);
    expect(RUNTIME_CONTEXT_DISCLOSURE_SHADOW_PROVIDERS[0]).toMatchObject({
      provide: RUNTIME_CONTEXT_DISCLOSURE_SHADOW_OBSERVER,
    });
  });
});
