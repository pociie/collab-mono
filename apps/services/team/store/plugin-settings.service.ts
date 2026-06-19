import { Injectable } from '@nestjs/common';
import {
  createPluginSettingsSidecar,
  createPersonalSettingsPluginAdapter,
} from '@collab/service-plugin-settings';
import type { PluginSettingsSidecar } from '@collab/service-plugin-settings';
import { PersonalSettingsService } from './personal-settings.service.js';

/**
 * NestJS provider that wires the plugin-settings sidecar with the
 * PersonalSettingsService storage adapter.
 *
 * Consumers inject this service and call getSlotPluginMap.execute({ userId, serviceId })
 * to get only the slots relevant to the requesting RSC service.
 */
@Injectable()
export class PluginSettingsService {
  private readonly sidecar: PluginSettingsSidecar;

  constructor(private readonly personalSettings: PersonalSettingsService) {
    const activationReader = createPersonalSettingsPluginAdapter({
      readSlotPluginMap: async (userId) => {
        const settings = await this.personalSettings.findByUser(userId);
        return settings?.slotPluginMap ?? {};
      },
    });
    this.sidecar = createPluginSettingsSidecar({ activationReader });
  }

  get getSlotPluginMap() {
    return this.sidecar.getSlotPluginMap;
  }
}
