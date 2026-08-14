import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLightRagRoutingKnowledgeRetriever } from './lightrag-routing-knowledge-retriever.service.js';

describe('LightRagRoutingKnowledgeRetriever', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes LightRAG query contexts into routing knowledge evidence', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          contexts: [
            {
              sourcePath: 'docs/plan/conversation/subagent-coordination-control-plane.md',
              title: 'Subagent Coordination & Permission Negotiation Plan',
              content: 'subagent permission_gate approval 수락 거절 coordination policy',
              score: 0.91,
            },
          ],
        }),
        { status: 200 },
      ),
    );
    const retriever = createLightRagRoutingKnowledgeRetriever({
      baseUrl: 'http://127.0.0.1:9621',
      mode: 'mix',
    });

    const result = await retriever.retrieve({
      content: 'subagent가 권한에 따라 작업 수락 또는 거절 여부를 선택할 수 있어야 해.',
      contextRefKinds: ['plan_document'],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://127.0.0.1:9621/query',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(result.provider).toBe('lightrag');
    expect(result.documents[0]?.sourcePath).toBe(
      'docs/plan/conversation/subagent-coordination-control-plane.md',
    );
    expect(result.policyHints).toContain(
      'subagent_permission_decision_should_create_coordination_surface',
    );
  });

  it('falls back to the Ollama-compatible generate endpoint when /query is unavailable', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('not found', { status: 404 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            response: 'workspace write approval permission_gate 문서 작성',
          }),
          { status: 200 },
        ),
      );
    const retriever = createLightRagRoutingKnowledgeRetriever({
      baseUrl: 'http://127.0.0.1:9621/',
      mode: 'mix',
    });

    const result = await retriever.retrieve({
      content: 'docs에 문서를 작성해줘.',
      contextRefKinds: ['workspace_file'],
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'http://127.0.0.1:9621/api/generate',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(result.policyHints).toContain('workspace_write_should_surface_permission_gate');
  });
});
