import type { PromptRunContextEvidenceSource } from '../context/prompt-run-context-evidence-materialization-types.js';

export interface ModelProvider {
  readonly id: string;
  readonly kind: 'anthropic' | 'openai' | 'ollama';
  readonly baseUrl?: string;
  readonly models: readonly string[];
}

export interface ModelAuthEntry {
  readonly providerId: string;
  readonly connectionRef?: string;
  readonly selectedModel?: string;
  readonly reasoningEffort?: 'low' | 'medium' | 'high';
  readonly toolPolicy?: {
    readonly executionProfile?: 'strict' | 'guided' | 'loosePersonal';
    readonly webSearch?: 'disabled' | 'allowed';
    readonly browserFetch?: 'disabled' | 'allowed';
    readonly fileRead?: 'disabled' | 'workspaceOnly' | 'allowedRoots';
    readonly shellCommand?: 'disabled' | 'readOnly' | 'allowed';
    readonly workspaceEdit?: 'disabled' | 'proposalOnly' | 'allowed';
    readonly providerNativeTools?: 'disabled' | 'allowed';
    readonly approvedRoots?: readonly string[];
    readonly blockedPatterns?: readonly string[];
  };
  readonly connectionMethod?: 'apiKey' | 'cli' | 'cloudSignin' | 'localHttp';
  readonly credentialStatus?:
    | 'ready'
    | 'not_authenticated'
    | 'missing'
    | 'invalid'
    | 'unavailable'
    | 'unknown'
    | 'migration_required';
  readonly capabilities?: readonly (
    | 'text.generate'
    | 'code.generate'
    | 'image.generate'
    | 'image.edit'
    | 'image.evaluate'
  )[];
  readonly availableModels?: readonly string[];
  readonly authenticated?: boolean;
  /** @deprecated Public Team settings must not carry execution secrets. */
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly organization?: string;
  readonly checkedAt?: string;
}

export interface RuntimeArtifactSkillRef {
  readonly name: string;
  readonly packageRef?: string;
  readonly standard?: 'agent-skills' | string;
  readonly descriptorPath?: string;
  readonly source?: string;
  readonly path?: string;
  readonly description?: string;
  readonly loadMode?: 'descriptor' | 'progressive' | 'body' | 'script';
  readonly selection?: {
    readonly priority?: number;
    readonly workAreas?: readonly string[];
    readonly loadMode?: 'descriptor' | 'progressive' | 'body' | 'script';
  };
  readonly policyOverlay?: Readonly<Record<string, unknown>>;
}

export interface RuntimeArtifactMcpServerRef {
  readonly name: string;
  readonly serverName?: string;
  readonly transport?: 'stdio' | 'http' | 'sse' | string;
  readonly command?: string;
  readonly args?: readonly string[];
  readonly url?: string;
  readonly trust?: string;
  readonly source?: string;
  readonly description?: string;
  readonly requiresApproval?: boolean;
  readonly capabilitySnapshot?: {
    readonly tools: readonly string[];
    readonly resources: readonly string[];
    readonly prompts: readonly string[];
    readonly requiresConsent?: boolean;
    readonly descriptorHash?: string;
    readonly approvedDescriptorHash?: string;
    readonly source?: string;
    readonly approvedSource?: string;
    readonly version?: string;
    readonly approvedVersion?: string;
  };
}

export interface RuntimeArtifactMcpCapabilitySnapshot {
  readonly serverName: string;
  readonly listedAt?: string;
  readonly tools: readonly string[];
  readonly resources: readonly string[];
  readonly prompts: readonly string[];
  readonly requiresConsent?: boolean;
  readonly descriptorHash?: string;
  readonly approvedDescriptorHash?: string;
  readonly source?: string;
  readonly approvedSource?: string;
  readonly version?: string;
  readonly approvedVersion?: string;
}

export interface RuntimeArtifactAssistantHookRef {
  readonly name: string;
  readonly source?: string;
  readonly path?: string;
  readonly description?: string;
  readonly trigger?: 'manual' | 'workflow_event' | 'tool_assist';
  readonly loadMode?: 'descriptor' | 'script';
  readonly policyOverlay?: Readonly<Record<string, unknown>>;
}

export interface RuntimeArtifactPolicySnapshot {
  readonly context?: Readonly<Record<string, unknown>>;
  readonly tools?: Readonly<Record<string, unknown>>;
  readonly handoff?: Readonly<Record<string, unknown>>;
}

export interface LocalAgentDefinition {
  readonly id: string;
  readonly name?: string;
  readonly tier: 'team' | 'personal';
  readonly scope: readonly string[];
  readonly instructions?: string;
  readonly skills?: readonly string[];
  readonly mcps?: readonly string[];
  readonly assistantHooks?: readonly string[];
  readonly skillRefs?: readonly RuntimeArtifactSkillRef[];
  readonly mcpRefs?: readonly RuntimeArtifactMcpServerRef[];
  readonly assistantHookRefs?: readonly RuntimeArtifactAssistantHookRef[];
  readonly policies?: RuntimeArtifactPolicySnapshot;
  readonly initScript?: string;
}

export interface TeamAgentPolicy {
  readonly allowModelOverride: boolean;
  readonly allowInstructionAppend: boolean;
  readonly requiresApproval: boolean;
  readonly preferredModel: string;
  readonly preferredProvider?: string;
}

export interface CollabAgentEntry {
  readonly agent: LocalAgentDefinition;
  readonly policy: TeamAgentPolicy;
}

export interface LocalWorkflowDeclaration {
  readonly id: string;
  readonly fromAgentId: string;
  readonly toAgentId: string;
  readonly spec: {
    readonly trigger: string;
    readonly context: string;
    readonly autoRoute: boolean;
  };
  readonly policy: { readonly maxSessionWait: string; readonly maxCoordination: number };
  readonly confidencePolicy?: {
    readonly threshold: number;
    readonly spawnBudgetHint: number;
    readonly lowConfidenceAction:
      | 'request_context'
      | 'add_review_agent'
      | 'request_approval'
      | 'stop';
  };
  readonly markdown?: string;
}

export interface RuntimeArtifactBundle {
  readonly source: 'compiled-artifact';
  readonly scope: 'personal' | 'team';
  readonly generatedAt?: string;
  readonly entries: readonly CollabAgentEntry[];
  readonly skillPackages?: readonly RuntimeArtifactSkillRef[];
  readonly mcpServers?: readonly RuntimeArtifactMcpServerRef[];
  readonly mcpCapabilitySnapshots?: readonly RuntimeArtifactMcpCapabilitySnapshot[];
  readonly assistantHooks?: readonly RuntimeArtifactAssistantHookRef[];
  readonly policies?: RuntimeArtifactPolicySnapshot;
}

export interface TeamRuntimeSettings {
  readonly entries: readonly CollabAgentEntry[];
  readonly declarations: readonly LocalWorkflowDeclaration[];
  readonly contextEvidence?: Readonly<
    Record<string, ReadonlyArray<PromptRunContextEvidenceSource>>
  >;
}

export interface TeamModelSettings extends TeamRuntimeSettings {
  readonly defaultModel?: string;
  readonly modelProviders: readonly ModelProvider[];
  readonly modelAuth: readonly ModelAuthEntry[];
}
