export type ExecutionModelConnectionProviderKind =
  | 'anthropic'
  | 'openai'
  | 'ollama';

export type ExecutionModelConnectionMethod =
  | 'apiKey'
  | 'cli'
  | 'cloudSignin'
  | 'localHttp';

export type ExecutionModelConnectionSnapshot =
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

export class ExecutionModelConnectionMaterial {
  private constructor(private readonly connectionValue: ExecutionModelConnectionSnapshot | undefined) {}

  static from(input: {
    readonly providerKind: ExecutionModelConnectionProviderKind;
    readonly providerBaseUrl?: string;
    readonly credentialConnectionMethod?: ExecutionModelConnectionMethod;
    readonly credentialApiKey?: string;
    readonly credentialBaseUrl?: string;
    readonly credentialOrganization?: string;
    readonly credentialAuthenticated?: boolean;
    readonly defaultLocalBaseUrl: string;
  }): ExecutionModelConnectionMaterial {
    const method = ExecutionModelConnectionMaterial.connectionMethod(input);

    if (method === 'apiKey' && input.credentialApiKey) {
      return new ExecutionModelConnectionMaterial({
        method,
        apiKey: input.credentialApiKey,
        baseUrl: input.credentialBaseUrl ?? input.providerBaseUrl,
        organization: input.credentialOrganization,
      });
    }

    if (method === 'localHttp') {
      return new ExecutionModelConnectionMaterial({
        method,
        baseUrl: input.credentialBaseUrl ?? input.providerBaseUrl ?? input.defaultLocalBaseUrl,
        apiKey: input.credentialApiKey,
      });
    }

    if (ExecutionModelConnectionMaterial.isAuthenticatedLocalCredential(method, input)) {
      return new ExecutionModelConnectionMaterial({
        method,
        authenticated: true,
      });
    }

    return new ExecutionModelConnectionMaterial(undefined);
  }

  connection(): ExecutionModelConnectionSnapshot | undefined {
    if (!this.connectionValue) return undefined;
    return { ...this.connectionValue };
  }

  private static connectionMethod(input: {
    readonly providerKind: ExecutionModelConnectionProviderKind;
    readonly providerBaseUrl?: string;
    readonly credentialConnectionMethod?: ExecutionModelConnectionMethod;
    readonly credentialApiKey?: string;
    readonly credentialBaseUrl?: string;
    readonly credentialAuthenticated?: boolean;
  }): ExecutionModelConnectionMethod | undefined {
    if (input.credentialConnectionMethod) return input.credentialConnectionMethod;
    if (input.credentialApiKey) return 'apiKey';
    if (input.credentialAuthenticated) {
      return input.providerKind === 'ollama' ? 'cloudSignin' : 'cli';
    }
    if (input.providerKind === 'ollama' || input.credentialBaseUrl || input.providerBaseUrl) {
      return 'localHttp';
    }
    return undefined;
  }

  private static isAuthenticatedLocalCredential(
    method: ExecutionModelConnectionMethod | undefined,
    input: { readonly credentialAuthenticated?: boolean },
  ): method is 'cli' | 'cloudSignin' {
    return (method === 'cli' || method === 'cloudSignin') && input.credentialAuthenticated === true;
  }
}
