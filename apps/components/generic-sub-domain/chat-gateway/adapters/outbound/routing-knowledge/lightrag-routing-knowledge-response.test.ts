import { describe, expect, it } from 'vitest';
import { LightRagRoutingKnowledgeResponse } from './lightrag-routing-knowledge-response.js';

describe('LightRagRoutingKnowledgeResponse', () => {
  it('normalizes contexts into routing knowledge documents and projections', () => {
    const response = LightRagRoutingKnowledgeResponse.from({
      contexts: [
        {
          sourcePath: 'docs/plan/conversation/subagent-coordination-control-plane.md',
          title: 'Subagent Permission Scenario',
          kind: 'routing_scenario',
          scenarioId: 'permission-scenario',
          content: 'subagent permission_gate approval 수락 거절 coordination policy failure',
          score: 0.91,
        },
      ],
    });

    const documents = response.documents(5);

    expect(documents).toEqual([
      expect.objectContaining({
        id: 'lightrag-1',
        kind: 'routing_scenario',
        sourcePath: 'docs/plan/conversation/subagent-coordination-control-plane.md',
        scenarioId: 'permission-scenario',
        tags: expect.arrayContaining(['coordination', 'failure', 'permission-gate']),
        policyHints: expect.arrayContaining([
          'subagent_permission_decision_should_create_coordination_surface',
        ]),
        score: 0.91,
      }),
    ]);
    expect(response.policyHints(documents)).toContain(
      'subagent_permission_decision_should_create_coordination_surface',
    );
    expect(response.similarScenarios(documents)).toEqual([
      {
        id: 'permission-scenario',
        title: 'Subagent Permission Scenario',
        sourcePath: 'docs/plan/conversation/subagent-coordination-control-plane.md',
        score: 0.91,
      },
    ]);
    expect(response.knownFailures(documents)).toEqual([
      {
        id: 'lightrag-1',
        title: 'Subagent Permission Scenario',
        sourcePath: 'docs/plan/conversation/subagent-coordination-control-plane.md',
        score: 0.91,
      },
    ]);
  });

  it('uses response text as a fallback context when no context array exists', () => {
    const response = LightRagRoutingKnowledgeResponse.from({
      response: 'workspace write approval permission_gate 문서 작성',
    });

    const documents = response.documents(1);

    expect(documents).toEqual([
      expect.objectContaining({
        sourcePath: 'lightrag://response',
        title: 'LightRAG response context',
        policyHints: expect.arrayContaining(['workspace_write_should_surface_permission_gate']),
      }),
    ]);
  });
});
