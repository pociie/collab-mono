import { AgentRuntimeProfileArtifactAdapter } from '../../adapters/outbound/agent-runtime/agent-runtime-profile-artifact.adapter.js';
import type {
  TeamAgentSettingsDto,
} from '../../read-model.js';
import type {
  CollabPersonalSettings,
} from '../personal/team-personal-settings-composition.js';

export interface TeamRuntimeProfileWriter {
  writeUserProfile(settings: CollabPersonalSettings): Promise<void>;
  writeTeamProfile(settings: TeamAgentSettingsDto): Promise<void>;
}

export function createTeamRuntimeProfileWriter(config: {
  readonly collabRoot: string;
}): TeamRuntimeProfileWriter {
  return new AgentRuntimeProfileArtifactAdapter(config);
}
