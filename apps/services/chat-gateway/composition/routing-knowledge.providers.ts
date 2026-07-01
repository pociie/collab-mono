import type { Provider } from '@nestjs/common';
import {
  createLocalManifestRoutingKnowledgeRetriever,
  createNullRoutingKnowledgeRetriever,
} from '../adapters/outbound/routing-knowledge/local-manifest-routing-knowledge-retriever.service.js';
import { createLightRagRoutingKnowledgeRetriever } from '../adapters/outbound/routing-knowledge/lightrag-routing-knowledge-retriever.service.js';
import type {
  RoutingKnowledgeRetriever,
} from '../application/ports/outbound/routing/routing-knowledge-retriever.js';
import type {
  PromptRunRoutingKnowledgeSearchMode,
} from '../domain/prompt-run/index.js';
import {
  ROUTING_KNOWLEDGE_RETRIEVER,
} from '../application/ports/outbound/routing/routing-knowledge-retriever.js';

export function routingKnowledgeModeFromEnv(
  value: string | undefined,
): PromptRunRoutingKnowledgeSearchMode | undefined {
  if (
    value === 'local' ||
    value === 'global' ||
    value === 'hybrid' ||
    value === 'naive' ||
    value === 'mix'
  ) {
    return value;
  }
  return undefined;
}

export function createRoutingKnowledgeRetrieverFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): RoutingKnowledgeRetriever {
  const provider = env.COLLAB_ROUTING_KNOWLEDGE_PROVIDER ?? env.COLLAB_ROUTING_KNOWLEDGE ?? 'local';
  if (provider === 'none' || provider === 'disabled') return createNullRoutingKnowledgeRetriever();
  if (provider === 'lightrag') {
    return createLightRagRoutingKnowledgeRetriever({
      baseUrl: env.COLLAB_LIGHTRAG_BASE_URL,
      apiKey: env.COLLAB_LIGHTRAG_API_KEY,
      mode: routingKnowledgeModeFromEnv(env.COLLAB_LIGHTRAG_QUERY_MODE),
      maxDocuments: Number(env.COLLAB_LIGHTRAG_MAX_DOCUMENTS ?? 5),
      ollamaModel: env.COLLAB_LIGHTRAG_OLLAMA_MODEL,
    });
  }
  return createLocalManifestRoutingKnowledgeRetriever({
    enabled: provider !== 'disabled',
    manifestPath: env.COLLAB_ROUTING_KNOWLEDGE_MANIFEST,
  });
}

export const CHAT_ROUTING_KNOWLEDGE_PROVIDERS: Provider[] = [
  {
    provide: ROUTING_KNOWLEDGE_RETRIEVER,
    useFactory: (): RoutingKnowledgeRetriever => createRoutingKnowledgeRetrieverFromEnv(),
  },
];
