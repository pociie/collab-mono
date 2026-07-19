import type { ToolLaunchTarget } from '../../../domain/launch/index.js';
import type { ToolSurfaceDescriptor } from '../../../domain/preview-surface/index.js';
import type { ToolSettingsSnapshot } from '../../../domain/tool-settings/index.js';
import type { ToolDescriptor } from '../../../domain/tool/index.js';
import type { RuntimeEnvPort } from '../../ports/outbound/runtime-env-port.js';
import { resolveToolInterfaceReadiness } from '../resolve-tool-interface-readiness/resolve-tool-interface-readiness.js';

export function resolveToolLaunch(
  tool: ToolDescriptor,
  surface: ToolSurfaceDescriptor | undefined,
  env: RuntimeEnvPort,
  settings?: ToolSettingsSnapshot | null,
): ToolLaunchTarget {
  const baseUrl = cleanSettingValue(settings?.launch.toolBaseUrl)
    ?? valueFromEnv(env, tool.launchBaseUrlEnvKey)
    ?? tool.launchBaseUrlFallback;
  const surfaceUrl = surface
    ? cleanSettingValue(settings?.launch.previewUrl)
      ?? valueFromEnv(env, surface.urlEnvKey)
      ?? surface.urlFallback
    : undefined;
  const requiredInterfaces = [
    ...resolveToolInterfaceReadiness(tool, surface),
    ...urlReadiness(tool, surface, baseUrl, surfaceUrl),
    ...requiredSettingsReadiness(tool, surface, settings),
  ];

  if (!baseUrl) {
    return {
      toolId: tool.id,
      surfaceId: surface?.id,
      external: true,
      requiredInterfaces,
    };
  }

  const url = new URL(baseUrl);
  if (surface && surfaceUrl) {
    url.searchParams.set('previewUrl', surfaceUrl);
    url.searchParams.set('previewAppId', surface.appId);
  }
  const workspaceRoot = cleanSettingValue(settings?.launch.workspaceRoot) ?? env.get('VITE_WORKSPACE_ROOT');
  if (workspaceRoot) url.searchParams.set('workspaceRoot', workspaceRoot);
  const runId = cleanSettingValue(settings?.launch.runId);
  if (runId) url.searchParams.set('runId', runId);
  if (settings?.launch.diagnostics) url.searchParams.set('diagnostics', '1');

  return {
    toolId: tool.id,
    surfaceId: surface?.id,
    url: url.toString(),
    external: true,
    requiredInterfaces,
  };
}

function valueFromEnv(env: RuntimeEnvPort, key: string | undefined) {
  return key ? env.get(key) : undefined;
}

function cleanSettingValue(value: string | null | undefined) {
  const nextValue = value?.trim();
  return nextValue ? nextValue : undefined;
}

function urlReadiness(
  tool: ToolDescriptor,
  surface: ToolSurfaceDescriptor | undefined,
  baseUrl: string | undefined,
  surfaceUrl: string | undefined,
) {
  const readiness: ToolLaunchTarget['requiredInterfaces'] = [];
  if (!baseUrl) {
    readiness.push({
      interfaceId: `${tool.id}-launch-url`,
      label: '도구 실행 URL',
      status: 'needs-configuration',
      message: `${tool.label} 실행 URL을 설정하세요.`,
      actionId: tool.launchBaseUrlEnvKey,
    });
  }
  if (surface && !surfaceUrl) {
    readiness.push({
      interfaceId: `${surface.id}-surface-url`,
      label: '작업 대상 URL',
      status: 'needs-configuration',
      message: `${surface.label} URL을 설정하세요.`,
      actionId: surface.urlEnvKey,
    });
  }
  return readiness;
}

function requiredSettingsReadiness(
  tool: ToolDescriptor,
  surface: ToolSurfaceDescriptor | undefined,
  settings: ToolSettingsSnapshot | null | undefined,
) {
  const readiness: ToolLaunchTarget['requiredInterfaces'] = [];
  const forms = [
    { ownerId: tool.id, settings: tool.settings },
    ...(surface ? [{ ownerId: surface.id, settings: surface.settings }] : []),
  ];

  for (const form of forms) {
    for (const section of form.settings?.sections ?? []) {
      for (const field of section.fields) {
        if (!field.required) continue;
        if (field.mapsTo === 'launch.toolBaseUrl' || field.mapsTo === 'launch.previewUrl') continue;
        if (settingHasValue(settings, field.mapsTo, field.defaultValue)) continue;
        readiness.push({
          interfaceId: `${form.ownerId}-${field.id}-setting`,
          label: field.label,
          status: 'needs-configuration',
          message: `${field.label} 설정이 필요합니다.`,
          actionId: field.mapsTo,
        });
      }
    }
  }

  return readiness;
}

function settingHasValue(
  settings: ToolSettingsSnapshot | null | undefined,
  mapsTo: string,
  defaultValue: unknown,
) {
  const value = valueAtSettingPath(settings, mapsTo) ?? defaultValue;
  if (typeof value === 'string') return value.trim().length > 0;
  return value !== undefined && value !== null;
}

function valueAtSettingPath(settings: ToolSettingsSnapshot | null | undefined, mapsTo: string) {
  if (!settings) return undefined;
  if (mapsTo === 'launch.toolBaseUrl') return settings.launch.toolBaseUrl;
  if (mapsTo === 'launch.previewUrl') return settings.launch.previewUrl;
  if (mapsTo === 'launch.workspaceRoot') return settings.launch.workspaceRoot;
  if (mapsTo === 'launch.runId') return settings.launch.runId;
  if (mapsTo === 'launch.diagnostics') return settings.launch.diagnostics;
  if (mapsTo === 'designEditor.selectedNodeId') return settings.designEditor?.selectedNodeId;
  if (mapsTo === 'designEditor.selectedTargetId') return settings.designEditor?.selectedTargetId;
  if (mapsTo === 'designEditor.selectedSelector') return settings.designEditor?.selectedSelector;
  if (mapsTo === 'designEditor.viewportId') return settings.designEditor?.viewportId;
  if (mapsTo === 'designEditor.interactionMode') return settings.designEditor?.interactionMode;
  return undefined;
}
