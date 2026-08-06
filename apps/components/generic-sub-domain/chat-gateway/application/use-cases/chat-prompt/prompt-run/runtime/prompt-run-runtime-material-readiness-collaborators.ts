import type { TeamModelSettings } from '../../../../../domain/prompt-run/index.js';
import type { PromptRunTaskRef } from '../../../../../domain/prompt-run/index.js';
import type {
  PromptRunContextRef,
  PromptRunPromptAttachment,
} from '../../../../../domain/prompt-run/index.js';
import type { McpDescriptorApprovalCache } from '../../../../ports/outbound/agent-artifact/mcp-descriptor-approval-cache.js';
import type { RoutingKnowledgeRetriever } from '../../../../ports/outbound/routing/routing-knowledge-retriever.js';
import type { RunQualityProjectedSnapshot } from '../../../../../domain/run-quality/index.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import type { AgentRuntimeProfileReader } from '../../../../ports/outbound/runtime/agent-runtime-profile-reader.js';
import type { RuntimeArtifactReader } from '../../../../ports/outbound/runtime/runtime-artifact-reader.js';
import type { TeamModelSettingsReader } from '../../../../ports/outbound/model-settings/team-model-settings.js';
import type { RuntimeArtifactBundle } from '../../../../../domain/prompt-run/index.js';
import {
  type PromptRunRuntimeArtifactReadinessSnapshot,
  PromptRunRuntimeArtifactReadiness,
} from './prompt-run-runtime-artifact-readiness.js';
import {
  type PromptRunRoutingMaterialReadinessSnapshot,
  PromptRunRoutingMaterialReadiness,
} from '../readiness/prompt-run-routing-material-readiness.js';

export interface PromptRunRuntimeArtifactPreparer {
  prepare(input: {
    readonly workspacePath?: string;
    readonly userId: string;
    readonly teamId: string;
    readonly teamSettings: TeamModelSettings;
  }): Promise<PromptRunRuntimeArtifactReadinessSnapshot>;
}

export interface PromptRunRoutingMaterialPreparer {
  prepare(input: {
    readonly content: string;
    readonly attachments?: readonly PromptRunPromptAttachment[];
    readonly contextRefs?: readonly PromptRunContextRef[];
    readonly workspaceWriteAccess: WorkspaceWriteAccessEvidence;
    readonly taskRef?: PromptRunTaskRef;
    readonly teamSettings: TeamModelSettings;
    readonly approvedArtifactBundle?: RuntimeArtifactBundle;
    readonly qualitySnapshot?: RunQualityProjectedSnapshot;
  }): Promise<PromptRunRoutingMaterialReadinessSnapshot>;
}

export interface PromptRunRuntimeMaterialReadinessContext {
  readonly agentRuntimeProfileReader: AgentRuntimeProfileReader;
  readonly teamModelSettingsReader: TeamModelSettingsReader;
  readonly runtimeArtifactReadiness: PromptRunRuntimeArtifactPreparer;
  readonly routingMaterialReadiness: PromptRunRoutingMaterialPreparer;
}

export interface PromptRunRuntimeMaterialReadinessContextInput {
  readonly agentRuntimeProfileReader: AgentRuntimeProfileReader;
  readonly teamModelSettingsReader: TeamModelSettingsReader;
  readonly runtimeArtifactReader: RuntimeArtifactReader;
  readonly mcpDescriptorApprovalCache: McpDescriptorApprovalCache;
  readonly routingKnowledgeRetriever: RoutingKnowledgeRetriever;
  readonly runtimeArtifactReadiness?: PromptRunRuntimeArtifactPreparer;
  readonly routingMaterialReadiness?: PromptRunRoutingMaterialPreparer;
}

export const createPromptRunRuntimeMaterialReadinessContext = (
  input: PromptRunRuntimeMaterialReadinessContextInput,
): PromptRunRuntimeMaterialReadinessContext => ({
  agentRuntimeProfileReader: input.agentRuntimeProfileReader,
  teamModelSettingsReader: input.teamModelSettingsReader,
  runtimeArtifactReadiness:
    input.runtimeArtifactReadiness ??
    PromptRunRuntimeArtifactReadiness.from({
      runtimeArtifactReader: input.runtimeArtifactReader,
      mcpDescriptorApprovalCache: input.mcpDescriptorApprovalCache,
    }),
  routingMaterialReadiness:
    input.routingMaterialReadiness ??
    PromptRunRoutingMaterialReadiness.from({
      routingKnowledgeRetriever: input.routingKnowledgeRetriever,
    }),
});
