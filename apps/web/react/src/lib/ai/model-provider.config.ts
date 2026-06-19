import type { WorkflowAIClient } from './workflow-ai-client';
import { AnthropicWorkflowAIClient } from './providers/anthropic.client';
import { OpenAIWorkflowAIClient }    from './providers/openai.client';
import { OllamaWorkflowAIClient }    from './providers/ollama.client';

export interface ModelProviderConfig {
  id: string;
  kind: 'anthropic' | 'openai' | 'ollama';
  baseUrl?: string;
  models: string[];
}

export interface ModelAuthConfig {
  providerId:   string;
  apiKey?:      string;
  oauthToken?:  string;
  baseUrl?:     string;
}

export function createWorkflowAIClient(
  providers: ModelProviderConfig[],
  authEntries: ModelAuthConfig[],
  preferredProviderId?: string,
): WorkflowAIClient {
  const providerId = preferredProviderId ?? providers[0]?.id;
  const provider   = providers.find(p => p.id === providerId) ?? providers[0];
  if (!provider) throw new Error('AI provider 설정이 없습니다. Preset 설정을 확인해 주세요.');

  const auth = authEntries.find(a => a.providerId === provider.id);

  switch (provider.kind) {
    case 'anthropic':
      return new AnthropicWorkflowAIClient(
        auth?.oauthToken ?? auth?.apiKey ?? '',
        auth?.baseUrl ?? provider.baseUrl,
        provider.models[0],
        Boolean(auth?.oauthToken),
      );
    case 'openai':
      return new OpenAIWorkflowAIClient(
        auth?.oauthToken ?? auth?.apiKey ?? '',
        auth?.baseUrl ?? provider.baseUrl,
        provider.models[0],
      );
    case 'ollama':
      return new OllamaWorkflowAIClient(
        auth?.baseUrl ?? provider.baseUrl ?? 'http://localhost:11434/v1',
        provider.models[0],
      );
  }
}
