import type { Provider } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DECIDE_CONVERSATION_PURPOSE } from '../application/ports/inbound/chat-conversation-use-case-ports.js';
import {
  DERIVE_RUNTIME_EXECUTION_PROFILE,
  EVALUATE_RUNTIME_MODE_TRANSITION,
} from '../application/ports/inbound/chat-runtime-use-case-ports.js';
import { PROMPT_RUN_SHADOW_CAPABILITY_READER } from '../application/ports/outbound/run/prompt-run-shadow-capability-reader.js';
import {
  PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER,
  PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER,
} from '../application/ports/outbound/run/prompt-run-shadow-mode-observation-recorder.js';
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
import { ChatPromptWorkflowService } from '../application/use-cases/chat-prompt/chat-prompt-workflow.service.js';
import { PromptRunShadowModeContinuationTransferCoordinator } from '../application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-continuation-transfer-coordinator.js';
import { PromptRunShadowModePreparedSuccessorOwner } from '../application/use-cases/chat-prompt/prompt-run/context/prompt-run-shadow-mode-prepared-successor.js';
import { PromptRunSubmissionWorkflows } from '../application/use-cases/chat-prompt/prompt-run/submission/prompt-run-submission-workflows.service.js';
import { NegotiationResolutionWorkflowService } from '../application/use-cases/negotiation/resolution/negotiation-resolution-workflow.service.js';
import {
  InMemoryPromptRunShadowModeBindingRegistry,
  InMemoryPromptRunShadowModeBindingSeedAuthority,
} from '../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-binding-registry.js';
import { InMemoryPromptRunShadowModePreparedSuccessorAuthority } from '../adapters/outbound/memory/in-memory-prompt-run-shadow-mode-prepared-successor-authority.js';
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
  PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_READER,
  PROMPT_RUN_SHADOW_MODE_ENVIRONMENT,
  PROMPT_RUN_SHADOW_PROVIDERS,
  selectPromptRunShadowModeObserver,
} from './prompt-run-shadow.providers.js';
import { PROMPT_RUN_SUBMISSION_PROVIDERS } from './prompt-run-submission.providers.js';
import { PROMPT_RUN_WORKFLOW_PROVIDERS } from './prompt-run-workflow.providers.js';

function providerForIn(providers: readonly Provider[], token: unknown) {
  const provider = providers.find(
    entry => typeof entry === 'object' && 'provide' in entry && entry.provide === token,
  );
  if (!provider || typeof provider !== 'object') throw new Error('provider missing');
  return provider;
}

function providerFor(token: unknown) {
  return providerForIn(PROMPT_RUN_SHADOW_PROVIDERS, token);
}

