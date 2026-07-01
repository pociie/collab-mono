import { describe, expect, it } from 'vitest';
import {
  createRoutingKnowledgeRetrieverFromEnv,
  routingKnowledgeModeFromEnv,
} from './routing-knowledge.providers.js';

describe('routingKnowledgeModeFromEnv', () => {
  it('accepts supported LightRAG query modes', () => {
    expect(routingKnowledgeModeFromEnv('local')).toBe('local');
    expect(routingKnowledgeModeFromEnv('global')).toBe('global');
    expect(routingKnowledgeModeFromEnv('hybrid')).toBe('hybrid');
    expect(routingKnowledgeModeFromEnv('naive')).toBe('naive');
    expect(routingKnowledgeModeFromEnv('mix')).toBe('mix');
  });

  it('ignores unsupported LightRAG query modes', () => {
    expect(routingKnowledgeModeFromEnv('unknown')).toBeUndefined();
    expect(routingKnowledgeModeFromEnv(undefined)).toBeUndefined();
  });
});

describe('createRoutingKnowledgeRetrieverFromEnv', () => {
  it('builds a disabled retriever when routing knowledge is disabled', async () => {
    const retriever = createRoutingKnowledgeRetrieverFromEnv({
      COLLAB_ROUTING_KNOWLEDGE_PROVIDER: 'none',
    });

    await expect(retriever.retrieve({
      content: '라우팅 확인',
      contextRefKinds: [],
    })).resolves.toMatchObject({
      provider: 'none',
      documents: [],
      documentCount: 0,
    });
  });
});
