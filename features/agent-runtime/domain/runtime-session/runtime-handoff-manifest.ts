export interface RuntimeHandoffManifestPolicySource {
  readonly maxSessionWait?: string;
  readonly maxCoordination?: number;
}

export interface RuntimeHandoffManifestSpecSource {
  readonly trigger?: string;
  readonly context?: string;
}

export interface RuntimeHandoffManifestConfidencePolicy {
  readonly threshold: number;
  readonly spawnBudgetHint: number;
  readonly lowConfidenceAction: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
}

export interface RuntimeHandoffManifestSource {
  readonly id: string;
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly spec?: RuntimeHandoffManifestSpecSource;
  readonly policy?: RuntimeHandoffManifestPolicySource;
  readonly confidencePolicy?: RuntimeHandoffManifestConfidencePolicy;
}

export interface RuntimeHandoffManifestEntry {
  readonly flowId: string;
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly trigger?: string;
  readonly context?: string;
  readonly policy?: RuntimeHandoffManifestPolicySource;
  readonly confidencePolicy?: RuntimeHandoffManifestConfidencePolicy;
}

export class RuntimeHandoffManifestPresence {
  private constructor(private readonly sourceValue?: RuntimeHandoffManifestSource) {}

  static from(
    source?: RuntimeHandoffManifestSource,
  ): RuntimeHandoffManifestPresence {
    return new RuntimeHandoffManifestPresence(source);
  }

  available(): boolean {
    return this.sourceValue !== undefined;
  }
}

export class RuntimeHandoffManifestPolicyMaterial {
  private constructor(private readonly value: RuntimeHandoffManifestPolicySource) {}

  static from(
    policy?: RuntimeHandoffManifestPolicySource,
  ): RuntimeHandoffManifestPolicyMaterial {
    return new RuntimeHandoffManifestPolicyMaterial({
      maxSessionWait: policy?.maxSessionWait,
      maxCoordination: policy?.maxCoordination,
    });
  }

  snapshot(): RuntimeHandoffManifestPolicySource {
    return { ...this.value };
  }
}

export class RuntimeHandoffManifestMaterial {
  private constructor(private readonly source?: RuntimeHandoffManifestSource) {}

  static fromHandoff(
    source?: RuntimeHandoffManifestSource,
  ): RuntimeHandoffManifestMaterial {
    return new RuntimeHandoffManifestMaterial(source);
  }

  entry(): RuntimeHandoffManifestEntry | undefined {
    if (!RuntimeHandoffManifestPresence.from(this.source).available()) {
      return undefined;
    }

    const source = this.source;

    if (!source) {
      return undefined;
    }

    return {
      flowId: source.id,
      fromAgentId: source.fromAgentId,
      toAgentId: source.toAgentId,
      trigger: source.spec?.trigger,
      context: source.spec?.context,
      policy: RuntimeHandoffManifestPolicyMaterial.from(source.policy).snapshot(),
      confidencePolicy: source.confidencePolicy
        ? { ...source.confidencePolicy }
        : undefined,
    };
  }
}
