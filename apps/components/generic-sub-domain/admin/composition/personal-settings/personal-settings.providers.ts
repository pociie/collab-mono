import { LocalCliAuthService } from '../../adapters/outbound/personal-settings/local-cli-auth.service.js';
import { PersonalSettingsService } from '../../adapters/outbound/personal-settings/personal-settings.service.js';
import { PluginSettingsService } from '../../adapters/outbound/personal-settings/plugin-settings.service.js';
import { ModelCredentialVault } from '../../adapters/outbound/personal-settings/model-credential-vault.js';
import { OpenAiImageModelAccessProbe } from '../../application/ports/outbound/openai-image-model-access-probe.js';
import { OpenAiImageModelAccessHttpProbe } from '../../adapters/outbound/personal-settings/openai-image-model-access-http.probe.js';
import {
  createModelCredentialStore,
  MODEL_CREDENTIAL_STORE,
} from '../../adapters/outbound/personal-settings/model-credential-store.js';

export const TEAM_SETTINGS_PROVIDERS = [
  LocalCliAuthService,
  {
    provide: MODEL_CREDENTIAL_STORE,
    useFactory: () => createModelCredentialStore(),
  },
  ModelCredentialVault,
  {
    provide: OpenAiImageModelAccessHttpProbe,
    useFactory: () => new OpenAiImageModelAccessHttpProbe(),
  },
  {
    provide: OpenAiImageModelAccessProbe,
    useExisting: OpenAiImageModelAccessHttpProbe,
  },
  PersonalSettingsService,
  PluginSettingsService,
];
