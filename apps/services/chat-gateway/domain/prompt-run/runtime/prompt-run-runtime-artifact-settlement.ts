import type {
  McpDescriptorApprovalPin,
  McpDescriptorArtifactBundle,
  McpDescriptorAgentEntry,
} from '../support/mcp-descriptor-approval.js';
import {
  McpDescriptorApproval,
} from '../support/mcp-descriptor-approval.js';
import type {
  RuntimeArtifactOverlayBundle,
  RuntimeArtifactOverlayEntry,
  RuntimeArtifactOverrideDiagnostic,
  RuntimeArtifactTeamSettings,
} from './runtime-artifact-overlay.js';
import {
  RuntimeArtifactOverlay,
} from './runtime-artifact-overlay.js';
import type {
  PromptRunRuntimeArtifactBundleRef,
} from './prompt-run-artifact-override-projection.js';

export const PROMPT_RUN_RUNTIME_ARTIFACT_OVERRIDE_SOURCE = 'compiled-artifact-overrides-team-settings';

export interface PromptRunRuntimeArtifactSettlementSnapshot<
  TBundle,
  TSettings,
> {
  readonly artifactBundle: TBundle | undefined;
  readonly teamSettings: TSettings;
  readonly diagnostics: readonly RuntimeArtifactOverrideDiagnostic[];
}

export class PromptRunRuntimeArtifactSettlement<
  TEntry extends RuntimeArtifactOverlayEntry & McpDescriptorAgentEntry,
  TBundle extends RuntimeArtifactOverlayBundle<TEntry>
    & McpDescriptorArtifactBundle<TEntry>
    & PromptRunRuntimeArtifactBundleRef,
  TSettings extends RuntimeArtifactTeamSettings<TEntry>,
> {
  private constructor(
    private readonly input: {
      readonly artifactBundle: TBundle | undefined;
      readonly approvalPins: readonly McpDescriptorApprovalPin[];
      readonly teamSettings: TSettings;
    },
  ) {}

  static from<
    TEntry extends RuntimeArtifactOverlayEntry & McpDescriptorAgentEntry,
    TBundle extends RuntimeArtifactOverlayBundle<TEntry>
      & McpDescriptorArtifactBundle<TEntry>
      & PromptRunRuntimeArtifactBundleRef,
    TSettings extends RuntimeArtifactTeamSettings<TEntry>,
  >(input: {
    readonly artifactBundle: TBundle | undefined;
    readonly approvalPins: readonly McpDescriptorApprovalPin[];
    readonly teamSettings: TSettings;
  }): PromptRunRuntimeArtifactSettlement<TEntry, TBundle, TSettings> {
    return new PromptRunRuntimeArtifactSettlement(input);
  }

  snapshot(): PromptRunRuntimeArtifactSettlementSnapshot<TBundle, TSettings> {
    const artifactBundle = this.approvedArtifactBundle();
    const overlay = RuntimeArtifactOverlay.from(artifactBundle);
    return {
      artifactBundle,
      teamSettings: overlay.applyTo(this.input.teamSettings),
      diagnostics: overlay.diagnosticsAgainst(this.input.teamSettings),
    };
  }

  artifactOverrideTraceInput(): {
    readonly overrideSource: typeof PROMPT_RUN_RUNTIME_ARTIFACT_OVERRIDE_SOURCE;
    readonly artifactBundle: TBundle | undefined;
    readonly diagnostics: readonly RuntimeArtifactOverrideDiagnostic[];
  } {
    const snapshot = this.snapshot();
    return {
      overrideSource: PROMPT_RUN_RUNTIME_ARTIFACT_OVERRIDE_SOURCE,
      artifactBundle: snapshot.artifactBundle,
      diagnostics: snapshot.diagnostics,
    };
  }

  private approvedArtifactBundle(): TBundle | undefined {
    return McpDescriptorApproval.fromPins(this.input.approvalPins)
      .applyTo(this.input.artifactBundle);
  }
}
