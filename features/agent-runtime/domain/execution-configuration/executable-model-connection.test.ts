import { describe, expect, it } from 'vitest';
import {
  ExecutionModelConnectionMaterial,
} from './executable-model-connection.js';

describe('ExecutionModelConnectionMaterial', () => {
  it('materializes api key connections with provider fallback base URL and organization', () => {
    const connection = ExecutionModelConnectionMaterial.from({
      providerKind: 'openai',
      providerBaseUrl: 'https://api.provider.test/v1',
      credentialApiKey: 'secret',
      credentialOrganization: 'org-test',
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    }).connection();

    expect(connection).toEqual({
      method: 'apiKey',
      apiKey: 'secret',
      baseUrl: 'https://api.provider.test/v1',
      organization: 'org-test',
    });
  });

  it('uses authenticated local credentials for CLI-capable providers', () => {
    expect(ExecutionModelConnectionMaterial.from({
      providerKind: 'openai',
      credentialAuthenticated: true,
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    }).connection()).toEqual({
      method: 'cli',
      authenticated: true,
    });

    expect(ExecutionModelConnectionMaterial.from({
      providerKind: 'ollama',
      credentialAuthenticated: true,
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    }).connection()).toEqual({
      method: 'cloudSignin',
      authenticated: true,
    });
  });

  it('materializes local HTTP connections from credential, provider, or default local base URL', () => {
    expect(ExecutionModelConnectionMaterial.from({
      providerKind: 'openai',
      credentialConnectionMethod: 'localHttp',
      credentialBaseUrl: 'http://credential.test/v1',
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    }).connection()).toEqual({
      method: 'localHttp',
      baseUrl: 'http://credential.test/v1',
    });

    expect(ExecutionModelConnectionMaterial.from({
      providerKind: 'openai',
      providerBaseUrl: 'http://provider.test/v1',
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    }).connection()).toEqual({
      method: 'localHttp',
      baseUrl: 'http://provider.test/v1',
    });

    expect(ExecutionModelConnectionMaterial.from({
      providerKind: 'ollama',
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    }).connection()).toEqual({
      method: 'localHttp',
      baseUrl: 'http://localhost:11434/v1',
    });
  });

  it('returns defensive connection snapshots', () => {
    const material = ExecutionModelConnectionMaterial.from({
      providerKind: 'openai',
      credentialConnectionMethod: 'localHttp',
      credentialBaseUrl: 'http://credential.test/v1',
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    });

    const firstRead = material.connection();
    if (firstRead?.method === 'localHttp') {
      (firstRead as { baseUrl: string }).baseUrl = 'mutated';
    }

    expect(material.connection()).toEqual({
      method: 'localHttp',
      baseUrl: 'http://credential.test/v1',
    });
  });

  it('does not materialize unavailable connections', () => {
    expect(ExecutionModelConnectionMaterial.from({
      providerKind: 'openai',
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    }).connection()).toBeUndefined();

    expect(ExecutionModelConnectionMaterial.from({
      providerKind: 'openai',
      credentialConnectionMethod: 'apiKey',
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    }).connection()).toBeUndefined();

    expect(ExecutionModelConnectionMaterial.from({
      providerKind: 'openai',
      credentialConnectionMethod: 'cli',
      defaultLocalBaseUrl: 'http://localhost:11434/v1',
    }).connection()).toBeUndefined();
  });
});
