import type { ToolSurfaceDescriptor } from '../../../domain/preview-surface/index.js';
import type {
  DesignSurfaceManifest,
  DesignToolManifest,
  ToolInterfaceManifestEntry,
  ToolManifestBundle,
} from '../../../domain/tool-manifest/index.js';
import type { ToolInterfaceCapability, ToolInterfaceRequirement, ToolProvidedInterface } from '../../../domain/tool-interface/index.js';
import type { ToolSettingsFieldKind, ToolSettingsFieldMapping, ToolSettingsFormManifest } from '../../../domain/tool-settings/index.js';
import type { ToolDescriptor, ToolServiceCapability, ToolServiceDependencyDescriptor } from '../../../domain/tool/index.js';

export type ToolManifestValidationDiagnostic = {
  path: string;
  message: string;
};

export type ToolManifestRegistryModel = {
  tools: ToolDescriptor[];
  surfaces: ToolSurfaceDescriptor[];
  diagnostics: ToolManifestValidationDiagnostic[];
};

const CAPABILITY_LABELS: Record<ToolInterfaceCapability, string> = {
  'design-preview-host': 'Live preview host',
  'selectable-elements': '요소 선택',
  'preview-operation-apply': '미리보기 변경 적용',
  'editable-design-model': '편집 가능한 디자인 모델',
  'source-apply-approval': '소스 적용 승인',
  'mcp-tool-call': 'MCP 도구 호출',
  'workspace-context': '워크스페이스 컨텍스트',
};

const CAPABILITIES = new Set<ToolInterfaceCapability>(Object.keys(CAPABILITY_LABELS) as ToolInterfaceCapability[]);
const SETTINGS_FIELD_KINDS = new Set<ToolSettingsFieldKind>([
  'text',
  'url',
  'path',
  'boolean',
  'select',
  'number',
]);
const SETTINGS_FIELD_MAPPINGS = new Set<ToolSettingsFieldMapping>([
  'launch.toolBaseUrl',
  'launch.previewUrl',
  'launch.workspaceRoot',
  'launch.runId',
  'launch.diagnostics',
  'designEditor.selectedNodeId',
  'designEditor.selectedTargetId',
  'designEditor.selectedSelector',
  'designEditor.viewportId',
  'designEditor.interactionMode',
]);
const SERVICE_CAPABILITIES = new Set<ToolServiceCapability>(['http', 'websocket', 'rsc', 'mcp']);

export function createToolRegistryFromManifestBundle(bundle: ToolManifestBundle): ToolManifestRegistryModel {
  const diagnostics = validateToolManifestBundle(bundle);
  const tools = bundle.tools.map(toolFromManifest);
  const surfaces = bundle.surfaces.map(surfaceFromManifest);

  return {
    tools,
    surfaces,
    diagnostics,
  };
}

