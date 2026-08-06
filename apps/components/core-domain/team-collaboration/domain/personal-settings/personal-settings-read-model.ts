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
  connectionRef?: string;
  selectedModel?: string;
  reasoningEffort?: 'low' | 'medium' | 'high';
  toolPolicy?: WorkflowAIToolPolicy;
  connectionMethod?: 'apiKey' | 'cli' | 'cloudSignin' | 'localHttp';
  credentialStatus?:
    | 'ready'
    | 'not_authenticated'
    | 'missing'
    | 'invalid'
    | 'unavailable'
    | 'unknown'
    | 'migration_required';
  capabilities?: Array<
    | 'text.generate'
    | 'code.generate'
    | 'image.generate'
    | 'image.edit'
    | 'image.evaluate'
  >;
  availableModels?: string[];
  authenticated?: boolean;
  /** @deprecated Legacy persisted secret. Runtime read models must redact it. */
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
