import { Inject, Injectable } from '@nestjs/common';
import type {
  DesignEditorTextProviderId,
  ModelConnectionCapability,
} from '@collab/app-tool-runtime';
import type {
  ModelConnectionCatalogResolution,
  ModelConnectionCatalogResolver,
} from '../../../application/ports/outbound/model-connection-catalog-resolver.js';
import { PersonalSettingsService } from '../personal-settings/personal-settings.service.js';

@Injectable()
export class PersonalSettingsModelConnectionCatalogResolver implements ModelConnectionCatalogResolver {
  constructor(
    @Inject(PersonalSettingsService)
    private readonly personalSettings: PersonalSettingsService,
  ) {}

  async resolve(input: {
    userId: string;
    connectionRef: string;
  }): Promise<ModelConnectionCatalogResolution | undefined> {
    const entry = (await this.personalSettings.listPublicModelAuth(input.userId)).find(
      candidate => candidate.connectionRef === input.connectionRef,
    );
    if (!entry?.connectionRef || !isTextProvider(entry.providerId) || !entry.credentialStatus) {
      return undefined;
    }
    return {
      connectionRef: entry.connectionRef,
      providerId: entry.providerId,
      credentialStatus: entry.credentialStatus,
      capabilities: (entry.capabilities ?? []) as ModelConnectionCapability[],
      availableModels: entry.availableModels ?? (entry.selectedModel ? [entry.selectedModel] : []),
      ...(entry.modelCatalogRevision ? { modelCatalogRevision: entry.modelCatalogRevision } : {}),
    };
  }
}

function isTextProvider(value: string): value is DesignEditorTextProviderId {
  return value === 'codex' || value === 'claude' || value === 'openai' || value === 'ollama';
}