export function validateToolManifestBundle(bundle: ToolManifestBundle): ToolManifestValidationDiagnostic[] {
  const diagnostics: ToolManifestValidationDiagnostic[] = [];

  if (bundle.schemaVersion !== 'collab-tools/v1') {
    diagnostics.push({ path: 'schemaVersion', message: '지원하지 않는 tool manifest schemaVersion입니다.' });
  }

  const toolIds = new Set<string>();
  bundle.tools.forEach((tool, index) => {
    validateRequiredString(tool.id, `tools[${index}].id`, diagnostics);
    validateRequiredString(tool.label, `tools[${index}].label`, diagnostics);
    validateRequiredString(tool.service, `tools[${index}].service`, diagnostics);
    if (toolIds.has(tool.id)) diagnostics.push({ path: `tools[${index}].id`, message: `중복 도구 id입니다: ${tool.id}` });
    toolIds.add(tool.id);
    validateInterfaces(tool.requiredInterfaces, `tools[${index}].requiredInterfaces`, diagnostics);
    validateInterfaces(tool.optionalInterfaces ?? [], `tools[${index}].optionalInterfaces`, diagnostics);
    validateServiceDependencies(tool.serviceDependencies ?? [], `tools[${index}].serviceDependencies`, diagnostics);
    validateSettingsForm(tool.settings, `tools[${index}].settings`, diagnostics);
  });

  const surfaceIds = new Set<string>();
  bundle.surfaces.forEach((surface, index) => {
    validateRequiredString(surface.id, `surfaces[${index}].id`, diagnostics);
    validateRequiredString(surface.appId, `surfaces[${index}].appId`, diagnostics);
    validateRequiredString(surface.label, `surfaces[${index}].label`, diagnostics);
    validateRequiredString(surface.service, `surfaces[${index}].service`, diagnostics);
    if (surfaceIds.has(surface.id)) diagnostics.push({ path: `surfaces[${index}].id`, message: `중복 surface id입니다: ${surface.id}` });
    surfaceIds.add(surface.id);
    validateInterfaces(surface.providedInterfaces, `surfaces[${index}].providedInterfaces`, diagnostics);
    validateServiceDependencies(surface.providedServices ?? [], `surfaces[${index}].providedServices`, diagnostics);
    validateSettingsForm(surface.settings, `surfaces[${index}].settings`, diagnostics);
  });

  bundle.bindings?.bindings.forEach((binding, index) => {
    if (!toolIds.has(binding.toolId)) {
      diagnostics.push({ path: `bindings[${index}].toolId`, message: `알 수 없는 도구 id입니다: ${binding.toolId}` });
    }
    if (binding.surfaceId && !surfaceIds.has(binding.surfaceId)) {
      diagnostics.push({ path: `bindings[${index}].surfaceId`, message: `알 수 없는 surface id입니다: ${binding.surfaceId}` });
    }
  });

  return diagnostics;
}

export function toolFromManifest(manifest: DesignToolManifest): ToolDescriptor {
  return {
    id: manifest.id,
    label: manifest.label,
    description: manifest.description,
    version: manifest.version,
    author: manifest.author,
    service: manifest.service,
    kind: manifest.kind,
    accentToken: manifest.accentToken,
    keywords: manifest.keywords,
    launchBaseUrlEnvKey: manifest.launchBaseUrlEnvKey,
    launchBaseUrlFallback: manifest.launchBaseUrlFallback,
    settings: manifest.settings,
    dependencies: manifest.dependencies,
    serviceDependencies: manifest.serviceDependencies,
    requiredInterfaces: manifest.requiredInterfaces.map(entry => requirementFromManifest(entry, true)),
    optionalInterfaces: manifest.optionalInterfaces?.map(entry => requirementFromManifest(entry, false)),
  };
}

export function surfaceFromManifest(manifest: DesignSurfaceManifest): ToolSurfaceDescriptor {
  return {
    id: manifest.id,
    appId: manifest.appId,
    label: manifest.label,
    description: manifest.description,
    service: manifest.service,
    urlEnvKey: manifest.urlEnvKey,
    urlFallback: manifest.urlFallback,
    settings: manifest.settings,
    providedServices: manifest.providedServices,
    providedInterfaces: manifest.providedInterfaces.map(providedFromManifest),
  };
}

function requirementFromManifest(entry: ToolInterfaceManifestEntry, required: boolean): ToolInterfaceRequirement {
  const normalized = normalizeInterfaceEntry(entry);
  return {
    id: normalized.id,
    label: normalized.label,
    capability: normalized.capability,
    required,
  };
}

function providedFromManifest(entry: ToolInterfaceManifestEntry): ToolProvidedInterface {
  const normalized = normalizeInterfaceEntry(entry);
  return {
    id: normalized.id,
    label: normalized.label,
    capability: normalized.capability,
    readyByDefault: normalized.readyByDefault,
  };
}

function normalizeInterfaceEntry(entry: ToolInterfaceManifestEntry) {
  const capability = typeof entry === 'string' ? entry : entry.capability;
  const label = typeof entry === 'string' ? CAPABILITY_LABELS[capability] : entry.label ?? CAPABILITY_LABELS[capability];
  const id = typeof entry === 'string' ? capability : entry.id ?? entry.capability;
  const readyByDefault = typeof entry === 'string' ? undefined : entry.readyByDefault;

  return {
    id,
    label,
    capability,
    readyByDefault,
  };
}

