export const TOOL_SETTINGS_SCHEMA_VERSION = 'collab-tool-settings/v1' as const;
export const TOOL_SETTINGS_BRIDGE_PROTOCOL = 'collab-tool-settings-bridge/v1' as const;
export const DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION =
  'design-editor/image-launch-policy/v1' as const;
export const DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION =
  'design-editor/text-launch-policy/v1' as const;
export const DESIGN_EDITOR_IMAGE_MAX_QUOTA_UNITS = 12;
export const DESIGN_EDITOR_IMAGE_MIN_TIMEOUT_MS = 1_000;
export const DESIGN_EDITOR_IMAGE_MAX_TIMEOUT_MS = 600_000;

export type ModelConnectionCapability =
  | 'text.generate'
  | 'code.generate'
  | 'image.generate'
  | 'image.edit'
  | 'image.evaluate';

export type DesignEditorTextProviderId = 'codex' | 'claude' | 'openai' | 'ollama';

export type DesignEditorTextLaunchPolicy = {
  schemaVersion: typeof DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION;
  expectedPolicyRevision?: string;
  connectionRef: string;
  providerId: DesignEditorTextProviderId;
  modelId: string;
  modelCatalogRevision?: string;
  reasoningEffort: 'low' | 'medium' | 'high';
  updatedAt: string;
};

export type DesignEditorImageGeneratorLaunchPolicy = {
  connectionRef: string;
  providerId: 'openai';
  modelId: string;
  quote: {
    currency: 'USD';
    unit: 'generator-candidate';
    unitCostMinor: number;
    revision: string;
  };
  quotaUnits: number;
};

export type DesignEditorImageCriticLaunchPolicy =
  | { enabled: false }
  | {
      enabled: true;
      connectionRef: string;
      providerId: 'openai';
      modelId: string;
      quote: {
        currency: 'USD';
        unit: 'vision-critic-evaluation';
        unitCostMinor: number;
        revision: string;
      };
      quotaUnits: number;
    };

export type DesignEditorImageLaunchPolicy = {
  schemaVersion: typeof DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION;
  expectedPolicyRevision?: string;
  generator: DesignEditorImageGeneratorLaunchPolicy;
  critic: DesignEditorImageCriticLaunchPolicy;
  maxCostMinor: number;
  timeoutMs: number;
  updatedAt: string;
};

export type ToolSettingsLaunch = {
  toolBaseUrl?: string | null;
  previewUrl?: string | null;
  workspaceRoot?: string | null;
  runId?: string | null;
  diagnostics?: boolean | null;
};

export type ToolSettingsFieldKind = 'text' | 'url' | 'path' | 'boolean' | 'select' | 'number';

export type ToolSettingsFieldOption = {
  label: string;
  value: string;
};

export type ToolSettingsFieldMapping =
  | 'launch.toolBaseUrl'
  | 'launch.previewUrl'
  | 'launch.workspaceRoot'
  | 'launch.runId'
  | 'launch.diagnostics'
  | 'designEditor.selectedNodeId'
  | 'designEditor.selectedTargetId'
  | 'designEditor.selectedSelector'
  | 'designEditor.viewportId'
  | 'designEditor.interactionMode';

export type ToolSettingsFieldManifest = {
  id: string;
  label: string;
  kind: ToolSettingsFieldKind;
  mapsTo: ToolSettingsFieldMapping;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string | number | boolean | null;
  options?: ToolSettingsFieldOption[];
};

export type ToolSettingsSectionManifest = {
  id: string;
  label: string;
  fields: ToolSettingsFieldManifest[];
};

export type ToolSettingsFormManifest = {
  schemaVersion: 'collab-tool-settings-form/v1';
  sections: ToolSettingsSectionManifest[];
};

export type ToolSettingsDesignEditor = {
  selectedNodeId?: string | null;
  selectedTargetId?: string | null;
  selectedSelector?: string | null;
  viewportId?: string | null;
  interactionMode?: 'select' | 'use-product' | 'edit-elements' | null;
};

