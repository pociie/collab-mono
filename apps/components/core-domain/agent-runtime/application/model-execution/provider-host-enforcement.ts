export const PROVIDER_HOST_POLICY_VERSION = 'provider-host-empty-v1' as const;

export type ProviderHostMechanism =
  | 'claude_cli'
  | 'codex_cli'
  | 'ollama_cli'
  | 'openai_agents_sdk'
  | 'strands_agents_sdk'
  | 'openai_mcp'
  | 'strands_mcp';

export type ProviderHostRejectionReason =
  | 'provider_host_mechanism_unavailable'
  | 'provider_host_version_missing'
  | 'provider_host_version_unknown'
  | 'provider_host_version_unreadable'
  | 'provider_host_projection_missing'
  | 'provider_host_projection_not_enabled'
  | 'provider_host_allowlist_nonempty'
  | 'provider_host_registration_unverifiable'
  | 'provider_host_material_malformed';

const PROVIDER_HOST_REJECTION_REASONS: ReadonlySet<string> = new Set([
  'provider_host_mechanism_unavailable',
  'provider_host_version_missing',
  'provider_host_version_unknown',
  'provider_host_version_unreadable',
  'provider_host_projection_missing',
  'provider_host_projection_not_enabled',
  'provider_host_allowlist_nonempty',
  'provider_host_registration_unverifiable',
  'provider_host_material_malformed',
]);

export type EmptyProviderHostAllowlist = readonly [];

export type ProviderHostReadinessDecision =
  | {
      readonly decision: 'ready';
      readonly policyVersion: typeof PROVIDER_HOST_POLICY_VERSION;
      readonly mechanism: ProviderHostMechanism;
      readonly nativeToolAllowlist: EmptyProviderHostAllowlist;
      readonly mcpAllowlist: EmptyProviderHostAllowlist;
    }
  | {
      readonly decision: 'rejected';
      readonly policyVersion: typeof PROVIDER_HOST_POLICY_VERSION;
      readonly mechanism: ProviderHostMechanism;
      readonly reason: ProviderHostRejectionReason;
      readonly wouldBlock: true;
    };

export class ProviderHostEnforcementError extends Error {
  readonly policyVersion = PROVIDER_HOST_POLICY_VERSION;
  readonly wouldBlock = true;

  constructor(
    readonly mechanism: ProviderHostMechanism,
    readonly reason: ProviderHostRejectionReason,
  ) {
    super('provider host enforcement blocked');
    this.name = 'ProviderHostEnforcementError';
  }
}

export function providerHostReady(
  mechanism: ProviderHostMechanism,
): ProviderHostReadinessDecision {
  return Object.freeze({
    decision: 'ready',
    policyVersion: PROVIDER_HOST_POLICY_VERSION,
    mechanism,
    nativeToolAllowlist: Object.freeze([]) as EmptyProviderHostAllowlist,
    mcpAllowlist: Object.freeze([]) as EmptyProviderHostAllowlist,
  });
}

export function providerHostRejected(
  mechanism: ProviderHostMechanism,
  reason: ProviderHostRejectionReason,
): ProviderHostReadinessDecision {
  return Object.freeze({
    decision: 'rejected',
    policyVersion: PROVIDER_HOST_POLICY_VERSION,
    mechanism,
    reason,
    wouldBlock: true,
  });
}

export function requireProviderHostReady(
  decision: unknown,
  expectedMechanism: ProviderHostMechanism,
): void {
  let rejectedReason: ProviderHostRejectionReason | undefined;
  try {
    if (
      typeof decision !== 'object' ||
      decision === null ||
      Reflect.getPrototypeOf(decision) !== Object.prototype
    ) {
      throw new TypeError();
    }

    const ownDataValue = (owner: object, key: PropertyKey): unknown => {
      const descriptor = Reflect.getOwnPropertyDescriptor(owner, key);
      if (!descriptor || !('value' in descriptor)) throw new TypeError();
      return descriptor.value;
    };
    const hasExactOwnKeys = (
      owner: object,
      expected: readonly PropertyKey[],
    ): boolean => {
      const keys = Reflect.ownKeys(owner);
      return (
        keys.length === expected.length &&
        keys.every(key => expected.includes(key))
      );
    };
    const isExactEmptyAllowlist = (value: unknown): boolean => {
      if (
        !Array.isArray(value) ||
        Reflect.getPrototypeOf(value) !== Array.prototype ||
        !hasExactOwnKeys(value, ['length'])
      ) {
        return false;
      }
      const length = Reflect.getOwnPropertyDescriptor(value, 'length');
      return Boolean(
        length &&
        'value' in length &&
        typeof length.value === 'number' &&
        length.value === 0,
      );
    };

    const decisionKind = ownDataValue(decision, 'decision');
    const policyVersion = ownDataValue(decision, 'policyVersion');
    const mechanism = ownDataValue(decision, 'mechanism');
    if (
      policyVersion !== PROVIDER_HOST_POLICY_VERSION ||
      mechanism !== expectedMechanism
    ) {
      throw new TypeError();
    }

    if (decisionKind === 'ready') {
      if (
        !hasExactOwnKeys(decision, [
          'decision',
          'policyVersion',
          'mechanism',
          'nativeToolAllowlist',
          'mcpAllowlist',
        ]) ||
        !isExactEmptyAllowlist(
          ownDataValue(decision, 'nativeToolAllowlist'),
        ) ||
        !isExactEmptyAllowlist(
          ownDataValue(decision, 'mcpAllowlist'),
        )
      ) {
        throw new TypeError();
      }
    } else if (decisionKind === 'rejected') {
      if (
        !hasExactOwnKeys(decision, [
          'decision',
          'policyVersion',
          'mechanism',
          'reason',
          'wouldBlock',
        ])
      ) {
        throw new TypeError();
      }
      const reason = ownDataValue(decision, 'reason');
      const wouldBlock = ownDataValue(decision, 'wouldBlock');
      if (
        typeof reason !== 'string' ||
        !PROVIDER_HOST_REJECTION_REASONS.has(reason) ||
        wouldBlock !== true
      ) {
        throw new TypeError();
      }
      rejectedReason = reason as ProviderHostRejectionReason;
    } else {
      throw new TypeError();
    }
  } catch {
    throw new ProviderHostEnforcementError(
      expectedMechanism,
      'provider_host_material_malformed',
    );
  }

  if (rejectedReason !== undefined) {
    throw new ProviderHostEnforcementError(expectedMechanism, rejectedReason);
  }
}

export function requireEmptyProviderHostMcpNames(
  mechanism: 'openai_mcp' | 'strands_mcp',
  names: unknown,
): asserts names is readonly [] {
  try {
    if (
      !Array.isArray(names) ||
      Reflect.getOwnPropertyDescriptor(names, 'length')?.value !== 0
    ) {
      throw new ProviderHostEnforcementError(
        mechanism,
        'provider_host_allowlist_nonempty',
      );
    }
  } catch (error) {
    if (error instanceof ProviderHostEnforcementError) throw error;
    throw new ProviderHostEnforcementError(
      mechanism,
      'provider_host_registration_unverifiable',
    );
  }
}
