export type ExecutionModelProviderKind =
  | 'anthropic'
  | 'openai'
  | 'ollama';

export class ExecutionModelLocalEndpoint {
  private constructor(private readonly baseUrlValue: string) {}

  static ollama(): ExecutionModelLocalEndpoint {
    return new ExecutionModelLocalEndpoint('http://localhost:11434/v1');
  }

  baseUrl(): string {
    return this.baseUrlValue;
  }
}

export class ExecutionModelProviderAliases {
  private constructor(private readonly aliasesValue: readonly string[]) {}

  static from(input: {
    readonly providerId: string;
    readonly providerKind: ExecutionModelProviderKind;
  }): ExecutionModelProviderAliases {
    if (input.providerKind === 'anthropic') {
      return new ExecutionModelProviderAliases([input.providerId, 'claude', 'anthropic']);
    }
    if (input.providerKind === 'openai') {
      return new ExecutionModelProviderAliases([input.providerId, 'codex', 'openai']);
    }
    if (input.providerKind === 'ollama') {
      return new ExecutionModelProviderAliases([input.providerId, 'ollama', 'ollama-local']);
    }
    return new ExecutionModelProviderAliases([input.providerId]);
  }

  aliases(): readonly string[] {
    return [...this.aliasesValue];
  }

  includes(providerId: string): boolean {
    return this.aliasesValue.includes(providerId);
  }
}

export class ExecutionModelCandidate {
  private constructor(private readonly modelValue: string | undefined) {}

  static from(input: {
    readonly availableModels: readonly string[];
    readonly preferredModel?: string;
    readonly selectedModel?: string;
  }): ExecutionModelCandidate {
    const candidate = input.preferredModel ?? input.selectedModel ?? input.availableModels[0];
    if (!candidate) return new ExecutionModelCandidate(undefined);
    return new ExecutionModelCandidate(
      input.availableModels.includes(candidate) ? candidate : input.availableModels[0],
    );
  }

  configured(): boolean {
    return this.modelValue !== undefined;
  }

  model(): string | undefined {
    return this.modelValue;
  }
}

export interface ExecutionModelProviderIdentity {
  readonly id: string;
}

export interface ExecutionModelCredentialIdentity {
  readonly providerId: string;
}

export class ExecutionModelProviderRoster<TProvider extends ExecutionModelProviderIdentity> {
  private constructor(private readonly providersValue: readonly TProvider[]) {}

  static from<TProvider extends ExecutionModelProviderIdentity>(input: {
    readonly providers: readonly TProvider[];
    readonly preferredProviderId?: string;
  }): ExecutionModelProviderRoster<TProvider> {
    const preferredProvider = input.preferredProviderId
      ? input.providers.find(provider => provider.id === input.preferredProviderId)
      : undefined;

    return new ExecutionModelProviderRoster(
      preferredProvider ? [preferredProvider] : input.providers,
    );
  }

  hasCandidates(): boolean {
    return this.providersValue.length > 0;
  }

  candidates(): readonly TProvider[] {
    return [...this.providersValue];
  }
}

export class ExecutionModelCredentialCatalog<TCredential extends ExecutionModelCredentialIdentity> {
  private constructor(private readonly credentialsValue: readonly TCredential[]) {}

  static from<TCredential extends ExecutionModelCredentialIdentity>(
    credentials: readonly TCredential[],
  ): ExecutionModelCredentialCatalog<TCredential> {
    return new ExecutionModelCredentialCatalog(credentials.map(cloneCredential));
  }

  credentialFor(input: {
    readonly providerId: string;
    readonly providerKind: ExecutionModelProviderKind;
  }): TCredential | undefined {
    const aliases = ExecutionModelProviderAliases.from(input);
    const credential = this.credentialsValue.find(entry => aliases.includes(entry.providerId));
    return credential ? cloneCredential(credential) : undefined;
  }
}

const cloneCredential = <TCredential extends ExecutionModelCredentialIdentity>(
  credential: TCredential,
): TCredential => ({ ...credential });
