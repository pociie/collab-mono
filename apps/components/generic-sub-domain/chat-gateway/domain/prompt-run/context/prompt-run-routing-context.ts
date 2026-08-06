import { agentCapabilitiesFor } from './prompt-run-routing-agent-capabilities.js';
import type {
  PromptRunRoutingAgentEntry,
  PromptRunRoutingArtifactBundle,
  PromptRunRoutingAttachment,
  PromptRunRoutingContext,
  PromptRunRoutingContextRef,
  PromptRunRoutingContextSummary,
  PromptRunRoutingKnowledgeSnapshot,
  PromptRunRoutingQualitySnapshot,
  PromptRunRoutingTaskRef,
  PromptRunRoutingTeamSettings,
} from './prompt-run-routing-context-types.js';
import { qualitySignalsFor } from './prompt-run-routing-quality-signals.js';
import { toolCapabilitiesFor } from './prompt-run-routing-tool-capabilities.js';
import { defaultWorkflowTopologies } from './prompt-run-routing-topologies.js';

export type {
  PromptRunRoutingAgentEntry,
  PromptRunRoutingArtifactBundle,
  PromptRunRoutingAttachment,
  PromptRunRoutingContext,
  PromptRunRoutingContextRef,
  PromptRunRoutingContextSummary,
  PromptRunRoutingKnowledgeSnapshot,
  PromptRunRoutingQualitySignal,
  PromptRunRoutingQualitySnapshot,
  PromptRunRoutingTaskStatus,
  PromptRunRoutingTaskRef,
  PromptRunRoutingTeamSettings,
  PromptRunToolCapabilityDescriptor,
  PromptRunWorkflowTopologyDescriptor,
} from './prompt-run-routing-context-types.js';

export class PromptRunRoutingContextProjection {
  private constructor(private readonly context: PromptRunRoutingContext) {}

  static from<
    TEntry extends PromptRunRoutingAgentEntry,
    TKnowledge extends PromptRunRoutingKnowledgeSnapshot | undefined =
      | PromptRunRoutingKnowledgeSnapshot
      | undefined,
  >(input: {
    readonly content: string;
    readonly attachments?: readonly PromptRunRoutingAttachment[];
    readonly contextRefs?: readonly PromptRunRoutingContextRef[];
    readonly workspacePath?: string;
    readonly hasWriteAccess: boolean;
    readonly taskRef?: PromptRunRoutingTaskRef;
    readonly teamSettings: PromptRunRoutingTeamSettings<TEntry>;
    readonly artifactBundle?: PromptRunRoutingArtifactBundle<TEntry>;
    readonly qualitySnapshot?: PromptRunRoutingQualitySnapshot;
    readonly knowledge?: TKnowledge;
  }): PromptRunRoutingContextProjection {
    const contextRefKinds = [...new Set((input.contextRefs ?? []).map(ref => ref.kind))];
    return new PromptRunRoutingContextProjection({
      request: {
        content: input.content,
        attachments: (input.attachments ?? []).map(attachment => ({
          name: attachment.name,
          path: attachment.path,
          mimeType: attachment.mimeType,
        })),
        contextRefKinds,
      },
      workspace: input.workspacePath
        ? {
            path: input.workspacePath,
            hasWriteAccess: input.hasWriteAccess,
          }
        : undefined,
      activeTask: input.taskRef
        ? {
            runId: input.taskRef.id,
            status: input.taskRef.status ?? 'running',
            summary: input.taskRef.label,
          }
        : undefined,
      availableAgents: agentCapabilitiesFor(input.teamSettings, input.artifactBundle),
      availableWorkflowTopologies: defaultWorkflowTopologies(),
      availableTools: toolCapabilitiesFor(input.teamSettings, input.artifactBundle),
      qualitySignals: qualitySignalsFor(input.qualitySnapshot),
      knowledge: input.knowledge,
    });
  }

  snapshot(): PromptRunRoutingContext {
    return this.context;
  }

  summary(): PromptRunRoutingContextSummary {
    return {
      agentCount: this.context.availableAgents.length,
      topologyCount: this.context.availableWorkflowTopologies.length,
      toolCount: this.context.availableTools.length,
      contextRefKinds: this.context.request.contextRefKinds,
      qualitySignalCount: this.context.qualitySignals.length,
      knowledgeDocumentCount: this.context.knowledge?.documents.length ?? 0,
      knowledgePolicyHintCount: this.context.knowledge?.policyHints.length ?? 0,
      activeTaskStatus: this.context.activeTask?.status,
    };
  }
}
