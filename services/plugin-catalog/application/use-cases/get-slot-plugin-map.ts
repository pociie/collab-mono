import { filterSlotPluginMapByService } from '../../domain/plugin-catalog.js';
import type { PluginActivationReader } from '../ports/outbound/plugin-activation-reader.js';

export interface GetSlotPluginMapQuery {
  userId:    string;
  serviceId: string;
}

export interface SlotPluginMapResult {
  userId:       string;
  serviceId:    string;
  slotPluginMap: Record<string, string[]>;
}

export interface GetSlotPluginMapUseCase {
  execute(query: GetSlotPluginMapQuery): Promise<SlotPluginMapResult>;
}

export function createGetSlotPluginMapUseCase(deps: {
  activationReader: PluginActivationReader;
}): GetSlotPluginMapUseCase {
  return {
    async execute({ userId, serviceId }) {
      const raw = await deps.activationReader.readByUser(userId);
      const slotPluginMap = filterSlotPluginMapByService(raw, serviceId);
      return { userId, serviceId, slotPluginMap };
    },
  };
}
