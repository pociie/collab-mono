import { describe, expect, it } from 'vitest';
import { LocalManifestRoutingKnowledgeSearch } from './local-manifest-routing-knowledge-search.js';

describe('LocalManifestRoutingKnowledgeSearch', () => {
  it('normalizes the routing knowledge query and ranks matching manifest documents', () => {
    const search = LocalManifestRoutingKnowledgeSearch.from({
      documents: [
        {
          id: 'doc-1',
          kind: 'routing_scenario',
          sourcePath: 'resources/fixtures/routing/routing-scenarios.json',
          scenarioId: 'permission',
          title: 'Permission gate scenario',
          tags: ['permission-gate', 'coordination'],
          policyHints: ['subagent_permission_decision_should_create_coordination_surface'],
          searchText: 'subagent permission_gate approval 수락 거절 coordination policy',
          excerpt: 'Use coordination surface for permission decisions.',
        },
        {
          id: 'doc-2',
          kind: 'plan_document',
          sourcePath: 'docs/plan/observer.md',
          title: 'Observer plan',
          tags: ['routing'],
          policyHints: [],
          searchText: 'observer metrics',
        },
      ],
      content: 'subagent가 권한에 따라 작업 수락 또는 거절 여부를 선택해야 해.',
      contextRefKinds: ['plan_document'],
      mode: 'mix',
    });

    const documents = search.documents(1);

    expect(search.query()).toContain('subagent가 권한에 따라');
    expect(documents).toEqual([
      expect.objectContaining({
        id: 'doc-1',
        sourcePath: 'resources/fixtures/routing/routing-scenarios.json',
        policyHints: ['subagent_permission_decision_should_create_coordination_surface'],
        score: expect.any(Number),
      }),
    ]);
  });
});
