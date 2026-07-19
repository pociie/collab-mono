import type { ToolInterfaceReadiness } from '../../../domain/launch/index.js';
import type { ToolSurfaceDescriptor } from '../../../domain/preview-surface/index.js';
import type { ToolDescriptor } from '../../../domain/tool/index.js';

export function resolveToolInterfaceReadiness(
  tool: ToolDescriptor,
  surface: ToolSurfaceDescriptor | undefined,
): ToolInterfaceReadiness[] {
  return tool.requiredInterfaces.map(requirement => {
    const provided = surface?.providedInterfaces.find(item => item.capability === requirement.capability);
    if (!surface) {
      return {
        interfaceId: requirement.id,
        label: requirement.label,
        status: 'needs-configuration',
        message: '연결할 작업 대상이 선택되지 않았습니다.',
        actionId: 'select-surface',
      };
    }
    if (!provided) {
      return {
        interfaceId: requirement.id,
        label: requirement.label,
        status: 'unsupported',
        message: `${surface.label}에서 이 인터페이스를 제공하지 않습니다.`,
      };
    }
    if (provided.readyByDefault === false) {
      return {
        interfaceId: requirement.id,
        label: requirement.label,
        status: 'needs-configuration',
        message: `${surface.label}의 ${provided.label} 설정이 필요합니다.`,
        actionId: 'configure-interface',
      };
    }
    return {
      interfaceId: requirement.id,
      label: requirement.label,
      status: 'ready',
      message: `${surface.label}에서 사용할 수 있습니다.`,
    };
  });
}
