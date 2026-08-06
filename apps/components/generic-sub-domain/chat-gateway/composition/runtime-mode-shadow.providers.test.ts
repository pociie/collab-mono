import { readFileSync } from 'node:fs';
import type { RuntimeModeUseCases } from '@collab/feature-agent-runtime/composition';
import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  DERIVE_RUNTIME_EXECUTION_PROFILE,
  EVALUATE_RUNTIME_MODE_TRANSITION,
  NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY,
  PREPARE_RUNTIME_MODE_MODEL_EXECUTION,
  type PrepareRuntimeModeModelExecution,
  type PrepareRuntimeModeModelExecutionInput,
  type PreparedRuntimeModeModelExecution,
  type RuntimeModeModelPreparationInput,
  type RuntimeModeModelPreparationReady,
  type RuntimeModeModelPreparationResult,
  type RuntimeModeModelProviderId,
} from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import { RUNTIME_MODE_USE_CASES_COMPOSITION } from './chat-gateway.tokens.js';
import { RUNTIME_MODE_SHADOW_PROVIDERS } from './runtime-mode-shadow.providers.js';

describe('Runtime mode shadow providers', () => {
  it('exposes the Runtime-owned roles in exact order from one private composition bundle', () => {
    const tokens = RUNTIME_MODE_SHADOW_PROVIDERS.map(provider =>
      typeof provider === 'object' && 'provide' in provider ? provider.provide : undefined,
    );
    expect(tokens).toEqual([
      RUNTIME_MODE_USE_CASES_COMPOSITION,
      DERIVE_RUNTIME_EXECUTION_PROFILE,
      PREPARE_RUNTIME_MODE_MODEL_EXECUTION,
      EVALUATE_RUNTIME_MODE_TRANSITION,
      NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY,
    ]);
    for (const token of [
      DERIVE_RUNTIME_EXECUTION_PROFILE,
      PREPARE_RUNTIME_MODE_MODEL_EXECUTION,
      EVALUATE_RUNTIME_MODE_TRANSITION,
      NORMALIZE_RUNTIME_WORKSTREAM_CAPABILITY,
    ]) {
      const provider = RUNTIME_MODE_SHADOW_PROVIDERS.find(
        entry => typeof entry === 'object' && 'provide' in entry && entry.provide === token,
      );
      expect(provider).toMatchObject({ inject: [RUNTIME_MODE_USE_CASES_COMPOSITION] });
    }
  });

  it('aliases the exact prepared-model port identity from the injected singleton', () => {
    const prepareRuntimeModeModelExecution: PrepareRuntimeModeModelExecution = Object.freeze({
      conduct(): never {
        throw new Error('dormant composition alias must not conduct');
      },
    });
    const useCases = Object.freeze({
      prepareRuntimeModeModelExecution,
    }) as RuntimeModeUseCases;
    const provider = RUNTIME_MODE_SHADOW_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === PREPARE_RUNTIME_MODE_MODEL_EXECUTION,
    );

    expect(provider).toBeDefined();
    expect('useFactory' in provider! ? provider.useFactory?.(useCases) : undefined).toBe(
      prepareRuntimeModeModelExecution,
    );
  });

  it('keeps preparation types on the inbound surface without raw owner or catalog imports', () => {
    expectTypeOf<RuntimeModeModelPreparationInput>().toEqualTypeOf<PrepareRuntimeModeModelExecutionInput>();
    expectTypeOf<RuntimeModeModelPreparationResult>().toEqualTypeOf<PreparedRuntimeModeModelExecution>();
    expectTypeOf<
      RuntimeModeModelPreparationReady['providerId']
    >().toEqualTypeOf<RuntimeModeModelProviderId>();

    const portSource = readFileSync(
      new URL('../application/ports/inbound/chat-runtime-use-case-ports.ts', import.meta.url),
      'utf8',
    );
    const providerSource = readFileSync(
      new URL('./runtime-mode-shadow.providers.ts', import.meta.url),
      'utf8',
    );
    const source = `${portSource}\n${providerSource}`;

    expect(source).toContain("from '@collab/feature-agent-runtime/inbound'");
    expect(source).not.toMatch(
      /feature-agent-runtime\/(?:application|domain)|PrepareRuntimeModeModelExecutionUseCase|runtime-mode-model-preparation|RUNTIME_MODE_MODEL_CATALOG|MODEL_CATALOG/u,
    );
  });
});
