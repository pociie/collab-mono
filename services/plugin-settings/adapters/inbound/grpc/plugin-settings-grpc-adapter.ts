import type { GetSlotPluginMapUseCase } from '../../../application/use-cases/get-slot-plugin-map.js';
import type { SERVER_PLUGIN_CATALOG } from '../../../domain/plugin-catalog.js';

// ── 응답 타입 ────────────────────────────────────────────────────────────────

export type GrpcSlotEntry = {
  slotId:    string;
  pluginIds: string[];
};

export type GrpcGetPluginSettingsResponse = {
  userId:    string;
  serviceId: string;
  slots:     GrpcSlotEntry[];
};

export type GrpcTransformDocumentOverviewResponse = {
  overviewJson: Buffer;
  changed:      boolean;
};

export type GrpcPluginCatalogEntry = {
  pluginId:  string;
  serviceId: string;
  slotIds:   string[];
};

export type GrpcGetPluginCatalogResponse = {
  entries: GrpcPluginCatalogEntry[];
};

// ── 핸들러 인터페이스 ────────────────────────────────────────────────────────

export interface PluginSettingsGrpcHandler {
  getPluginSettings(req: {
    userId:    string;
    serviceId: string;
  }): Promise<GrpcGetPluginSettingsResponse>;

  transformDocumentOverview(req: {
    pluginId:     string;
    teamId:       string;
    overviewJson: Buffer;
  }): Promise<GrpcTransformDocumentOverviewResponse>;

  getPluginCatalog(req: Record<string, never>): Promise<GrpcGetPluginCatalogResponse>;
}

// ── 어댑터 팩토리 ────────────────────────────────────────────────────────────

export function createPluginSettingsGrpcAdapter(
  getSlotPluginMap: GetSlotPluginMapUseCase,
  catalog: typeof SERVER_PLUGIN_CATALOG,
): PluginSettingsGrpcHandler {
  return {
    async getPluginSettings({ userId, serviceId }) {
      const result = await getSlotPluginMap.execute({ userId, serviceId });

      const slots: GrpcSlotEntry[] = Object.entries(result.slotPluginMap).map(
        ([slotId, pluginIds]) => ({ slotId, pluginIds }),
      );

      return { userId, serviceId, slots };
    },

    async transformDocumentOverview({ overviewJson }) {
      // Phase 2 stub: 플러그인별 transform 로직은 추후 플러그인 서버 레지스트리와 연동
      // 현재는 원본 overview를 그대로 반환해 RSC 인-프로세스 플러그인이 계속 처리한다.
      return { overviewJson, changed: false };
    },

    async getPluginCatalog() {
      const entries: GrpcPluginCatalogEntry[] = Object.entries(catalog).map(
        ([pluginId, { serviceId, slotIds }]) => ({ pluginId, serviceId, slotIds }),
      );
      return { entries };
    },
  };
}
