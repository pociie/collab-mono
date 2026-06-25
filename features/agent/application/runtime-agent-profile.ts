import type {
  WorkflowAIReasoningEffort,
  WorkflowAIToolPolicy,
} from './ports/outbound/workflow-ai-client.js';

export interface AgentRuntimeModelConnection {
  providerId: string;
  selectedModel?: string;
  reasoningEffort?: WorkflowAIReasoningEffort;
  toolPolicy?: WorkflowAIToolPolicy;
  connectionMethod?: 'apiKey' | 'cli' | 'cloudSignin' | 'localHttp';
  authenticated: boolean;
  baseUrl?: string;
  checkedAt?: string;
}

export interface AgentRuntimePersonalOverride {
  agentRole: string;
  preferredModel?: string;
  preferredProvider?: string;
  additionalInstructions?: string;
}

export interface AgentRuntimeSkillRef {
  name: string;
  source: 'local-artifact' | 'open-standard' | 'repository' | 'team-settings';
  path?: string;
  description?: string;
}

export interface AgentRuntimeMcpRef {
  name: string;
  transport?: 'stdio' | 'http' | 'sse';
  command?: string;
  description?: string;
}

export interface AgentRuntimeAgentProject {
  kind: 'collab-agent-project';
  version: 1;
  id: string;
  name: string;
  tier: 'personal' | 'team';
  scope: string[];
  generatedAt: string;
  instructionsPath: string;
  initScriptPath?: string;
  skillManifestPath: string;
  mcpManifestPath: string;
  preferredModel?: string;
  preferredProvider?: string;
  skills: AgentRuntimeSkillRef[];
  mcps: AgentRuntimeMcpRef[];
}

export interface AgentRuntimeArtifactManifest {
  kind: 'collab-agent-artifact-manifest';
  version: 1;
  scope: 'personal' | 'team';
  generatedAt: string;
  agents: Array<{
    id: string;
    name: string;
    tier: 'personal' | 'team';
    scope: string[];
    projectPath: string;
  }>;
}

export interface AgentRuntimeUserProfile {
  kind: 'collab-agent-runtime-profile';
  version: 1;
  scope: 'personal';
  profileId: 'active';
  userId?: string;
  generatedAt: string;
  activeTeamId: string;
  activeProjectId: string;
  assignedWorkAreaIds: string[];
  role?: string;
  overrides: AgentRuntimePersonalOverride[];
  modelConnections: AgentRuntimeModelConnection[];
}
