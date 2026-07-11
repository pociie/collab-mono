import type { AgentRuntimeUserProfile } from './runtime-agent-profile.js';
import type { WorkflowAIToolPolicy } from './ports/outbound/workflow-ai-client.js';
import type { LoadedContextItem } from './ports/inbound/inspect-context.js';
import type {
  ContextAssemblyManifestProjection,
  HandoffContextPackage,
} from './chat-runtime-assembly.js';
import {
  loadedContextItemsFromRuntimeContext,
  type ChatRuntimeContextRef,
} from '../domain/context-package/index.js';
import {
  RuntimeAgentProfileSummary,
  RuntimeAgentManifestAssets,
  RuntimeHandoffManifestMaterial,
} from '../domain/runtime-session/index.js';

export type ChatRuntimeManifestAgent = {
  readonly id: string;
  readonly name?: string;
  readonly tier?: 'team' | 'personal';
  readonly instructions?: string;
  readonly skills?: readonly string[];
  readonly mcps?: readonly string[];
  readonly assistantHooks?: readonly string[];
  readonly skillRefs?: readonly {
    readonly name: string;
    readonly packageRef?: string;
    readonly descriptorPath?: string;
    readonly path?: string;
    readonly description?: string;
    readonly loadMode?: string;
  }[];
  readonly mcpRefs?: readonly {
    readonly name: string;
    readonly transport?: string;
    readonly command?: string;
    readonly description?: string;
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
  }[];
  readonly assistantHookRefs?: readonly {
    readonly name: string;
    readonly path?: string;
    readonly description?: string;
    readonly trigger?: string;
    readonly loadMode?: string;
  }[];
  readonly policies?: {
    readonly context?: Readonly<Record<string, unknown>>;
    readonly tools?: Readonly<Record<string, unknown>>;
    readonly handoff?: Readonly<Record<string, unknown>>;
  };
  readonly initScript?: string;
};

export type ChatRuntimeManifestHandoff = {
  readonly id: string;
  readonly fromAgentId?: string;
  readonly toAgentId?: string;
  readonly spec?: {
    readonly trigger?: string;
    readonly context?: string;
  };
  readonly policy?: {
    readonly maxSessionWait?: string;
    readonly maxCoordination?: number;
  };
  readonly confidencePolicy?: {
    readonly threshold: number;
    readonly spawnBudgetHint: number;
    readonly lowConfidenceAction: 'request_context' | 'add_review_agent' | 'request_approval' | 'stop';
  };
};

export type ChatRuntimeManifestSnapshot = {
  readonly id: string;
  readonly runId: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly workspacePath?: string;
  readonly instructions?: string;
  readonly toolPolicy?: string;
  readonly skills: readonly { readonly name: string; readonly source: string; readonly path?: string; readonly packageRef?: string; readonly descriptorPath?: string; readonly description?: string; readonly loadMode?: string }[];
  readonly mcps: readonly { readonly name: string; readonly transport?: string; readonly command?: string; readonly description?: string; readonly capabilitySnapshot?: NonNullable<ChatRuntimeManifestAgent['mcpRefs']>[number]['capabilitySnapshot'] }[];
  readonly assistantHooks: readonly { readonly name: string; readonly source: string; readonly path?: string; readonly description?: string; readonly trigger?: string; readonly loadMode?: string }[];
  readonly initScripts: readonly string[];
  readonly artifactPolicies?: {
    readonly source: string;
    readonly contextPolicyKeys: readonly string[];
    readonly toolPolicyKeys: readonly string[];
    readonly handoffPolicyKeys: readonly string[];
  };
  readonly loadedContext?: readonly LoadedContextItem[];
  readonly handoff?: {
    readonly flowId: string;
    readonly fromAgentId?: string;
    readonly toAgentId?: string;
    readonly trigger?: string;
    readonly context?: string;
    readonly policy?: {
      readonly maxSessionWait?: string;
      readonly maxCoordination?: number;
    };
    readonly confidencePolicy?: ChatRuntimeManifestHandoff['confidencePolicy'];
  };
  readonly agentProfile?: {
    readonly activeTeamId: string;
    readonly activeProjectId: string;
    readonly assignedWorkAreaIds: readonly string[];
    readonly overrideCount: number;
    readonly authenticatedModelCount: number;
  };
  readonly assembly?: ContextAssemblyManifestProjection;
  readonly handoffPackage?: HandoffContextPackage;
};

export function createChatRuntimeManifestSnapshot(input: {
  readonly id: string;
  readonly runId: string;
  readonly providerId?: string;
  readonly model?: string;
  readonly workspacePath?: string;
  readonly instructions?: string;
  readonly toolPolicy: WorkflowAIToolPolicy;
  readonly agent?: ChatRuntimeManifestAgent;
  readonly contextRefs?: readonly ChatRuntimeContextRef[];
  readonly handoffFlow?: ChatRuntimeManifestHandoff;
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly assembly?: ContextAssemblyManifestProjection;
  readonly handoffPackage?: HandoffContextPackage;
}): ChatRuntimeManifestSnapshot {
  const agent = input.agent;
  const profile = input.agentRuntimeProfile;
  const manifestAssets = RuntimeAgentManifestAssets.fromAgent(agent);
  const profileSummary = RuntimeAgentProfileSummary.from(profile);
  return {
    id: input.id,
    runId: input.runId,
    providerId: input.providerId,
    model: input.model,
    workspacePath: input.workspacePath,
    instructions: input.instructions,
    toolPolicy: JSON.stringify(input.toolPolicy),
    skills: manifestAssets.skillManifestEntries(),
    mcps: manifestAssets.mcpManifestEntries(),
    assistantHooks: manifestAssets.assistantHookManifestEntries(),
    initScripts: manifestAssets.initScripts(),
    artifactPolicies: artifactPolicyManifestEntry(agent, manifestAssets.source()),
    loadedContext: loadedContextItemsFromRuntimeContext({
      workspacePath: input.workspacePath,
      agent,
      contextRefs: input.contextRefs,
    }),
    handoff: RuntimeHandoffManifestMaterial.fromHandoff(input.handoffFlow).entry(),
    agentProfile: profileSummary.manifestEntry(),
    assembly: input.assembly,
    handoffPackage: input.handoffPackage,
  };
}

function artifactPolicyManifestEntry(
  agent: ChatRuntimeManifestAgent | undefined,
  source: string,
): ChatRuntimeManifestSnapshot['artifactPolicies'] | undefined {
  if (!agent?.policies) return undefined;
  const contextPolicyKeys = sortedKeys(agent.policies.context);
  const toolPolicyKeys = sortedKeys(agent.policies.tools);
  const handoffPolicyKeys = sortedKeys(agent.policies.handoff);
  if (!contextPolicyKeys.length && !toolPolicyKeys.length && !handoffPolicyKeys.length) {
    return undefined;
  }
  return {
    source,
    contextPolicyKeys,
    toolPolicyKeys,
    handoffPolicyKeys,
  };
}

function sortedKeys(value: Readonly<Record<string, unknown>> | undefined): readonly string[] {
  return Object.keys(value ?? {}).sort();
}
