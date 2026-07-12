import type { ToolSurfaceDescriptor } from '../../../domain/preview-surface/index.js';
import type { ToolDescriptor } from '../../../domain/tool/index.js';
import type { ToolSurfaceHealthReadModel } from '../../../read-model.js';
import type { RuntimeEnvPort } from '../../ports/outbound/runtime-env-port.js';
import type { ToolSurfaceHealthPort } from '../../ports/outbound/tool-surface-health-port.js';

export async function checkToolSurfaceHealth(
  tool: ToolDescriptor,
  surface: ToolSurfaceDescriptor | undefined,
  env: RuntimeEnvPort,
  health: ToolSurfaceHealthPort,
): Promise<ToolSurfaceHealthReadModel> {
  if (!surface) {
    return {
      toolId: tool.id,
      surfaceId: '',
      status: 'needs-configuration',
      message: '연결을 확인할 작업 대상을 먼저 선택하세요.',
    };
  }

  const url = valueFromEnv(env, surface.urlEnvKey) ?? surface.urlFallback;
  if (!url) {
    return {
      toolId: tool.id,
      surfaceId: surface.id,
      status: 'needs-configuration',
      message: `${surface.label} URL이 설정되지 않았습니다.`,
    };
  }

  const result = await health.checkUrl(url);
  return {
    toolId: tool.id,
    surfaceId: surface.id,
    status: result.ok ? 'ready' : result.status,
    message: result.message,
    checkedUrl: url,
  };
}

function valueFromEnv(env: RuntimeEnvPort, key: string | undefined) {
  return key ? env.get(key) : undefined;
}
