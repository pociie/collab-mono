import { describe, expect, it, vi } from 'vitest';
import { DECIDE_CONVERSATION_PURPOSE } from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import { DERIVE_RUNTIME_EXECUTION_PROFILE } from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import { PROMPT_RUN_SHADOW_CAPABILITY_READER } from '../application/ports/outbound/run/prompt-run-shadow-capability-reader.js';
import { PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER } from '../application/ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
import type { PromptRunShadowModeRunCancellationChallenge } from '../application/ports/outbound/run/prompt-run-shadow-mode-binding-registry.js';
import { PROMPT_RUN_SHADOW_POSTURE_READER } from '../application/ports/outbound/run/prompt-run-shadow-posture-reader.js';
import { RUN_STORE, type RunStore } from '../application/ports/outbound/run/run-store.js';
import { PROMPT_RUN_SHADOW_WORKSTREAM_READER } from '../application/ports/outbound/run/prompt-run-shadow-workstream-reader.js';
import { PROMPT_RUN_TRUSTED_SHADOW_MODE_READER } from '../application/ports/outbound/run/prompt-run-trusted-shadow-mode-reader.js';
import {
  PromptRunShadowModeContinuationReadiness,
  PromptRunShadowModeReadiness,
} from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-readiness.js';
import { PromptRunShadowModeTransitionAuthorizer } from '../application/use-cases/chat-prompt/prompt-run/readiness/prompt-run-shadow-mode-transition-authorizer.js';
import { PromptRunShadowModeBindingLifetimeOwner } from '../application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-binding-lifetime-owner.js';
import { PromptRunShadowModeRunCancellationAuthority } from '../application/use-cases/chat-prompt/prompt-run/lifetime/prompt-run-shadow-mode-run-cancellation-authority.js';
import { NegotiationResolutionWorkflowService } from '../application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.js';
import {
  InMemoryPromptRunShadowModeBindingRegistry,
  InMemoryPromptRunShadowModeBindingSeedAuthority,
} from '../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.js';
import { CHAT_PROMPT_CLIENT_PUBLISHER } from '../application/ports/outbound/publisher/chat-prompt-client-publisher.js';
import { CONVERSATION_MODULE_PROVIDERS } from './conversation-module.providers.js';
import { COORDINATION_PROVIDERS } from './coordination.providers.js';
import { GATE_ENFORCEMENT_POSTURE_MAPPER } from './gate-enforcement.providers.js';
import {
  PROMPT_RUN_SHADOW_MODE_BINDING_REGISTRY,
  PROMPT_RUN_SHADOW_MODE_BINDING_KERNEL,
  PROMPT_RUN_SHADOW_MODE_BINDING_SEED_AUTHORITY,
  PROMPT_RUN_SHADOW_MODE_BINDING_SEED_CLAIMANT,
  PROMPT_RUN_SHADOW_MODE_BINDING_SEED_ISSUER,
  PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_AUTHORITY,
  PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_CLAIMANT,
  PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_ISSUER,
  PROMPT_RUN_SHADOW_MODE_PREPARED_SUCCESSOR_AUTHORITY,
  PROMPT_RUN_SHADOW_MODE_PREPARED_SUCCESSOR_CLAIMANT,
  PROMPT_RUN_SHADOW_MODE_OBSERVER,
  PROMPT_RUN_SHADOW_MODE_RESERVATION_CHALLENGE_ISSUER,
  PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_AUTHORITY,
  PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CHALLENGE_ISSUER,
  PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CLAIMANT,
  PROMPT_RUN_SHADOW_MODE_TRANSITION_RECEIPT_ISSUER,
} from './chat-gateway.tokens.js';
import {
  PROMPT_RUN_SHADOW_MODE_ENVIRONMENT,
  PROMPT_RUN_SHADOW_PROVIDERS,
  selectPromptRunShadowModeObserver,
} from './prompt-run-shadow.providers.js';

function providerFor(token: unknown) {
  const provider = PROMPT_RUN_SHADOW_PROVIDERS.find(
    entry => typeof entry === 'object' && 'provide' in entry && entry.provide === token,
  );
  if (!provider || typeof provider !== 'object') throw new Error('provider missing');
  return provider;
}

