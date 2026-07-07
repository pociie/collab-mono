export type RuntimeAssemblyLowConfidenceAction =
  | 'request_context'
  | 'add_review_agent'
  | 'request_approval'
  | 'stop';

export interface RuntimeAssemblyConfidencePolicyMaterial {
  readonly confidenceThreshold?: number;
  readonly spawnBudgetHint?: number;
  readonly lowConfidenceAction?: RuntimeAssemblyLowConfidenceAction;
}

export interface RuntimeAssemblyConfidencePolicySource {
  preparationPolicyMaterial(): RuntimeAssemblyConfidencePolicyMaterial;
}

export type RuntimeAssemblyPolicySnapshot<TToolPolicy = unknown> = {
  readonly toolPolicy: TToolPolicy;
} & RuntimeAssemblyConfidencePolicyMaterial;

export class RuntimeAssemblyPolicy<TToolPolicy = unknown> {
  private constructor(private readonly value: RuntimeAssemblyPolicySnapshot<TToolPolicy>) {}

  static from<TToolPolicy>(input: {
    readonly toolPolicy: TToolPolicy;
    readonly confidencePolicy?: RuntimeAssemblyConfidencePolicySource;
  }): RuntimeAssemblyPolicy<TToolPolicy> {
    return new RuntimeAssemblyPolicy({
      toolPolicy: cloneUnknown(input.toolPolicy),
      ...input.confidencePolicy?.preparationPolicyMaterial(),
    });
  }

  toolPolicy(): TToolPolicy {
    return cloneUnknown(this.value.toolPolicy);
  }

  snapshot(): RuntimeAssemblyPolicySnapshot<TToolPolicy> {
    return {
      ...this.value,
      toolPolicy: cloneUnknown(this.value.toolPolicy),
    };
  }
}

function cloneUnknown<T>(value: T): T {
  if (value === undefined || value === null) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(item => cloneUnknown(item)) as T;
  }

  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, cloneUnknown(item)]),
    ) as T;
  }

  return value;
}
