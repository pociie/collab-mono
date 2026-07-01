import {
  personalWorkspaceSettingsCommandHandlers,
  personalWorkspaceSettingsQueryHandlers,
} from './personal-workspace-settings/index.js';
import {
  teamAgentSettingsCommandHandlers,
  teamAgentSettingsQueryHandlers,
} from './team-agent-settings/index.js';
import { teamReadModelQueryHandlers } from './team-read-model/index.js';
import {
  teamStorageCommandHandlers,
  teamStorageQueryHandlers,
} from './team-storage/index.js';

export * from './personal-workspace-settings/index.js';
export * from './team-agent-settings/index.js';
export * from './team-read-model/index.js';
export * from './team-storage/index.js';

export const teamCommandHandlers = [
  ...teamStorageCommandHandlers,
  ...teamAgentSettingsCommandHandlers,
  ...personalWorkspaceSettingsCommandHandlers,
];

export const teamQueryHandlers = [
  ...teamStorageQueryHandlers,
  ...teamReadModelQueryHandlers,
  ...teamAgentSettingsQueryHandlers,
  ...personalWorkspaceSettingsQueryHandlers,
];