describe('Prompt run shadow providers', () => {
  it('binds Conversation purpose and the complete private readiness graph', () => {
    expect(
      CONVERSATION_MODULE_PROVIDERS.some(
        provider =>
          typeof provider === 'object' &&
          'provide' in provider &&
          provider.provide === DECIDE_CONVERSATION_PURPOSE,
      ),
    ).toBe(true);
    expect(providerFor(PromptRunShadowModeReadiness)).toMatchObject({
      inject: [
        DECIDE_CONVERSATION_PURPOSE,
        DERIVE_RUNTIME_EXECUTION_PROFILE,
        PROMPT_RUN_TRUSTED_SHADOW_MODE_READER,
        PROMPT_RUN_SHADOW_WORKSTREAM_READER,
        PROMPT_RUN_SHADOW_CAPABILITY_READER,
        PROMPT_RUN_SHADOW_POSTURE_READER,
        PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER,
        PROMPT_RUN_SHADOW_MODE_BINDING_SEED_ISSUER,
      ],
    });
    expect(providerFor(PROMPT_RUN_SHADOW_MODE_OBSERVER)).toMatchObject({
      inject: [PromptRunShadowModeReadiness, PROMPT_RUN_SHADOW_MODE_ENVIRONMENT],
      useFactory: selectPromptRunShadowModeObserver,
    });
    expect(providerFor(PROMPT_RUN_SHADOW_MODE_BINDING_REGISTRY)).toMatchObject({
      provide: PROMPT_RUN_SHADOW_MODE_BINDING_REGISTRY,
      inject: [PROMPT_RUN_SHADOW_MODE_BINDING_KERNEL],
      useFactory: expect.any(Function),
    });
    expect(providerFor(PROMPT_RUN_SHADOW_MODE_BINDING_KERNEL)).toMatchObject({
      inject: [PROMPT_RUN_SHADOW_MODE_BINDING_SEED_CLAIMANT],
    });
    expect(providerFor(PROMPT_RUN_SHADOW_MODE_BINDING_SEED_ISSUER)).toMatchObject({
      inject: [PROMPT_RUN_SHADOW_MODE_BINDING_SEED_AUTHORITY],
    });
    expect(providerFor(PROMPT_RUN_SHADOW_MODE_BINDING_SEED_CLAIMANT)).toMatchObject({
      inject: [PROMPT_RUN_SHADOW_MODE_BINDING_SEED_AUTHORITY],
    });
    expect(providerFor(PROMPT_RUN_SHADOW_MODE_PREPARED_SUCCESSOR_CLAIMANT)).toMatchObject({
      inject: [PROMPT_RUN_SHADOW_MODE_PREPARED_SUCCESSOR_AUTHORITY],
    });
    expect(
      PROMPT_RUN_SHADOW_PROVIDERS.filter(
        provider =>
          typeof provider === 'object' &&
          'provide' in provider &&
          provider.provide === PROMPT_RUN_SHADOW_MODE_BINDING_REGISTRY,
      ),
    ).toHaveLength(1);
    const kernelProvider = providerFor(PROMPT_RUN_SHADOW_MODE_BINDING_KERNEL);
    const bindingProvider = providerFor(PROMPT_RUN_SHADOW_MODE_BINDING_REGISTRY);
    if (
      !('useFactory' in kernelProvider) ||
      typeof kernelProvider.useFactory !== 'function' ||
      !('useFactory' in bindingProvider) ||
      typeof bindingProvider.useFactory !== 'function'
    ) {
      throw new Error('binding kernel factory missing');
    }
    const authority = new InMemoryPromptRunShadowModeBindingSeedAuthority();
    const kernel = kernelProvider.useFactory(authority);
    expect(kernel).toBeInstanceOf(InMemoryPromptRunShadowModeBindingRegistry);
    const publicRegistry = bindingProvider.useFactory(kernel) as Record<string, unknown>;
    expect(publicRegistry).not.toHaveProperty('issue');
    expect(Object.isFrozen(publicRegistry)).toBe(true);
    expect(
      PROMPT_RUN_SHADOW_PROVIDERS.some(
        provider =>
          typeof provider === 'object' &&
          'inject' in provider &&
          Array.isArray(provider.inject) &&
          provider.inject.includes(PROMPT_RUN_SHADOW_MODE_TRANSITION_RECEIPT_ISSUER),
      ),
    ).toBe(false);
    expect(providerFor(PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_ISSUER)).toMatchObject({
      inject: [PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_AUTHORITY],
    });
    expect(providerFor(PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_CLAIMANT)).toMatchObject({
      inject: [PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_AUTHORITY],
    });
    expect(
      PROMPT_RUN_SHADOW_PROVIDERS.some(
        provider =>
          typeof provider === 'object' &&
          'inject' in provider &&
          Array.isArray(provider.inject) &&
          provider.inject.includes(PromptRunShadowModeContinuationReadiness) &&
          provider.provide !== PromptRunShadowModeContinuationReadiness,
      ),
    ).toBe(false);
  });

  it('keeps B2-A reservation and continuation transfer dormant in production composition', () => {
    const negotiationResolutionProvider = COORDINATION_PROVIDERS.find(
      provider =>
        typeof provider === 'object' &&
        'provide' in provider &&
        provider.provide === NegotiationResolutionWorkflowService,
    );

    expect(negotiationResolutionProvider).toMatchObject({
      inject: [CHAT_PROMPT_CLIENT_PUBLISHER],
      useFactory: expect.any(Function),
    });
    if (
      !negotiationResolutionProvider ||
      typeof negotiationResolutionProvider !== 'object' ||
      !('useFactory' in negotiationResolutionProvider) ||
      typeof negotiationResolutionProvider.useFactory !== 'function'
    ) {
      throw new Error('negotiation resolution factory missing');
    }
    expect(negotiationResolutionProvider.useFactory).toHaveLength(1);
    expect(negotiationResolutionProvider.useFactory({} as never)).toBeInstanceOf(
      NegotiationResolutionWorkflowService,
    );

    const injectedByCoordination =
      'inject' in negotiationResolutionProvider &&
      Array.isArray(negotiationResolutionProvider.inject)
        ? negotiationResolutionProvider.inject
        : [];
    expect(injectedByCoordination).not.toContain(PromptRunShadowModeBindingLifetimeOwner);
    expect(injectedByCoordination).not.toContain(PROMPT_RUN_SHADOW_MODE_BINDING_REGISTRY);
    expect(injectedByCoordination).not.toContain(
      PROMPT_RUN_SHADOW_MODE_RESERVATION_CHALLENGE_ISSUER,
    );
    expect(injectedByCoordination).not.toContain(PROMPT_RUN_SHADOW_MODE_TRANSITION_RECEIPT_ISSUER);
    expect(injectedByCoordination).not.toContain(PromptRunShadowModeContinuationReadiness);
    expect(injectedByCoordination).not.toContain(PromptRunShadowModeTransitionAuthorizer);

    expect(
      PROMPT_RUN_SHADOW_PROVIDERS.some(
        provider =>
          typeof provider === 'object' &&
          'provide' in provider &&
          provider.provide === PromptRunShadowModeTransitionAuthorizer,
      ),
    ).toBe(false);
    expect(
      PROMPT_RUN_SHADOW_PROVIDERS.filter(
        provider =>
          typeof provider === 'object' &&
          'provide' in provider &&
          'inject' in provider &&
          Array.isArray(provider.inject) &&
          provider.inject.includes(PROMPT_RUN_SHADOW_MODE_BINDING_REGISTRY),
      ).map(provider => ('provide' in provider ? provider.provide : undefined)),
    ).toEqual([PromptRunShadowModeBindingLifetimeOwner]);
    for (const dormantToken of [
      PROMPT_RUN_SHADOW_MODE_RESERVATION_CHALLENGE_ISSUER,
      PROMPT_RUN_SHADOW_MODE_TRANSITION_RECEIPT_ISSUER,
      PromptRunShadowModeContinuationReadiness,
    ]) {
      expect(
        PROMPT_RUN_SHADOW_PROVIDERS.some(
          provider =>
            typeof provider === 'object' &&
            'provide' in provider &&
            provider.provide !== dormantToken &&
            'inject' in provider &&
            Array.isArray(provider.inject) &&
            provider.inject.includes(dormantToken),
        ),
      ).toBe(false);
    }
  });

  it('provides frozen run-cancellation facets over one read-only singleton', () => {
    const authorityProvider = providerFor(PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_AUTHORITY);
    const issuerProvider = providerFor(PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CHALLENGE_ISSUER);
    const claimantProvider = providerFor(PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CLAIMANT);
    expect(authorityProvider).toMatchObject({ inject: [RUN_STORE] });
    expect(issuerProvider).toMatchObject({
      inject: [PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_AUTHORITY],
    });
    expect(claimantProvider).toMatchObject({
      inject: [PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_AUTHORITY],
    });
    if (
      !('useFactory' in authorityProvider) ||
      typeof authorityProvider.useFactory !== 'function' ||
      !('useFactory' in issuerProvider) ||
      typeof issuerProvider.useFactory !== 'function' ||
      !('useFactory' in claimantProvider) ||
      typeof claimantProvider.useFactory !== 'function'
    ) {
      throw new Error('run cancellation provider factory missing');
    }

    const accessedStoreMembers: PropertyKey[] = [];
    const store = new Proxy(
      {
        getOrchestratorRun: vi.fn(),
        getSubAgentRun: vi.fn(),
        isCancelled: vi.fn(),
      } as unknown as RunStore,
      {
        get(target, property, receiver) {
          accessedStoreMembers.push(property);
          return Reflect.get(target, property, receiver);
        },
      },
    );
    const authority = authorityProvider.useFactory(store);
    expect(authority).toBeInstanceOf(PromptRunShadowModeRunCancellationAuthority);
    expect(accessedStoreMembers).toEqual(['getOrchestratorRun', 'getSubAgentRun', 'isCancelled']);
    const privateRuns = Reflect.get(authority as object, 'runs') as Record<string, unknown>;
    expect(privateRuns).not.toBe(store);
    expect(Object.isFrozen(privateRuns)).toBe(true);
    expect(Object.keys(privateRuns)).toEqual([
      'getOrchestratorRun',
      'getSubAgentRun',
      'isCancelled',
    ]);

    const challenge = Object.freeze({}) as PromptRunShadowModeRunCancellationChallenge;
    const boundReceivers: unknown[] = [];
    const fakeSingleton = {
      issue(this: unknown) {
        boundReceivers.push(this);
        return challenge;
      },
      evaluate<T>(
        this: unknown,
        _challenge: unknown,
        _expected: unknown,
        accept: (facts: {
          readonly cancellationChecked: true;
          readonly successorOrchestratorRunId: string;
        }) => T,
      ): T {
        boundReceivers.push(this);
        return accept(
          Object.freeze({
            cancellationChecked: true,
            successorOrchestratorRunId: 'successor-one',
          }),
        );
      },
    } as unknown as PromptRunShadowModeRunCancellationAuthority;
    const issuer = issuerProvider.useFactory(fakeSingleton) as {
      issue(input: unknown): PromptRunShadowModeRunCancellationChallenge;
    };
    const claimant = claimantProvider.useFactory(fakeSingleton) as {
      evaluate<T>(
        challenge: PromptRunShadowModeRunCancellationChallenge,
        expected: unknown,
        accept: (facts: unknown) => T,
      ): T;
    };

    expect(Object.isFrozen(issuer)).toBe(true);
    expect(Object.isFrozen(claimant)).toBe(true);
    expect(Object.keys(issuer)).toEqual(['issue']);
    expect(Object.keys(claimant)).toEqual(['evaluate']);
    expect(issuer.issue({})).toBe(challenge);
    expect(claimant.evaluate(challenge, {}, () => 'checked')).toBe('checked');
    expect(boundReceivers).toEqual([fakeSingleton, fakeSingleton]);
  });

  it('keeps run-cancellation issue/evaluate and transition consumption production-dormant', () => {
    expect(
      PROMPT_RUN_SHADOW_PROVIDERS.filter(
        provider =>
          typeof provider === 'object' &&
          'inject' in provider &&
          Array.isArray(provider.inject) &&
          provider.inject.includes(PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_AUTHORITY),
      ).map(provider => ('provide' in provider ? provider.provide : undefined)),
    ).toEqual([
      PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CHALLENGE_ISSUER,
      PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CLAIMANT,
    ]);

    for (const dormantFacet of [
      PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CHALLENGE_ISSUER,
      PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CLAIMANT,
    ]) {
      expect(
        PROMPT_RUN_SHADOW_PROVIDERS.some(
          provider =>
            typeof provider === 'object' &&
            'inject' in provider &&
            Array.isArray(provider.inject) &&
            provider.inject.includes(dormantFacet),
        ),
      ).toBe(false);
    }
    expect(
      PROMPT_RUN_SHADOW_PROVIDERS.some(
        provider =>
          typeof provider === 'object' &&
          'provide' in provider &&
          provider.provide === PromptRunShadowModeTransitionAuthorizer,
      ),
    ).toBe(false);
    expect(
      PROMPT_RUN_SHADOW_PROVIDERS.filter(
        provider =>
          typeof provider === 'object' &&
          'provide' in provider &&
          'inject' in provider &&
          Array.isArray(provider.inject) &&
          provider.inject.includes(PROMPT_RUN_SHADOW_MODE_BINDING_REGISTRY),
      ).map(provider => ('provide' in provider ? provider.provide : undefined)),
    ).toEqual([PromptRunShadowModeBindingLifetimeOwner]);
  });

  it('selects the real observer by default and a frozen no-op for disabled or invalid settings', () => {
    const observe = vi.fn();
    const readiness = { observe } as unknown as PromptRunShadowModeReadiness;

    expect(selectPromptRunShadowModeObserver(readiness, {})).toBe(readiness);
    expect(
      selectPromptRunShadowModeObserver(readiness, {
        COLLAB_PROMPT_RUN_SHADOW_MODE: 'enabled',
      }),
    ).toBe(readiness);

    for (const setting of ['disabled', 'true', 'ENABLED', 'unexpected']) {
      const observer = selectPromptRunShadowModeObserver(readiness, {
        COLLAB_PROMPT_RUN_SHADOW_MODE: setting,
      });
      expect(observer).not.toBe(readiness);
      expect(Object.isFrozen(observer)).toBe(true);
      expect(observer.observe({} as never)).toBeUndefined();
    }
    expect(observe).not.toHaveBeenCalled();
  });

  it('keeps trusted mode, workstream, and capability evidence empty by default', () => {
    for (const token of [
      PROMPT_RUN_TRUSTED_SHADOW_MODE_READER,
      PROMPT_RUN_SHADOW_WORKSTREAM_READER,
      PROMPT_RUN_SHADOW_CAPABILITY_READER,
    ]) {
      const provider = providerFor(token);
      if (!('useFactory' in provider) || typeof provider.useFactory !== 'function') {
        throw new Error('reader factory missing');
      }
      const reader = provider.useFactory() as { read(input: unknown): unknown };
      const value = reader.read({ requestRefId: 'req-1' });
      expect(value).toEqual(token === PROMPT_RUN_TRUSTED_SHADOW_MODE_READER ? undefined : []);
    }
  });

  it('projects only the current gate posture enum without authority material', () => {
    const provider = providerFor(PROMPT_RUN_SHADOW_POSTURE_READER);
    if (!('useFactory' in provider) || typeof provider.useFactory !== 'function') {
      throw new Error('posture factory missing');
    }
    const map = vi.fn(() => ({
      runtimePosture: {
        mode: 'development_open' as const,
        activation: { approvedWorkspaceRoots: ['/private/workspace'], actor: 'secret' },
      },
    }));
    const reader = provider.useFactory({ map }) as { read(input: unknown): unknown };

    expect(
      reader.read({ requestRefId: 'req-1', candidateWorkspacePath: '/private/workspace' }),
    ).toBe('development_open');
    expect(map).toHaveBeenCalledWith({
      ownerModule: 'agent-runtime',
      requestRefId: 'req-1',
      workspaceRoot: '/private/workspace',
    });
    expect(provider).toMatchObject({ inject: [GATE_ENFORCEMENT_POSTURE_MAPPER] });
  });
});
