export type SecretBearingMaterialFieldCategory =
  | 'tool_result_content'
  | 'tool_result_summary'
  | 'tool_result_error'
  | 'driver_tool_detail'
  | 'driver_reasoning'
  | 'driver_text_delta'
  | 'driver_output'
  | 'driver_error'
  | 'driver_event';

export type SecretBearingMaterialRuleId =
  | 'authorization_bearer'
  | 'private_key_material'
  | 'api_token_prefix'
  | 'credential_assignment'
  | 'credential_uri';

export interface SecretBearingMaterialClassificationInput {
  readonly fieldCategory: SecretBearingMaterialFieldCategory;
  readonly text: string;
}

export interface SecretBearingMaterialFinding {
  readonly ruleId: SecretBearingMaterialRuleId;
  readonly fieldCategory: SecretBearingMaterialFieldCategory;
  readonly reasonCode: 'secret_bearing_material_detected';
}

export interface SecretBearingMaterialClassification {
  readonly decision: 'allow' | 'redact';
  readonly findings: readonly SecretBearingMaterialFinding[];
  readonly findingCount: number;
}

export interface SecretBearingMaterialPolicy {
  classify(input: SecretBearingMaterialClassificationInput): SecretBearingMaterialClassification;
}

interface SecretBearingMaterialRule {
  readonly id: SecretBearingMaterialRuleId;
  readonly pattern: RegExp;
}

const SECRET_BEARING_MATERIAL_RULES: readonly SecretBearingMaterialRule[] = [
  {
    id: 'authorization_bearer',
    pattern: /\b(?:authorization\s*:\s*)?bearer\s+[A-Za-z0-9._~+/=-]{8,}\b/i,
  },
  {
    id: 'private_key_material',
    pattern: /-----BEGIN(?: [A-Z0-9]+)? PRIVATE KEY-----/i,
  },
  {
    id: 'api_token_prefix',
    pattern: /\b(?:sk-|xai-|ghp_|github_pat_|glpat-|npm_)[A-Za-z0-9_-]{12,}\b/i,
  },
  {
    id: 'credential_assignment',
    pattern:
      /\b(?:api[_-]?key|access[_-]?token|secret|password|passwd|client[_-]?secret)\s*[:=]\s*["']?[^\s"',;]{8,}/i,
  },
  {
    id: 'credential_uri',
    pattern: /\b[a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:[^/\s@]+@[^/\s]+/i,
  },
];

const SECRET_BEARING_MATERIAL_RULE_IDS = new Set<SecretBearingMaterialRuleId>(
  SECRET_BEARING_MATERIAL_RULES.map(rule => rule.id),
);

export class SecretBearingMaterialClassificationError extends Error {
  constructor() {
    super('secret_material_classification_invalid');
    this.name = 'SecretBearingMaterialClassificationError';
  }
}

function ownDataProperty(target: object, key: PropertyKey): unknown {
  const descriptor = Object.getOwnPropertyDescriptor(target, key);
  if (!descriptor || !('value' in descriptor)) {
    throw new SecretBearingMaterialClassificationError();
  }
  return descriptor.value;
}

function validatedClassification(
  classification: unknown,
  expectedFieldCategory: SecretBearingMaterialFieldCategory,
): SecretBearingMaterialClassification {
  if (classification === null || typeof classification !== 'object') {
    throw new SecretBearingMaterialClassificationError();
  }

  const decision = ownDataProperty(classification, 'decision');
  const rawFindings = ownDataProperty(classification, 'findings');
  const findingCount = ownDataProperty(classification, 'findingCount');
  if (
    (decision !== 'allow' && decision !== 'redact') ||
    !Array.isArray(rawFindings) ||
    !Number.isSafeInteger(findingCount) ||
    (findingCount as number) < 0 ||
    (findingCount as number) > SECRET_BEARING_MATERIAL_RULES.length
  ) {
    throw new SecretBearingMaterialClassificationError();
  }

  const arrayLength = ownDataProperty(rawFindings, 'length');
  if (arrayLength !== findingCount) {
    throw new SecretBearingMaterialClassificationError();
  }

  const findings: SecretBearingMaterialFinding[] = [];
  const observedRuleIds = new Set<SecretBearingMaterialRuleId>();
  for (let index = 0; index < (findingCount as number); index += 1) {
    const rawFinding = ownDataProperty(rawFindings, String(index));
    if (rawFinding === null || typeof rawFinding !== 'object') {
      throw new SecretBearingMaterialClassificationError();
    }
    const ruleId = ownDataProperty(rawFinding, 'ruleId');
    const fieldCategory = ownDataProperty(rawFinding, 'fieldCategory');
    const reasonCode = ownDataProperty(rawFinding, 'reasonCode');
    if (
      typeof ruleId !== 'string' ||
      !SECRET_BEARING_MATERIAL_RULE_IDS.has(ruleId as SecretBearingMaterialRuleId) ||
      observedRuleIds.has(ruleId as SecretBearingMaterialRuleId) ||
      fieldCategory !== expectedFieldCategory ||
      reasonCode !== 'secret_bearing_material_detected'
    ) {
      throw new SecretBearingMaterialClassificationError();
    }
    observedRuleIds.add(ruleId as SecretBearingMaterialRuleId);
    findings.push({
      ruleId: ruleId as SecretBearingMaterialRuleId,
      fieldCategory: expectedFieldCategory,
      reasonCode,
    });
  }

  if (
    (decision === 'allow' && findings.length !== 0) ||
    (decision === 'redact' && findings.length === 0)
  ) {
    throw new SecretBearingMaterialClassificationError();
  }

  return {
    decision,
    findings,
    findingCount: findings.length,
  };
}

export function classifySecretBearingMaterial(
  policy: SecretBearingMaterialPolicy,
  input: SecretBearingMaterialClassificationInput,
): SecretBearingMaterialClassification {
  try {
    return validatedClassification(policy.classify(input), input.fieldCategory);
  } catch {
    throw new SecretBearingMaterialClassificationError();
  }
}

export class DefaultSecretBearingMaterialPolicy implements SecretBearingMaterialPolicy {
  classify(input: SecretBearingMaterialClassificationInput): SecretBearingMaterialClassification {
    if (typeof input.text !== 'string') {
      throw new TypeError('secret_material_text_unclassifiable');
    }

    const findings = SECRET_BEARING_MATERIAL_RULES.filter(rule =>
      rule.pattern.test(input.text),
    ).map(rule => ({
      ruleId: rule.id,
      fieldCategory: input.fieldCategory,
      reasonCode: 'secret_bearing_material_detected' as const,
    }));

    return {
      decision: findings.length > 0 ? 'redact' : 'allow',
      findings,
      findingCount: findings.length,
    };
  }
}
