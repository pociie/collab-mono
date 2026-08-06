import type { TeamModelSettings } from '../../../../../domain/prompt-run/index.js';
import type { PromptRunTaskRef } from '../../../../../domain/prompt-run/index.js';
import type { RoutingKnowledgeRetriever } from '../../../../ports/outbound/routing/routing-knowledge-retriever.js';
import type { RunQualityProjectedSnapshot } from '../../../../../domain/run-quality/index.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import type {
  RuntimeArtifactBundle,
  PromptRunContextRef,
  PromptRunPromptAttachment,
} from '../../../../../domain/prompt-run/index.js';
import {
  PromptRunRoutingContextProjection,
  PromptRunRoutingKnowledgeEvidenceProjection,
  type PromptRunRoutingKnowledgeSearchContext,
  type PromptRunRoutingContext,
  type PromptRunRoutingContextSummary,
  type PromptRunRuntimeWorkflowKnowledgeEvidence,
} from '../../../../../domain/prompt-run/index.js';

export interface PromptRunRoutingMaterialReadinessSnapshot {
  readonly workspaceWriteAccess: WorkspaceWriteAccessEvidence;
  readonly routingKnowledge: PromptRunRoutingKnowledgeSearchContext;
  readonly runtimeKnowledgeEvidence: readonly PromptRunRuntimeWorkflowKnowledgeEvidence[];
  readonly routingContext: PromptRunRoutingContext;
  readonly routingContextSummary: PromptRunRoutingContextSummary;
}

export class PromptRunRoutingMaterialReadiness {
  private constructor(
    private readonly context: {
      readonly routingKnowledgeRetriever: RoutingKnowledgeRetriever;
    },
  ) {}

  static from(input: {
    readonly routingKnowledgeRetriever: RoutingKnowledgeRetriever;
  }): PromptRunRoutingMaterialReadiness {
    return new PromptRunRoutingMaterialReadiness({
      routingKnowledgeRetriever: input.routingKnowledgeRetriever,
    });
  }

  async prepare(input: {
    readonly content: string;
    readonly attachments?: readonly PromptRunPromptAttachment[];
    readonly contextRefs?: readonly PromptRunContextRef[];
    readonly workspaceWriteAccess: WorkspaceWriteAccessEvidence;
    readonly taskRef?: PromptRunTaskRef;
    readonly teamSettings: TeamModelSettings;
    readonly approvedArtifactBundle?: RuntimeArtifactBundle;
    readonly qualitySnapshot?: RunQualityProjectedSnapshot;
  }): Promise<PromptRunRoutingMaterialReadinessSnapshot> {
    const routingKnowledge = await this.context.routingKnowledgeRetriever.retrieve({
      content: input.content,
      workspacePath: input.workspaceWriteAccess.workspacePath,
      contextRefKinds: input.contextRefs?.map(ref => ref.kind) ?? [],
    });
    const runtimeKnowledgeEvidence =
      PromptRunRoutingKnowledgeEvidenceProjection.from(routingKnowledge).runtimeWorkflowEvidence();
    const routingContextProjection = PromptRunRoutingContextProjection.from({
      content: input.content,
      attachments: input.attachments,
      contextRefs: input.contextRefs,
      workspacePath: input.workspaceWriteAccess.workspacePath,
      hasWriteAccess: input.workspaceWriteAccess.hasWriteAccess,
      taskRef: input.taskRef,
      teamSettings: input.teamSettings,
      artifactBundle: input.approvedArtifactBundle,
      qualitySnapshot: input.qualitySnapshot,
      knowledge: routingKnowledge,
    });
    return {
      workspaceWriteAccess: input.workspaceWriteAccess,
      routingKnowledge,
      runtimeKnowledgeEvidence,
      routingContext: routingContextProjection.snapshot(),
      routingContextSummary: routingContextProjection.summary(),
    };
  }
}
