/** @deprecated Import from `@collab/feature-team-collaboration/rsc`. */
export {
  createTeamRscComponents,
} from './adapters/inbound/rsc/index.js';
export type {
  TeamRscDependencies,
} from './adapters/inbound/rsc/index.js';

export type { TeamStoreMember, TeamStoreRecord } from './adapters/outbound/storage/team-record.js';
export type {
  CollabMemberRole,
  CollabAgentsFile,
  CollabMembershipsFile,
  CollabPersonalSettings,
  CollabPersonalSettingsFile,
  CollabProject,
  CollabProjectsFile,
  CollabTeam,
  CollabTeamMembership,
  CollabTeamsFile,
  CollabUser,
  CollabUsersFile,
  CollabWorkArea,
  CollabWorkAreasFile,
} from './adapters/outbound/storage/team-contracts.js';
export { computeAvatarColor, computeInitials } from './adapters/outbound/storage/team-contracts.js';
export type {
  ColabPresence,
  ColabTeamRecord,
  ColabTeamRoster,
} from './adapters/outbound/storage/team-collab.js';

export { ObsidianApiClient } from './adapters/outbound/obsidian/obsidian-api-client.js';
export { TeamObsidianAdapter } from './adapters/outbound/obsidian/team-obsidian.adapter.js';
export {
  LocalPersonalSettingsAdapter,
  type LocalPersonalSettingsStorageConfig,
} from './adapters/outbound/obsidian/local-personal-settings.adapter.js';
export { TeamNotionAdapter } from './adapters/outbound/notion/team-notion.adapter.js';
export {
  AgentRuntimeProfileArtifactAdapter,
  type AgentRuntimeArtifactStorageConfig,
} from './adapters/outbound/agent-runtime/agent-runtime-profile-artifact.adapter.js';
