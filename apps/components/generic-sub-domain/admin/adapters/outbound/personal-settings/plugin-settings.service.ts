import { Inject, Injectable } from '@nestjs/common';
import {
  createPluginCatalogService,
  createPersonalSettingsPluginAdapter,
} from '@collab/service-plugin-catalog/engine';
import type { PluginCatalogService } from '@collab/service-plugin-catalog/engine';
import type { GetSlotPluginMapUseCase } from '@collab/service-plugin-catalog';
import { PersonalSettingsService } from './personal-settings.service.js';

/**
 * NestJS provider that wires the plugin catalog service with the
 * PersonalSettingsService storage adapter.
 *
 * Consumers inject this service and call getSlotPluginMap.execute({ userId, serviceId })
 * to get only the slots relevant to the requesting RSC service.
 */
@Injectable()
export class PluginSettingsService {
  private readonly catalogService: PluginCatalogService;

  constructor(
    @Inject(PersonalSettingsService)
    private readonly personalSettings: PersonalSettingsService,
  ) {
    const activationReader = createPersonalSettingsPluginAdapter({
      readSlotPluginMap: async userId => {
        const settings = await this.personalSettings.findByUser(userId);
        return settings?.slotPluginMap ?? {};
      },
    });
    this.catalogService = createPluginCatalogService({ activationReader });
  }

  get getSlotPluginMap(): GetSlotPluginMapUseCase {
    return this.catalogService.getSlotPluginMap;
  }
}
