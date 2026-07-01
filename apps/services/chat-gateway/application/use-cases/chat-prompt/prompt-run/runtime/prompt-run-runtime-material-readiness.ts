import type {
  TeamModelSettings,
} from '../../../../../domain/prompt-run/index.js';
import type {
  PromptRunTaskRef,
} from '../../../../../domain/prompt-run/index.js';
import type {
  AgentRuntimeUserProfile,
} from '../../../../ports/outbound/runtime/index.js';
import type {
  RunQualityProjectedSnapshot,
} from '../../../../../domain/run-quality/index.js';
import type {
  RuntimeArtifactBundle,
  PromptRunContextRef,
  PromptRunPromptAttachment,
} from '../../../../../domain/prompt-run/index.js';
import {
  type PromptRunRoutingKnowledgeSearchContext,
  type PromptRunRuntimeWorkflowKnowledgeEvidence,
  type PromptRunRoutingContext,
  type PromptRunRoutingContextSummary,
  type PromptRunRuntimeArtifactSettlement,
} from '../../../../../domain/prompt-run/index.js';
import {
  type PromptRunRuntimeArtifactReadinessSnapshot,
} from './prompt-run-runtime-artifact-readiness.js';
import {
  type PromptRunRoutingMaterialReadinessSnapshot,
} from '../readiness/prompt-run-routing-material-readiness.js';
import {
  createPromptRunRuntimeMaterialReadinessContext,
  type PromptRunRuntimeMaterialReadinessContext,
  type PromptRunRuntimeMaterialReadinessContextInput,
} from './prompt-run-runtime-material-readiness-collaborators.js';

export type {
  PromptRunRoutingMaterialPreparer,
  PromptRunRuntimeArtifactPreparer,
  PromptRunRuntimeMaterialReadinessContext,
  PromptRunRuntimeMaterialReadinessContextInput,
} from './prompt-run-runtime-material-readiness-collaborators.js';

export interface PromptRunRuntimeMaterialReadinessSnapshot {
  readonly agentRuntimeProfile?: AgentRuntimeUserProfile;
  readonly runtimeArtifact: PromptRunRuntimeArtifactSettlement<
    TeamModelSettings['entries'][number],
    RuntimeArtifactBundle,
    TeamModelSettings
  >;
  readonly approvedArtifactBundle?: RuntimeArtifactBundle;
  readonly teamSettings: TeamModelSettings;
  readonly routingKnowledge: PromptRunRoutingKnowledgeSearchContext;
  readonly runtimeKnowledgeEvidence: readonly PromptRunRuntimeWorkflowKnowledgeEvidence[];
  readonly routingContext: PromptRunRoutingContext;
  readonly routingContextSummary: PromptRunRoutingContextSummary;
}

export interface PromptRunRuntimeMaterialReadinessInput {
  readonly userId: string;
  readonly teamId: string;
  readonly content: string;
  readonly attachments?: readonly PromptRunPromptAttachment[];
  readonly contextRefs?: readonly PromptRunContextRef[];
  readonly workspacePath?: string;
  readonly taskRef?: PromptRunTaskRef;
  readonly qualitySnapshot?: RunQualityProjectedSnapshot;
}

export class PromptRunRuntimeMaterialReadiness {
  private constructor(private readonly input: PromptRunRuntimeMaterialReadinessContext) {}

  static from(input: PromptRunRuntimeMaterialReadinessContextInput): PromptRunRuntimeMaterialReadiness {
    return new PromptRunRuntimeMaterialReadiness(
      createPromptRunRuntimeMaterialReadinessContext(input),
    );
  }

  async prepare(input: PromptRunRuntimeMaterialReadinessInput): Promise<PromptRunRuntimeMaterialReadinessSnapshot> {
    const [
      agentRuntimeProfile,
      rawTeamSettings,
    ] = await Promise.all([
      this.input.agentRuntimeProfileReader.read(input.userId),
      this.input.teamModelSettingsReader.read(input.teamId, input.userId),
    ]);
    const artifactReadiness = await this.input.runtimeArtifactReadiness.prepare({
      workspacePath: input.workspacePath,
      userId: input.userId,
      teamId: input.teamId,
      teamSettings: rawTeamSettings,
    });
    const {
      runtimeArtifact,
      approvedArtifactBundle,
      teamSettings,
    } = artifactReadiness;
    const routingReadiness = await this.input.routingMaterialReadiness.prepare({
      content: input.content,
      attachments: input.attachments,
      contextRefs: input.contextRefs,
      workspacePath: input.workspacePath,
      taskRef: input.taskRef,
      teamSettings,
      approvedArtifactBundle,
      qualitySnapshot: input.qualitySnapshot,
    });
    const {
      routingKnowledge,
      runtimeKnowledgeEvidence,
      routingContext,
      routingContextSummary,
    } = routingReadiness;
    return {
      agentRuntimeProfile,
      runtimeArtifact,
      approvedArtifactBundle,
      teamSettings,
      routingKnowledge,
      runtimeKnowledgeEvidence,
      routingContext,
      routingContextSummary,
    };
  }
}
