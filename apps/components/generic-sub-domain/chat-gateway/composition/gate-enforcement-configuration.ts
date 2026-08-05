import { isAbsolute, resolve } from 'node:path';

export type GatewayGateMode = 'enforced' | 'development_open';
export type GatewayGateEnvironment = 'local' | 'test' | 'production';

export interface GatewayDevelopmentCampaign {
  readonly campaignId: string;
  readonly enforcementMode: 'development_open';
  readonly environment: 'local' | 'test';
  readonly activationScopes: readonly string[];
  readonly allowedModules: readonly string[];
  readonly allowedCapabilities: readonly string[];
  readonly deniedCapabilities: readonly string[];
  readonly allowedPathPrefixes: readonly string[];
  readonly externalActions: 'deny';
  readonly publicContractChanges: 'deny';
  readonly workerBudget: number;
  readonly retryBudget: number;
  readonly tokenOrCostBudget?: number;
  readonly owner: string;
  readonly reason: string;
  readonly expiresAt: string;
  readonly rollbackPath: string;
}

export type ValidatedGatewayGateConfiguration =
  | {
      readonly requestedMode: 'enforced';
      readonly effectiveMode: 'enforced';
      readonly environment: GatewayGateEnvironment;
      readonly source: 'default' | 'explicit';
      readonly resolvedAt: number;
    }
  | {
      readonly requestedMode: 'development_open';
      readonly effectiveMode: 'development_open';
      readonly environment: 'local' | 'test';
      readonly source: 'explicit_campaign';
      readonly resolvedAt: number;
      readonly expiresAt: number;
      readonly campaign: GatewayDevelopmentCampaign;
    };

export interface GatewayGateConfigurationEnvironment {
  readonly COLLAB_GATE_ENFORCEMENT_MODE?: string;
  readonly COLLAB_GATE_ENVIRONMENT?: string;
  readonly COLLAB_GATE_DEVELOPMENT_CAMPAIGN?: string;
  readonly NODE_ENV?: string;
}

export type GatewayGateClock = () => Date;

const CAMPAIGN_REQUIRED_KEYS = [
  'activationScopes',
  'allowedCapabilities',
  'allowedModules',
  'allowedPathPrefixes',
  'campaignId',
  'deniedCapabilities',
  'enforcementMode',
  'environment',
  'expiresAt',
  'externalActions',
  'owner',
  'publicContractChanges',
  'reason',
  'retryBudget',
  'rollbackPath',
  'workerBudget',
] as const;

const CAMPAIGN_OPTIONAL_KEYS = ['tokenOrCostBudget'] as const;

const TRACK_A_MODULES = new Set([
  'harness-engineering',
  'conversation',
  'agent-runtime',
  'chat-gateway',
]);

const TRACK_A_CAPABILITIES = new Set([
  'gate-evidence-enforcement-decoupling',
  'route-runtime-posture',
  'gateway-configuration-mapping',
  'internal-would-block-projection',
  'developer-ready-smoke',
]);

const TRACK_A_DENIALS = new Set([
  ...TRACK_A_CAPABILITIES,
  'public-contract-change',
  'distributed-a2a',
  'external-deploy',
  'destructive-external-action',
]);

export class GatewayGateConfigurationError extends Error {
  readonly name = 'GatewayGateConfigurationError';

  constructor() {
    super('gateway gate configuration invalid');
  }
}

export class GatewayGateEnforcementConfigurationAdapter {
  constructor(
    private readonly env: GatewayGateConfigurationEnvironment,
    private readonly now: GatewayGateClock,
  ) {}

  resolve(): ValidatedGatewayGateConfiguration {
    try {
      const resolvedAt = this.now().getTime();
      if (!Number.isFinite(resolvedAt)) throw new GatewayGateConfigurationError();

      const mode = optionalValue(this.env.COLLAB_GATE_ENFORCEMENT_MODE);
      const environmentValue = optionalValue(this.env.COLLAB_GATE_ENVIRONMENT);
      const campaignJson = optionalValue(this.env.COLLAB_GATE_DEVELOPMENT_CAMPAIGN);
      const environment =
        environmentValue === undefined ? 'production' : gatewayEnvironment(environmentValue);

      if (mode === undefined || mode === 'enforced') {
        if (campaignJson !== undefined) throw new GatewayGateConfigurationError();
        return deepFreeze({
          requestedMode: 'enforced',
          effectiveMode: 'enforced',
          environment,
          source: mode === undefined ? 'default' : 'explicit',
          resolvedAt,
        });
      }

      if (mode !== 'development_open') throw new GatewayGateConfigurationError();
      if (environmentValue === undefined || environment === 'production') {
        throw new GatewayGateConfigurationError();
      }
      if (this.env.NODE_ENV === 'production' || campaignJson === undefined) {
        throw new GatewayGateConfigurationError();
      }

      const campaign = parseCampaign(campaignJson, environment, resolvedAt);
      return deepFreeze({
        requestedMode: 'development_open',
        effectiveMode: 'development_open',
        environment,
        source: 'explicit_campaign',
        resolvedAt,
        expiresAt: Date.parse(campaign.expiresAt),
        campaign,
      });
    } catch (error) {
      if (error instanceof GatewayGateConfigurationError) throw error;
      throw new GatewayGateConfigurationError();
    }
  }
}

