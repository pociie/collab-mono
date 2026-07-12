import type { ToolInterfaceReadinessStatus } from '../../../domain/launch/index.js';
import type {
  PresetToolEntry,
  PresetToolInterfaceEntry,
  PresetToolSurfaceEntry,
  ToolCatalogEntry,
} from '../../../read-model.js';

export function toPresetToolEntry(entry: ToolCatalogEntry): PresetToolEntry {
  const readyCount = entry.readiness.filter(item => item.status === 'ready').length;
  const totalCount = entry.readiness.length;
  const blockingReadiness = entry.readiness.find(item => item.status !== 'ready');
  const readinessStatus = blockingReadiness?.status ?? 'ready';

  return {
    id: entry.tool.id,
    label: entry.tool.label,
    description: entry.tool.description,
    author: entry.tool.author,
    version: entry.tool.version,
    service: entry.tool.service,
    accent: entry.tool.accentToken,
    keywords: entry.tool.keywords,
    settings: entry.tool.settings,
    interfaceSummary: `${readyCount}/${totalCount}개 필수 인터페이스 준비됨`,
    readinessLabel: readinessLabel(readinessStatus),
    readinessTone: readinessTone(readinessStatus),
    requiredInterfaces: entry.readiness.map((item): PresetToolInterfaceEntry => ({
      id: item.interfaceId,
      label: item.label,
      status: item.status,
      message: item.message,
    })),
    compatibleSurfaces: entry.compatibleSurfaces.map((surface): PresetToolSurfaceEntry => ({
      id: surface.id,
      appId: surface.appId,
      label: surface.label,
      description: surface.description,
      service: surface.service,
      selected: surface.id === entry.selectedSurfaceId,
      settings: surface.settings,
    })),
    primaryAction: entry.launch
      ? {
        id: `open-${entry.tool.id}`,
        label: '열기',
        url: entry.launch.url,
        external: entry.launch.external,
        disabled: !entry.launch.url || entry.launch.requiredInterfaces.some(item => item.status !== 'ready'),
      }
      : undefined,
  };
}

function readinessLabel(status: ToolInterfaceReadinessStatus) {
  if (status === 'ready') return '사용 가능';
  if (status === 'needs-configuration') return '설정 필요';
  if (status === 'not-running') return '실행 확인 필요';
  if (status === 'unsupported') return '미지원';
  return '차단됨';
}

function readinessTone(status: ToolInterfaceReadinessStatus): PresetToolEntry['readinessTone'] {
  if (status === 'ready') return 'ready';
  if (status === 'unsupported' || status === 'blocked') return 'blocked';
  if (status === 'needs-configuration' || status === 'not-running') return 'warning';
  return 'neutral';
}
