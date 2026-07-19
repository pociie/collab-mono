import type { ToolSurfaceDescriptor } from '../../../domain/preview-surface/index.js';
import type { ToolServiceConfig, ToolSettingsSnapshot } from '../../../domain/tool-settings/index.js';
import type { ToolDescriptor, ToolServiceDependencyDescriptor } from '../../../domain/tool/index.js';
import type { ToolServiceReadiness } from '../../../read-model.js';
import type { RuntimeEnvPort } from '../../ports/outbound/runtime-env-port.js';

export function resolveToolServiceReadiness(
  tool: ToolDescriptor,
  surface: ToolSurfaceDescriptor | undefined,
  env: RuntimeEnvPort,
  settings?: ToolSettingsSnapshot | null,
): ToolServiceReadiness[] {
  return uniqueServiceDependencies([
    ...(tool.serviceDependencies ?? []),
    ...(surface?.providedServices ?? []),
  ]).map(dependency => {
    const config = settings?.services?.[dependency.id];
    const enabled = config?.enabled ?? (dependency.required || Boolean(dependency.urlFallback));
    const baseUrl = cleanSettingValue(config?.baseUrl)
      ?? valueFromEnv(env, dependency.urlEnvKey)
      ?? dependency.urlFallback;
    const rscEndpoint = cleanSettingValue(config?.rscEndpoint)
      ?? endpointFromBaseUrl(baseUrl, dependency.rscPath);

    if (!enabled) {
      return {
        ...entryBase(dependency, config, enabled, baseUrl, rscEndpoint),
        status: dependency.required ? 'blocked' : 'disabled',
        message: dependency.required
          ? `${dependency.label} 서비스가 비활성화되어 있습니다.`
          : `${dependency.label} 서비스가 꺼져 있습니다.`,
      };
    }

    if (!baseUrl) {
      return {
        ...entryBase(dependency, config, enabled, baseUrl, rscEndpoint),
        status: dependency.required ? 'needs-configuration' : 'disabled',
        message: dependency.required
          ? `${dependency.label} URL을 설정하세요.`
          : `${dependency.label} URL이 설정되지 않았습니다.`,
      };
    }

    if (dependency.capabilities.includes('rsc') && !rscEndpoint) {
      return {
        ...entryBase(dependency, config, enabled, baseUrl, rscEndpoint),
        status: 'needs-configuration',
        message: `${dependency.label} RSC endpoint를 설정하세요.`,
      };
    }

    return {
      ...entryBase(dependency, config, enabled, baseUrl, rscEndpoint),
      status: 'ready',
      message: `${dependency.label} 서비스 설정이 준비되었습니다.`,
    };
  });
}

export function createDefaultServiceConfigs(
  tool: ToolDescriptor,
  surface: ToolSurfaceDescriptor | undefined,
): Record<string, ToolServiceConfig> | undefined {
  const dependencies = uniqueServiceDependencies([
    ...(tool.serviceDependencies ?? []),
    ...(surface?.providedServices ?? []),
  ]);
  if (dependencies.length === 0) return undefined;

  return Object.fromEntries(
    dependencies.map(dependency => {
      const baseUrl = dependency.urlFallback ?? null;
      return [dependency.id, {
        serviceId: dependency.id,
        enabled: true,
        baseUrl,
        rscEndpoint: endpointFromBaseUrl(baseUrl ?? undefined, dependency.rscPath) ?? null,
        diagnostics: false,
      }];
    }),
  );
}

function entryBase(
  dependency: ToolServiceDependencyDescriptor,
  config: ToolServiceConfig | undefined,
  enabled: boolean,
  baseUrl: string | undefined,
  rscEndpoint: string | undefined,
): Omit<ToolServiceReadiness, 'status' | 'message'> {
  return {
    id: dependency.id,
    label: dependency.label,
    service: dependency.service,
    required: dependency.required,
    capabilities: dependency.capabilities,
    enabled,
    baseUrl,
    rscEndpoint,
    healthPath: dependency.healthPath,
    devProcess: dependency.devProcess,
    config,
  };
}

function uniqueServiceDependencies(
  dependencies: ToolServiceDependencyDescriptor[],
): ToolServiceDependencyDescriptor[] {
  const seen = new Set<string>();
  return dependencies.filter(dependency => {
    if (seen.has(dependency.id)) return false;
    seen.add(dependency.id);
    return true;
  });
}

function endpointFromBaseUrl(baseUrl: string | undefined, path: string | undefined) {
  if (!baseUrl || !path) return undefined;
  try {
    return new URL(path, baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`).toString();
  } catch {
    return undefined;
  }
}

function valueFromEnv(env: RuntimeEnvPort, key: string | undefined) {
  return key ? env.get(key) : undefined;
}

function cleanSettingValue(value: string | null | undefined) {
  const nextValue = value?.trim();
  return nextValue ? nextValue : undefined;
}