export type ToolSettingsDesignValue = {
  nodeId: string;
  targetId?: string | null;
  selector?: string | null;
  propertyValues: Record<string, unknown>;
  updatedAt: string;
};

export type ToolServiceConfig = {
  serviceId: string;
  enabled: boolean;
  baseUrl?: string | null;
  rscEndpoint?: string | null;
  diagnostics?: boolean | null;
  updatedAt?: string;
};

export type ToolSettingsSnapshot = {
  schemaVersion: typeof TOOL_SETTINGS_SCHEMA_VERSION;
  toolId: string;
  surfaceId?: string;
  appId?: string;
  updatedAt: string;
  launch: ToolSettingsLaunch;
  services?: Record<string, ToolServiceConfig>;
  designEditor?: ToolSettingsDesignEditor;
  designEditorText?: DesignEditorTextLaunchPolicy;
  designEditorImage?: DesignEditorImageLaunchPolicy;
  designValues?: Record<string, ToolSettingsDesignValue>;
};

export type ToolSettingsBridgeMessage =
  | {
      protocol: typeof TOOL_SETTINGS_BRIDGE_PROTOCOL;
      type: 'settings.read';
      identity: ToolSettingsIdentity;
    }
  | {
      protocol: typeof TOOL_SETTINGS_BRIDGE_PROTOCOL;
      type: 'settings.write';
      snapshot: ToolSettingsSnapshot;
    }
  | {
      protocol: typeof TOOL_SETTINGS_BRIDGE_PROTOCOL;
      type: 'settings.changed' | 'settings.response';
      snapshot: ToolSettingsSnapshot | null;
    };

export type ToolSettingsIdentity = {
  toolId: string;
  surfaceId?: string;
};

export function createToolSettingsSnapshot(input: {
  toolId: string;
  surfaceId?: string;
  appId?: string;
  launch?: ToolSettingsLaunch;
  services?: Record<string, ToolServiceConfig>;
  designEditor?: ToolSettingsDesignEditor;
  designEditorText?: DesignEditorTextLaunchPolicy;
  designEditorImage?: DesignEditorImageLaunchPolicy;
  designValues?: Record<string, ToolSettingsDesignValue>;
  now?: Date;
}): ToolSettingsSnapshot {
  if (hasSecretLikeLaunchProperty(input)) {
    throw new Error('Tool settings must not contain credentials or resolved child environments.');
  }
  const designEditorImage = input.designEditorImage
    ? normalizeDesignEditorImageLaunchPolicy(input.designEditorImage)
    : undefined;
  if (input.designEditorImage && !designEditorImage) {
    throw new Error('Invalid Design Editor image launch policy.');
  }
  const designEditorText = input.designEditorText
    ? normalizeDesignEditorTextLaunchPolicy(input.designEditorText)
    : undefined;
  if (input.designEditorText && !designEditorText) {
    throw new Error('Invalid Design Editor text launch policy.');
  }
  return {
    schemaVersion: TOOL_SETTINGS_SCHEMA_VERSION,
    toolId: input.toolId,
    surfaceId: input.surfaceId,
    appId: input.appId,
    updatedAt: (input.now ?? new Date()).toISOString(),
    launch: input.launch ?? {},
    services: input.services,
    designEditor: input.designEditor,
    designEditorText,
    designEditorImage,
    designValues: input.designValues,
  };
}

export function toolSettingsStorageId(identity: ToolSettingsIdentity) {
  return `${identity.toolId}--${identity.surfaceId ?? 'global'}`;
}

export function encodeToolSettingsSnapshot(snapshot: ToolSettingsSnapshot) {
  if (hasSecretLikeLaunchProperty(snapshot)) {
    throw new Error('Tool settings must not contain credentials or resolved child environments.');
  }
  return encodeURIComponent(JSON.stringify(snapshot));
}