function parseCampaign(
  source: string,
  environment: 'local' | 'test',
  resolvedAt: number,
): GatewayDevelopmentCampaign {
  const value: unknown = JSON.parse(source);
  if (!isPlainRecord(value) || !hasExactCampaignKeys(value)) {
    throw new GatewayGateConfigurationError();
  }

  const enforcementMode = requiredString(value, 'enforcementMode');
  const campaignEnvironment = requiredString(value, 'environment');
  if (enforcementMode !== 'development_open' || campaignEnvironment !== environment) {
    throw new GatewayGateConfigurationError();
  }

  const allowedModules = requiredStringArray(value, 'allowedModules');
  const allowedCapabilities = requiredStringArray(value, 'allowedCapabilities');
  const deniedCapabilities = requiredStringArray(value, 'deniedCapabilities');
  if (
    allowedModules.some(entry => !TRACK_A_MODULES.has(entry)) ||
    allowedCapabilities.some(entry => !TRACK_A_CAPABILITIES.has(entry)) ||
    deniedCapabilities.some(entry => !TRACK_A_DENIALS.has(entry)) ||
    allowedCapabilities.some(entry => deniedCapabilities.includes(entry))
  ) {
    throw new GatewayGateConfigurationError();
  }

  const allowedPathPrefixes = requiredStringArray(value, 'allowedPathPrefixes').map(path => {
    if (!isAbsolute(path)) throw new GatewayGateConfigurationError();
    return resolve(path);
  });
  const activationScopes = requiredStringArray(value, 'activationScopes');
  if (!activationScopes.every(validActivationScope)) {
    throw new GatewayGateConfigurationError();
  }

  const expiresAt = requiredString(value, 'expiresAt');
  const expiresAtMs = Date.parse(expiresAt);
  if (!Number.isFinite(expiresAtMs) || expiresAtMs <= resolvedAt) {
    throw new GatewayGateConfigurationError();
  }

  if (
    requiredString(value, 'externalActions') !== 'deny' ||
    requiredString(value, 'publicContractChanges') !== 'deny'
  ) {
    throw new GatewayGateConfigurationError();
  }

  const tokenBudget = optionalPositiveBudget(value, 'tokenOrCostBudget');
  return {
    campaignId: requiredString(value, 'campaignId'),
    enforcementMode: 'development_open',
    environment,
    activationScopes,
    allowedModules,
    allowedCapabilities,
    deniedCapabilities,
    allowedPathPrefixes,
    externalActions: 'deny',
    publicContractChanges: 'deny',
    workerBudget: requiredPositiveBudget(value, 'workerBudget'),
    retryBudget: requiredPositiveBudget(value, 'retryBudget'),
    ...(tokenBudget === undefined ? {} : { tokenOrCostBudget: tokenBudget }),
    owner: requiredString(value, 'owner'),
    reason: requiredString(value, 'reason'),
    expiresAt,
    rollbackPath: requiredString(value, 'rollbackPath'),
  };
}

function optionalValue(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const normalized = value.trim();
  if (!normalized) throw new GatewayGateConfigurationError();
  return normalized;
}

function gatewayEnvironment(value: string): GatewayGateEnvironment {
  if (value !== 'local' && value !== 'test' && value !== 'production') {
    throw new GatewayGateConfigurationError();
  }
  return value;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype
  );
}

function hasExactCampaignKeys(value: Record<string, unknown>): boolean {
  const keys = Object.keys(value).sort();
  const expected = [
    ...CAMPAIGN_REQUIRED_KEYS,
    ...(Object.prototype.hasOwnProperty.call(value, 'tokenOrCostBudget')
      ? CAMPAIGN_OPTIONAL_KEYS
      : []),
  ].sort();
  return keys.length === expected.length && keys.every((key, index) => key === expected[index]);
}

function requiredString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  if (typeof value !== 'string' || !value.trim()) throw new GatewayGateConfigurationError();
  return value.trim();
}

function requiredStringArray(record: Record<string, unknown>, key: string): readonly string[] {
  const value = record[key];
  if (!Array.isArray(value) || value.length === 0) throw new GatewayGateConfigurationError();
  const normalized = value.map(entry => {
    if (typeof entry !== 'string' || !entry.trim()) throw new GatewayGateConfigurationError();
    return entry.trim();
  });
  if (new Set(normalized).size !== normalized.length) throw new GatewayGateConfigurationError();
  return normalized;
}

function requiredPositiveBudget(record: Record<string, unknown>, key: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new GatewayGateConfigurationError();
  }
  return value;
}

function optionalPositiveBudget(record: Record<string, unknown>, key: string): number | undefined {
  if (!Object.prototype.hasOwnProperty.call(record, key)) return undefined;
  return requiredPositiveBudget(record, key);
}

function validActivationScope(scope: string): boolean {
  const separator = scope.indexOf(':');
  if (separator <= 0 || separator === scope.length - 1) return false;
  const kind = scope.slice(0, separator);
  const reference = scope.slice(separator + 1);
  if (kind === 'workspace') return isAbsolute(reference) && reference === resolve(reference);
  return ['request', 'team', 'project', 'session', 'scenario'].includes(kind);
}

function deepFreeze<T>(value: T): T {
  if (Array.isArray(value)) {
    value.forEach(deepFreeze);
  } else if (value !== null && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
  }
  return Object.freeze(value);
}
