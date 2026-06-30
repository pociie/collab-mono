import type {
  WorkflowAIToolPolicy,
} from '../agent-settings/agent-settings-read-model.js';
import type {
  WorkAreaRole,
} from '../work-area/work-area-read-model.js';

export interface PersonalAgentOverride {
  agentRole: WorkAreaRole;
  preferredModel?: string;
  preferredProvider?: string;
  additionalInstructions?: string;
}

export interface ModelAuthEntry {
  providerId: string;
  selectedModel?: string;
  reasoningEffort?: 'low' | 'medium' | 'high';
  toolPolicy?: WorkflowAIToolPolicy;
  connectionMethod?: 'apiKey' | 'cli' | 'cloudSignin' | 'localHttp';
  authenticated?: boolean;
  apiKey?: string;
  baseUrl?: string;
  organization?: string;
  checkedAt?: string;
}

export interface PersonalAgentSettingsDto {
  userId: string;
  overrides: PersonalAgentOverride[];
  modelAuth: ModelAuthEntry[];
}
