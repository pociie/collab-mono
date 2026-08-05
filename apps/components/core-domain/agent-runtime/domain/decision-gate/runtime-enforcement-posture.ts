export type RuntimeEnforcementMode = 'enforced' | 'development_open';

export type RuntimeDeploymentEnvironment = 'local' | 'test' | 'production';

export interface RuntimeDevelopmentActivationInput {
  readonly campaignId: string;
  readonly actor: string;
  readonly reason: string;
  readonly scopeRefs: readonly string[];
  readonly approvedWorkspaceRoots: readonly string[];
  readonly activatedAt: number;
  readonly expiresAt: number;
  readonly rollbackRef: string;
}

export type RuntimeEnforcementPostureInput =
  | {
      readonly mode: 'enforced';
      readonly environment: RuntimeDeploymentEnvironment;
    }
  | {
      readonly mode: 'development_open';
      readonly environment: 'local' | 'test';
      readonly activation: RuntimeDevelopmentActivationInput;
    };

export type RuntimeEnforcementPostureRejectionReason =
  | 'runtime_access_material_malformed'
  | 'runtime_posture_material_malformed'
  | 'runtime_posture_mode_unknown'
  | 'runtime_posture_environment_invalid'
  | 'runtime_posture_production_open_denied'
  | 'runtime_posture_activation_invalid'
  | 'runtime_posture_activation_not_started'
  | 'runtime_posture_activation_expired'
  | 'runtime_workspace_root_required'
  | 'runtime_workspace_root_mismatch'
  | 'runtime_workspace_root_not_approved';

export interface RuntimeEnforcementPostureEvaluation {
  readonly posture: RuntimeEnforcementPostureInput;
  readonly ruleId: 'runtime.posture.enforced' | 'runtime.posture.development_open_empty_allowlist';
  readonly reason:
    | 'runtime_posture_omitted_enforced'
    | 'runtime_posture_explicit_enforced'
    | 'runtime_posture_development_open_empty_allowlist';
  readonly scopeRefs: readonly string[];
  readonly observedAt: number;
}

export class RuntimeEnforcementPostureError extends Error {
  readonly name = 'RuntimeEnforcementPostureError';
  readonly wouldBlock = true;

  constructor(readonly reason: RuntimeEnforcementPostureRejectionReason) {
    super('runtime enforcement posture blocked');
  }
}

const POSTURE_KEYS = {
  enforced: ['environment', 'mode'],
  development_open: ['activation', 'environment', 'mode'],
} as const;

const ACTIVATION_KEYS = [
  'activatedAt',
  'actor',
  'approvedWorkspaceRoots',
  'campaignId',
  'expiresAt',
  'reason',
  'rollbackRef',
  'scopeRefs',
] as const;

function ownDataValue(record: object, key: PropertyKey): unknown {
  const descriptor = Reflect.getOwnPropertyDescriptor(record, key);
  if (!descriptor || !('value' in descriptor)) {
    throw new RuntimeEnforcementPostureError('runtime_posture_material_malformed');
  }
  return descriptor.value;
}

function hasExactKeys(record: object, expected: readonly PropertyKey[]): boolean {
  const keys = Reflect.ownKeys(record);
  return (
    keys.length === expected.length &&
    keys.every(key => expected.some(expectedKey => expectedKey === key))
  );
}

function isPlainRecord(value: unknown): value is Record<PropertyKey, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Reflect.getPrototypeOf(value) === Object.prototype
  );
}

function requiredString(record: object, key: PropertyKey): string {
  const value = ownDataValue(record, key);
  if (typeof value !== 'string' || !value.trim()) {
    throw new RuntimeEnforcementPostureError('runtime_posture_activation_invalid');
  }
  return value.trim();
}

function requiredTimestamp(record: object, key: PropertyKey): number {
  const value = ownDataValue(record, key);
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RuntimeEnforcementPostureError('runtime_posture_activation_invalid');
  }
  return value;
}

