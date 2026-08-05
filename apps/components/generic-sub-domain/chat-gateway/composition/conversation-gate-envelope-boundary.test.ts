import type { FactoryProvider } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ROUTE_INSTRUCTION_REQUEST } from '../application/ports/inbound/chat-conversation-use-case-ports.js';

let governedResult: Record<string, unknown>;

vi.mock('@collab/feature-conversation/composition', () => ({
  composeConversationModule: vi.fn(),
  conversationEventPublishers: vi.fn(),
  conversationShareSessionStores: vi.fn(),
  conversationWorkflowRegistries: vi.fn(),
  instructionRoutingUseCases: vi.fn(() => ({
    governedRouteInstructionRequest: {
      conduct: vi.fn(() => governedResult),
    },
  })),
}));

function routeProviderFactory() {
  return import('./conversation-module.providers.js').then(module => {
    const provider = module.CONVERSATION_MODULE_PROVIDERS.find(
      entry =>
        typeof entry === 'object' &&
        'provide' in entry &&
        entry.provide === ROUTE_INSTRUCTION_REQUEST,
    ) as FactoryProvider;
    return provider.useFactory(
      {
        map: () => ({
          scope: {
            requestRefId: 'req-envelope',
            requestedMode: 'development_open',
            effectiveMode: 'development_open',
            campaignId: 'campaign-opaque',
            scopeStatus: 'matched',
            reasons: ['gate_campaign_scope_matched'],
            observedAt: 1,
          },
          conversationPosture: { mode: 'development_open' },
          runtimePosture: { mode: 'enforced', environment: 'test' },
        }),
      },
      { recordConversation: vi.fn(), recordRuntime: vi.fn() },
    );
  });
}

function governance(input: { readonly wouldBlock?: boolean; readonly ruleDifference?: boolean }) {
  const effectiveRouteContract = new Proxy(
    { id: 'effective-owner-contract', routeKind: 'model_response' },
    {
      ownKeys() {
        throw new Error('route contract traversal forbidden');
      },
      getOwnPropertyDescriptor() {
        throw new Error('route contract traversal forbidden');
      },
    },
  );
  governedResult = {
    route: {
      intent: { kind: 'reply_requested' },
      signalProfile: {},
      continuationSignal: { present: false },
      route: 'model_response',
      routeContract: { id: 'evaluated-owner-contract' },
      requestRef: { id: 'req-envelope' },
    },
    routeGovernance: {
      posture: { mode: 'development_open' },
      evaluatedDecision: {
        disposition: 'allow',
        authority: 'read_only',
        routeContract: { id: 'evaluated-owner-contract' },
      },
      effectiveDecision: {
        disposition: 'allow',
        authority: 'read_only',
        routeContract: effectiveRouteContract,
      },
      wouldBlock: input.wouldBlock ?? false,
      ruleEvaluations: [
        {
          ruleId: 'route-ready',
          evaluatedDecision: 'allow',
          effectiveDecision: input.ruleDifference ? 'block' : 'allow',
          hardSafety: false,
          wouldBlock: input.ruleDifference ?? false,
          reason: 'owner_reason_not_interpreted',
        },
      ],
    },
  };
  return effectiveRouteContract;
}

describe('Conversation gate owner-envelope boundary', () => {
  beforeEach(() => {
    governedResult = {};
  });

  it('passes through the exact effective route contract without traversing its fields', async () => {
    const effectiveRouteContract = governance({});
    const route = await routeProviderFactory();

    expect(
      route.conduct({
        content: 'status',
        requestRefId: 'req-envelope',
        workspacePath: '/workspace/project',
        hasWriteAccess: false,
      }).routeContract,
    ).toBe(effectiveRouteContract);
  });

  it.each([
    ['top-level wouldBlock', { wouldBlock: true }],
    ['owner rule decision difference', { ruleDifference: true }],
  ])('rejects %s without inspecting route-contract structure', async (_label, input) => {
    governance(input);
    const route = await routeProviderFactory();

    expect(() =>
      route.conduct({
        content: 'status',
        requestRefId: 'req-envelope',
        workspacePath: '/workspace/project',
        hasWriteAccess: false,
      }),
    ).toThrow('conversation gate posture relaxation not authorized');
  });
});