describe('Prompt run shadow providers', () => {
  it('defaults private Agent Runtime decision evidence to explicit unknown facts', () => {
    const provider = providerFor(PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_READER);
    if (!('useFactory' in provider) || typeof provider.useFactory !== 'function') {
      throw new Error('model decision evidence reader factory missing');
    }
    const reader = provider.useFactory();

    expect(reader.read({ requestRefId: 'req-unavailable' })).toEqual({
      status: 'unavailable',
      reason: 'missing_projection',
      decisionRef: 'unknown',
      qualityClass: 'unknown',
      canonicalReasoningEffort: 'unknown',
      narrowingOutcome: 'unknown',
      budgetOutcome: 'unknown',
      authorityEffect: 'none',
    });
    expect(Object.isFrozen(reader)).toBe(true);
    expect(Object.isFrozen(reader.read({ requestRefId: 'req-unavailable' }))).toBe(true);
  });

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
        PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_READER,
        PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER,
      ],
    });
    expect(providerFor(PROMPT_RUN_SHADOW_MODE_OBSERVER)).toMatchObject({
      inject: [PromptRunShadowModeReadiness, PROMPT_RUN_SHADOW_MODE_ENVIRONMENT],
      useFactory: selectPromptRunShadowModeObserver,
    });
    expect(providerFor(PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER)).toMatchObject({
      provide: PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER,
      useExisting: PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER,
    });
    expect(providerFor(PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_READER)).toMatchObject({
      provide: PROMPT_RUN_AGENT_RUNTIME_MODEL_DECISION_EVIDENCE_READER,
      useFactory: expect.any(Function),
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
      PROMPT_RUN_SHADOW_PROVIDERS.filter(
        provider =>
          typeof provider === 'object' &&
          'inject' in provider &&
          Array.isArray(provider.inject) &&
          provider.inject.includes(PROMPT_RUN_SHADOW_MODE_TRANSITION_RECEIPT_ISSUER),
      ).map(provider => ('provide' in provider ? provider.provide : undefined)),
    ).toEqual([PromptRunShadowModeTransitionAuthorizer]);
    expect(providerFor(PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_ISSUER)).toMatchObject({
      inject: [PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_AUTHORITY],
    });
    expect(providerFor(PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_CLAIMANT)).toMatchObject({
      inject: [PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_AUTHORITY],
    });
  });

  it('provides one transfer coordinator over an issuer-only prepared-successor owner', () => {
    const preparedOwnerProvider = providerFor(PromptRunShadowModePreparedSuccessorOwner);
    const transferProvider = providerFor(PromptRunShadowModeContinuationTransferCoordinator);
    expect(preparedOwnerProvider).toMatchObject({
      inject: [PROMPT_RUN_SHADOW_MODE_PREPARED_SUCCESSOR_AUTHORITY],
    });
    expect(transferProvider).toMatchObject({
      inject: [
        PromptRunShadowModeBindingLifetimeOwner,
        PromptRunShadowModePreparedSuccessorOwner,
        PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CHALLENGE_ISSUER,
        PromptRunShadowModeTransitionAuthorizer,
      ],
    });
    expect(
      PROMPT_RUN_SHADOW_PROVIDERS.filter(
        provider =>
          typeof provider === 'object' &&
          'provide' in provider &&
          provider.provide === PromptRunShadowModeContinuationTransferCoordinator,
      ),
    ).toHaveLength(1);
    if (
      !('useFactory' in preparedOwnerProvider) ||
      typeof preparedOwnerProvider.useFactory !== 'function' ||
      !('useFactory' in transferProvider) ||
      typeof transferProvider.useFactory !== 'function'
    ) {
      throw new Error('transfer foundation factory missing');
    }

    const preparedAuthority = new InMemoryPromptRunShadowModePreparedSuccessorAuthority();
    const preparedOwner = preparedOwnerProvider.useFactory(preparedAuthority);
    const issuer = Reflect.get(preparedOwner as object, 'issuer') as Record<string, unknown>;
    expect(Object.isFrozen(issuer)).toBe(true);
    expect(Object.keys(issuer)).toEqual(['issue']);
    expect(issuer).not.toHaveProperty('claim');

    const lifetimeOwner = {
      reserveForContinuation: vi.fn(),
      claimReservedContinuation: vi.fn(),
      consumeReservedContinuation: vi.fn(),
      abandonReservedContinuation: vi.fn(),
    } as unknown as PromptRunShadowModeBindingLifetimeOwner;
    const cancellationIssuer = Object.freeze({ issue: vi.fn() });
    const authorizer = Object.create(
      PromptRunShadowModeTransitionAuthorizer.prototype,
    ) as PromptRunShadowModeTransitionAuthorizer;
    const transfer = transferProvider.useFactory(
      lifetimeOwner,
      preparedOwner,
      cancellationIssuer,
      authorizer,
    );
    expect(transfer).toBeInstanceOf(PromptRunShadowModeContinuationTransferCoordinator);
    expect(Reflect.get(transfer, 'lifetimeOwner')).toBe(lifetimeOwner);
    expect(Reflect.get(transfer, 'preparedOwner')).toBe(preparedOwner);
    expect(Reflect.get(transfer, 'runCancellationChallengeIssuer')).toBe(cancellationIssuer);
    expect(Reflect.get(transfer, 'transitionAuthorizer')).toBe(authorizer);
  });

  it('keeps continuation transfer out of the effective prompt workflow', () => {
    const negotiationProvider = providerForIn(
      COORDINATION_PROVIDERS,
      NegotiationResolutionWorkflowService,
    );
    const workflowProvider = providerForIn(
      PROMPT_RUN_WORKFLOW_PROVIDERS,
      ChatPromptWorkflowService,
    );
    const submissionProvider = providerForIn(
      PROMPT_RUN_SUBMISSION_PROVIDERS,
      PromptRunSubmissionWorkflows,
    );
    expect(negotiationProvider).toMatchObject({
      inject: [CHAT_PROMPT_CLIENT_PUBLISHER, PromptRunShadowModeContinuationTransferCoordinator],
    });
    expect(workflowProvider).toMatchObject({
      inject: [CHAT_PROMPT_CLIENT_PUBLISHER, PromptRunSubmissionWorkflows],
    });
    expect('inject' in submissionProvider ? submissionProvider.inject : []).toEqual(
      expect.arrayContaining([
        PromptRunShadowModeContinuationTransferCoordinator,
        PromptRunShadowModeContinuationReadiness,
        PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER,
      ]),
    );
    if (
      !('useFactory' in negotiationProvider) ||
      typeof negotiationProvider.useFactory !== 'function' ||
      !('useFactory' in workflowProvider) ||
      typeof workflowProvider.useFactory !== 'function' ||
      !('useFactory' in submissionProvider) ||
      typeof submissionProvider.useFactory !== 'function' ||
      !('inject' in submissionProvider) ||
      !Array.isArray(submissionProvider.inject)
    ) {
      throw new Error('B2-B3 consumer factory missing');
    }

    const transfer = Object.create(
      PromptRunShadowModeContinuationTransferCoordinator.prototype,
    ) as PromptRunShadowModeContinuationTransferCoordinator;
    const continuationReadiness = Object.create(
      PromptRunShadowModeContinuationReadiness.prototype,
    ) as PromptRunShadowModeContinuationReadiness;
    const legacyAutoRouteObserver = { observe: vi.fn() };
    const negotiation = negotiationProvider.useFactory({} as never, transfer);
    const submissions = {} as PromptRunSubmissionWorkflows;
    const workflow = workflowProvider.useFactory({} as never, submissions, transfer);
    const submissionDependencies = submissionProvider.inject.map(token => {
      if (token === PromptRunShadowModeContinuationTransferCoordinator) return transfer;
      if (token === PromptRunShadowModeContinuationReadiness) return continuationReadiness;
      if (token === PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER) {
        return legacyAutoRouteObserver;
      }
      return {};
    });
    const submissionWorkflows = submissionProvider.useFactory(...submissionDependencies);
    const collaborations = Reflect.get(submissionWorkflows as object, 'collaborations') as object;
    const groups = Reflect.get(collaborations, 'groups') as Record<string, unknown>;

    expect(Reflect.get(negotiation as object, 'continuationReservation')).toBe(transfer);
    expect(Reflect.get(workflow as object, 'continuationTransfers')).toBeUndefined();
    expect(groups.continuationTransfer).toBe(transfer);
    expect(groups.continuationReadiness).toBe(continuationReadiness);
    expect(Reflect.get(groups.routeExecution as object, 'input').legacyAutoRouteObserver).toBe(
      legacyAutoRouteObserver,
    );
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

  it('atomically activates only the B2-C proof-to-consume provider graph', () => {
    const productionProviders = [
      ...PROMPT_RUN_SHADOW_PROVIDERS,
      ...COORDINATION_PROVIDERS,
      ...PROMPT_RUN_WORKFLOW_PROVIDERS,
      ...PROMPT_RUN_SUBMISSION_PROVIDERS,
    ];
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

    const authorizerProvider = providerFor(PromptRunShadowModeTransitionAuthorizer);
    const lifetimeProvider = providerFor(PromptRunShadowModeBindingLifetimeOwner);
    const transferProvider = providerFor(PromptRunShadowModeContinuationTransferCoordinator);
    if (
      !('useFactory' in authorizerProvider) ||
      typeof authorizerProvider.useFactory !== 'function' ||
      !('useFactory' in lifetimeProvider) ||
      typeof lifetimeProvider.useFactory !== 'function'
    ) {
      throw new Error('B2-C provider factory missing');
    }
    const evaluator = Object.freeze({ conduct: vi.fn() });
    const freshClaimant = Object.freeze({ claim: vi.fn() });
    const cancellationClaimant = Object.freeze({ evaluate: vi.fn() });
    const receiptIssuer = Object.freeze({ issue: vi.fn() });
    const authorizer = authorizerProvider.useFactory(
      evaluator,
      freshClaimant,
      cancellationClaimant,
      receiptIssuer,
    ) as PromptRunShadowModeTransitionAuthorizer;
    expect(authorizer).toBeInstanceOf(PromptRunShadowModeTransitionAuthorizer);
    expect(Reflect.get(authorizer, 'evaluator')).toBe(evaluator);
    expect(Reflect.get(authorizer, 'derivationClaimant')).toBe(freshClaimant);
    expect(Reflect.get(authorizer, 'cancellationClaimant')).toBe(cancellationClaimant);
    expect(Reflect.get(authorizer, 'receiptIssuer')).toBe(receiptIssuer);
    const registry = Object.freeze({});
    const reservationIssuer = Object.freeze({ challenge: vi.fn() });
    const lifetime = lifetimeProvider.useFactory(
      registry,
      reservationIssuer,
    ) as PromptRunShadowModeBindingLifetimeOwner;
    expect(Reflect.get(lifetime, 'registry')).toBe(registry);
    expect(Reflect.get(lifetime, 'reservationChallenges')).toBe(reservationIssuer);
    expect(authorizerProvider).toMatchObject({
      inject: [
        EVALUATE_RUNTIME_MODE_TRANSITION,
        PROMPT_RUN_SHADOW_MODE_FRESH_DERIVATION_CLAIMANT,
        PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CLAIMANT,
        PROMPT_RUN_SHADOW_MODE_TRANSITION_RECEIPT_ISSUER,
      ],
    });
    expect(lifetimeProvider).toMatchObject({
      inject: [
        PROMPT_RUN_SHADOW_MODE_BINDING_REGISTRY,
        PROMPT_RUN_SHADOW_MODE_RESERVATION_CHALLENGE_ISSUER,
      ],
    });
    expect(transferProvider).toMatchObject({
      inject: [
        PromptRunShadowModeBindingLifetimeOwner,
        PromptRunShadowModePreparedSuccessorOwner,
        PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CHALLENGE_ISSUER,
        PromptRunShadowModeTransitionAuthorizer,
      ],
    });
    expect(
      PROMPT_RUN_SHADOW_PROVIDERS.filter(
        provider =>
          typeof provider === 'object' &&
          'provide' in provider &&
          provider.provide === PromptRunShadowModeTransitionAuthorizer,
      ),
    ).toHaveLength(1);
    expect(
      PROMPT_RUN_SHADOW_PROVIDERS.filter(
        provider =>
          typeof provider === 'object' &&
          'provide' in provider &&
          provider.provide === PromptRunShadowModeContinuationTransferCoordinator,
      ),
    ).toHaveLength(1);

    const consumersOf = (token: unknown) =>
      productionProviders
        .filter(
          provider =>
            typeof provider === 'object' &&
            'provide' in provider &&
            provider.provide !== token &&
            'inject' in provider &&
            Array.isArray(provider.inject) &&
            provider.inject.includes(token),
        )
        .map(provider => ('provide' in provider ? provider.provide : undefined));
    expect(consumersOf(PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CHALLENGE_ISSUER)).toEqual([
      PromptRunShadowModeContinuationTransferCoordinator,
    ]);
    expect(consumersOf(PROMPT_RUN_SHADOW_MODE_RUN_CANCELLATION_CLAIMANT)).toEqual([
      PromptRunShadowModeTransitionAuthorizer,
    ]);
    expect(consumersOf(PROMPT_RUN_SHADOW_MODE_RESERVATION_CHALLENGE_ISSUER)).toEqual([
      PromptRunShadowModeBindingLifetimeOwner,
    ]);
    expect(consumersOf(PROMPT_RUN_SHADOW_MODE_TRANSITION_RECEIPT_ISSUER)).toEqual([
      PromptRunShadowModeTransitionAuthorizer,
    ]);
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

  it('aliases legacy auto-route observation to the exact private recorder instance', () => {
    const provider = providerFor(PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER);
    expect(provider).toEqual({
      provide: PROMPT_RUN_SHADOW_LEGACY_AUTO_ROUTE_OBSERVER,
      useExisting: PROMPT_RUN_SHADOW_MODE_OBSERVATION_RECORDER,
    });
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
