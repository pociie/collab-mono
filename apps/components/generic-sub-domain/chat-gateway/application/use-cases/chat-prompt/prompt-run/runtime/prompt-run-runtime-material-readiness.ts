import type { TeamModelSettings } from '../../../../../domain/prompt-run/index.js';
import type { PromptRunTaskRef } from '../../../../../domain/prompt-run/index.js';
import type { AgentRuntimeUserProfile } from '../../../../ports/outbound/runtime/index.js';
import type { RunQualityProjectedSnapshot } from '../../../../../domain/run-quality/index.js';
import type {
  RuntimeArtifactBundle,
  PromptRunContextRef,
  PromptRunPromptAttachment,
} from '../../../../../domain/prompt-run/index.js';
import type { WorkspaceWriteAccessEvidence } from '../../../../ports/outbound/workspace/workspace-write-access-resolver.js';
import type {
  PromptRunRoutingKnowledgeSearchContext,
  PromptRunRuntimeWorkflowKnowledgeEvidence,
  PromptRunRoutingContext,
  PromptRunRoutingContextSummary,
  PromptRunRuntimeArtifactSettlement,
} from '../../../../../domain/prompt-run/index.js';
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
  readonly workspaceWriteAccess: WorkspaceWriteAccessEvidence;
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
  readonly artifactReadinessSummary: PromptRunRuntimeArtifactReadinessSummary;
}

export interface PromptRunRuntimeArtifactReadinessSummary {
  readonly status:
    | 'artifact_bundle_absent'
    | 'skill_package_material_absent'
    | 'skill_package_material_observed';
  readonly source?: RuntimeArtifactBundle['source'];
  readonly scope?: RuntimeArtifactBundle['scope'];
  readonly skillPackageRefCount: number;
  readonly skillDescriptorPathCount: number;
  readonly mcpCapabilitySnapshotCount: number;
  readonly assistantHookTriggerCount: number;
  readonly assistantHookPathCount: number;
}

export interface PromptRunRuntimeMaterialReadinessInput {
  readonly userId: string;
  readonly teamId: string;
  readonly content: string;
  readonly attachments?: readonly PromptRunPromptAttachment[];
  readonly contextRefs?: readonly PromptRunContextRef[];
  readonly workspaceWriteAccess: WorkspaceWriteAccessEvidence;
  readonly taskRef?: PromptRunTaskRef;
  readonly qualitySnapshot?: RunQualityProjectedSnapshot;
}

export class PromptRunRuntimeMaterialReadiness {
  private constructor(private readonly input: PromptRunRuntimeMaterialReadinessContext) {}

  static from(
    input: PromptRunRuntimeMaterialReadinessContextInput,
  ): PromptRunRuntimeMaterialReadiness {
    return new PromptRunRuntimeMaterialReadiness(
      createPromptRunRuntimeMaterialReadinessContext(input),
    );
  }

  async prepare(
    input: PromptRunRuntimeMaterialReadinessInput,
  ): Promise<PromptRunRuntimeMaterialReadinessSnapshot> {
    const [agentRuntimeProfile, rawTeamSettings] = await Promise.all([
      this.input.agentRuntimeProfileReader.read(input.userId),
      this.input.teamModelSettingsReader.read(input.teamId, input.userId),
    ]);
    const artifactReadiness = await this.input.runtimeArtifactReadiness.prepare({
      workspacePath: input.workspaceWriteAccess.workspacePath,
      userId: input.userId,
      teamId: input.teamId,
      teamSettings: rawTeamSettings,
    });
    const { runtimeArtifact, approvedArtifactBundle, teamSettings } = artifactReadiness;
    const routingReadiness = await this.input.routingMaterialReadiness.prepare({
      content: input.content,
      attachments: input.attachments,
      contextRefs: input.contextRefs,
      workspaceWriteAccess: input.workspaceWriteAccess,
      taskRef: input.taskRef,
      teamSettings,
      approvedArtifactBundle,
      qualitySnapshot: input.qualitySnapshot,
    });
    const { routingKnowledge, runtimeKnowledgeEvidence, routingContext, routingContextSummary } =
      routingReadiness;
    return {
      workspaceWriteAccess: input.workspaceWriteAccess,
      agentRuntimeProfile,
      runtimeArtifact,
      approvedArtifactBundle,
      teamSettings,
      routingKnowledge,
      runtimeKnowledgeEvidence,
      routingContext,
      routingContextSummary,
      artifactReadinessSummary: summarizeArtifactReadiness(approvedArtifactBundle),
    };
  }
}

function summarizeArtifactReadiness(
  artifactBundle: RuntimeArtifactBundle | undefined,
): PromptRunRuntimeArtifactReadinessSummary {
  const skillPackages = artifactBundle?.skillPackages ?? [];
  const assistantHooks = artifactBundle?.assistantHooks ?? [];
  const skillPackageRefCount = skillPackages.filter(skill => hasText(skill.packageRef)).length;
  const skillDescriptorPathCount = skillPackages.filter(skill =>
    hasText(skill.descriptorPath),
  ).length;
  return {
    status: artifactBundle
      ? skillPackageRefCount > 0 || skillDescriptorPathCount > 0
        ? 'skill_package_material_observed'
        : 'skill_package_material_absent'
      : 'artifact_bundle_absent',
    source: artifactBundle?.source,
    scope: artifactBundle?.scope,
    skillPackageRefCount,
    skillDescriptorPathCount,
    mcpCapabilitySnapshotCount: artifactBundle?.mcpCapabilitySnapshots?.length ?? 0,
    assistantHookTriggerCount: assistantHooks.filter(hook => hasText(hook.trigger)).length,
    assistantHookPathCount: assistantHooks.filter(hook => hasText(hook.path)).length,
  };
}

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
