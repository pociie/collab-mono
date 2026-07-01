import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { createLocalManifestRoutingKnowledgeRetriever } from './local-manifest-routing-knowledge-retriever.service.js';

describe('LocalManifestRoutingKnowledgeRetriever', () => {
  it('retrieves permission coordination evidence for subagent approval decisions', async () => {
    const workspaceRoot = resolve(process.cwd(), '../../..');
    const retriever = createLocalManifestRoutingKnowledgeRetriever({
      manifestPath: resolve(workspaceRoot, 'resources/fixtures/routing/routing-knowledge-manifest.json'),
    });

    const result = await retriever.retrieve({
      content: 'subagent가 권한에 따라 작업 수락 또는 거절 여부를 선택할 수 있어야 해.',
      contextRefKinds: ['plan_document'],
      maxDocuments: 3,
      mode: 'mix',
    });

    expect(result.provider).toBe('local_manifest');
    expect(result.documents.map(document => document.sourcePath)).toContain('resources/fixtures/routing/routing-scenarios.json');
    expect(result.policyHints).toContain('subagent_permission_decision_should_create_coordination_surface');
  });

  it('returns an empty context when local knowledge is disabled', async () => {
    const retriever = createLocalManifestRoutingKnowledgeRetriever({ enabled: false });

    const result = await retriever.retrieve({
      content: 'docs에 문서를 작성해줘.',
      contextRefKinds: [],
    });

    expect(result.provider).toBe('none');
    expect(result.documents).toEqual([]);
    expect(result.policyHints).toEqual([]);
  });
});