function validateInterfaces(
  entries: ToolInterfaceManifestEntry[],
  path: string,
  diagnostics: ToolManifestValidationDiagnostic[],
) {
  entries.forEach((entry, index) => {
    const capability = typeof entry === 'string' ? entry : entry.capability;
    if (!CAPABILITIES.has(capability)) {
      diagnostics.push({ path: `${path}[${index}]`, message: `지원하지 않는 capability입니다: ${capability}` });
    }
  });
}

function validateRequiredString(
  value: string | undefined,
  path: string,
  diagnostics: ToolManifestValidationDiagnostic[],
) {
  if (!value || value.trim().length === 0) {
    diagnostics.push({ path, message: '필수 문자열 값이 필요합니다.' });
  }
}

function validateServiceDependencies(
  dependencies: ToolServiceDependencyDescriptor[],
  path: string,
  diagnostics: ToolManifestValidationDiagnostic[],
) {
  dependencies.forEach((dependency, index) => {
    const dependencyPath = `${path}[${index}]`;
    validateRequiredString(dependency.id, `${dependencyPath}.id`, diagnostics);
    validateRequiredString(dependency.label, `${dependencyPath}.label`, diagnostics);
    validateRequiredString(dependency.service, `${dependencyPath}.service`, diagnostics);
    if (!Array.isArray(dependency.capabilities) || dependency.capabilities.length === 0) {
      diagnostics.push({ path: `${dependencyPath}.capabilities`, message: '서비스 capability 배열이 필요합니다.' });
      return;
    }
    dependency.capabilities.forEach((capability, capabilityIndex) => {
      if (!SERVICE_CAPABILITIES.has(capability)) {
        diagnostics.push({
          path: `${dependencyPath}.capabilities[${capabilityIndex}]`,
          message: `지원하지 않는 서비스 capability입니다: ${capability}`,
        });
      }
    });
  });
}

function validateSettingsForm(
  settings: ToolSettingsFormManifest | undefined,
  path: string,
  diagnostics: ToolManifestValidationDiagnostic[],
) {
  if (!settings) return;
  if (settings.schemaVersion !== 'collab-tool-settings-form/v1') {
    diagnostics.push({ path: `${path}.schemaVersion`, message: '지원하지 않는 설정 form schemaVersion입니다.' });
  }
  if (!Array.isArray(settings.sections)) {
    diagnostics.push({ path: `${path}.sections`, message: '설정 섹션 배열이 필요합니다.' });
    return;
  }

  settings.sections.forEach((section, sectionIndex) => {
    const sectionPath = `${path}.sections[${sectionIndex}]`;
    validateRequiredString(section.id, `${sectionPath}.id`, diagnostics);
    validateRequiredString(section.label, `${sectionPath}.label`, diagnostics);
    if (!Array.isArray(section.fields)) {
      diagnostics.push({ path: `${sectionPath}.fields`, message: '설정 필드 배열이 필요합니다.' });
      return;
    }
    section.fields.forEach((field, fieldIndex) => {
      const fieldPath = `${sectionPath}.fields[${fieldIndex}]`;
      validateRequiredString(field.id, `${fieldPath}.id`, diagnostics);
      validateRequiredString(field.label, `${fieldPath}.label`, diagnostics);
      if (!SETTINGS_FIELD_KINDS.has(field.kind)) {
        diagnostics.push({ path: `${fieldPath}.kind`, message: `지원하지 않는 설정 필드 kind입니다: ${field.kind}` });
      }
      if (!SETTINGS_FIELD_MAPPINGS.has(field.mapsTo)) {
        diagnostics.push({ path: `${fieldPath}.mapsTo`, message: `지원하지 않는 설정 매핑입니다: ${field.mapsTo}` });
      }
      if (field.kind === 'select' && (!field.options || field.options.length === 0)) {
        diagnostics.push({ path: `${fieldPath}.options`, message: 'select 필드는 options가 필요합니다.' });
      }
    });
  });
}
