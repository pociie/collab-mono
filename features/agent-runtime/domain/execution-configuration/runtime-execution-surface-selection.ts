import type {
  WorkflowAIReasoningEffort,
} from '../runtime-session/index.js';

export type RuntimeExecutionSurface =
  | 'local_cli'
  | 'openai_agents_sdk'
  | 'strands_agents_sdk';

export type RuntimeExecutionFramework =
  | 'openai_agents'
  | 'strands';

export type RuntimeModelProviderKind =
  | 'anthropic'
  | 'openai'
  | 'ollama';

export type RuntimeModelConnectionMethod =
  | 'apiKey'
  | 'cli'
  | 'cloudSignin'
  | 'localHttp';

export type RuntimeDynamicWorkflowDecision =
  | 'single_agent'
  | 'use_registered_agents'
  | 'create_dynamic_agents'
  | 'request_context'
  | 'request_approval'
  | 'stop';

export interface RuntimeExecutionSurfaceSelectionSnapshot {
  readonly surface: RuntimeExecutionSurface;
  readonly framework?: RuntimeExecutionFramework;
  readonly modelProviderId: string;
  readonly model: string;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
  readonly fallbackSurfaces: readonly RuntimeExecutionSurface[];
  readonly reason: string;
}

export interface RuntimeExecutionSurfaceSelectionInput {
  readonly preferredSurface?: RuntimeExecutionSurface;
  readonly providerId: string;
  readonly providerKind: RuntimeModelProviderKind;
  readonly model: string;
  readonly connectionMethod: RuntimeModelConnectionMethod;
  readonly configReasoningEffort?: WorkflowAIReasoningEffort;
  readonly requestedReasoningEffort?: WorkflowAIReasoningEffort;
  readonly dynamicWorkflowDecision?: RuntimeDynamicWorkflowDecision;
  readonly requiresNativeHandoff?: boolean;
  readonly requiresNativeMcp?: boolean;
}

export class RuntimeExecutionSurfaceSelection {
  private constructor(private readonly snapshotValue: RuntimeExecutionSurfaceSelectionSnapshot) {}

  static from(input: RuntimeExecutionSurfaceSelectionInput): RuntimeExecutionSurfaceSelection {
    const surface = input.preferredSurface ?? RuntimeExecutionSurfaceSelection.defaultSurfaceFor(input);
    return new RuntimeExecutionSurfaceSelection({
      surface,
      framework: RuntimeExecutionSurfaceSelection.frameworkFor(surface),
      modelProviderId: input.providerId,
      model: input.model,
      reasoningEffort: input.requestedReasoningEffort ?? input.configReasoningEffort,
      fallbackSurfaces: RuntimeExecutionSurfaceSelection.fallbackSurfaces(surface),
      reason: input.preferredSurface
        ? `requested execution surface: ${input.preferredSurface}`
        : `selected from ${input.providerKind}/${input.connectionMethod}`,
    });
  }

  snapshot(): RuntimeExecutionSurfaceSelectionSnapshot {
    return {
      ...this.snapshotValue,
      fallbackSurfaces: [...this.snapshotValue.fallbackSurfaces],
    };
  }

  private static defaultSurfaceFor(input: RuntimeExecutionSurfaceSelectionInput): RuntimeExecutionSurface {
    if (RuntimeExecutionSurfaceSelection.usesLocalCredential(input.connectionMethod)) {
      return 'local_cli';
    }

    if (input.dynamicWorkflowDecision === 'create_dynamic_agents') {
      return 'strands_agents_sdk';
    }

    if (input.connectionMethod === 'apiKey' && input.providerKind === 'openai') {
      return 'openai_agents_sdk';
    }

    if (input.providerKind === 'openai' && RuntimeExecutionSurfaceSelection.requiresOpenAiNativeSurface(input)) {
      return 'openai_agents_sdk';
    }

    return 'local_cli';
  }

  private static usesLocalCredential(method: RuntimeModelConnectionMethod): boolean {
    return method === 'cli' || method === 'cloudSignin';
  }

  private static requiresOpenAiNativeSurface(input: RuntimeExecutionSurfaceSelectionInput): boolean {
    return Boolean(input.requiresNativeHandoff || input.requiresNativeMcp);
  }

  private static frameworkFor(surface: RuntimeExecutionSurface): RuntimeExecutionFramework | undefined {
    if (surface === 'openai_agents_sdk') return 'openai_agents';
    if (surface === 'strands_agents_sdk') return 'strands';
    return undefined;
  }

  private static fallbackSurfaces(surface: RuntimeExecutionSurface): readonly RuntimeExecutionSurface[] {
    if (surface === 'local_cli') return [];
    if (surface === 'openai_agents_sdk') return ['local_cli'];
    return ['openai_agents_sdk', 'local_cli'];
  }
}
