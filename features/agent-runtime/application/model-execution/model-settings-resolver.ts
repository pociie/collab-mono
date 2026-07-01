import type { WorkflowAIReasoningEffort } from '../ports/outbound/workflow-ai-client.js';
import {
  ExecutableModelSelection,
  ExecutionModelLocalEndpoint,
} from '../../domain/execution-configuration/index.js';

export type ModelProviderKind = 'anthropic' | 'openai' | 'ollama';

export type ModelConnectionMethod = 'apiKey' | 'cli' | 'cloudSignin' | 'localHttp';

export interface ModelExecutionProvider {
  readonly id: string;
  readonly kind: ModelProviderKind;
  readonly baseUrl?: string;
  readonly models: readonly string[];
}

export interface ModelExecutionCredential {
  readonly providerId: string;
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly organization?: string;
  readonly selectedModel?: string;
  readonly connectionMethod?: ModelConnectionMethod;
  readonly authenticated?: boolean;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
}

export type ExecutableModelConnection =
  | {
      readonly method: 'apiKey';
      readonly apiKey: string;
      readonly baseUrl?: string;
      readonly organization?: string;
    }
  | {
      readonly method: 'localHttp';
      readonly baseUrl: string;
      readonly apiKey?: string;
    }
  | {
      readonly method: 'cli' | 'cloudSignin';
      readonly authenticated: true;
    };

export interface ExecutableModelConfig {
  readonly providerId: string;
  readonly providerKind: ModelProviderKind;
  readonly model: string;
  readonly connection: ExecutableModelConnection;
  readonly reasoningEffort?: WorkflowAIReasoningEffort;
}

export type ModelSettingsResolution =
  | { readonly ok: true; readonly config: ExecutableModelConfig }
  | { readonly ok: false; readonly reason: string; readonly message: string };

export interface ResolveExecutableModelInput {
  readonly providers: readonly ModelExecutionProvider[];
  readonly credentials: readonly ModelExecutionCredential[];
  readonly preferredProviderId?: string;
  readonly preferredModel?: string;
  readonly preferredReasoningEffort?: WorkflowAIReasoningEffort;
}

export function resolveExecutableModel(input: ResolveExecutableModelInput): ModelSettingsResolution {
  return new ExecutableModelResolver().resolve(input);
}

export class ExecutableModelResolver {
  constructor(
    private readonly selectionInputAssembler: ExecutableModelSelectionInputAssembly =
      new DefaultExecutableModelSelectionInputAssembler(),
  ) {}

  resolve(input: ResolveExecutableModelInput): ModelSettingsResolution {
    const material = ExecutableModelResolutionMaterial.from(input);
    const selection = ExecutableModelSelection.from<WorkflowAIReasoningEffort>(
      this.selectionInputAssembler.assemble(input),
    );
    return material.resolutionFrom(selection);
  }
}

export interface ExecutableModelSelectionInputAssembly {
  assemble(input: ResolveExecutableModelInput): Parameters<typeof ExecutableModelSelection.from<WorkflowAIReasoningEffort>>[0];
}

export class DefaultExecutableModelSelectionInputAssembler implements ExecutableModelSelectionInputAssembly {
  assemble(input: ResolveExecutableModelInput): Parameters<typeof ExecutableModelSelection.from<WorkflowAIReasoningEffort>>[0] {
    return ExecutableModelResolutionMaterial.from(input).selectionInput();
  }
}

class ExecutableModelResolutionMaterial {
  private constructor(private readonly input: ResolveExecutableModelInput) {}

  static from(input: ResolveExecutableModelInput): ExecutableModelResolutionMaterial {
    return new ExecutableModelResolutionMaterial(input);
  }

  selectionInput(): Parameters<typeof ExecutableModelSelection.from<WorkflowAIReasoningEffort>>[0] {
    return {
      providers: this.input.providers,
      credentials: this.input.credentials,
      preferredProviderId: this.input.preferredProviderId,
      preferredModel: this.input.preferredModel,
      preferredReasoningEffort: this.input.preferredReasoningEffort,
      defaultLocalBaseUrl: ExecutionModelLocalEndpoint.ollama().baseUrl(),
    };
  }

  resolutionFrom(selection: ExecutableModelSelection<WorkflowAIReasoningEffort>): ModelSettingsResolution {
    return selection.select<ModelSettingsResolution>({
      accepted: (snapshot) => ({
        ok: true,
        config: {
          providerId: snapshot.providerId,
          providerKind: snapshot.providerKind,
          model: snapshot.model,
          connection: snapshot.connection,
          reasoningEffort: snapshot.reasoningEffort,
        },
      }),
      rejected: (snapshot) => ({
        ok: false,
        reason: snapshot.reason,
        message: snapshot.message,
      }),
    });
  }
}
