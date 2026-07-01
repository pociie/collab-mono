import {
  ExecutionModelConnectionMaterial,
  type ExecutionModelConnectionMethod,
  type ExecutionModelConnectionProviderKind,
  type ExecutionModelConnectionSnapshot,
} from './executable-model-connection.js';
import {
  ExecutionModelCandidate,
  ExecutionModelCredentialCatalog,
  ExecutionModelProviderRoster,
} from './executable-model-selection.js';

export type ExecutableModelFailureReason =
  | 'provider_not_configured'
  | 'model_connection_unavailable'
  | 'model_not_configured';

export interface ExecutableModelProviderSource {
  readonly id: string;
  readonly kind: ExecutionModelConnectionProviderKind;
  readonly baseUrl?: string;
  readonly models: readonly string[];
}

export interface ExecutableModelCredentialSource<TReasoningEffort = unknown> {
  readonly providerId: string;
  readonly apiKey?: string;
  readonly baseUrl?: string;
  readonly organization?: string;
  readonly selectedModel?: string;
  readonly connectionMethod?: ExecutionModelConnectionMethod;
  readonly authenticated?: boolean;
  readonly reasoningEffort?: TReasoningEffort;
}

export interface ExecutableModelSelectionInput<TReasoningEffort = unknown> {
  readonly providers: readonly ExecutableModelProviderSource[];
  readonly credentials: readonly ExecutableModelCredentialSource<TReasoningEffort>[];
  readonly preferredProviderId?: string;
  readonly preferredModel?: string;
  readonly preferredReasoningEffort?: TReasoningEffort;
  readonly defaultLocalBaseUrl: string;
}

export type ExecutableModelSelectionSnapshot<TReasoningEffort = unknown> =
  | {
      readonly accepted: true;
      readonly providerId: string;
      readonly providerKind: ExecutionModelConnectionProviderKind;
      readonly model: string;
      readonly connection: ExecutionModelConnectionSnapshot;
      readonly reasoningEffort?: TReasoningEffort;
    }
  | {
      readonly accepted: false;
      readonly reason: ExecutableModelFailureReason;
      readonly message: string;
    };

export type AcceptedExecutableModelSelectionSnapshot<TReasoningEffort = unknown> = Extract<
  ExecutableModelSelectionSnapshot<TReasoningEffort>,
  { readonly accepted: true }
>;

export type RejectedExecutableModelSelectionSnapshot<TReasoningEffort = unknown> = Extract<
  ExecutableModelSelectionSnapshot<TReasoningEffort>,
  { readonly accepted: false }
>;

export interface ExecutableModelSelectionPaths<TReasoningEffort, TResult> {
  accepted(snapshot: AcceptedExecutableModelSelectionSnapshot<TReasoningEffort>): TResult;
  rejected(snapshot: RejectedExecutableModelSelectionSnapshot<TReasoningEffort>): TResult;
}

export class ExecutableModelSelection<TReasoningEffort = unknown> {
  private constructor(
    private readonly snapshotValue: ExecutableModelSelectionSnapshot<TReasoningEffort>,
  ) {}

  static from<TReasoningEffort = unknown>(
    input: ExecutableModelSelectionInput<TReasoningEffort>,
  ): ExecutableModelSelection<TReasoningEffort> {
    const providers = ExecutionModelProviderRoster.from({
      providers: input.providers,
      preferredProviderId: input.preferredProviderId,
    });
    const credentials = ExecutionModelCredentialCatalog.from(input.credentials);

    if (!providers.hasCandidates()) {
      return ExecutableModelSelection.failed({
        reason: 'provider_not_configured',
        message: 'Preset 설정에서 AI 모델 제공자를 구성해 주세요.',
      });
    }

    let lastFailure = ExecutableModelSelection.failed<TReasoningEffort>({
      reason: 'model_connection_unavailable',
      message: '실행 가능한 AI 모델 연결을 찾지 못했습니다.',
    });

    for (const provider of providers.candidates()) {
      const credential = credentials.credentialFor({
        providerId: provider.id,
        providerKind: provider.kind,
      });
      const candidate = ExecutableModelSelection.candidateFromProvider({
        provider,
        credential,
        preferredModel: input.preferredModel,
        preferredReasoningEffort: input.preferredReasoningEffort,
        defaultLocalBaseUrl: input.defaultLocalBaseUrl,
      });

      if (candidate.accepted()) return candidate;

      lastFailure = candidate;
    }

    return lastFailure;
  }

  accepted(): boolean {
    return this.snapshotValue.accepted;
  }

  select<TResult>(paths: ExecutableModelSelectionPaths<TReasoningEffort, TResult>): TResult {
    const snapshot = this.snapshot();
    return snapshot.accepted
      ? paths.accepted(snapshot)
      : paths.rejected(snapshot);
  }

  snapshot(): ExecutableModelSelectionSnapshot<TReasoningEffort> {
    if (!this.snapshotValue.accepted) {
      return { ...this.snapshotValue };
    }

    return {
      ...this.snapshotValue,
      connection: { ...this.snapshotValue.connection },
    };
  }

  private static candidateFromProvider<TReasoningEffort>(input: {
    readonly provider: ExecutableModelProviderSource;
    readonly credential?: ExecutableModelCredentialSource<TReasoningEffort>;
    readonly preferredModel?: string;
    readonly preferredReasoningEffort?: TReasoningEffort;
    readonly defaultLocalBaseUrl: string;
  }): ExecutableModelSelection<TReasoningEffort> {
    const connection = ExecutionModelConnectionMaterial.from({
      providerKind: input.provider.kind,
      providerBaseUrl: input.provider.baseUrl,
      credentialConnectionMethod: input.credential?.connectionMethod,
      credentialApiKey: input.credential?.apiKey,
      credentialBaseUrl: input.credential?.baseUrl,
      credentialOrganization: input.credential?.organization,
      credentialAuthenticated: input.credential?.authenticated,
      defaultLocalBaseUrl: input.defaultLocalBaseUrl,
    }).connection();

    if (!connection) {
      return ExecutableModelSelection.failed({
        reason: 'model_connection_unavailable',
        message: `${input.provider.id} 모델 연결이 인증되지 않았습니다.`,
      });
    }

    const model = ExecutionModelCandidate.from({
      availableModels: input.provider.models,
      preferredModel: input.preferredModel,
      selectedModel: input.credential?.selectedModel,
    }).model();

    if (!model) {
      return ExecutableModelSelection.failed({
        reason: 'model_not_configured',
        message: `${input.provider.id} 모델 목록이 비어 있습니다.`,
      });
    }

    return new ExecutableModelSelection({
      accepted: true,
      providerId: input.provider.id,
      providerKind: input.provider.kind,
      model,
      connection,
      reasoningEffort: input.preferredReasoningEffort ?? input.credential?.reasoningEffort,
    });
  }

  private static failed<TReasoningEffort = unknown>(input: {
    readonly reason: ExecutableModelFailureReason;
    readonly message: string;
  }): ExecutableModelSelection<TReasoningEffort> {
    return new ExecutableModelSelection({
      accepted: false,
      reason: input.reason,
      message: input.message,
    });
  }
}
