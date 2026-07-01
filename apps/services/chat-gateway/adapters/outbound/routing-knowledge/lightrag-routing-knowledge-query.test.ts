import { describe, expect, it } from 'vitest';
import {
  LightRagRoutingKnowledgeQuery,
} from './lightrag-routing-knowledge-query.js';

describe('LightRagRoutingKnowledgeQuery', () => {
  it('builds a routing-focused LightRAG context query', () => {
    const query = LightRagRoutingKnowledgeQuery.from({
      content: 'docs에 문서를 작성해줘.',
      workspacePath: '/workspace/project',
      contextRefKinds: ['workspace_file', 'plan_document'],
    }).text();

    expect(query).toContain('docs에 문서를 작성해줘.');
    expect(query).toContain('workspacePath: /workspace/project');
    expect(query).toContain('contextRefKinds: workspace_file, plan_document');
    expect(query).toContain('routing-relevant source references');
  });

  it('omits optional lines when workspace and context refs are absent', () => {
    const query = LightRagRoutingKnowledgeQuery.from({
      content: '상태를 확인해줘.',
      contextRefKinds: [],
    }).text();

    expect(query).toContain('상태를 확인해줘.');
    expect(query).not.toContain('workspacePath:');
    expect(query).not.toContain('contextRefKinds:');
  });
});