export function decodeToolSettingsSnapshot(
  value: string | null | undefined,
): ToolSettingsSnapshot | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(value)) as Partial<ToolSettingsSnapshot>;
    if (parsed.schemaVersion !== TOOL_SETTINGS_SCHEMA_VERSION || !parsed.toolId) return null;
    const designEditorImage = normalizeDesignEditorImageLaunchPolicy(parsed.designEditorImage);
    if (parsed.designEditorImage !== undefined && !designEditorImage) return null;
    const designEditorText = normalizeDesignEditorTextLaunchPolicy(parsed.designEditorText);
    if (parsed.designEditorText !== undefined && !designEditorText) return null;
    return {
      schemaVersion: TOOL_SETTINGS_SCHEMA_VERSION,
      toolId: parsed.toolId,
      surfaceId: parsed.surfaceId,
      appId: parsed.appId,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      launch: parsed.launch ?? {},
      services: normalizeServiceConfigRecord(parsed.services),
      designEditor: parsed.designEditor,
      designEditorText,
      designEditorImage,
      designValues: parsed.designValues,
    };
  } catch {
    return null;
  }
}

export function isToolSettingsSnapshot(value: unknown): value is ToolSettingsSnapshot {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ToolSettingsSnapshot>;
  if (hasSecretLikeLaunchProperty(candidate)) return false;
  return (
    candidate.schemaVersion === TOOL_SETTINGS_SCHEMA_VERSION &&
    typeof candidate.toolId === 'string' &&
    typeof candidate.updatedAt === 'string' &&
    Boolean(candidate.launch) &&
    typeof candidate.launch === 'object' &&
    (candidate.services === undefined ||
      candidate.services === null ||
      typeof candidate.services === 'object') &&
    (candidate.designEditorText === undefined ||
      normalizeDesignEditorTextLaunchPolicy(candidate.designEditorText) !== undefined) &&
    (candidate.designEditorImage === undefined ||
      normalizeDesignEditorImageLaunchPolicy(candidate.designEditorImage) !== undefined)
  );
}

export function normalizeDesignEditorTextLaunchPolicy(
  value: unknown,
): DesignEditorTextLaunchPolicy | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const candidate = value as Partial<DesignEditorTextLaunchPolicy>;
  const connectionRef = nonEmptyString(candidate.connectionRef);
  const modelId = nonEmptyString(candidate.modelId);
  const modelCatalogRevision =
    candidate.modelCatalogRevision === undefined
      ? undefined
      : nonEmptyString(candidate.modelCatalogRevision);
  const updatedAt = normalizedIsoDate(candidate.updatedAt);
  const expectedPolicyRevision =
    candidate.expectedPolicyRevision === undefined
      ? undefined
      : nonEmptyString(candidate.expectedPolicyRevision);
  if (
    candidate.schemaVersion !== DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION ||
    !connectionRef ||
    !isDesignEditorTextProviderId(candidate.providerId) ||
    !modelId ||
    (candidate.modelCatalogRevision !== undefined && !modelCatalogRevision) ||
    !['low', 'medium', 'high'].includes(candidate.reasoningEffort ?? '') ||
    !updatedAt ||
    (candidate.expectedPolicyRevision !== undefined && !expectedPolicyRevision)
  ) {
    return undefined;
  }
  return {
    schemaVersion: DESIGN_EDITOR_TEXT_LAUNCH_POLICY_SCHEMA_VERSION,
    ...(expectedPolicyRevision ? { expectedPolicyRevision } : {}),
    connectionRef,
    providerId: candidate.providerId,
    modelId,
    ...(modelCatalogRevision ? { modelCatalogRevision } : {}),
    reasoningEffort: candidate.reasoningEffort as 'low' | 'medium' | 'high',
    updatedAt,
  };
}