function requiredStringArray(record: object, key: PropertyKey): readonly string[] {
  const value = ownDataValue(record, key);
  if (!Array.isArray(value) || Reflect.getPrototypeOf(value) !== Array.prototype) {
    throw new RuntimeEnforcementPostureError('runtime_posture_activation_invalid');
  }
  const keys = Reflect.ownKeys(value);
  if (keys.length !== value.length + 1 || keys.at(-1) !== 'length' || value.length === 0) {
    throw new RuntimeEnforcementPostureError('runtime_posture_activation_invalid');
  }
  return value.map((entry, index) => {
    const item = ownDataValue(value, String(index));
    if (typeof item !== 'string' || !item.trim()) {
      throw new RuntimeEnforcementPostureError('runtime_posture_activation_invalid');
    }
    return item.trim();
  });
}

function snapshotActivation(value: unknown, observedAt: number): RuntimeDevelopmentActivationInput {
  if (!isPlainRecord(value) || !hasExactKeys(value, ACTIVATION_KEYS)) {
    throw new RuntimeEnforcementPostureError('runtime_posture_activation_invalid');
  }
  const activatedAt = requiredTimestamp(value, 'activatedAt');
  const expiresAt = requiredTimestamp(value, 'expiresAt');
  if (activatedAt > observedAt) {
    throw new RuntimeEnforcementPostureError('runtime_posture_activation_not_started');
  }
  if (expiresAt <= activatedAt || expiresAt <= observedAt) {
    throw new RuntimeEnforcementPostureError('runtime_posture_activation_expired');
  }
  return {
    campaignId: requiredString(value, 'campaignId'),
    actor: requiredString(value, 'actor'),
    reason: requiredString(value, 'reason'),
    scopeRefs: requiredStringArray(value, 'scopeRefs'),
    approvedWorkspaceRoots: requiredStringArray(value, 'approvedWorkspaceRoots'),
    activatedAt,
    expiresAt,
    rollbackRef: requiredString(value, 'rollbackRef'),
  };
}

export class RuntimeEnforcementPosturePolicy {
  evaluate(value: unknown, observedAt: number): RuntimeEnforcementPostureEvaluation {
    try {
      if (!Number.isFinite(observedAt)) {
        throw new RuntimeEnforcementPostureError('runtime_posture_material_malformed');
      }
      if (value === undefined) {
        return {
          posture: { mode: 'enforced', environment: 'production' },
          ruleId: 'runtime.posture.enforced',
          reason: 'runtime_posture_omitted_enforced',
          scopeRefs: [],
          observedAt,
        };
      }
      if (!isPlainRecord(value)) {
        throw new RuntimeEnforcementPostureError('runtime_posture_material_malformed');
      }
      const mode = ownDataValue(value, 'mode');
      if (mode !== 'enforced' && mode !== 'development_open') {
        throw new RuntimeEnforcementPostureError('runtime_posture_mode_unknown');
      }
      if (!hasExactKeys(value, POSTURE_KEYS[mode])) {
        throw new RuntimeEnforcementPostureError('runtime_posture_material_malformed');
      }
      const environment = ownDataValue(value, 'environment');
      if (environment !== 'local' && environment !== 'test' && environment !== 'production') {
        throw new RuntimeEnforcementPostureError('runtime_posture_environment_invalid');
      }
      if (mode === 'enforced') {
        return {
          posture: { mode, environment },
          ruleId: 'runtime.posture.enforced',
          reason: 'runtime_posture_explicit_enforced',
          scopeRefs: [],
          observedAt,
        };
      }
      if (environment === 'production') {
        throw new RuntimeEnforcementPostureError('runtime_posture_production_open_denied');
      }
      const activation = snapshotActivation(ownDataValue(value, 'activation'), observedAt);
      return {
        posture: { mode, environment, activation },
        ruleId: 'runtime.posture.development_open_empty_allowlist',
        reason: 'runtime_posture_development_open_empty_allowlist',
        scopeRefs: [...activation.scopeRefs],
        observedAt,
      };
    } catch (error) {
      if (error instanceof RuntimeEnforcementPostureError) throw error;
      throw new RuntimeEnforcementPostureError('runtime_posture_material_malformed');
    }
  }
}
