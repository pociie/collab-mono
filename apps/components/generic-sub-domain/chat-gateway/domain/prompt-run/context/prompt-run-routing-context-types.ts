import type {
  AgentRoutingCapability,
  ConversationInstructionRoute,
} from '../snapshot/prompt-run-conversation-snapshots.js';
import type {
  PromptRunContextRef,
} from './prompt-run-context-ref.js';
import type {
  PromptRunTaskRef,
} from '../snapshot/prompt-run-ref.js';
import type {
  PromptRunPromptAttachment,
} from '../support/prompt-run-prompt-material.js';

export type PromptRunRoutingTaskStatus = NonNullable<PromptRunTaskRef['status']>;

export interface PromptRunRoutingContext {
  readonly request: {
    readonly content: string;
    readonly attachments: readonly { name: string; mimeType?: string; path?: string }[];
    readonly contextRefKinds: readonly string[];
  };
  readonly workspace?: {
    readonly path: string;
    readonly projectId?: string;
    readonly missionId?: string;
    readonly hasWriteAccess: boolean;
  };
  readonly activeTask?: {
    readonly runId: string;
    readonly status: PromptRunRoutingTaskStatus;
    readonly route?: string;
    readonly summary?: string;
  };
  readonly availableAgents: readonly AgentRoutingCapability[];
  readonly availableWorkflowTopologies: readonly PromptRunWorkflowTopologyDescriptor[];
  readonly availableTools: readonly PromptRunToolCapabilityDescriptor[];
  readonly qualitySignals: readonly PromptRunRoutingQualitySignal[];
  readonly knowledge?: PromptRunRoutingKnowledgeSnapshot;
}

export interface PromptRunWorkflowTopologyDescriptor {
  readonly id: 'direct' | 'chain' | 'parallel' | 'orchestrator_worker' | 'evaluator_optimizer' | 'human_interrupt' | 'configuration_update';
  readonly routeKinds: readonly ConversationInstructionRoute[];
  readonly description: string;
}

export interface PromptRunToolCapabilityDescriptor {
  readonly id: string;
  readonly status: 'available' | 'requires_approval' | 'disabled';
  readonly source: 'team_settings' | 'runtime_artifact' | 'policy';
}

export interface PromptRunRoutingQualitySignal {
  readonly declarationId: string;
  readonly metricId: string;
  readonly status: string;
  readonly currentValue: number;
  readonly trend: string;
}

export interface PromptRunRoutingContextSummary {
  readonly agentCount: number;
  readonly topologyCount: number;
  readonly toolCount: number;
  readonly contextRefKinds: readonly string[];
  readonly qualitySignalCount: number;
  readonly knowledgeDocumentCount: number;
  readonly knowledgePolicyHintCount: number;
  readonly activeTaskStatus?: PromptRunRoutingTaskStatus;
}

export interface PromptRunRoutingAttachment extends PromptRunPromptAttachment {}

export interface PromptRunRoutingContextRef {
  readonly kind: PromptRunContextRef['kind'];
}

export interface PromptRunRoutingTaskRef {
  readonly id: string;
  readonly status?: PromptRunRoutingTaskStatus;
  readonly label?: string;
}

export interface PromptRunRoutingAgentEntry {
  readonly agent: {
    readonly id: string;
    readonly name?: string;
    readonly tier: string;
    readonly scope: readonly string[];
    readonly instructions?: string;
    readonly skills?: readonly string[];
    readonly mcps?: readonly string[];
    readonly assistantHooks?: readonly string[];
  };
  readonly policy: {
    readonly requiresApproval: boolean;
    readonly preferredModel: string;
  };
}

export interface PromptRunRoutingTeamSettings<TEntry extends PromptRunRoutingAgentEntry = PromptRunRoutingAgentEntry> {
  readonly modelAuth: readonly {
    readonly providerId: string;
    readonly toolPolicy?: {
      readonly webSearch?: 'disabled' | 'allowed';
      readonly workspaceEdit?: 'disabled' | 'proposalOnly' | 'allowed';
      readonly shellCommand?: 'disabled' | 'readOnly' | 'allowed';
    };
  }[];
  readonly entries: readonly TEntry[];
}

export interface PromptRunRoutingArtifactBundle<TEntry extends PromptRunRoutingAgentEntry = PromptRunRoutingAgentEntry> {
  readonly entries: readonly TEntry[];
  readonly mcpServers?: readonly {
    readonly name: string;
    readonly capabilitySnapshot?: {
      readonly tools?: readonly string[];
    };
  }[];
}

export interface PromptRunRoutingQualitySnapshot {
  readonly profiles: readonly {
    readonly declarationId: string;
    readonly urgentSignals: readonly {
      readonly metricId: string;
      readonly status: string;
      readonly currentValue: number;
      readonly trend: string;
    }[];
  }[];
}

export interface PromptRunRoutingKnowledgeSnapshot {
  readonly provider: string;
  readonly mode: string;
  readonly documents: readonly {
    readonly sourcePath: string;
    readonly kind: string;
    readonly title: string;
    readonly score?: number;
    readonly tags: readonly string[];
    readonly policyHints: readonly string[];
    readonly excerpt: string;
  }[];
  readonly policyHints: readonly string[];
  readonly similarScenarios: readonly unknown[];
  readonly knownFailures: readonly unknown[];
}