export function normalizeDesignEditorImageLaunchPolicy(
  value: unknown,
): DesignEditorImageLaunchPolicy | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const candidate = value as Partial<DesignEditorImageLaunchPolicy>;
  if (candidate.schemaVersion !== DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION) {
    return undefined;
  }
  const generator = normalizeGeneratorPolicy(candidate.generator);
  if (!generator) return undefined;
  const critic = normalizeCriticPolicy(candidate.critic);
  if (!critic) return undefined;
  const maxCostMinor = nonNegativeSafeInteger(candidate.maxCostMinor);
  const timeoutMs = boundedPositiveSafeInteger(
    candidate.timeoutMs,
    DESIGN_EDITOR_IMAGE_MIN_TIMEOUT_MS,
    DESIGN_EDITOR_IMAGE_MAX_TIMEOUT_MS,
  );
  const updatedAt = normalizedIsoDate(candidate.updatedAt);
  const expectedPolicyRevision =
    candidate.expectedPolicyRevision === undefined
      ? undefined
      : nonEmptyString(candidate.expectedPolicyRevision);
  if (
    maxCostMinor === undefined ||
    timeoutMs === undefined ||
    !updatedAt ||
    (candidate.expectedPolicyRevision !== undefined && !expectedPolicyRevision)
  )
    return undefined;
  const requiredCostMinor =
    generator.quotaUnits * generator.quote.unitCostMinor +
    (critic.enabled ? critic.quotaUnits * critic.quote.unitCostMinor : 0);
  if (!Number.isSafeInteger(requiredCostMinor) || maxCostMinor < requiredCostMinor) {
    return undefined;
  }
  return {
    schemaVersion: DESIGN_EDITOR_IMAGE_LAUNCH_POLICY_SCHEMA_VERSION,
    ...(expectedPolicyRevision ? { expectedPolicyRevision } : {}),
    generator,
    critic,
    maxCostMinor,
    timeoutMs,
    updatedAt,
  };
}

export function requiredDesignEditorImageCostMinor(
  policy: Pick<DesignEditorImageLaunchPolicy, 'generator' | 'critic'>,
): number {
  return (
    policy.generator.quotaUnits * policy.generator.quote.unitCostMinor +
    (policy.critic.enabled ? policy.critic.quotaUnits * policy.critic.quote.unitCostMinor : 0)
  );
}

export function isToolSettingsBridgeMessage(value: unknown): value is ToolSettingsBridgeMessage {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<ToolSettingsBridgeMessage>;
  if (candidate.protocol !== TOOL_SETTINGS_BRIDGE_PROTOCOL) return false;
  if (candidate.type === 'settings.read') {
    return Boolean((candidate as { identity?: ToolSettingsIdentity }).identity?.toolId);
  }
  if (candidate.type === 'settings.write') {
    return isToolSettingsSnapshot((candidate as { snapshot?: unknown }).snapshot);
  }
  if (candidate.type === 'settings.changed' || candidate.type === 'settings.response') {
    const snapshot = (candidate as { snapshot?: unknown }).snapshot;
    return snapshot === null || isToolSettingsSnapshot(snapshot);
  }
  return false;
}

function normalizeServiceConfigRecord(
  value: unknown,
): Record<string, ToolServiceConfig> | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const services: Record<string, ToolServiceConfig> = {};
  for (const [serviceId, config] of Object.entries(value as Record<string, unknown>)) {
    if (!config || typeof config !== 'object') continue;
    const candidate = config as Partial<ToolServiceConfig>;
    services[serviceId] = {
      serviceId: typeof candidate.serviceId === 'string' ? candidate.serviceId : serviceId,
      enabled: candidate.enabled !== false,
      baseUrl: candidate.baseUrl == null ? candidate.baseUrl : String(candidate.baseUrl),
      rscEndpoint:
        candidate.rscEndpoint == null ? candidate.rscEndpoint : String(candidate.rscEndpoint),
      diagnostics:
        candidate.diagnostics == null ? candidate.diagnostics : Boolean(candidate.diagnostics),
      updatedAt: typeof candidate.updatedAt === 'string' ? candidate.updatedAt : undefined,
    };
  }
  return Object.keys(services).length > 0 ? services : undefined;
}

