import { describe, expect, it } from 'vitest';
import {
  GatewayGateConfigurationError,
  GatewayGateEnforcementConfigurationAdapter,
  type GatewayGateConfigurationEnvironment,
} from './gate-enforcement-configuration.js';

const NOW = new Date('2026-08-05T00:00:00.000Z');

function campaign(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    campaignId: 'campaign-opaque-1',
    enforcementMode: 'development_open',
    environment: 'test',
    activationScopes: ['request:req-1', 'workspace:/workspace/project'],
    allowedModules: ['conversation', 'agent-runtime', 'chat-gateway'],
    allowedCapabilities: ['route-runtime-posture', 'gateway-configuration-mapping'],
    deniedCapabilities: ['public-contract-change', 'distributed-a2a'],
    allowedPathPrefixes: ['/workspace'],
    externalActions: 'deny',
    publicContractChanges: 'deny',
    workerBudget: 3,
    retryBudget: 2,
    tokenOrCostBudget: 10_000,
    owner: 'campaign-owner',
    reason: 'bounded mapping evidence',
    expiresAt: '2026-08-06T00:00:00.000Z',
    rollbackPath: 'ops://rollback/campaign-1',
    ...overrides,
  };
}

function resolve(env: GatewayGateConfigurationEnvironment) {
  return new GatewayGateEnforcementConfigurationAdapter(env, () => NOW).resolve();
}

describe('GatewayGateEnforcementConfigurationAdapter', () => {
  it('defaults omission to immutable enforced production posture', () => {
    const configuration = resolve({});

    expect(configuration).toEqual({
      requestedMode: 'enforced',
      effectiveMode: 'enforced',
      environment: 'production',
      source: 'default',
      resolvedAt: NOW.getTime(),
    });
    expect(Object.isFrozen(configuration)).toBe(true);
  });

  it('accepts only a complete bounded local/test campaign and freezes it deeply', () => {
    const configuration = resolve({
      COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
      COLLAB_GATE_ENVIRONMENT: 'test',
      COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(campaign()),
      NODE_ENV: 'test',
    });

    expect(configuration).toMatchObject({
      requestedMode: 'development_open',
      effectiveMode: 'development_open',
      environment: 'test',
      source: 'explicit_campaign',
      resolvedAt: NOW.getTime(),
      expiresAt: Date.parse('2026-08-06T00:00:00.000Z'),
    });
    if (configuration.requestedMode !== 'development_open') throw new Error('expected open');
    expect(Object.isFrozen(configuration)).toBe(true);
    expect(Object.isFrozen(configuration.campaign)).toBe(true);
    expect(Object.isFrozen(configuration.campaign.allowedModules)).toBe(true);
  });

  it.each([
    [
      'stale campaign beside omission',
      { COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(campaign()) },
    ],
    ['unsupported shadow', { COLLAB_GATE_ENFORCEMENT_MODE: 'shadow' }],
    ['unsupported warn', { COLLAB_GATE_ENFORCEMENT_MODE: 'warn' }],
    ['unknown mode', { COLLAB_GATE_ENFORCEMENT_MODE: 'open' }],
    ['unknown environment', { COLLAB_GATE_ENVIRONMENT: 'staging' }],
    [
      'open without environment',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(campaign()),
      },
    ],
    [
      'open in production environment',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'production',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(campaign({ environment: 'production' })),
      },
    ],
    [
      'open under production node environment',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'test',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(campaign()),
        NODE_ENV: 'production',
      },
    ],
    [
      'mode mismatch',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'test',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(campaign({ enforcementMode: 'enforced' })),
      },
    ],
    [
      'environment mismatch',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'local',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(campaign()),
      },
    ],
    [
      'expired',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'test',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(
          campaign({ expiresAt: NOW.toISOString() }),
        ),
      },
    ],
    [
      'contradictory capability',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'test',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(
          campaign({
            deniedCapabilities: ['route-runtime-posture'],
          }),
        ),
      },
    ],
    [
      'outside module',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'test',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(campaign({ allowedModules: ['billing'] })),
      },
    ],
    [
      'outside capability',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'test',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(
          campaign({ allowedCapabilities: ['deploy'] }),
        ),
      },
    ],
    [
      'external action widening',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'test',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(
          campaign({ externalActions: 'approval_required' }),
        ),
      },
    ],
    [
      'public contract widening',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'test',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(
          campaign({ publicContractChanges: 'approval_required' }),
        ),
      },
    ],
    [
      'nonpositive budget',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'test',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(campaign({ retryBudget: 0 })),
      },
    ],
    [
      'extra field',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'test',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(campaign({ extra: true })),
      },
    ],
    [
      'blank owner',
      {
        COLLAB_GATE_ENFORCEMENT_MODE: 'development_open',
        COLLAB_GATE_ENVIRONMENT: 'test',
        COLLAB_GATE_DEVELOPMENT_CAMPAIGN: JSON.stringify(campaign({ owner: ' ' })),
      },
    ],
  ] as const)('fails closed for %s', (_label, env) => {
    expect(() => resolve(env)).toThrow(GatewayGateConfigurationError);
    expect(() => resolve(env)).toThrow('gateway gate configuration invalid');
  });

  it('returns the same strict configuration after clean-env and explicit-enforced restarts', () => {
    const cleanRestart = resolve({});
    const explicitRestart = resolve({
      COLLAB_GATE_ENFORCEMENT_MODE: 'enforced',
      COLLAB_GATE_ENVIRONMENT: 'production',
    });

    expect(cleanRestart).toMatchObject({ effectiveMode: 'enforced' });
    expect(explicitRestart).toMatchObject({ effectiveMode: 'enforced' });
    expect(Object.keys(cleanRestart)).toEqual(Object.keys(explicitRestart));
  });
});
