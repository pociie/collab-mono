import type {
  TeamModelSettings,
} from '../../../../../domain/prompt-run/index.js';
import type {
  McpDescriptorApprovalCache,
} from '../../../../ports/outbound/agent-artifact/mcp-descriptor-approval-cache.js';
import type {
  RuntimeArtifactReader,
} from '../../../../ports/outbound/runtime/runtime-artifact-reader.js';
import {
  type RuntimeArtifactBundle,
  PromptRunRuntimeArtifactSettlement,
} from '../../../../../domain/prompt-run/index.js';

export interface PromptRunRuntimeArtifactReadinessSnapshot {
  readonly runtimeArtifact: PromptRunRuntimeArtifactSettlement<
    TeamModelSettings['entries'][number],
    RuntimeArtifactBundle,
    TeamModelSettings
  >;
  readonly approvedArtifactBundle?: RuntimeArtifactBundle;
  readonly teamSettings: TeamModelSettings;
}

export class PromptRunRuntimeArtifactReadiness {
  private constructor(private readonly context: {
    readonly runtimeArtifactReader: RuntimeArtifactReader;
    readonly mcpDescriptorApprovalCache: McpDescriptorApprovalCache;
  }) {}

  static from(input: {
    readonly runtimeArtifactReader: RuntimeArtifactReader;
    readonly mcpDescriptorApprovalCache: McpDescriptorApprovalCache;
  }): PromptRunRuntimeArtifactReadiness {
    return new PromptRunRuntimeArtifactReadiness({
      runtimeArtifactReader: input.runtimeArtifactReader,
      mcpDescriptorApprovalCache: input.mcpDescriptorApprovalCache,
    });
  }

  async prepare(input: {
    readonly workspacePath?: string;
    readonly userId: string;
    readonly teamId: string;
    readonly teamSettings: TeamModelSettings;
  }): Promise<PromptRunRuntimeArtifactReadinessSnapshot> {
    const [artifactBundle, approvalPins] = await Promise.all([
      this.context.runtimeArtifactReader.read({
        workspacePath: input.workspacePath,
        userId: input.userId,
        teamId: input.teamId,
        tierPreference: 'personal',
      }),
      this.context.mcpDescriptorApprovalCache.read({
        workspacePath: input.workspacePath,
        userId: input.userId,
        teamId: input.teamId,
      }),
    ]);
    const runtimeArtifact = PromptRunRuntimeArtifactSettlement.from({
      artifactBundle,
      approvalPins,
      teamSettings: input.teamSettings,
    });
    const {
      artifactBundle: approvedArtifactBundle,
      teamSettings,
    } = runtimeArtifact.snapshot();
    return {
      runtimeArtifact,
      approvedArtifactBundle,
      teamSettings,
    };
  }
}