function normalizeGeneratorPolicy(
  value: unknown,
): DesignEditorImageGeneratorLaunchPolicy | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const candidate = value as Partial<DesignEditorImageGeneratorLaunchPolicy>;
  const connectionRef = nonEmptyString(candidate.connectionRef);
  const modelId = nonEmptyString(candidate.modelId);
  const quote = normalizeQuote(candidate.quote, 'generator-candidate');
  const quotaUnits = boundedPositiveSafeInteger(
    candidate.quotaUnits,
    1,
    DESIGN_EDITOR_IMAGE_MAX_QUOTA_UNITS,
  );
  if (
    !connectionRef ||
    candidate.providerId !== 'openai' ||
    !modelId ||
    !quote ||
    quotaUnits === undefined
  ) {
    return undefined;
  }
  return {
    connectionRef,
    providerId: 'openai',
    modelId,
    quote,
    quotaUnits,
  };
}

function normalizeCriticPolicy(value: unknown): DesignEditorImageCriticLaunchPolicy | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const candidate = value as {
    enabled?: unknown;
    connectionRef?: unknown;
    providerId?: unknown;
    modelId?: unknown;
    quote?: unknown;
    quotaUnits?: unknown;
  };
  if (candidate.enabled === false) return { enabled: false };
  if (candidate.enabled !== true) return undefined;
  const connectionRef = nonEmptyString(candidate.connectionRef);
  const modelId = nonEmptyString(candidate.modelId);
  const quote = normalizeQuote(candidate.quote, 'vision-critic-evaluation');
  const quotaUnits = boundedPositiveSafeInteger(
    candidate.quotaUnits,
    1,
    DESIGN_EDITOR_IMAGE_MAX_QUOTA_UNITS,
  );
  if (
    !connectionRef ||
    candidate.providerId !== 'openai' ||
    !modelId ||
    !quote ||
    quotaUnits === undefined
  ) {
    return undefined;
  }
  return {
    enabled: true,
    connectionRef,
    providerId: 'openai',
    modelId,
    quote,
    quotaUnits,
  };
}

function normalizeQuote<TUnit extends 'generator-candidate' | 'vision-critic-evaluation'>(
  value: unknown,
  unit: TUnit,
):
  | {
      currency: 'USD';
      unit: TUnit;
      unitCostMinor: number;
      revision: string;
    }
  | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const candidate = value as {
    currency?: unknown;
    unit?: unknown;
    unitCostMinor?: unknown;
    revision?: unknown;
  };
  const unitCostMinor = positiveSafeInteger(candidate.unitCostMinor);
  const revision = nonEmptyString(candidate.revision);
  if (candidate.currency !== 'USD' || candidate.unit !== unit || !unitCostMinor || !revision) {
    return undefined;
  }
  return { currency: 'USD', unit, unitCostMinor, revision };
}

function nonEmptyString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const normalized = value.trim();
  return normalized || undefined;
}

function nonNegativeSafeInteger(value: unknown): number | undefined {
  return Number.isSafeInteger(value) && Number(value) >= 0 ? Number(value) : undefined;
}

function positiveSafeInteger(value: unknown): number | undefined {
  return Number.isSafeInteger(value) && Number(value) > 0 ? Number(value) : undefined;
}

function boundedPositiveSafeInteger(
  value: unknown,
  minimum: number,
  maximum: number,
): number | undefined {
  const integer = positiveSafeInteger(value);
  return integer !== undefined && integer >= minimum && integer <= maximum ? integer : undefined;
}

function normalizedIsoDate(value: unknown): string | undefined {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) return undefined;
  return value;
}

function isDesignEditorTextProviderId(value: unknown): value is DesignEditorTextProviderId {
  return value === 'codex' || value === 'claude' || value === 'openai' || value === 'ollama';
}

function hasSecretLikeLaunchProperty(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const secretKey =
    /^(?:apiKey|accessToken|refreshToken|authorization|childEnv|credentialValue|OPENAI_API_KEY)$/u;
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (secretKey.test(key)) return true;
    if (
      (key === 'designEditorImage' || key === 'designEditorText') &&
      hasSecretLikeLaunchProperty(entry)
    )
      return true;
    if ((key === 'generator' || key === 'critic') && hasSecretLikeLaunchProperty(entry))
      return true;
  }
  return false;
}
