import type { AgentRuntimeUserProfile } from './runtime-agent-profile.js';
import type { WorkflowAIToolPolicy } from './ports/outbound/workflow-ai-client.js';
import type { LoadedContextItem } from './ports/inbound/inspect-context.js';
import {
  loadedContextItemsFromRuntimeContext,
  type ChatRuntimeContextRef,
} from './chat-runtime-context.js';

export type ChatRuntimeManifestAgent = {
  readonly id: string;
  readonly name?: string;
  readonly instructions?: string;
  readonly skills?: readonly string[];
  readonly mcps?: readonly string[];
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
  readonly skills: readonly { readonly name: string; readonly source: string; readonly path?: string; readonly description?: string }[];
  readonly mcps: readonly { readonly name: string; readonly transport?: string; readonly command?: string; readonly description?: string }[];
  readonly initScripts: readonly string[];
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
}): ChatRuntimeManifestSnapshot {
  const agent = input.agent;
  const profile = input.agentRuntimeProfile;
  return {
    id: input.id,
    runId: input.runId,
    providerId: input.providerId,
    model: input.model,
    workspacePath: input.workspacePath,
    instructions: input.instructions,
    toolPolicy: JSON.stringify(input.toolPolicy),
    skills: (agent?.skills ?? []).map(name => ({ name, source: 'team-settings' })),
    mcps: (agent?.mcps ?? []).map(name => ({ name, transport: 'stdio' })),
    initScripts: agent?.initScript ? ['team-settings:initScript'] : [],
    loadedContext: loadedContextItemsFromRuntimeContext({
      workspacePath: input.workspacePath,
      agent,
      contextRefs: input.contextRefs,
    }),
    handoff: input.handoffFlow ? {
      flowId: input.handoffFlow.id,
      fromAgentId: input.handoffFlow.fromAgentId,
      toAgentId: input.handoffFlow.toAgentId,
      trigger: input.handoffFlow.spec?.trigger,
      context: input.handoffFlow.spec?.context,
      policy: {
        maxSessionWait: input.handoffFlow.policy?.maxSessionWait,
        maxCoordination: input.handoffFlow.policy?.maxCoordination,
      },
      confidencePolicy: input.handoffFlow.confidencePolicy,
    } : undefined,
    agentProfile: profile ? {
      activeTeamId: profile.activeTeamId,
      activeProjectId: profile.activeProjectId,
      assignedWorkAreaIds: profile.assignedWorkAreaIds,
      overrideCount: profile.overrides.length,
      authenticatedModelCount: profile.modelConnections.filter(entry => entry.authenticated).length,
    } : undefined,
  };
}
