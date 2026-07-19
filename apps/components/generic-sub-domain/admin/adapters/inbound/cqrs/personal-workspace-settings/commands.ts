import type {
  UpdatePersonalAgentSettingsInput,
  UpdatePersonalSettingsInput,
} from '../../../outbound/personal-settings/personal-settings.service.js';

export class UpdatePersonalSettingsCommand {
  constructor(readonly input: UpdatePersonalSettingsInput) {}
}

export class UpdatePersonalAgentSettingsCommand {
  constructor(readonly input: UpdatePersonalAgentSettingsInput) {}
}
